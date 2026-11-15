# FeedDev

A small SOEN 287 customer feedback application for developers and small software teams.

Team member(s): add your name(s) before submission.

## Current checkpoint: Phase C

Working now:

- Public Home, Submit Feedback, Register, and Login pages with shared navigation.
- Responsive plain CSS, labelled forms, and a live feedback character counter.
- Developer registration with server validation and bcrypt password hashing.
- Login, logout, and a dashboard protected by a server-side session.
- Account persistence in a local JSON file.

The feedback form still checks input only; it does not send or save tickets. The
protected ticket endpoint returns `{ "tickets": [] }` as an explicit placeholder.
Connected feedback and an owner inbox come in Phase D. AI triage is an optional
bonus after the required parts work. Phase C alone is not the completed milestone.

The [course and documentation verification](VERIFICATION.md) maps the implemented
code to lecture pages and primary references, records the executed checks and audit
fixes, and explains the current limits before Phase D.

## Stack

- Node.js 22 or newer (tested with Node.js 24).
- Express for HTTP routes and serving public files.
- express-session for login sessions; bcryptjs for password hashing and comparison.
- dotenv for local environment settings.
- Plain HTML, one CSS stylesheet, browser JavaScript, and Node's built-in file tools.

`package-lock.json` records dependency versions. There is no database or frontend
build step.

## Update an existing Windows copy

In the PowerShell window running the server, press Ctrl+C first. From inside your
existing `SOEN-287-project` folder, run each command separately and continue only
when it succeeds:

```powershell
git pull --ff-only
npm.cmd install
npm.cmd run setup
npm.cmd start
```

This phase adds express-session and bcryptjs, so the install step is needed. If
Git reports local changes or a conflict, keep those changes and resolve them
before continuing; do not overwrite your own work.

Open http://localhost:3000 and refresh after the server starts. Keep the terminal
open while testing; press Ctrl+C to stop the server.

`npm.cmd` is the Windows launcher for npm. It works with PowerShell's existing
script policy, which may block `npm.ps1`.

## Set up a fresh copy

Install Node.js LTS from https://nodejs.org and Git if they are unavailable.
In Windows PowerShell, run these separately:

```powershell
git clone https://github.com/nadirtaleb2/SOEN-287-project.git
cd SOEN-287-project
node --version
npm.cmd --version
npm.cmd install
npm.cmd run setup
npm.cmd start
```

Sign in to a GitHub account with repository access when prompted. Never paste a
token into chat or a source file. The GitHub connection used in this cloud workspace
does not sign Git in on your Windows computer; local Git needs its own sign-in.

On macOS/Linux, use `npm` instead of `npm.cmd` for the same commands.

### Local settings

`npm.cmd run setup` creates an ignored local `.env` with a default port and a securely
generated `SESSION_SECRET`. You do not need to create or paste a secret yourself.
Running setup again preserves a valid existing secret and other local settings.
`.env.example` documents the setting names; its blank secret is not a working key.

The server refuses to start without a session secret of at least 32 characters and
explains that setup must run. Keep `.env` local; it is not committed to Git.

To change the port, edit `.env`, for example to `PORT=3001`, restart the server,
and visit http://localhost:3001. An occupied port causes `EADDRINUSE`; stop the
other server or choose another port. Use the same hostname while testing a login:
`localhost` and `127.0.0.1` have separate browser cookies.

## Files and request flow

- `server.js`: public files, validated account routes, sessions, and dashboard protection.
- `users.js`: reads and safely writes the local account JSON file.
- `setup.js`: creates or updates ignored local settings using Node's random generator.
- `public/index.html`, `feedback.html`, `register.html`, `login.html`: public pages.
- `public/app.js`: the feedback preview, character counter, and input checks.
- `public/auth.js`: registration/login requests and their result messages.
- `public/dashboard.js`: loading the account profile and handling logout.
- `public/style.css`: shared layout, forms, and keyboard focus styles.
- `views/dashboard.html`: private page sent only after a login check.
- `data/users.json`: local account records, created when needed and ignored by Git.
- `.env.example` and `.gitignore`: documented settings and local-file exclusions.
- `package.json` and `package-lock.json`: commands and dependency versions.

The browser requests public pages with GET. Express serves only the `public`
directory automatically; it does not expose `.env`, account files, or `views`.
Registration and login use browser `fetch()` to send POST requests to Express.
`async`/`await` lets a function wait for the server result before showing a message
or opening the dashboard. This browser JavaScript is separate from Node's server
JavaScript. Feedback remains a browser-only preview.

| Route | Phase C behavior |
| --- | --- |
| `POST /api/register` | Validate and save an account; then the user can log in. |
| `POST /api/login` | Check credentials and start a session. |
| `POST /api/logout` | Destroy the session and clear its cookie. |
| `GET /api/me` | Return the signed-in account's ID/email only; login required. |
| `GET /dashboard` | Send the private page, or redirect to Login. |
| `GET /api/tickets` | Require login and return `{ "tickets": [] }` until Phase D. |

## Four things to explain

1. **Password hashing:** registration hashes the password with bcrypt; login compares
   the supplied password with that hash. Email is trimmed and lowercased before
   checking duplicates. Passwords are not trimmed. Server checks include at least
   8 characters and at most 72 UTF-8 bytes, because bcrypt has a byte limit.
2. **JSON persistence:** the server reads account records from `data/users.json`.
   A missing file can start empty; malformed existing data produces a readable error
   and is preserved. Saving writes a temporary file first, then renames it, reducing
   the chance of leaving a partially written account file.
3. **Sessions and protection:** successful login regenerates the session and stores
   the account ID on the server. `requireLogin()` checks that server-managed login
   state before private routes run. A browser-supplied account ID does not prove login.
4. **Logout and safe rendering:** logout destroys the session and clears the cookie.
   Browser handlers use `textContent` for messages instead of inserting untrusted
   HTML. Login errors are shown on the page; a wrong password does not crash the app.

There are three different security values:

- **Password hash:** stored in the account JSON file; used to verify that account's password.
- **Session secret:** kept in `.env`; used by the server to sign session cookies.
- **Session ID cookie:** held by the browser; identifies its server-side session.
  It does not contain the password, password hash, or session secret.

HTML validation helps users correct input; the server repeats validation because
browser checks can be bypassed. The session cookie uses `HttpOnly` and `SameSite=Lax`.
POST requests also require a permitted local Origin. API responses and the signed-in
dashboard are marked `no-store`. The local HTTP demo does not use a production HTTPS cookie.

## Test this checkpoint

Use fictional details, for example `developer@example.com` and a test-only password.

1. Open `/dashboard` before login: it should redirect to Login. Opening `/api/tickets`
   directly should return a 401 response.
2. Register a fictional account. Registration should confirm success without signing
   you in. Try the same email again, including different letter case: it should fail
   with a readable duplicate-account message.
3. Try an invalid email or short password. Try logging in with a wrong password:
   the page should explain the failure without opening the dashboard.
4. Log in with the correct details. The dashboard should show your account and explain
   that tickets are not connected yet. `/api/tickets` should return the empty placeholder.
5. Log out. Enter `/dashboard` again and confirm the redirect; `/api/tickets` must again
   return 401. Merely knowing those URLs must not bypass login.
6. Log in, stop the server, then restart it. Log in again using the same account: account
   records persist, but the in-memory login session does not survive a server restart.
   Inspect `data/users.json` locally to confirm it contains a hash, not the password.
7. On Submit Feedback, type a message and check the changing counter. A valid preview
   must still say nothing was sent or saved; whitespace-only feedback is rejected.
8. Check phone width and visible keyboard focus. Visit `/.env`, `/server.js`,
   `/data/users.json`, and `/views/dashboard.html`: expect 404 responses.

## GitHub and limitations

Repository: https://github.com/nadirtaleb2/SOEN-287-project

The application is named FeedDev; the course repository is `SOEN-287-project` and
its working branch is `main`. Use small commits and inspect them with
`git log --oneline`. Cloning preserves history; GitHub's Download ZIP does not.
A private submission needs instructor/TA collaborator access before submission.
Do not create the `final` tag at this milestone.

The server listens on loopback for a local demonstration. express-session's default
MemoryStore is development-only, so restarting the server signs everyone out. This
checkpoint has no login rate limiting or production deployment, and no ticket saving
or AI calls. Next: Phase D, connected feedback and the owner inbox, after your review
and go-ahead.
