const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const dotenv = require("dotenv");

const envFile = path.join(__dirname, ".env");
const exampleFile = path.join(__dirname, ".env.example");
const contents = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : fs.readFileSync(exampleFile, "utf8");
const settings = dotenv.parse(contents);

if (settings.SESSION_SECRET && settings.SESSION_SECRET.trim().length >= 32) {
  console.log("Your local session secret is already configured. Existing settings were kept.");
} else {
  const secretLine = "SESSION_SECRET=" + crypto.randomBytes(32).toString("hex");
  // A final assignment repairs duplicate keys without rewriting multiline settings.
  const updated = contents.trimEnd() + "\n" + secretLine + "\n";
  if (dotenv.parse(updated).SESSION_SECRET !== secretLine.slice("SESSION_SECRET=".length)) {
    throw new Error("Could not prepare the local session secret. Check the .env file format.");
  }
  fs.writeFileSync(envFile, updated, { mode: 0o600 });
  console.log("Created a private session secret in .env. Keep this file on your own computer.");
}
