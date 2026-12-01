// Responsible for storing, retrieving accounts and finding user by email

const fs = require("fs");
const path = require("path");

const dataDirectory = path.join(__dirname, "data");
const usersFile = path.join(dataDirectory, "users.json");

// Persist account records to users.json using a temporary file first.
// Passwords are already hashed by server.js before reaching this function.
function saveUsers(users) { 
  fs.mkdirSync(dataDirectory, { recursive: true });
  const temporaryFile = usersFile + ".tmp"; // temporary file first for safety concerns

  try {
    // Rename only after the complete file is written, preserving the old file on failure.
    fs.writeFileSync(temporaryFile, JSON.stringify(users, null, 2) + "\n", { mode: 0o600 });
    fs.renameSync(temporaryFile, usersFile);
  } catch (error) {
    if (fs.existsSync(temporaryFile)) {
      fs.unlinkSync(temporaryFile);
    }
    throw error;
  }
}
// Read users.json and return an array of account objects.
// Create an empty account file on first use; reject malformed existing data.
function readUsers() { // Identical to readTickets
  if (!fs.existsSync(usersFile)) {
    saveUsers([]);
  }

  // validating contents of user.json (are they array / any structure error)
  const users = JSON.parse(fs.readFileSync(usersFile, "utf8")); // converts JSON files into java scrip objects to be read
  if (!Array.isArray(users) || users.some(function (user) {
    return !user || typeof user.id !== "string" || typeof user.email !== "string" ||
      typeof user.passwordHash !== "string";
  })) {
    throw new Error("The local account file has an invalid format.");
  }
  return users;
}

// Used by server.js during registration and login.
// Return the account matching the email, or undefined if none exists.
function findUserByEmail(email) {
  return readUsers().find(function (user) {
    return user.email === email;
  });
} // returns undefined if nothing

module.exports = { readUsers, saveUsers, findUserByEmail };
