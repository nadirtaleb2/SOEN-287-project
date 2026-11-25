const fs = require("node:fs");
const path = require("node:path");

// Each integration test uses copies, so npm test never changes real accounts or .env.
async function createTestApp(t) {
  const project = path.join(__dirname, "..");
  const directory = fs.mkdtempSync(path.join(project, "test-tmp-"));
  for (const file of ["server.js", "users.js", "tickets.js", "ai.js", "public", "views"]) {
    fs.cpSync(path.join(project, file), path.join(directory, file), { recursive: true });
  }
  fs.writeFileSync(path.join(directory, ".env"), "SESSION_SECRET=temporary-test-secret-with-at-least-32-characters\n");
  const previous = {};
  for (const name of ["SESSION_SECRET", "PORT", "GEMINI_API_KEY", "GEMINI_MODEL"]) {
    previous[name] = process.env[name];
  }
  process.env.SESSION_SECRET = "temporary-test-secret-with-at-least-32-characters";
  process.env.PORT = "3000";
  process.env.GEMINI_API_KEY = "";
  process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";

  let server;
  let base;
  async function restart() {
    if (server) await new Promise(function (resolve) { server.close(resolve); });
    delete require.cache[require.resolve(path.join(directory, "server.js"))];
    const app = require(path.join(directory, "server.js"));
    server = app.listen(0, "127.0.0.1");
    await new Promise(function (resolve) { server.once("listening", resolve); });
    base = "http://127.0.0.1:" + server.address().port;
  }

  t.after(async function () {
    if (server) await new Promise(function (resolve) { server.close(resolve); });
    for (const name of Object.keys(previous)) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
    fs.rmSync(directory, { recursive: true, force: true });
  });
  await restart();

  async function request(route, options = {}) {
    const headers = { Origin: "http://localhost:3000", ...options.headers };
    if (options.cookie) headers.Cookie = options.cookie;
    const init = { method: options.method || "GET", headers, redirect: "manual" };
    if (options.rawBody !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = options.rawBody;
    } else if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(options.body);
    }
    const response = await fetch(base + route, init);
    const text = await response.text();
    const data = response.headers.get("content-type")?.includes("application/json") ? JSON.parse(text) : text;
    return { status: response.status, data, headers: response.headers, text };
  }

  return {
    directory, restart, request,
    ai: require(path.join(directory, "ai.js")),
    tickets: require(path.join(directory, "tickets.js")),
    ticketsFile: path.join(directory, "data", "tickets.json"),
    usersFile: path.join(directory, "data", "users.json")
  };
}

const exampleAnalysis = {
  summary: "Mobile checkout freezes during payment.",
  suggestedPriority: "High",
  missingInfo: ["Which phone and browser were used?"],
  nextStep: "Reproduce checkout on the reported phone and inspect browser errors."
};

module.exports = { createTestApp, exampleAnalysis };
