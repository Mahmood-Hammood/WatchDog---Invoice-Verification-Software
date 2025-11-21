const fs = require('fs');
const _ = require('lodash');

/**
 * @param {string} pathDir path to directory where all containg folder names should be obtained
 * @returns {Array.<string>} returns an array containing the folder name
 */
function getDirectories(pathDir){
    return fs.readdirSync(pathDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name)
}

/** 
 * Checks if the json object is contained in an array of json objects
 * @param {JSON} jsonObject 
 * @param {Array.<JSON>} arrayOfJsonObjects
 * @returns {boolean}
 */
function jsonObjectIsInArray(jsonObject,arrayOfJsonObjects){

  if(!Array.isArray(arrayOfJsonObjects)){
    let msg = 'ERROR arrayOfJsonObjects is not an Array, arrayOfJsonObjects : ' + arrayOfJsonObjects
    console.log(msg)
    throw(msg)
  }

  let inDB = false
  for(let ele of arrayOfJsonObjects){
    if(_.isEqual(ele, jsonObject)){
      inDB = true
    }
  }
  return inDB
}

function readFileToJSON(path){
  let data = fs.readFileSync(path, 'utf8')
  return data = JSON.parse(data)
}

function dQuotes(col){
  return "\"" + col + "\""
}

/**
 * @example
 */
function sQuotes(val){
  return "'" + val + "'" 
}

function renameKey(o,oldKey,newKey){
  delete Object.assign(o, {[newKey]: o[oldKey] })[oldKey];
}

/**
 * @param {string} sKey
 * @param {<Array>.JSON} a
 * @param {<Array>.JSON} b
 * @example
 * let a = [{'a':1,'_b':2},{'a':2,'_b':2}]
 * let b = [{'a':1,'_b':2},{'a':2,'_b':2},{'a':3,'_b':2}]
 * and sKey = 'a', then dataInBbutNotInA = Set(1) { 3 }
 */
function getDataInBNotInA(sKey,a,b){

  if(!Array.isArray(a)){
    a = [a]
  }

  if(!Array.isArray(b)){
    b = [b]
  }

  let dataA = new Set(a.map((ele)=>{return ele[sKey]}))
  let dataB = new Set(b.map((ele)=>{return ele[sKey]}))

  let dataInBbutNotInA = new Set([...dataB].filter(x => !dataA.has(x)));
  
  return dataInBbutNotInA
}


function deleteKeys(localData,listKeysToDelete){

  if(localData.length && listKeysToDelete && listKeysToDelete.length){
      for(let key of listKeysToDelete){
          localData = localData.map((row) => {delete row[key]; return row})
      }
  }

  return localData

}

function addKeyValuePairs(localData, listKeyValuePairsToAdd){

  if(localData.length && listKeyValuePairsToAdd && listKeyValuePairsToAdd.length){

    for(let j in localData){
      for(let i in listKeyValuePairsToAdd){

          let key = listKeyValuePairsToAdd[i][0]
          let value = listKeyValuePairsToAdd[i][1]

          localData[j][key] = value
      }
    }
  }

  return localData
}


/**
 * @param {Object|Array.<Object>} data
 * @param {[Array.<[key : string, converter : function]>]} listKeyConverterFunctions
 * @example data = [{'a':'1','b':'2'}], listKeyConverterFunctions = [['a',parseInt]]
 * converts '1' to 1 hence returns data =  [{'a':1,'b':'2'}]
 */
function convertDataTypes(data,listKeyConverterFunctions){

  if(!Array.isArray(data)){
    data = [data]
  }

  for(let row of data){

      for(let keyFunctionPair of listKeyConverterFunctions){
          let key = keyFunctionPair[0]
          let func = keyFunctionPair[1]

          if(key in row){
              row[key] = func(row[key])
          }
      }
  }

  return data
}

function isString(mayBeAString){

  if (typeof mayBeAString === 'string' || mayBeAString instanceof String){
    return true
  } else {
    return false
  }
}

function isObject(a) {
  return (!!a) && (a.constructor === Object);
}

function isEmptyObject(a){
  if(isObject(a) &&  _.isEmpty(a)){
    return true
  } else {
    return false
  }
}

function objectToFormattedString(object){
  return JSON.stringify(object, null, 4)
}

function printObject(object){
    console.log(objectToFormattedString(object))
}


function splitTextIntoArray(text){
  return text.split(/\r?\n/)
}


function getDeepKeys(obj){

  // https://stackoverflow.com/questions/42674473/get-all-keys-of-a-deep-object-in-javascript?answertab=votes#tab-top

  var keys = [];
  for(var key in obj) {
      keys.push(key);
      if(typeof obj[key] === "object") {
          var subkeys = this.getDeepKeys(obj[key]);
          keys = keys.concat(subkeys.map(function(subkey) {
              return key + "." + subkey;
          }));
      }
  }
  return keys;
}


function nestedObjectsToListOfObjects(keyLevelUp,nestedObject){
    
  let listObjects = [[keyLevelUp,nestedObject]]

  for(let key of Object.keys(nestedObject)){

      if(isObject(nestedObject[key])){

          let levelDownListObjects = this.nestedObjectsToListOfObjects(key,nestedObject[key])

          listObjects.push(...levelDownListObjects)

          delete nestedObject[key]
      } 
  }

  return listObjects
}

const deepFreeze = obj => {
  Object.keys(obj).forEach(prop => {
    if (typeof obj[prop] === 'object' && !Object.isFrozen(obj[prop])) deepFreeze(obj[prop]);
  });
  return Object.freeze(obj);
}

function isUndefinedOrEmpty(x){

    if(x === undefined || Object.keys(x).length === 0 
       || (Array.isArray(x) &&  x.length === 0)){
           return true
    } else {
        return false
    }
}

/**
 * 
 * @param {*} str 
 * @param {string} frontOrBack front or back
 * @returns 
 */
 function removeSubstringToFirstCharacterEncounter(str,character,frontOrBack){
  
  let front = str.split(character)
  if(front.length > 1){
    if(frontOrBack === 'back'){
      front = front.slice(0,front.length-1).join(character)
    } else {
      front = front.slice(1,front.length).join(character)
    }
  } else {
    front = front[0]
  }

  return front
}

/**
 * @param {string} string
 * @example capitalizeFirstLetter("vorname nachname ZWEITERNACHNAME") -> "Vorname Nachname Zweiternachname"
 * @returns {string}
 */
function capitalizeFirstLetter(string) {
  return string.split(" ").map(element => {
    return element.charAt(0).toUpperCase() + element.slice(1).toLowerCase();
  }).join(" ");
}

/**
 * @param {string} path 
 * @returns {boolean}
 */
function isValidJSON(string){
  try {
      JSON.parse(string);
      return true;
  } catch {
      return false;
  }
}

// Allgemeine Retry-Funktion
/*async function retryUtility(functionToCall, maxAttempts = 3, delayMs = 1000) {
  let attempt = 0;
  while (attempt < maxAttempts) {
    try {
      return await functionToCall();
    } catch (error) {
      attempt++;
      if (attempt >= maxAttempts) {
        throw error; // Nach maxAttempts den Fehler weiterreichen
      }
      // Warten, bevor der nächste Versuch gestartet wird
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
}*/

/* Beispiel: Token-Abholung mit retryUtility
async function getToken() {
  return await oMail.requestOAuthToken();
}

try {
  const oTokenInfo = await retryUtility(getToken, 3, 1000);
  const res = await oMail._sendOutEMail_oAuth2(mailReceiver, htmlContent, oCustomizing, oTokenInfo);
} catch (error) {
  console.error("Token konnte nicht abgerufen werden:", error);
}*/


module.exports = {  getDirectories, jsonObjectIsInArray, readFileToJSON, dQuotes, sQuotes, renameKey, getDataInBNotInA, deleteKeys,
                    addKeyValuePairs, convertDataTypes, isString, isObject, printObject, splitTextIntoArray, getDeepKeys, nestedObjectsToListOfObjects,
                    isEmptyObject, deepFreeze, objectToFormattedString, isUndefinedOrEmpty, removeSubstringToFirstCharacterEncounter, capitalizeFirstLetter, isValidJSON }