'use strict';

const utility = require('./utility.js')
const Keycloak = require('keycloak-connect');
const Https = require('https');
const Fs = require('fs');
const Session = require('express-session');
//const Axios = require('axios');
/********************* 
Functions to use Keycloak 



*********************/

exports.init_keycloak = function (app) {

	const bLocalKeycloak = false;		// SHOULD BE "false" - set to "true" in case Keycloak is available on "localhost"
	const bHttps = false;				// SHOULD BE "false" - set to "true" in case "localhost" https is desired to be used / "true" does not work for Azure
	const bHttpsKeycloak = false;		// SHOULD BE "false" for localhost!! ??For Azure?? - set to "true" in case Keycloak is available on https


	if (global.keycloakIsDefined) {
		return
	}

	global.keycloakIsDefined = true;
	var memoryStore = new Session.MemoryStore()

	//2. Establish a session
	app.use(Session({
		secret: 'some secret',
		resave: false,
		saveUninitialized: true,
		store: memoryStore
	}))


	// 3. Configure keycloak
	var oKeycloakConfig;


	oKeycloakConfig = {
		authServerUrl: process.env.CC_KEYCLOAK_URL,
		realm: process.env.CC_KEYCLOAK_REALM,
		clientId: process.env.CC_KEYCLOAK_CLIENTID,
		secret: process.env.CC_KEYCLOAK_SECRET
	};



	// 4. Init keycloak
	var keycloak = new Keycloak({ store: memoryStore }, oKeycloakConfig);		// get Config by defined Config Object "oKeycloakConfig"


	//************************************************ >>>
	// 5. Add some individual functions
	keycloak.accessDenied = function (request, response, next) {
		response.status(403);		//403	Forbidden
		response.end('Access denied (for ' + request.url + ') - cCloud');
	}
	keycloak.redirectToLogin = function (req) { // includes when not to redirect to login
		//if (req.url.startsWith("/service/") || req.url.startsWith("/api/") || req.url.startsWith("/frc/")) {
		//	return false;
		//} else {
		return true;
		//}
	};
	//************************************************ <<<

	// 6. Configuration for Proxies //https://github.com/keycloak/keycloak-documentation/blob/master/securing_apps/topics/oidc/nodejs-adapter.adoc
	app.set('trust proxy', true);


	//7. Tell Express to use Keycloak
	app.use(keycloak.middleware());


	return keycloak;
}

exports.protectBySection = function (token, request) {

	var bAllowed = true;

	var sEntrypoint = request.originalUrl.split("/")[1] + "." + request.originalUrl.split("/")[2]; 	//extract first 2 blocks from url 
		// 1) -> "cloud" / "frc" / ...
		// 2) -> "service" / "api" / "ui" / ..

	//var sRole = sEntrypoint + '.' + (request.params.zRealmRole1 || (request.originalUrl.split("/")[2] + "." + request.originalUrl.split("/")[3] + "." + request.originalUrl.split("/")[4]));
	var sRole = sEntrypoint + '.' + (request.params.zRealmRole1 || (request.originalUrl.split("/")[3] + "." + request.originalUrl.split("/")[4]));


	if (!request.params.zRealmRolePart2) {
		bAllowed = token.hasRole("realm:" + sRole);
	} else {
		sRole = sRole + "." + request.params.zRealmRolePart2;
		bAllowed = token.hasRole("realm:" + sRole);
	}

	if (!bAllowed) {
		console.log("Permission denied with Role: " + sRole + " in URL: " + request.url + " with zRealmRole1: " + request.params.zRealmRole1 + " and zRealmRolePart2: " + request.params.zRealmRolePart2);
	} else {
		console.log(" " + sRole + "-Role. Permission ALLOWED for " + request.url);
	}

	// finally return "bAllowed"
	return bAllowed;
}




