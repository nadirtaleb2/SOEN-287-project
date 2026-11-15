const fs = require("fs");
const path = require("path");

const dataDirectory = path.join(__dirname, "data");
const usersFile = path.join(dataDirectory, "users.json");

function saveUsers(users) {
  fs.mkdirSync(dataDirectory, { recursive: true });
  const temporaryFile = usersFile + ".tmp";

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

function readUsers() {
  if (!fs.existsSync(usersFile)) {
    saveUsers([]);
  }

  // Invalid existing data must cause an error, rather than being replaced with [].
  const users = JSON.parse(fs.readFileSync(usersFile, "utf8"));
  if (!Array.isArray(users) || users.some(function (user) {
    return !user || typeof user.id !== "string" || typeof user.email !== "string" ||
      typeof user.passwordHash !== "string";
  })) {
    throw new Error("The local account file has an invalid format.");
  }
  return users;
}

function findUserByEmail(email) {
  return readUsers().find(function (user) {
    return user.email === email;
  });
}

module.exports = { readUsers, saveUsers, findUserByEmail };
