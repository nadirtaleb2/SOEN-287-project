# FeedDev

A small SOEN 287 customer feedback application for developers and small software teams.

Team member(s): add your name(s) before submission.

## Current checkpoint: Phase B

Working now:

- Home, Submit Feedback, Register, and Login pages with shared navigation.
- A plain CSS stylesheet with a layout that fits desktop and phone widths.
- Labelled forms with required fields, email checks, and length limits.
- A live feedback character counter and a check against whitespace-only messages.
- A visible form-check result without reloading the page.

The forms are previews. They check input in the browser, but do not send/save feedback,
create accounts, or sign anyone in. Registration/login/logout and a protected dashboard
come in Phase C; connected feedback and JSON storage come in Phase D. AI triage is an
optional bonus after those parts work. Phase B alone is not the completed milestone.

## Stack

- Node.js 22 or newer (tested with Node.js 24).
- Express: receives HTTP requests and sends responses.
- dotenv: reads optional settings from a local `.env` file into `process.env`.
- Plain semantic HTML, one CSS stylesheet, and ordinary browser JavaScript.

Express and dotenv are the two direct dependencies. Their supporting packages are
installed automatically. `package-lock.json` records the resolved versions for Git.

## Run locally

Install Node.js LTS from https://nodejs.org if `node --version` is unavailable.
Open a terminal in the project folder, where `package.json` is located. Run each
command separately and continue only when it succeeds.

Windows PowerShell:

```powershell
node --version
npm.cmd --version
npm.cmd install
npm.cmd start
```

Open http://localhost:3000 in your browser. You should see the FeedDev heading and
links to Submit Feedback, Register, and Login. Keep the terminal open while testing.
Press Ctrl+C in that terminal to stop the server.

`npm.cmd` is the Windows launcher for npm. It works with PowerShell's existing script
policy, which may block `npm.ps1`. npm installs the packages; `npm start` runs `server.js`.

On macOS/Linux use `npm --version`, `npm install`, and `npm start` instead.

### Update an existing Windows copy

In the PowerShell window running the server, press Ctrl+C first. From inside your
existing `SOEN-287-project` folder, run these separately:

```powershell
git pull --ff-only
npm.cmd start
```

This phase adds no dependencies. Refresh the browser after the server starts. If
Git reports local changes or a conflict, keep those changes and resolve them before
continuing; do not overwrite your own work.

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

Edit `.env` to contain, for example, `PORT=3001`, then restart with `npm.cmd start`
on Windows (or `npm start` on macOS/Linux) and
visit http://localhost:3001. A port already in use causes an `EADDRINUSE` error;
stop the other server or choose another port.

## Files and request flow

- `package.json`: project information, dependencies, and the `start` command.
- `package-lock.json`: dependency versions; commit this file.
- `server.js`: creates the Express app and serves files inside `public`.
- `public/index.html`: the home page.
- `public/feedback.html`: category/message fields and the character counter.
- `public/register.html` and `public/login.html`: developer account form previews.
- `public/style.css`: shared colors, spacing, form styles, focus styles, and layout.
- `public/app.js`: the character counter, custom validation, and form-check message.
- `.env.example`: a safe, optional port example to copy locally.
- `.gitignore`: excludes dependencies, local settings, and future JSON account/ticket data.

The browser requests `GET /`. Express's `express.static(...)` middleware sends
`public/index.html`. The browser also requests `/style.css` and `/app.js`. Other
navigation links request their matching HTML files inside `public`.

Node runs `server.js` on the server. The browser runs `public/app.js` after reading
the HTML because the script has the `defer` attribute. These are two separate places
where JavaScript runs. Checking a valid preview form stays in the browser and sends
no POST request.

## Four things to explain

1. `app.use(express.static(...))` serves the public pages, CSS, and JavaScript. The
   path points to `public`, so it does not make the whole project downloadable.
2. `updateMessageCount()` reads the textarea's value and updates the counter with
   `textContent`. Its `input` event listener runs whenever the user edits the field.
3. HTML `required`, `type="email"`, `minlength`, and `maxlength` ask the browser to
   check input. `setCustomValidity(...)` adds a check for messages whose trimmed text
   is too short; an empty string clears a custom error. These are usability checks;
   server validation will still be required when real submissions are added.
4. The form's `submit` listener calls `event.preventDefault()` to keep the preview
   from sending data. It reveals a message using `textContent` and `hidden = false`.
   Submit buttons are enabled only after that listener is installed.

For a small practice change, edit the textarea's `maxlength` in `feedback.html` and
refresh. The counter reads that HTML property, so its displayed limit changes too.
HTML/CSS/browser JavaScript changes need a refresh; server changes need a restart.

## Test this checkpoint

1. Start the server with the commands above and open http://localhost:3000.
2. Use all four navigation links. Each page should load and mark its current link.
3. On Submit Feedback, type `The checkout page freezes on my phone.` and watch the
   counter update. Select Bug and click Check feedback: the result must say nothing
   was sent or saved. Editing a field hides that old result.
4. Try blank feedback, fewer than 10 characters, or 10 spaces: the browser should
   reject each. The textarea allows up to 2,000 characters.
5. Try an invalid email or short password on Register/Login, then check fictional
   valid details. There is no account creation, login, or page redirect yet.
6. Narrow the browser window to phone width. Navigation should wrap and fields
   should stay inside the page. Use Tab to check visible keyboard focus.
7. Visit `/missing`, `/.env`, `/server.js`, and `/package.json`: expect 404 responses.
8. Stop and restart the server, then reload. Inspect history with `git log --oneline`.

## GitHub repository

Repository: https://github.com/nadirtaleb2/SOEN-287-project

The application is named FeedDev; the course repository is named `SOEN-287-project`.
The working branch is `main`. Get a new Windows copy on another computer with:

```powershell
git clone https://github.com/nadirtaleb2/SOEN-287-project.git
cd SOEN-287-project
npm.cmd install
npm.cmd start
```

Sign in to a GitHub account with access when cloning a private repository. Never
paste a token into chat or a source file. Run `git log --oneline` to see the setup
commits; cloning preserves their history, while GitHub's Download ZIP does not.
The GitHub connection used in this cloud workspace does not sign Git in on your
Windows computer; local Git needs its own sign-in.

Commit small, understandable changes as each phase is completed. A private submission
needs instructor/TA collaborator access before submission. Do not create the `final`
tag at this milestone.

## Security and limitations

Only files inside `public` are served. The project folder is not exposed as a public
directory. `.env`, local JSON data, and `node_modules` are ignored by Git; no API keys
are needed. Feedback is never inserted into HTML using `innerHTML`.
The server listens on this computer's loopback interface (`127.0.0.1`) for local testing.

The preview forms have no POST endpoints. JavaScript prevents submission; without
JavaScript their check buttons remain disabled and a message explains the limitation.
Use fictional data when testing. Native browser validation does not secure a backend;
server validation, password hashing, and session checks belong to the next phases.

This phase has no accounts, feedback storage, authentication, AI calls, or deployment.
Next checkpoint: Phase C, developer registration/login/logout, after review.
