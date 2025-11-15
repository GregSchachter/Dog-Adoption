const express = require("express");
const routes = require("./routes/Routes");
const connectToDb = require("./db");
const cookieParser = require("cookie-parser");
const corsMiddleware = require("./middlewares/cors");

const app = express();

app.use(express.static("public"));
app.use(express.json());
app.use(cookieParser());
app.set("view engine", "ejs");
app.use(corsMiddleware);

const startServer = async () => {
  try {
    await connectToDb();
    app.listen(3000);
  } catch (err) {
    console.log(err);
  }
};

if (require.main === module) {
  startServer();
}

app.use(routes);

module.exports = app;
