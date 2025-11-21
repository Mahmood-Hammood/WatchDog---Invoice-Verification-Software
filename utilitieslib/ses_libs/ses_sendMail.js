
const { SendEmailCommand } = require("@aws-sdk/client-ses");
const { sesClient } = require("./sesClient.js");
const { SESClient } = require("@aws-sdk/client-ses");
const AWS = require('aws-sdk');

//import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

// Set the AWS Region.
const REGION = "eu-central-1";

exports.startMail = async function(mailReceiver, htmlContent, mailSender, sEMailTitle, sesRegion, textContent) {
  
  try {
    
    //const sesClient = new SESClient({ region: sesRegion });

    const createSendEmailCommand = (toAddress, fromAddress, htmlContent, sEMailTitle) => {
      return new SendEmailCommand({
        Destination: {
          /* required */
          CcAddresses: [],
          ToAddresses: [
            toAddress,
          ],
        },
        Message: {
          /* required */
          Body: {
            /* required */
            Html: {
              Charset: "UTF-8",
              Data: htmlContent,
            },
            Text: {
              Charset: "UTF-8",
              Data: textContent,
            },
          },
          Subject: {
            Charset: "UTF-8",
            Data: sEMailTitle,
          },
        },
        Source: fromAddress,
        ReplyToAddresses: [],
      });
    };

    const run = async (mailReceiver, htmlContent, mailSender, sEMailTitle) => {
      console.log(process.env.AWS_ACCESS_KEY_ID);
      var sendEmailCommand = createSendEmailCommand(
        mailReceiver,
        mailSender,
        htmlContent,
        sEMailTitle
      );
      //debugger;
      try {
        var a = await sesClient.send(sendEmailCommand);
        return {
          "response":"success",
          "info":a
        };
      } catch (e) {
        console.error("Failed to send email.");
        return {
          "response":"error",
          "info":e
        };
      }
    };
    return await run(mailReceiver, htmlContent, mailSender, sEMailTitle);
  }catch(err){
    debugger;
    throw err;
  }
    
};




exports.aws_startMail = async function (mailReceiver, htmlContent, mailSender, sEMailTitle, sesRegion) {
  // Load the AWS SDK for Node.js

  // Set the region
  await AWS.config.update({ region: sesRegion });

  // Create sendEmail params
  const params = {
    Destination: {
      ToAddresses: [mailReceiver],
    },
    Message: {
      Body: {
        Html: {
          Charset: "UTF-8",
          Data: htmlContent,
        },
        Text: {
          Charset: "UTF-8",
          Data: htmlContent,
        },
      },
      Subject: {
        Charset: 'UTF-8',
        Data: sEMailTitle,
      },
    },
    Source: mailSender,
  };

  try {
    const data = await new AWS.SES({apiVersion: '2022-12-01'}).sendEmail(params).promise();
    console.log(data.MessageId);
    debugger;
    return {
      response: "success",
      info: Buffer.from(data.$response.httpResponse.body, 'base64').toString('utf-8'),
    };
  } catch (err) {
    console.error(err, err.stack);
    throw new Error("Email sending failed"+err); // Throw an error for better error handling.
  }
};
