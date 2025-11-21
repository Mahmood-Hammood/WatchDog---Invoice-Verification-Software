'use strict';
const utility = require('utilitieslib/utility');
const DatabaseFactory = require('utilitieslib/DatabaseFactory.js');


module.exports = class ControllerWatchdog {
    constructor(req) {
        try {
            utility._log("ControllerWatchdog -> constructor -> START", "I");


            this.oDatabase = DatabaseFactory.getDatabase();


            utility._log("ControllerWatchdog -> constructor -> END", "I");



        } catch (err) {
            utility._log("Fehler im ControllerWatchdog Konstruktor: " + err.message, "E");
            throw err;
        }
    }
    /**
   * Say Hello to Frontend
   * @param {Object} req 
   * @param {Object} res 
   */
    async sayHello(req, res) {

        var aCustNames = await this.oDatabase._dbSelectFrom("CC_Cust_Watchdog", {
        }, "There are no CustNames avaible");
        console.log("CustName Einträge:",aCustNames);

        //debugger;
        res.send('Hello '+aCustNames[2].Name+' from Watchdog AI App!');

    }
}