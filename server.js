const express = require("express");
const path = require("path");
require("dotenv").config({ quiet: true });

const app = express();
const port = process.env.PORT || 3000;

// Only files inside public are available to the browser.
app.use(express.static(path.join(__dirname, "public")));

app.listen(port, "127.0.0.1", function () {
  console.log("FeedDev is running at http://localhost:" + port);
});
