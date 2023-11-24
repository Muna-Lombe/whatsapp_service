const dotenv  = require('dotenv');
const express  = require('express');
const body_parser  = require('body-parser');
const {router}  = require('./routes/routes');
const {Webhook}  = require('./services/Webhook');
const { kitty }  = require('./pages/Nopath');

dotenv.config()

const PORT = 5000;//process.env.PORT || 5000;
const app = express().use(body_parser.json());
app.listen(PORT, () => console.log("webhook/API is listening in port " + PORT));

// Whatsapp routes, Accepts POST requests at /webhook endpoint

app.post("/webhook", Webhook.listenMessages);
app.get("/webhook", Webhook.setup);
// Custom routes
app.get("/", (req, res)=>{
  return res.send(kitty)
})
app.use('/', router);