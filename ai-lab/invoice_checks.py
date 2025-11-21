import json
import re
import pandas as pd
from db_config import pg_uri
from sqlalchemy import create_engine
from zeep import Client, exceptions
from datetime import datetime, timedelta
from collections.abc import Mapping, Iterable
from datetime import datetime
import uuid
import json
from sqlalchemy import text, bindparam, Numeric, Integer
from typing import Optional



#receipt_type_list = ["hotel", "train", "flight", "taxi", "parking", "restaurant", "supermarket", "bus", "transport"]




def fetch_from_to_dates(pg_uri: str):
    # Create connection to the database
    engine = create_engine(pg_uri)

    # Execute the query to fetch the two columns only
    query = """
    SELECT "trip_id", "expense_type", "from_date", "to_date"
    FROM "wdg_masterdata";
    """

    # Read results into a DataFrame
    df = pd.read_sql(query, engine)

    # Return the DataFrame
    return df



# check in json output for keys to use them in conditions with if/else statement
def find_key_recursive(data, target_key):
      
    """  
    docstring:
    
        Recursively searches for the first occurrence of a key in a nested structure.
        
        Parameters:
            data (dict | list): The data structure to search through.
            target_key (str): The key to look for.

        Returns:
            Any: The value associated with the target key, or None if not found.
            
    """
    
    if isinstance(data, Mapping):
        for key, value in data.items():
            if key == target_key:
                return value
            result = find_key_recursive(value, target_key)
            if result is not None:
                return result
    elif isinstance(data, Iterable) and not isinstance(data, (str, bytes)):
        for item in data:
            result = find_key_recursive(item, target_key)
            if result is not None:
                return result
    return None


from datetime import datetime, date
import re

def parse_date_safe(val):
    """Return a date object or None. Accepts strings, datetimes, timestamps, or lists."""
    
    if val is None:
        return None
    
    # If the value is a list or tuple, return the first valid date inside
    if isinstance(val, (list, tuple)):
        for v in val:
            d = parse_date_safe(v)
            if d is not None:
                return d
        return None
    
    # If it's already a datetime or date object, return it
    if isinstance(val, datetime):
        return val.date()
    if isinstance(val, date):
        return val

    s = str(val).strip()
    if not s:
        return None

    # Handle ISO format with time (e.g., 2025-01-23T14:05:00)
    s_iso = re.sub(r"[Tt ].*$", "", s)

    # Try multiple possible date formats
    formats = [
        "%Y-%m-%d", "%Y/%m/%d", "%Y.%m.%d",
        "%d-%m-%Y", "%d/%m/%Y", "%d.%m.%Y",
        "%d-%m-%y", "%d/%m/%y", "%d.%m.%y",
        "%Y%m%d"
    ]
    for fmt in formats:
        try:
            return datetime.strptime(s_iso, fmt).date()
        except ValueError:
            pass

    # Try extracting a date pattern inside text (e.g., "Reise: 25.01.2025 10:00")
    m = re.search(r"\b(\d{4}[-./]\d{1,2}[-./]\d{1,2})\b", s)
    if not m:
        m = re.search(r"\b(\d{1,2}[-./]\d{1,2}[-./]\d{2,4})\b", s)
    if m:
        return parse_date_safe(m.group(1))

    return None



def is_within_one_day(date1, date2):

    """
    Checks if two date objects are within one day of each other.

    Args:
        date1 (datetime.date): The first date.
        date2 (datetime.date): The second date.

    Returns:
        bool: True if the dates are the same day or within one day apart,
              False if either date is missing or the difference is more than 1 day.
    """

    if not date1 or not date2:
        return False
    return abs((date1 - date2).days) <= 1


def check_receipt_type(data, trips_df):

    """
     Validates 'receipt_type' found in the JSON against distinct values present
    in the DB column 'expense_type'.
    
    Returns:
        dict: A dictionary with:
            - 'status': 'valid', 'invalid', or 'not_found'
            - 'message': explanation for logging or display
            - 'fraud_score': numeric score (0 = no fraud, 10 = likely fraud, 2 = missing field)
    """

    receipt_type = find_key_recursive(data, "receipt_type")
    if not receipt_type:
        return {
            "receipt_type": "Not Found",
            "status": "not_found",
            "message": "No receipt_type found. Fraud score: 2",
            "fraud_score": 2,
        }
        
    if "expense_type" not in trips_df.columns:
        return {
            "receipt_type": receipt_type,
            "status": "error",
            "message": "Column 'expense_type' not found in DB.",
            "fraud_score": 2,
        }
        
    # expense_type lower    
    valid_types = {
        str(x).strip().lower()
        for x in trips_df["expense_type"].dropna().unique()
    }

    # receipt_type lower
    r_lower = str(receipt_type).strip().lower()

    if r_lower in valid_types:
        return {
            "receipt_type": receipt_type,
            "status": "valid",
            "message": f"Receipt Type '{receipt_type}' is valid. Fraud score: 0",
            "fraud_score": 0,
        }
    else:
        return {
            "receipt_type": receipt_type,
            "status": "invalid",
            "message": f"Receipt Type '{receipt_type}' is not valid. Fraud score: 10",
            "fraud_score": 10,
        }




def check_receipt_dates(data, trips_df):
    receipt_type = find_key_recursive(data, "receipt_type")
    receipt_type = receipt_type.lower() if receipt_type else ""

    # Collect matches
    matched_rows = []

    if receipt_type in ["train", "flight"]:
        departure_date = parse_date_safe(find_key_recursive(data, "departure_date"))
        arrival_date = parse_date_safe(find_key_recursive(data, "arrival_date"))
        items = find_key_recursive(data, "items") or []

        if (not departure_date or not arrival_date) and isinstance(items, list) and items:
            departure_date = departure_date or parse_date_safe(items[0].get("date"))
            arrival_date = arrival_date or parse_date_safe(items[-1].get("date"))

        if not departure_date or not arrival_date:
            return {
                "status": "not_found",
                "message": f"{receipt_type} dates missing. Fraud score: 2",
                "fraud_score": 2,
                "matched_rows": [],
                "matched_trip_ids": [],
            }

        # Check all rows (one)
        for _, t in trips_df.iterrows():
            fd = parse_date_safe(t["from_date"])
            td = parse_date_safe(t["to_date"])
            if is_within_one_day(departure_date, fd) and is_within_one_day(arrival_date, td):
                matched_rows.append({
                    "trip_id": str(t.get("trip_id")) if t.get("trip_id") is not None else None,
                    "from_date": t["from_date"],
                    "to_date": t["to_date"],
                })

        if matched_rows:
            return {
                "status": "valid",
                "message": f"{receipt_type} dates match. Fraud score: 0",
                "fraud_score": 0,
                "matched_rows": matched_rows,
                "matched_trip_ids": [m["trip_id"] for m in matched_rows if m["trip_id"]],
            }

        return {
            "status": "invalid",
            "message": f"{receipt_type} dates don't match any trip. Fraud score: 10",
            "fraud_score": 10,
            "matched_rows": [],
            "matched_trip_ids": [],
        }

    elif receipt_type == "hotel":
        check_in = parse_date_safe(
            find_key_recursive(data, "check_in") or find_key_recursive(data, "arrival_date")
        )

        check_out = parse_date_safe(
            find_key_recursive(data, "check_out") or find_key_recursive(data, "departure_date")
        )


        if not check_in or not check_out:
            return {
                "status": "not_found",
                "message": "Hotel dates missing. Fraud score: 2",
                "fraud_score": 2,
                "matched_rows": [],
                "matched_trip_ids": [],
            }

        for _, t in trips_df.iterrows():
            fd = parse_date_safe(t["from_date"])
            td = parse_date_safe(t["to_date"])
            if is_within_one_day(check_in, fd) and is_within_one_day(check_out, td):
                matched_rows.append({
                    "trip_id": str(t.get("trip_id")) if t.get("trip_id") is not None else None,
                    "from_date": t["from_date"],
                    "to_date": t["to_date"],
                })

        if matched_rows:
            return {
                "status": "valid",
                "message": "Hotel stay matches travel. Fraud score: 0",
                "fraud_score": 0,
                "matched_rows": matched_rows,
                "matched_trip_ids": [m["trip_id"] for m in matched_rows if m["trip_id"]],
            }

        return {
            "status": "invalid",
            "message": "Hotel stay doesn't match any trip. Fraud score: 10",
            "fraud_score": 10,
            "matched_rows": [],
            "matched_trip_ids": [],
        }

    else:
        issue_date = parse_date_safe(find_key_recursive(data, "issue_date"))
        if not issue_date:
            return {
                "status": "not_found",
                "message": "Issue date missing. Fraud score: 2",
                "fraud_score": 2,
                "matched_rows": [],
                "matched_trip_ids": [],
            }

        for _, t in trips_df.iterrows():
            fd = parse_date_safe(t["from_date"])
            td = parse_date_safe(t["to_date"])
            if is_within_one_day(issue_date, fd) or is_within_one_day(issue_date, td):
                matched_rows.append({
                    "trip_id": str(t.get("trip_id")) if t.get("trip_id") is not None else None,
                    "from_date": t["from_date"],
                    "to_date": t["to_date"],
                })

        if matched_rows:
            return {
                "status": "valid",
                "message": "Issue date matches travel. Fraud score: 0",
                "fraud_score": 0,
                "matched_rows": matched_rows,
                "matched_trip_ids": [m["trip_id"] for m in matched_rows if m["trip_id"]],
            }

        return {
            "status": "invalid",
            "message": "Issue date doesn't match any trip. Fraud score: 10",
            "fraud_score": 10,
            "matched_rows": [],
            "matched_trip_ids": [],
        }






def check_vat_id(data):
    vat_id = find_key_recursive(data, "vat_id")
    if not vat_id:
        return {"status": "not_found", "message": "VAT ID not found. Fraud score: 2", "fraud_score": 2}
    vat_id = re.sub(r'[^A-Za-z0-9]', '', vat_id.strip())
    wsdl = "https://ec.europa.eu/taxation_customs/vies/checkVatService.wsdl"
    client = Client(wsdl=wsdl)
    country_code = vat_id[:2].upper()
    vat_number = vat_id[2:]
    try:
        response = client.service.checkVat(countryCode=country_code, vatNumber=vat_number)
        if response.valid:
            return {"status": "valid", "message": f"VAT number {vat_id} is valid. Fraud score: 0", "fraud_score": 0}
        return {"status": "invalid", "message": f"VAT number {vat_id} is not valid. Fraud score: 10", "fraud_score": 10}
    except exceptions.Fault as e:
        return {"status": "error", "message": f"VAT check error: {e}", "fraud_score": 2}  # wrong format
    except Exception as e:
        return {"status": "error", "message": f"Unexpected VAT check error: {e}", "fraud_score": 2} # max inputs in vies

def run_fraud_checks(data, trips_df):
    result = {
        "receipt_type": None,
        "date_check": None,
        "vat_check": None,
        "total_fraud_score": 0,
        "summary": "",
    }

    receipt_result = check_receipt_type(data, trips_df)
    result["receipt_type"] = receipt_result
    result["total_fraud_score"] += receipt_result.get("fraud_score", 0)

    if receipt_result["fraud_score"] == 10:
        result["date_check"] = {"status": "skipped", "message": "Date check skipped.", "fraud_score": 0}
        result["vat_check"] = {"status": "skipped", "message": "VAT check skipped.", "fraud_score": 0}
    else:
        date_result = check_receipt_dates(data, trips_df)
        result["date_check"] = date_result
        result["total_fraud_score"] += date_result.get("fraud_score", 0)

        if date_result["fraud_score"] == 10:
            result["vat_check"] = {"status": "skipped", "message": "VAT check skipped.", "fraud_score": 0}
        else:
            vat_result = check_vat_id(data)
            result["vat_check"] = vat_result
            result["total_fraud_score"] += vat_result.get("fraud_score", 0)

    result["summary"] = (
        f"{result['receipt_type']['message']}\n"
        f"{result['date_check']['message']}\n"
        f"{result['vat_check']['message']}\n"
        f"Total Fraud Score: {result['total_fraud_score']}"
    )

    return result





def insert_fraud_result_to_db(engine, result, data, llm_response=None, llm_row=None):
    """
    Inserts one row into wdg_base_check_results and one row into wdg_llm_check_results
    using the SAME UUID (check_id). If the base check fails (fraud score=10),
    the LLM row will be marked as 'Skipped' but still inserted for auditing.
    """
    # uuid4 depends on randomness (128-bit)
    check_id = str(uuid.uuid4())
    data_json = json.dumps(data)

    # ---------------------------
    # 1) Insert into BASE CHECK TABLE
    # ---------------------------
    insert_fraud = text("""
        INSERT INTO public.wdg_base_check_results (
            check_id, receipt_type, receipt_type_status, receipt_type_score,
            date_check_status, date_check_score,
            vat_check_status, vat_check_score,
            total_fraud_score, llm_response, check_timestamp, data_json
        ) VALUES (
            :check_id, :receipt_type, :receipt_type_status, :receipt_type_score,
            :date_check_status, :date_check_score,
            :vat_check_status, :vat_check_score,
            :total_fraud_score, :llm_response, :check_timestamp, :data_json
        )
    """)

    fraud_values = {
        "check_id": check_id,
        "receipt_type": result["receipt_type"]["receipt_type"],
        "receipt_type_status": result["receipt_type"]["status"],
        "receipt_type_score": result["receipt_type"]["fraud_score"],
        "date_check_status": result["date_check"]["status"],
        "date_check_score": result["date_check"]["fraud_score"],
        "vat_check_status": result["vat_check"]["status"],
        "vat_check_score": result["vat_check"]["fraud_score"],
        "total_fraud_score": result["total_fraud_score"],
        "llm_response": llm_response if llm_response is not None
                         else result.get("llm_response", "Skipped as the fraud score is already 10"),
        "check_timestamp": datetime.now(),
        "data_json": data_json,
    }

    # ---------------------------
    # 2) Insert into LLM CHECK TABLE
    # ---------------------------
    insert_llm = text("""
        INSERT INTO public.wdg_llm_check_results (
            check_id, model, trip_id, real_case, score, result,
            from_date_db, to_date_db, from_date_rcpt, to_date_rcpt,
            issue_date_rcpt, expense_db, expense_rcpt,
            type_db, type_rcpt, created_at, diff_percentage, pre_gate_score
        ) VALUES (
            :check_id, :model, :trip_id, :real_case, :score, :result,
            :from_date_db, :to_date_db, :from_date_rcpt, :to_date_rcpt,
            :issue_date_rcpt, :expense_db, :expense_rcpt,
            :type_db, :type_rcpt, :created_at, :diff_percentage, :pre_gate_score
        )
    """).bindparams(
    bindparam("diff_percentage", type_=Numeric(6, 2)),
    bindparam("pre_gate_score", type_=Integer),
)

    # Default values when LLM row is missing or skipped
    llm_defaults = {
        "model": None,
        "trip_id": None,
        "real_case": None,
        "score": None,
        "result": "Skipped as Base Check Fraud Score = 10",
        "from_date_db": None,
        "to_date_db": None,
        "from_date_rcpt": None,
        "to_date_rcpt": None,
        "issue_date_rcpt": None,
        "expense_db": None,
        "expense_rcpt": None,
        "type_db": None,
        "type_rcpt": None,
        "diff_percentage": None,
        "pre_gate_score": None,
        
    }

    # Merge defaults with provided row
    llm_values = {**llm_defaults, **(llm_row or {})}
    llm_values.update({"check_id": check_id, "created_at": datetime.now()})

    # ---------------------------
    # 3) Normalize any date fields before inserting
    # ---------------------------
    def normalize_date(value):
        if value is None:
            return None
        try:
            return parse_date_safe(str(value))  # Use my existing parser function
        except:
            return None

    for field in ["from_date_db", "to_date_db", "from_date_rcpt", "to_date_rcpt", "issue_date_rcpt"]:
        llm_values[field] = normalize_date(llm_values.get(field))
    
    
    # ---------------------------
    # 4) Insert both rows in a single transaction
    # ---------------------------
    with engine.begin() as conn:
        conn.execute(insert_fraud, fraud_values)
        conn.execute(insert_llm, llm_values)

    return check_id


