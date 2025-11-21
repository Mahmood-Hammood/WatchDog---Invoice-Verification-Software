'use strict';

const utility = require('./utility.js');

const Nodemailer = require('nodemailer');
// @ts-ignore
const Msal = require('@azure/msal-node');
// @ts-ignore
const Axios = require('axios');
const fs = require("fs");

const {
    Session
} = require('inspector');

const AWS_SES = require("./ses_libs/ses_sendMail.js");
const AWS = require('aws-sdk');
const crypto = require('crypto');

var aws = require("aws-lib");

var RawEmail = require('./ses_libs/dkim-raw-email');




//const S3

// 
const cryptoProvider = new Msal.CryptoProvider();




/** Utility Class for sending / handling Mails */
module.exports = class Mail {


    constructor(oCust) {


        // *** >>>
        // TODO: in ENV oder besser in CUST DB umziehen (und dann in oCust an den constuctor hier übergeben)
        // *** >>>
        //debugger;
        // this.mailSender = "travelmanagement@etm.rewe-group.com";
        this.mailSender = oCust.NonStandardEMail_MailSender; //"cloud@conovum.de";

        // this.clientSecret = process.env.CLIENT_SECRET || "o4W8Q~Nc3asyGfPeQe9eet0Ken-EJyLOW.BYnaNt";    // rewe
        // this.clientId = process.env.CLIENT_ID || "7b84fbb5-4481-4d78-aa70-599d9d8dd49d";                // rewe
        // this.tenantId = process.env.TENANT_ID || "047b2e1f-a271-4bc1-97a4-703bf7adf135";                // rewe
        this.clientSecret = oCust.NonStandardEMail_ClientSecret; //process.env.CLIENT_SECRET || "gK48Q~vkS~1CL-o7C2mcYTVKxKUN4M3F7VDrBaOx";    // conovum
        this.clientId = oCust.NonStandardEMail_ClientId; //process.env.CLIENT_ID || "888492e5-d85c-42c6-ba58-35fa9c281593";                // conovum
        this.tenantId = oCust.NonStandardEMail_TenantId; //process.env.TENANT_ID || "73ca1b4f-e5c3-4de6-8fd0-81c97adae23f";                // conovum

        // *** <<<
        // *** <<<


        // TODO: in ENV umziehen, oder einfach so lassen
        this.aadEndpoint = process.env.AAD_ENDPOINT || 'https://login.microsoftonline.com';
        this.graphEndpoint = process.env.GRAPH_ENDPOINT || 'https://graph.microsoft.com';
    }

    async transformHtmlToText(input) {
        let insideTag = false;
        let insideHrefTag = false;
        let abortInsideHrefTag = false;

        return input
            .split('')
            .map((char, index) => {

                if (char === '<') {
                    insideTag = true;
                    if (input.substring(index + 1, index + 8).indexOf('href') != -1) {
                        insideHrefTag = true;
                    } else if (insideHrefTag == true) {
                        abortInsideHrefTag = true;
                    } else if (input.substring(index, index + 3).indexOf('</') != -1) {
                        return '\r\n ';
                    }
                }
                if (char === '>') {
                    if (!insideHrefTag) char = '';
                    insideTag = false;
                    if (abortInsideHrefTag) abortInsideHrefTag = insideHrefTag = false;
                }
                if (insideTag && !insideHrefTag) char = '';
                return char;
            })
            .join('');
    }


    /**
     * Login to Office 365 and get a OAuth Token
     */
    async requestOAuthToken() {
        console.log("Mail - requestOAuthToken - STARTED");
        // debugger;

        var clientId = this.clientId;
        var clientSecret = this.clientSecret;

        const msalConfig = {
            auth: {
                clientId,
                clientSecret,
                authority: this.aadEndpoint + '/' + this.tenantId,
            },
        };


        const tokenRequest = {
            scopes: [this.graphEndpoint + '/.default'],
        };

        let cca = new Msal.ConfidentialClientApplication(msalConfig);
        let tokenInfo = await cca.acquireTokenByClientCredential(tokenRequest);

        console.log("Mail - requestOAuthToken - acquireTokenByClientCredential - DONE");

        return tokenInfo;
    }

    /**
     * Do EMail Sendout the "new" way using oAuth2
     */
    async _sendOutEMail_oAuth2(mailReceiver, htmlContent, oCustomizing, oTokenInfo) {
        console.log("Mail - using _sendOutEMail_oAuth2");
        // 1) ************************************************************ >>>
        // Versuch analog zu:
        // https://stackoverflow.com/questions/58322118/modern-oauth2-authentication-for-sending-mails-using-nodemailer-nodejs/58428032#58428032  -> obere Antwort
        // siehe auch Microsoft Graph Doku:
        // https://learn.microsoft.com/en-us/graph/outlook-send-mail-from-other-user?view=graph-rest-1.0

        // debugger;
        // Potentially multiple Receivers are delivered as comma seperated string (e.g.: michael.pillmann@conovum.de, pascal.lammers@conovum.de)
        let aToRecipients = [];
        let aReceiver = mailReceiver.split(/,|;/); // regEx -> Spit on "," or on ";" to seperate potentially available multiplöe recipients
        for (let i = 0; i < aReceiver.length; i++) {
            aToRecipients.push({
                emailAddress: {
                    address: aReceiver[i].trim()
                } // trim() -> remove potentially available spaces
            });
        }
        /*debugger;
        var base64ImageData = "data:image/png;base64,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"
        htmlContent = `
                <html>
                <head>
                    <title>Hey</title>
                </head>
                <body>
                    <p><h2>Bitte unt</h2></p>
                    <img src="${base64ImageData}" alt="My Banner">
                    <div>Heyhey</div>
                    
                </body>
                </html>
            `;
            debugger;
            /*const imageContent = await new Promise((resolve, reject) => {
                fs.readFile('example.png', { encoding: 'base64' }, (err, data) => {
                    if (err) reject(err);
                    resolve(data);
                });
            });*/


        debugger;
        let mail = {
            subject: oCustomizing.EMailTitle,
            //This "from" is optional if you want to send from group email. For this you need to give permissions in that group to send emails from it.
            from: {
                emailAddress: {
                    address: this.mailSender
                },
            },
            toRecipients: aToRecipients,
            body: {
                content: htmlContent,
                contentType: 'html',
            }
            /*,
                        attachments: [
                            {
                              content: '${base64ImageData}',
                              filename: 'image.svg',
                              type: 'image/svg+xml',
                              disposition: 'inline'
                            }
                        ]/*,
                        attachments: {
                              content: "${base64ImageData}",
                              filename: "my-image.png",
                              type: "image/png",
                              disposition: "inline",
                              content_id: "my-image"
                            }*/
        };
        //debugger;
        let config = {
            method: 'post',
            url: this.graphEndpoint + '/v1.0/users/' + this.mailSender + '/sendMail',
            // url: this.graphEndpoint + '/v1.0/me/sendMail',  // klappt nicht
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + oTokenInfo.accessToken
            },
            data: JSON.stringify({
                message: mail,
                saveToSentItems: true
            })
            /*,
                        timeout: 3000,
                        attachments: [
                            {
                              filename: 'image.png',
                              content: base64ImageData,
                              encoding: 'base64'
                            }
                          ]*/
        };

        console.log("Contacting URL via Axios", config['url']);

        //try {
        let responseAxios = await Axios(config)
            .catch(function (err) {
                debugger;
                //return({
                //    "response":"error",
                //    "info":err
                //});
                throw "Error using Axios for oAuth2: " + err.response ? err.response.statusText ? (err.response.status ? err.response.status + " " : "") + err.response.statusText : err.response : err;


            });
        //debugger;
        if (responseAxios && responseAxios.status === 202) {
            utility._log('Email sent using oAuth2: ' + mailReceiver);
            return ({
                "response": "success",
                "info": mailReceiver
            });
        }
        debugger;
        throw "Error sending Mail? Status: " + responseAxios.status ? responseAxios.status : "Test"
        //} catch (err) {
        //    debugger;
        //    throw "Error sending Mail: " + err.message? err.message: err;
        //}
        // 1) ************************************************************ <<<

    }

    /**
     * Do EMail Sendout the "old" way using Username and Password
     */
    async _sendOutEMail(mailReceiver, htmlContent, oCustomizing) {
        console.log("Mail using _sendOutEMail_oAuth1");
        // 3) ************************************************************ >>>
        // ALTER weg -> Authentifizierung per User PW und versand via Nodemailer
        //
        var mailSender = "cloud@conovum.de";
        // Funktioniert nicht bei Outlook365
        //var mailSenderText = '"Knorr-Bremse Sustainability Department" <' + mailSender + '>'
        var mailSenderText;
        if (oCustomizing.EMailSenderText) {
            mailSenderText = '"' + oCustomizing.EMailSenderText + '" <' + mailSender + '>';
        } else {
            mailSenderText = mailSender;
        }
        //debugger;
        var that = this;
        var sPass = process.env.CC_MAIL_PW;
        var oTransporter = Nodemailer.createTransport({
            host: 'smtp.office365.com',
            port: 587, //587, 443?
            secure: false,
            //secureConnection: true,
            requireTLS: true,
            tls: {
                ciphers: 'SSLv3'
            },
            auth: {
                user: mailSender, //'cloud@conovum.de' // 'ixult-de-0001' / 'cloud@ixult.de',
                pass: sPass
            }
        });
        var oMailOptions = {
            from: mailSenderText,
            to: mailReceiver,
            replyTo: oCustomizing.replyToEMail,
            subject: oCustomizing.EMailTitle, //'Abtretung Fluggastrechte',
            html: htmlContent,
            text: this.transformHtmlToText(htmlContent),
            attachDataUrls: true
        };
        return new Promise((resolve, reject) => {
            oTransporter.sendMail(oMailOptions, function (error, info) {
                //debugger;
                if (error) {
                    console.log("error is " + error);
                    resolve({
                        "response": "error",
                        "info": error
                    }); // or use rejcet(false) but then you will have to handle errors
                } else {
                    utility._log('Email sent using oAuth1: ' + info.response);
                    //resolve(info.response);
                    resolve({
                        "response": "success",
                        "info": info.response
                    });
                }
            });
        });
        // 3) ************************************************************ <<<
        console.log("Mail - _sendOutEMail_oAuth1 - END");
    }

    async _sendOutEMail_aws_ses(mailReceiver, htmlContent, oCustomizing) {
        //debugger;
        var mailSender = oCustomizing.NonStandardEMail_MailSender; //"noreply@trip-info.allianz.com";
        var sesRegion = oCustomizing.NonStandardEMail_SESRegion || "eu-central-1";
        //return await AWS_SES.startMail(mailReceiver, htmlContent, mailSender, oCustomizing.EMailTitle, sesRegion);
        return await AWS_SES.startMail(mailReceiver, htmlContent, mailSender, oCustomizing.EMailTitle, sesRegion, this.transformHtmlToText(htmlContent));

    }

    /*async _sendOutEMail_aws_dkim(mailReceiver, htmlContent, oCustomizing, res) {
        debugger;
        try{
            var mailSender = oCustomizing.NonStandardEMail_MailSender;//"noreply@trip-info.allianz.com";
            //var sesRegion = oCustomizing.NonStandardEMail_SESRegion || "eu-central-1"; //CAUTION: this value is defined in ENV
            //return await AWS_SES.startMail(mailReceiver, htmlContent, mailSender, oCustomizing.EMailTitle, sesRegion);
            //return await AWS_SES.startMail(mailReceiver, htmlContent,  mailSender, oCustomizing.EMailTitle, sesRegion);
            //var sesCredentials = require("./../../config/credentials").ses;
            debugger;
            //var ses = aws.createSESClient(process.env.AWS_ACCESS_KEY_ID, process.env.AWSSecretKey);
            var ses = aws.createSESClient(oCustomizing.NonStandardEMail_ClientId,oCustomizing.NonStandardEMail_ClientSecret);
            
            async function sendRawEmail(from, to, cc, subject, HTMLbody, Textbody, cb){
                debugger;
                var senderEmail = {email: 'no-reply@dashlane.com', name: 'Dashlane'};
        
                var rawEmail = new RawEmail();
                rawEmail.setReturnPath('contact@dashlane.com');
                rawEmail.setSender(senderEmail);
                rawEmail.setSubject(subject);
                rawEmail.setReceivers(to);
        
                if(cc){
                    rawEmail.setCcReceivers(cc);
                }
        
                rawEmail.setText(Textbody);
                rawEmail.setHtml(HTMLbody);
        
                ses.call(
                    'SendRawEmail',
                    {
                    'RawMessage.Data' : rawEmail.getEncodedMessage(),
                    'Source' : rawEmail.getSource()
                    },
                    function(result) {
                    if (result.Error !== undefined) {
                        cb(result.Error);
                    } else {
                        cb(null, result);
                    }
                    }
                );
            }
            sendRawEmail(mailSender, mailReceiver, "", oCustomizing.EMailTitle, htmlContent, htmlContent, res);
        }catch(e){
            debugger;
            throw e;
        }
        
    }*/

    /*
     * Sendout Mail, but use AWS and sign the Mail with an own Private key (you need to make sure that public key is somewhere)
     */
    async _sendOutEMail_aws_manualSignature(mailReceiver, htmlContent, oCustomizing, res) {
        try {

            // Nachricht
            const message = htmlContent;

            // privater Schlüssel (sollte noch sicherer gespeichert und geladen werden)
            const privateKey = `-----BEGIN RSA PRIVATE KEY-----
MIIEpAIBAAKCAQEAwJjZ2Qkv0eSI27gssePKoGyl8cXCe9Y/dN50SjJOByhq1fQO
yYashq7cku/SbgBCl8IqGtxkZ7Kfh5+ejGzt3uffGugpfc+o5l+mwOE22NBrk7VL
eKzQlWdmGK42YQY3LNfU2zradgLxlD4b2XZqT6lQkQvxRrLn3ezAqVTOZ8TOU7nS
xBfugdwtMiO5iu1mnLCukiRghaZ/yihTKfbFH9N0ovshZhevQZsjYc9XDTwMOHqp
wH7gih8btBrlBe13bwLDZmpZuVY3jFzV4dTW+5xBjHICaXBEO4Uhlf5fL9sq9Pk7
MhF+x1+XaYK+g4RuaTMPdPbhGLe0kGE/Yok28QIDAQABAoIBACHkhCmyeSzZp8/q
uErRyF204PsMDy6VxHL/lr1b3ulZjnt6SIPkZEYLTZu6AnEDMLTeIWS6thydjX9j
cpZJsQ6SBWwJwQt32MQ5vvGgcHN1Mgk7VT22Q7qXCJt9ROqMGneUv8uYrssnt3Wb
/HCnawv7wsbTsDD92NnwCPODjhMqeyuuUGNsZfRmNRgqlFnKaSSCacv+SnDRSiMA
wyAENCSNsU2bze27Pm6zn8XlENLzvsFep/RIoM4W+XeRhhFstiGalPWSU0mWieWD
jA2B37yfkXZMIet8ouLYnZE7pZeEGg411xntHkdVonCgNmjxyvj/sLQuuzv6tyYE
FNCLYLECgYEA/5WSPc82TtKAfSwnMTF9lJGsN6fzYiJzr6f+K8dpLVjocH9mJDIR
JSb8R4/334VR35pkD0l/5otkiT3Lx8Jz7dnpEjRid/DPGMGqFHaxkGRrEb90bshG
TcLdPup8E6D2u1szkVpkiIk/LshTaJX0rIwgGsqwZDLwGiFm667vSrUCgYEAwOkN
DgDqvQi+GVGH2lC39nhqO1QdReHW35OBc9ZCeV9OJuSg3/UoyTvkkcfVlh5ECPGy
J2sQLWjyeXTBZLeo3yVBUuX/yHr/N+r2jin9n7kxAdsHNJb2i7yRaaeCO4GJU3hN
FNw4nzg/C7qKsswmellRsQh+IH9GNo1cVMwrVM0CgYEAsh0iVUDasAOy14i1p2q+
AZOjWQYKbxFjXb7NOuU1Pwz+r6eZHxBlMmcA2T5Tl8npTNLjeGPYZmouHhaatROm
htOdwboQBVYkfTQ5uxkclWvl0fCCy9F2bSqn1PjEj0lVqSvdvCYqeZxsE8Y3mmMm
qDjfBszKMInvGca9WvIGgSECgYB38W84gcFx/3mS7Gp3hzCagowqj0YUKTMcl+4p
Q9LY/DTvYb/U/+14EVEwgvt99xt+JCkM8TiBw3rfoYSNRtQsylEvZen/kNoWvnTG
N72GDfM2oCR+wk5Q29Hdy1TiAsyLpYTnr3VVKfepJzcNrHlQITD1zb3+HqRdTs9V
ugxHEQKBgQDkq/VAboFcQZkh5WR+UUd502lwzUxUxq41c8le/4IpI4AtWLaK2FHR
iqAEKzLBzzR5KxH8DwqFy9Hw6J/KYFAieUBNCuDVG03izLCRdVu00GkmElJ8SC5G
PQj8sxDd/8Hi8QluAJExcsVn18+Dxv7I8VVXnNMt4EgJU8Vwl9u7Lg==
-----END RSA PRIVATE KEY-----`;


            // Signieren der Nachricht
            const signer = crypto.createSign('sha256');
            signer.update(message);
            //const signature = signer.sign(privateKey, 'base64');
            const signature = signer.sign({
                key: privateKey,
                padding: crypto.constants.RSA_PKCS1_PADDING
            }, 'base64');

            console.log('Signatur:', signature);


            const transporter = Nodemailer.createTransport({
                SES: new AWS.SES({
                    apiVersion: '2010-12-01'
                })
            });

            //////////////////////////////////////////////////////////////////////////////////////////////
            AWS.config.update({
                accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                region: oCustomizing.NonStandardEMail_SESRegion || "eu-central-1"
            });
            const ses = new AWS.SES();

            // Erstellen Sie die E-Mail-Optionen mit benutzerdefinierten Headern
            const mailOptions = {
                from: oCustomizing.NonStandardEMail_MailSender,
                to: mailReceiver,
                subject: 'Betreff der E-Mail',
                text: htmlContent,
                headers: {
                    'X-Custom-Signature': signature
                }
            };
            debugger;

            return new Promise((resolve, reject) => {
                transporter.sendMail(mailOptions, function (err, data) {
                    debugger;
                    if (err) {
                        console.log(err, err.stack); // Ein Fehler trat auf
                        resolve({
                            "response": "error",
                            "info": err
                        }); // or use rejcet(false) but then you will have to handle errors
                    } else {
                        utility._log('Email sent using aws sdk: ' + data?.response);
                        console.log(data); // Erfolgreiche Antwort
                        resolve({
                            "response": "success",
                            "info": data.response
                        });
                    }
                });
            });


        } catch (e) {
            debugger;
            return {
                "response": "error",
                "info": JSON.stringify(e)
            };
        }

    }


    async _sendOutEMail_aws_domain(mailReceiver, htmlContent, oCustomizing, res) {
        debugger;
        try {
            // Konfigurieren Sie AWS mit Ihren Anmeldeinformationen
            AWS.config.update({
                accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                region: oCustomizing.NonStandardEMail_SESRegion || "eu-central-1"
            });

            const ses = new AWS.SES();

            const ccAddresses = oCustomizing.EMailCCReceiver && oCustomizing.EMailCCReceiver.length > 0
            ? [oCustomizing.EMailCCReceiver]
            : [];
            debugger;
            const params = {
                Source: oCustomizing.NonStandardEMail_MailSender, //'info@flightright.eberspaecher.com', // Ihre verifizierte E-Mail-Adresse
                Destination: {
                    ToAddresses: [
                        mailReceiver
                    ],
                    ...(ccAddresses.length > 0 && { CcAddresses: ccAddresses })
                },
                ReplyToAddresses: oCustomizing.replyToEMail 
                ? [oCustomizing.replyToEMail]
                : undefined,
                Message: {
                    Subject: {
                        Charset: "UTF-8",
                        Data: oCustomizing.EMailTitle,
                    },
                    Body: {
                        Html: {
                            Charset: "UTF-8",
                            Data: htmlContent,
                        },
                        Text: {
                            Charset: "UTF-8",
                            Data: JSON.stringify(this.transformHtmlToText(htmlContent)),
                        },
                    }
                }
            };

            return new Promise((resolve, reject) => {
                ses.sendEmail(params, function (err, data) {
                    //debugger;
                    if (err) {
                        console.log(err, err.stack); // Ein Fehler trat auf
                        resolve({
                            "response": "error",
                            "info": err
                        }); // or use rejcet(false) but then you will have to handle errors
                    } else {
                        utility._log('Email sent using aws sdk: ' + data ?.response);
                        console.log(data); // Erfolgreiche Antwort
                        resolve({
                            "response": "success",
                            "info": data.response
                        });
                    }
                });
            });


        } catch (e) {
            return {
                "response": "error",
                "info": JSON.stringify(e)
            };
        }

    }




}