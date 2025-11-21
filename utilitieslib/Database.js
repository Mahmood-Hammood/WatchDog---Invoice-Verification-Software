'use strict';
// @ts-ignore

const Pg = require('pg');
const utility = require('./utility.js')
const { dQuotes, sQuotes } = require('./general_purpose_helper_functions')

/** Class representing a Database. */
module.exports = class Database {

  /**************************************************
   * global Variables - Definition
   **************************************************/
  oClient = null;
  oPool = null;

  /**
   * @param {object} oConfig
   * @param {boolean} bDatabaseUsePool if true the database is instanciates as Pool, if false the database is instanciates as Client
   */
  constructor(oConfig,bDatabaseUsePool) {

    this.bDatabaseUsePool = bDatabaseUsePool

    if (this.bDatabaseUsePool) {
      this.oPool = new Pg.Pool(oConfig);
    } else {
      this.oClient = new Pg.Client(oConfig);
    }

  }

  connect() {
    utility._log("Database -> connect -> START", "I");
    if (this.bDatabaseUsePool) {
      return true;
    } else {
      utility._log("Database -> connect -> do connect");
      return this.oClient.connect();
    }
  }

  query(sql) {
    //utility._log("Database -> query -> START", "I");
    if (this.bDatabaseUsePool) {
      return this.oPool.query(sql);
    } else {
      return this.oClient.query(sql);
    }
  }

  close() {
    utility._log("Database -> close -> START", "I");
    if (this.bDatabaseUsePool) {
      return true;
    } else {
      utility._log("Database -> close -> do close");
      return this.oClient.end();
    }
  }

  closePool() {
    utility._log("Database -> closePool -> START", "I");
    if (this.bDatabaseUsePool) {
      utility._log("Database -> closePool -> do close POOL");
      this.oPool.end(() => {
        utility._log("Database -> closePool -> POOL close finished");
      })
    }
  }

  /** @function jsonToColumnsAndValuesString
   * @description Takes a JSON object and queues the values and keys to a string such that they can be used by postgres query
   * Example: {a:1,b:'jo'} -> {columns: "(\"a\",\"b\")", values: "('1','jo')"}
   * @param {JSON} json
   * @returns {{columns: string, values: string}}
   */
  static jsonToColumnsAndValuesString(json){

    let columns = "("
    let values = "("

    for(let key in json){
      columns += dQuotes(key)
      columns += ","
      values += sQuotes(json[key])
      values += ","
    }
    columns = columns.slice(0,-1)
    columns += ")"
    values = values.slice(0,-1)
    values += ")"

    return {columns,values}
  }

  /**
   * insertJSON
   * @param {string} tableName Table Name (e.q. "FRC_Trip")
   * @param {JSON|Object} json JSON-Object of Entity of table in tableName
   * @param  {string} errormsg    What to log when failed
   * @param  {Array<String>} returningFields List of returning fields. Pass ["*"] to get all fields
   * @returns {Promise<JSON|Object>} Created entity
   */
  async insertJSON(tableName, json, errormsg = "", returningFields = undefined){
    var returning="";

    if(json == undefined){
      throw('json == undefined')
    }

    if(typeof(tableName) != "string"){
      throw('tableName is not String')
    }

    if (returningFields){
      if (returningFields?.length === 1 && returningFields[0] === "*") {
        returning = "*"
      } else {
        for(let i in returningFields) {
          returning+= '"' + returningFields[i] + '",';
        }
      }    
      if (returning !== "" && returning !== "*"){
        returning = returning.slice(0, -1);
      }
    }

    let {columns,values} = Database.jsonToColumnsAndValuesString(json)    
    if (returningFields && returning !== "") {
      var sql = "INSERT INTO " + dQuotes(tableName) + " " + columns +" VALUES " + values + " RETURNING " + returning + ";";
    } else {
      var sql = "INSERT INTO " + dQuotes(tableName) + " " + columns +" VALUES " + values;
    }
    console.log(sql)
    var result = await this.query(sql);

    if (result.rowCount < 1 && errormsg !== ""){
      throw "DB ERROR - INSERT - INSERT FAILED - " + errormsg;
    }

    utility._log("Database -> insertJSON -> END -> DB: " + tableName, "I");
    return result;

  }

  async clearTable(tableName){
    let sql = "DELETE FROM " + dQuotes(tableName)
    return await this.query(sql)
  }

  /**
   * getAllDataFromTable
   * @param {*} tableName
   * @returns {Promise<any>} where JSON is {colname_1 : value_1, colname_2 : value_2, ...}
   */
  async getAllDataFromTable(tableName){

    if(typeof(tableName) != 'string'){
      throw("ERROR: typeof(tableName) != 'string'")
    }

    let sql = "SELECT * FROM " + dQuotes(tableName)

    let result= await this.query(sql)
    return result.rows
  }

  async select(columns,tableName,condition){

    if(typeof(columns) == "string"){
      columns = [columns]
    }

    let sql = "SELECT "
    for(let col of columns){
      sql += dQuotes(col) + ","
    }
    sql = sql.slice(0,-1)
    sql += " FROM " + dQuotes(tableName) + " WHERE " + condition
    let result = await this.query(sql)
    return result.rows
  }

  condIsEqual(col,val){
    return dQuotes(col) + "=" + sQuotes(val)
  }

  condIsIn(col,values){
    return  dQuotes(col) + " IN (" + values.map(sQuotes) + ')'
  }


  /**
   * async _dbUpdate - this is a confortable and clear option to easily perform a DB-UPDATE
   *
   * @param  {string} db_name     name of the Database (e.x. FRC_Cust)
   * @param  {Object} fields    Entrys to store
   * @param  {Object.<string, string>} whereFields Search for ROW(s) with those Entrys
   * @param  {string} errormsg    What to log when failed
   * @return {Promise<any>}             returns result from query
   */
  async _dbUpdate(db_name, fields, whereFields, errormsg){
    //debugger;
    try{
      //debugger;
      //Parameterisieren gegen SQL Injection
      let whereClause = Object.keys(whereFields)
        .map((field, i) => {
          const operator = Array.isArray(whereFields[field]) ? whereFields[field][0] : '=';
          const value = Array.isArray(whereFields[field]) ? whereFields[field][1] : whereFields[field];
          return `"${field}" ${operator} $${i + 1}`;
        })
        .join(' AND ');
        whereClause = whereClause.replace("⚓", "");//Delete Placeholder ⚓ used for forming correct SQL Command

      let setClause = Object.keys(fields)
        .map((field, i) => {
          const symbol = Array.isArray(fields[field]) ? fields[field][0] : "'";
          const value = Array.isArray(fields[field]) ? fields[field][1] : fields[field];
          return `"${field}" = ${symbol}${value}${symbol}`;
        })
        .join(', ');


      var query = {
        text: `UPDATE "${db_name}" SET ${setClause} WHERE ${whereClause}`,
        values: Object.values(whereFields)
      };
      
      //debugger;
      /*var set_things="";
      var conditions="";

      for(let i in fields){
        set_things+= '"' + i + '" = ' + "'" + fields[i] + "',";
      }
      for(let i in whereFields){
        conditions+= '"' + i + '" = ' + "'" + whereFields[i] + "' AND ";
      }
      //remove last "AND "
      set_things = set_things.slice(0, -1);
      conditions = conditions.slice(0, -4);
      var sql = 'UPDATE "' + db_name + '" SET ' + set_things + ' WHERE ' + conditions + ';';
      sql = sql.replace(/'null'/g, "null");//Replace 'null' with null (Used for Personal Data Deletion)

      var result = await this.query(sql);*/
      var result = await this.query(query);

      if ((!result.rowCount || result.rowCount< 1) && errormsg!= undefined){
        throw "DB ERROR - UPDATE - NOTHING FOUND TO UPDATE - " + errormsg;
      }
      /*if (result.rowCount < 1){
        throw "DB ERROR - UPDATE - NOTHING FOUND TO UPDATE - " + errormsg;
      }*/

      //utility._log("Database -> _dbUpdate -> END -> DB: " + db_name, "I");
      
      return result;//.rows || [];
    }catch(err){
      //debugger;
      throw err.message? (err.message + " ----- Tried: "+query.text): err;
    }
  }


  /**
   * async _dbInsertInto - clear and easy option to store ROWS into DB by using INSERT
   *
   * @param  {string} db_name     name of the Database (e.x. FRC_Cust)
   * @param  {object} fields    Entrys to store. Do it like ["'",entry]. (Array[0] desides what kind of atastrophe must be used to use Array[1] correct in SQL command)
   * @param  {string} errormsg    What to log when failed
   * @param  {Array<String>} returningFields List of returning fields. Pass ["*"] to get all fields
   * @return {Promise<any>}             returns result from query
   */
  async _dbInsertInto(db_name, fields, errormsg, returningFields = undefined){
    /*debugger;
      try {
        var columns = Object.keys(fields).map(column => `"${column}"`);
        var values = Object.values(fields).map(value => {
            if(typeof value==="string" && value.includes("to_timestamp")) return null;
            if (Array.isArray(value)) {
              return `${value[1]}`;
            } else {
               return `'${value}'`;
            }
        });
        
        // Erstelle Platzhalter für andere Werte
        var placeholders = values.map((value, index) => {
          if (typeof value === 'string' && value.includes("to_timestamp")) {
            return value; // Überspringe "to_timestamp"
          } else {
            return `$${index + 1}`; 
          }}).join(', ');

        var returning = (returningFields && returningFields.length > 0 && returningFields[0] !== '*')
            ? ' RETURNING ' + returningFields.map(field => `"${field}"`).join(', ')
            : '';

        var query = {
            text: `INSERT INTO "${db_name}" (${columns.join(', ')}) VALUES (${placeholders})${returning};`,
            values
        };

        var result = await this.query(query);

        if (result.rowCount < 1) {
            throw new Error(`DB ERROR - INSERT - INSERT FAILED - ${errormsg}`);
        }

        utility._log(`Database -> _dbInsertInto -> END -> DB: ${db_name}`, 'I');
        return result.rows || [];
    } catch (err) {
        throw new Error(err.message ? `${err.message} ----- Tried: ${query?.text}` : err);
    }*/
  
  
    try{
      var rows="";
      var values="";
      var returning="";
      for(let i in fields){
        rows+= '"' + i + '",';
        if(Array.isArray(fields[i])){
          values+= fields[i][0] + fields[i][1] + fields[i][0] +",";
        }else{
          values+= "'" + fields[i] + "'" +",";
        }
      }
      if (returningFields){
        if (returningFields?.length === 1 && returningFields[0] === "*") {
          returning = "*"
        } else {
          for(let i in returningFields) {
            returning+= '"' + returningFields[i] + '",';
          }
        }
      }
      //remove last Comma
      rows = rows.slice(0, -1);
      values = values.slice(0, -1);
      if (returning !== "" && returning !== "*"){
        returning = returning.slice(0, -1);
      }

      if (returningFields) {
        var sql = 'INSERT INTO "' + db_name + '" (' + rows + ') VALUES (' + values + ') RETURNING ' + returning + ';';
      } else {
        var sql = 'INSERT INTO "' + db_name + '" (' + rows + ') VALUES (' + values + ');';
      }
      //console.log(sql);
      var result = await this.query(sql);

      if (result.rowCount < 1){
        throw "DB ERROR - INSERT - INSERT FAILED - " + errormsg;
      }

      //utility._log("Database -> _dbInsertInto -> END -> DB: " + db_name, "I");
      return result.rows || [];
    }catch(err){
      //debugger;
      throw err.message? (err.message + " ----- Tried: "+sql): err;
    }
  }

  /**
   * async _dbSelectFrom - description
   *
   * @param  {string} db_name     name of the Database (e.x. FRC_Cust)
   * @param  {object} whereFields Search for ROW(s) with those Entrys. Do {"Client": "Test"} or {"Client": ["=","'Test'"]}
   * @param  {string} errormsg    What to log when nothing found [leave empty if you want to receive an empty array]
   * @param  {string} tail        What else to add as tail. E.X.: 'ORDER BY "Id" LIMIT 10'
   * @return {Promise<any>}             returns all applicable ROW(s)
   */
  async _dbSelectFrom(db_name, whereFields, errormsg=undefined, tail=""){
    try{
      //Parameterisieren gegen SQL Injection
      let whereClause = Object.keys(whereFields)
        .map((field, i) => {
          const operator = Array.isArray(whereFields[field]) ? whereFields[field][0] : '=';
          const value = Array.isArray(whereFields[field]) ? '"'+whereFields[field][1]+'"' : '"'+whereFields[field]+'"';
          return `"${field}" ${operator} $${i+1}`;
        })
        .join(' AND ');


      whereClause = whereClause.replace(/⚓/g, "");//Delete Placeholder ⚓ used for forming correct SQL Command
      var query = {
        text: `SELECT * FROM "${db_name}"${whereClause ? ` WHERE ${whereClause}` : ''} ${tail}`,
        values: Object.values(whereFields).map(value => Array.isArray(value) ? value[1] : value)
      };
      //debugger;
      var result = await this.query(query);
      if ((!result.rows || result.rows.length == 0) && errormsg!= undefined){
        throw "DB ERROR - SELECT - NOTHING FOUND - " + errormsg;
      }
 
      return result.rows || [];

    }catch(err){
      debugger;
      throw err.message? (err.message + " ----- Tried: "+query.text): err;

    }
  }


  /**
   * async _dbDeleteFrom - description
   *
   * @param  {string} db_name     name of the Database (e.x. "FRC_Journey")
   * @param  {Object.<string, string>} whereFields Search for ROW(s) with those Entrys. Do {"Client": "Test"} or {"Client": ["=","'Test'"]}
   * @param  {string} errormsg    What to log when nothing found [leave empty if you want to receive an empty array]
   * @param  {string} tail        What else to add as tail. E.X.: 'ORDER BY "Id" LIMIT 10'
   * @return {Promise<any>}             returns all applicable ROW(s)
   */
  async _dbDeleteFrom(db_name, whereFields, errormsg=undefined, tail=""){
    try{
      //Parameterisieren gegen SQL Injection
      let whereClause = Object.keys(whereFields)
        .map((field, i) => {
          const operator = Array.isArray(whereFields[field]) ? whereFields[field][0] : '=';
          const value = Array.isArray(whereFields[field]) ? '"'+whereFields[field][1]+'"' : '"'+whereFields[field]+'"';
          return `"${field}" ${operator} $${i+1}`;
        })
        .join(' AND ');
      /*var conditions="";
      for(let i in whereFields){
        if(Array.isArray(whereFields[i])){
          conditions+= '"' + i + '" ' + whereFields[i][0] + " " + whereFields[i][1] + " AND ";
        }else{
          conditions+= '"' + i + '" = ' + "'" + whereFields[i] + "' AND ";
        }
      }
      //remove last "AND "
      conditions = conditions.slice(0, -4);
      let sqlWhereCondition = "";
      if(Object.keys(whereFields).length>0){
        sqlWhereCondition = ' WHERE ' + conditions;
      }
      var sql = 'DELETE FROM "' + db_name + '"' + sqlWhereCondition + "" + tail + ";";
      sql = sql.replace("⚓", "");//Delete Placeholder ⚓ used for forming correct SQL Command
      //console.warn(sql);
      var result = await this.query(sql);*/
      whereClause = whereClause.replace(/⚓/g, "");//Delete Placeholder ⚓ used for forming correct SQL Command
      var query = {
        text: `DELETE FROM "${db_name}"${whereClause ? ` WHERE ${whereClause}` : ''} ${tail}`,
        values: Object.values(whereFields).map(value => Array.isArray(value) ? value[1] : value)
      };
      var result = await this.query(query);
      if ((!result.rows || result.rows.length == 0) && errormsg!= undefined){
        throw "DB ERROR - DELETE - NOTHING FOUND - " + errormsg;
      }
      
      return result.rows || [];

    }catch(err){
      debugger;
      throw err.message? (err.message + " ----- Tried: "+query.text): err;

    }
  }

  /**
   * async _dbSelectFrom - description
   *
   * @param  {string} sql     Delete Command
   */
  /*async _dbDelete(sql, errormsg){
    try{

      var result = await this.query(sql);
      return

    }catch(err){
      debugger;
      throw err.message? (err.message + " ----- Tried: "+sql): err;

    }
  }*/


};
