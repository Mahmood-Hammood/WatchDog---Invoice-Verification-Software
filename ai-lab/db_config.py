import os
from langchain_openai import AzureChatOpenAI  # or ChatOpenAI
from langchain import OpenAI, SQLDatabase
from langchain_community.utilities import SQLDatabase
from langchain_experimental.sql import SQLDatabaseChain
from dotenv import load_dotenv
import openai

load_dotenv("/workspaces/watchdog/.env")
#load_dotenv(dotenv_path="../.env")

username = os.getenv("CC_DB_USER")
password = os.getenv("CC_DB_PW")
host = os.getenv("CC_DB_HOST")
port = 5432
database = os.getenv("CC_DB_DB")

pg_uri = f"postgresql+psycopg2://{username}:{password}@{host}:{port}/{database}?sslmode=require"
db = SQLDatabase.from_uri(pg_uri)

