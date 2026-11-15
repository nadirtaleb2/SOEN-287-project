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
  const secretPattern = /^\s*SESSION_SECRET\s*=.*$/m;
  const updated = secretPattern.test(contents) ? contents.replace(secretPattern, secretLine) : contents.trimEnd() + "\n" + secretLine + "\n";
  fs.writeFileSync(envFile, updated, { mode: 0o600 });
  console.log("Created a private session secret in .env. Keep this file on your own computer.");
}
