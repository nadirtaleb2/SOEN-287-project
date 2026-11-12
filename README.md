# FeedDev

A small SOEN 287 customer feedback application for developers and small software teams.

Team member(s): add your name(s) before submission.

## Current checkpoint: Phase A

Working now: a local Express server and a public HTML landing page.

The full milestone still needs the public feedback form, a dynamic JavaScript interaction,
registration/login/logout, a protected owner inbox, and JSON persistence. AI triage is an
optional bonus after those parts work. Phase A alone is not the completed milestone.

## Stack

- Node.js 22 or newer (tested with Node.js 24).
- Express: receives HTTP requests and sends responses.
- dotenv: reads optional settings from a local `.env` file into `process.env`.
- Plain semantic HTML. CSS and browser JavaScript come in the next phase.

Express and dotenv are the two direct dependencies. Their supporting packages are
installed automatically. `package-lock.json` records the resolved versions for Git.

## Run locally

Install Node.js LTS from https://nodejs.org if `node --version` is unavailable.
Open a terminal in the extracted `FeedDev` folder, where `package.json` is located:

```text
node --version
npm --version
npm install
npm start
```

Open http://localhost:3000 in your browser. You should see the FeedDev heading and
two short paragraphs about customer feedback. Keep the terminal open while testing.
Press Ctrl+C in that terminal to stop the server.

These commands also work in PowerShell. If Windows blocks `npm.ps1`, use `npm.cmd install`
and `npm.cmd start`, or use Command Prompt. No administrator shell is needed.

### Optional port setting

The default port is 3000; no `.env` file is required. To change it, copy the example:

PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```sh
cp .env.example .env
```

Edit `.env` to contain, for example, `PORT=3001`, then restart with `npm start` and
visit http://localhost:3001. A port already in use causes an `EADDRINUSE` error;
stop the other server or choose another port.

## Files and request flow

- `package.json`: project information, dependencies, and the `start` command.
- `package-lock.json`: dependency versions; commit this file.
- `server.js`: creates the Express app and handles `GET /`.
- `public/index.html`: the document sent to the browser.
- `.env.example`: a safe, optional port example to copy locally.
- `.gitignore`: excludes dependencies, local settings, and future JSON account/ticket data.

The browser requests `GET /`. Node runs `server.js`; Express matches `app.get("/", ...)`
and sends `public/index.html` with an HTML content type. The browser then renders it.
Node runs JavaScript on the server; this phase has no JavaScript running in the page.

## Four things to explain

1. `require("express")` loads an installed package; `require("path")` loads a Node
   built-in module, so `path` needs no npm installation.
2. `process.env.PORT || 3000` uses the configured port or defaults to 3000.
3. `app.get("/", ...)` handles an HTTP GET to the home URL. `res.sendFile(...)` sends
   a file; `path.join(__dirname, ...)` builds its absolute path across Windows/Linux.
4. `app.listen(...)` starts accepting requests. `header`, `main`, and `footer` describe
   the meaning of sections in the HTML document.

For a small practice change, edit a paragraph in `public/index.html`, save, and refresh
the browser. HTML changes need a refresh; changes to `server.js` need a server restart.

## Test this checkpoint

1. Run `npm install`, then `npm start` and open http://localhost:3000.
2. Confirm the FeedDev heading and paragraphs appear; refresh once.
3. Visit http://localhost:3000/missing: a 404 response is expected.
4. Visit http://localhost:3000/.env: a 404 response is expected.
5. Stop with Ctrl+C, run `npm start` again, and reopen the page.
6. Run `git status --short` and `git log --oneline` to inspect changes and local commits.

## GitHub: create the private repository

The local repository uses branch `main`. The requested GitHub repository is private
and named `FeedDev`. The GitHub connection can sign in, but it does not grant permission
to create a repository, so an empty private repository must first be created on GitHub.
Run `git log --oneline` in the local working folder to see the setup commits.

If publishing from your own computer, create an empty **private** repository named
`FeedDev` on GitHub. Do not initialize it with a README, license, or `.gitignore`.
Replace `YOUR-USERNAME` below with your real GitHub username, then run from the local
working folder (this folder already has Git history; do not initialize it again):

```text
git remote add origin https://github.com/YOUR-USERNAME/FeedDev.git
git push -u origin main
```

Complete GitHub's normal sign-in when prompted; never paste a token into chat or a
source file. A private submission needs instructor/TA collaborator access before
submission. Do not create the `final` tag at this milestone.

After it has been pushed, use `git clone` to get it on another computer and preserve
the commit history. GitHub's Download ZIP option contains source files without history.

## Security and limitations

Only `GET /` serves a file. The project folder is not exposed as a public directory.
`.env`, local JSON data, and `node_modules` are ignored by Git; no API keys are needed.
The server listens on this computer's loopback interface (`127.0.0.1`) for local testing.

This phase has no accounts, feedback storage, authentication, AI calls, or deployment.
Next checkpoint: Phase B, a basic public UI and a visible DOM interaction, after review.
