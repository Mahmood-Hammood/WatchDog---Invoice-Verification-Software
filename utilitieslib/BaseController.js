'use strict';

const utility = require('./utility.js')


/** Class representing a Database. */

//TODO: Currentyl implementation is only working with pooling.
// Have to delete singleton, every controller own instance of class.
// Depends on if we want to use non pooling (Client) at all.
global.bDatabaseUsePool = true

module.exports = class BaseController {


	constructor(req) {

		this.oData = req.body;
		this._req = req;
		/** get all further url parts */

		//debugger

		this.sEntity = req.params[0].split("/")[0];
		this._responseStatus = null;
		this.sMethod = req.method;
	}

	check(req) {
		utility._log("Controller -> check -> START", "I");

		switch (req.params.zRealmRolePart2) {
			case "rest":
				if (req.params[0] === "$metadata") {
					throw new Error("not available: " + req.params[0]);
				}
				break;

				debugger;
			case "test":
				switch (this.sEntity) {
					case "Test02":
					case "Test03":
					case "jrr_test":
						//case "crashApp":
						break;

					default:
						this._responseStatus = 403;
						throw new Error("ERROR from Service - Not allowed to access Entity: " + this.sEntity);
				}
				break;
		}
		utility._log("Controller -> check -> END", "I");
	}

	responseErrorAndReturn(err, res, sPrefix) {
		utility._log("Controller -> responseErrorAndReturn -> START", "I");

		// START - CRASH APP >>>
		// DO we need to CRASH the App???

		if ((this._req.params.zRealmRolePart2 === "test") && this.sEntity === "crashApp") {
			debugger;
			process.exit();
			/*
			this.oDatabase.oConnection.end(function(err) {
			  utility._log("!!!!!!!!!!! - crashApp - 1) DB Connection is closed!");
			  this.oDatabase.oConnection.end(function(err) {
				utility._log("!!!!!!!!!!! - crashApp - 2) DB Connection is closed!");
			  });
			});
			throw new Error("ERROR from Service - crashApp! url: " + req.url);
			*/
		}

		// END - CRASH APP <<<

		try {
			if (!sPrefix || sPrefix === "") {
				sPrefix = "ERROR from service";
			}
			sPrefix = "cCloud - " + sPrefix;
			if (this._responseStatus) {
				res.status(this._responseStatus);
			} else {
				res.status(404); //404	Not Found
			}
			if (!err) {
				res.json({
					"->": sPrefix
				});
			} else if ( (process.env.CC_LOG_LEVEL === "all") && (typeof err !== "string") ) {
				res.json({
					"->": sPrefix,
					"Error-Message": err.message,
					"Error-Stack": err.stack
				});
			} else {
				if (typeof err === "string") {
					res.json({
						"->": sPrefix,
						"Error-Message": err
					});
				} else {
					res.json({
						"->": sPrefix,
						"Error-Message": err.message
					});
				}
			}
			res.end();
			//utility._log(sPrefix + JSON.stringify(err));
			utility._log(sPrefix + JSON.stringify(err, Object.getOwnPropertyNames(err)));
			return;
		} catch (e) {
			return;
		}

		utility._log("Controller -> responseErrorAndReturn -> END", "I");
	}

}
