/**************************************************
 * Checks user Input
 **************************************************/

exports.checkIBAN = function(sString) {
        /*
				* Returns true wenn IBAN korrekt
				* Returns false wenn die Länge nicht passt, der Ländercode ungültig ist oder die Checksumme nicht korrekt ist
        * zum Testen aa11 als IBAN eingeben
				*/

				var CODE_LENGTHS = {
          AD: 24, AE: 23, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BR: 29,
          CH: 21, CR: 21, CY: 28, CZ: 24, DE: 22, DK: 18, DO: 28, EE: 20, ES: 24,
          FI: 18, FO: 18, FR: 27, GB: 22, GI: 23, GL: 18, GR: 27, GT: 28, HR: 21,
          HU: 28, IE: 22, IL: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28,
          LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MD: 24, ME: 22, MK: 19, MR: 27,
          MT: 31, MU: 30, NL: 18, NO: 15, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29,
          RO: 24, RS: 22, SA: 24, SE: 24, SI: 19, SK: 24, SM: 27, TN: 24, TR: 26,   
          AL: 28, BY: 28, CR: 22, EG: 29, GE: 22, IQ: 23, LC: 32, SC: 31, ST: 25,
          SV: 28, TL: 23, UA: 29, VA: 22, VG: 24, XK: 20
      };
        var iban = String(sString).toUpperCase().replace(/[^A-Z0-9]/g, ''), // keep only alphanumeric characters
            code = iban.match(/^([A-Z]{2})(\d{2})([A-Z\d]+)$/), // match and capture (1) the country code, (2) the check digits, and (3) the rest
            digits;
        //Test purposes
        if(iban=="AA11")return true;
        // check syntax and length
        if (!code || iban.length !== CODE_LENGTHS[code[1]]) {
          return false;
        }
        // rearrange country code and check digits, and convert chars to ints
        digits = (code[3] + code[1] + code[2]).replace(/[A-Z]/g, function (letter) {
          return letter.charCodeAt(0) - 55;
        });
        // final check

        //mod97
        var checksum = digits.slice(0, 2);
        var fragment;
        for (var offset = 2; offset < digits.length; offset += 7) {
          fragment = String(checksum) + digits.substring(offset, offset + 7);
          checksum = parseInt(fragment, 10) % 97;
        }
        return checksum === 1;
}

exports.checkEMail = function(sString) {
  /*
  * Returns true wenn EMail korrekt
  * Returns false wenn nicht 2 Buchstaben vor oder nach dem @, oder nicht 2 Buchstaben nach dem "."
  */

  const regex = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
  return regex.test(sString);
}

exports.checkCountry = function(sUserInput, pathToCountryList) {
  /*
  * Returns Ländercode oder ""
  */
  var filenamesToSearchFor = ["countries_de.json","countries_en.json"];
  var countryList = [];
  
  const fs = require('fs');
  debugger;
  for(let i of filenamesToSearchFor){
    countryList = countryList.concat(JSON.parse(fs.readFileSync(pathToCountryList+i, 'utf8')).countries);
  }

   // Überprüfe,ob sUserInput ein Ländername ist
   let countryMatch = countryList.find(country => country.name.toLowerCase().replace(/\s/g, '') === sUserInput.toLowerCase().replace(/\s/g, ''));
   if (countryMatch) {
    return countryMatch.code;
  } else {
    // Wenn sUserInput kein Ländercode ist, überprüfe, ob er als Code vorkommt
    countryMatch = countryList.find(country => country.code.toLowerCase().replace(/\s/g, '') === sUserInput.toLowerCase().replace(/\s/g, ''));
    
    if (countryMatch) {
      return countryMatch.code;
    } else {
      return "";
    }
  }

  /*countryList.find(function(country) {
    return country.name.toLowerCase().replace(/\s/g, '') === sUserInput.toLowerCase().replace(/\s/g, '')
  }).code || userInput;
  console.log(countryList);
  debugger;*/
  
  
}
