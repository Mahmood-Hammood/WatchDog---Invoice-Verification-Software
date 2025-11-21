/**************************************************
 * Logging
 **************************************************/

/**
 * CC_LOG_LEVEL:
 *    all     - all Messages / Logs
 *    no_info - all Messages / Logs, except: I - Info
 * sType:
 *    I - Info
 *    W - Warning
 *    E - Error
 */
exports._log = function(sString, sType) {
  var bLog = false;
  if (process.env.CC_LOG_LEVEL === "all") {
    bLog = true;
  } else if ((process.env.CC_LOG_LEVEL === "no_info") && (sType !== "I")) {
    bLog = true;
  }

  if (bLog) {
    if (typeof sString === 'object') {
      console.log(sString);
    } else {
      var dDate = new Date();
      console.log('%c' + dDate.toLocaleTimeString('de-DE') + '-' + process.cwd() + '-' + dDate.getMilliseconds() + '- ', 'color: #ffb200', sString);
    }
  }
}
