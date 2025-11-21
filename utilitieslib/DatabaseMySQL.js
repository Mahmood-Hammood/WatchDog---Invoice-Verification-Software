'use strict';

//**************************************************
// get required libraries
//**************************************************
const Mysql = require('mysql');
//const Mysql = require('mysql2');          // !!! seems to be incompatible to Azure WebApp connecting to a Azure MySQL, -> errors happen in this combination!!! -> so do not use
//const Mysql = require('mysql2/promise');
const Util = require('util');
const Fs = require('fs');
const utility = require('/utilitieslib/utility.js');



//https://codeburst.io/node-js-mysql-and-async-await-6fb25b01b628
//(https://school.geekwall.in/p/YOFpTb6a/)
//(https://stackoverflow.com/questions/44004418/node-js-async-await-using-with-mysql)
//https://stackoverflow.com/questions/52993247/nodejs-express-app-await-is-only-valid-in-async-function-but-this-clearly-is-asy



// Class DatabaseMySQL
module.exports = class DatabaseMySQL {


  /**************************************************
   * global Variables - Definition
   **************************************************/
  oConnection = null;



  //
  // **************************************************
  // **************************************************
  // constructor
  // **************************************************
  constructor() {
    utility._log("DatabaseMySQL -> constructor -> START", "I");
    //debugger;

    var fServerCa = [Fs.readFileSync("./certificates/BaltimoreCyberTrustRoot.crt.pem", "utf8")];
    var ssl;
    if (true) {
      ssl = {
        rejectUnauthorized: true,
        ca: fServerCa
      };
    } else {
      ssl = null;
    }

    var oConfig = {
      host: "conovum.mysql.database.azure.com",   //process.env.CC_DB_HOST, //"mysql",
      port: "3306",
      user: "db_user@conovum",                    //process.env.CC_DB_USER,
      password: process.env.CC_DB_PW,
      database: process.env.CC_DB_DB,
      ssl: ssl
    };

    // create DB connection
    this.oConnection = Mysql.createConnection(oConfig);

    utility._log("DatabaseMySQL -> constructor -> END", "I");
  };
  // **************************************************
  // **************************************************


  //
  // **************************************************
  // **************************************************
  // CONNECT
  // **************************************************
  connect(sql, args) {
    utility._log("DatabaseMySQL -> connect -> START");
    return this.oConnection.connect();
  };
  // **************************************************
  // **************************************************


  //
  // **************************************************
  // **************************************************
  // QUERY (SELECT, INSERT ,...)
  // **************************************************
  query(sql, args) {
    utility._log("DatabaseMySQL -> QUERY -> !!! ->");
    //debugger;
    sql = sql.replace(/"/g, '');  // remove all -> "
    return Util.promisify(this.oConnection.query).call(this.oConnection, sql, args);
  };
  // **************************************************
  // **************************************************



  //
  // **************************************************
  // **************************************************
  // close / end DB concection
  // **************************************************
  close() {
    utility._log("DatabaseMySQL -> CLOSE -> !!! ->");
    return Util.promisify(this.oConnection.end).call(this.oConnection);
  };
  // **************************************************
  // **************************************************




};
