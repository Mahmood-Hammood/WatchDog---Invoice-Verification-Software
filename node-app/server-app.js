const express = require('express');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

const ControllerWatchdog = require('./src/ControllerWatchdog');

app.get('/', async (req, res) => {
  try{

    let Watchdog = new ControllerWatchdog(req);
    console.log("Methoden von Watchdog:", Object.getOwnPropertyNames(Object.getPrototypeOf(Watchdog)));

    await Watchdog.sayHello(req,res);

  } catch (e) {
    console.error("Error occurred:");
    console.error(e);
    res.status(500).send("Internal Server Error");
  }
});

app.listen(port, () => {
  console.log(`Server läuft auf http://localhost:${port}`);
});
