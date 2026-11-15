# FeedDev

A small SOEN 287 customer feedback application for developers and small software teams.

Team member(s): add your name(s) before submission.

## Current checkpoint: Phase D

Working now:

- Public HTML pages, responsive plain CSS, labelled forms, and a feedback character counter.
- Registration with server validation and bcrypt password hashing; login and logout.
- A protected developer dashboard with a public feedback link and a real ticket inbox.
- Anonymous feedback submission to the owner identified by that public link.
- Accounts and tickets saved in separate local JSON files; each owner sees only their tickets.

AI triage has not been connected. Tickets display **Not analyzed**, not a generated
summary. Ticket editing, deletion, replies, and status changes are later work.
The [verification record](VERIFICATION.md) preserves the Phases A–C audit and adds a
separate Phase D section; its test results identify what has actually been checked.

## Stack

- Node.js 22 or newer (tested with Node.js 24).
- Express for HTTP routes and serving public files.
- express-session for login sessions; bcryptjs for password hashing and comparison.
- dotenv for local environment settings.
- Plain HTML, one CSS stylesheet, browser JavaScript, and Node's built-in file tools.

`package-lock.json` records dependency versions. There is no database or frontend
build step, and Phase D adds no packages.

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

Install is included in case your copy has not received Phase C's session/password
packages. Existing accounts and local settings are reused; do not delete or reset
`data/users.json` or `.env`. Setup preserves a valid existing session secret. If Git
reports local changes or a conflict, keep those changes and resolve them before
continuing; do not overwrite your own work.

Open http://localhost:3000 and refresh after the server starts. Keep the terminal
open while testing; press Ctrl+C to stop the server. `npm.cmd` is the Windows launcher
for npm and works with PowerShell's existing script policy, which may block `npm.ps1`.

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
token into chat or a source file. The cloud workspace's GitHub connection does not
sign Git in on your Windows computer; local Git needs its own sign-in.
On macOS/Linux, use `npm` instead of `npm.cmd` for the same commands.

### Local settings

Setup creates an ignored local `.env` with a default port and a securely generated
`SESSION_SECRET`. You do not need to create or paste a secret yourself. Running setup
again preserves a valid existing secret and other local settings. `.env.example`
documents the names; its blank secret is not a working key. The server refuses to
start without a session secret of at least 32 characters and explains that setup
must run. Keep `.env` local; it is not committed to Git.

To change the port, edit `.env`, for example to `PORT=3001`, restart, and visit
http://localhost:3001. An occupied port causes `EADDRINUSE`; stop the other server
or choose another port. Use the same hostname while testing a login: `localhost`
and `127.0.0.1` have separate cookies.

Everything currently runs on your computer. A `localhost` feedback link works in
another browser or private window on that same computer; it is not an internet
address that customers on other computers can visit. Hosting is later work.

## Use the feedback workflow

1. Register a developer account, then log in. Existing Phase C accounts still work.
2. On the dashboard, copy the displayed feedback URL or open its form link.
3. Open that URL in a private/incognito window to act as a customer without logging in.
4. Choose a category and write feedback. Submit it and wait for the saved confirmation.
5. Return to the owner's dashboard and refresh the inbox to see the original message.

The link looks like `/feedback.html?owner=<account-id>`. The existing account ID is
used directly, so no slug or account migration is needed. This public ID selects
where a customer submits feedback; it is not permission to read the owner's inbox.
The generic `/feedback.html` page explains that a developer's link is needed.
An unknown owner produces a readable error instead of accepting an unassigned ticket.

## Files and routes

- `server.js`: validates requests, resolves public owners, and protects and filters private data.
- `users.js`: reads and safely writes accounts; existing account records are unchanged.
- `tickets.js`: reads and safely writes local tickets.
- `setup.js`: prepares private local settings.
- `public/app.js`: checks the feedback link, updates the counter, and submits feedback.
- `public/auth.js`: registration/login requests and their result messages.
- `public/dashboard.js`: profile, public link, ticket cards, refresh, and logout.
- `public/*.html` and `style.css`: public pages and shared styles.
- `views/dashboard.html`: private page sent only after a login check.
- `data/users.json` and `data/tickets.json`: local records, created as needed and ignored by Git.
- `.env.example`, `.gitignore`, `package.json`, `package-lock.json`: settings, exclusions, commands, dependencies.

Express automatically serves only `public`, not the project directory or private
JSON files. Browser `fetch()` sends HTTP requests; `async`/`await` waits for responses
before displaying results. Browser JavaScript and Node server JavaScript run separately.

| Route | Behavior |
| --- | --- |
| `POST /api/register` | Validate and save an account; the user then logs in. |
| `POST /api/login` | Check credentials and start a session. |
| `POST /api/logout` | Destroy the session and clear its cookie. |
| `GET /api/me` | Return only the signed-in account's ID/email. |
| `GET /dashboard` | Send the private page, or redirect to Login. |
| `GET /api/feedback/:ownerId` | Public availability check: `{ "available": true }`, or 404; no account details. |
| `POST /api/feedback/:ownerId` | Validate and save an anonymous ticket for that existing owner; return 201 on success. |
| `GET /api/tickets` | Require login and return only the current owner's saved tickets. |

## Stored ticket example

`users.json` remains an array of account records with `id`, normalized `email`, and
`passwordHash`. `tickets.json` is an array of tickets like this fictional illustration;
it is not a file to copy over your existing data:

```json
{
  "id": "22222222-2222-4222-8222-222222222222",
  "ownerId": "11111111-1111-4111-8111-111111111111",
  "message": "The checkout page freezes on my phone.",
  "category": "Bug",
  "status": "New",
  "createdAt": "2026-11-15T15:00:00.000Z",
  "ai": {
    "state": "not_analyzed",
    "summary": null,
    "suggestedPriority": null,
    "missingInfo": [],
    "nextStep": null
  }
}
```

IDs and timestamps come from the server. Feedback categories are exactly `Bug`,
`Feature request`, `Usability`, or `Other`. The server requires a string message
with at most 2,000 characters before trimming and at least 10 after trimming.
It preserves the original message, including line breaks. Status starts as `New`;
`not_analyzed` honestly records that no AI call occurred.

## Four things to explain for Phase D

1. **Public owner lookup:** the feedback URL supplies an account ID. The server looks
   up that existing owner before accepting the ticket. It ignores an owner ID supplied
   in the request body or the submitting browser's session.
2. **Private owner filtering:** `requireLogin()` finds the logged-in account using the
   server session. The ticket route filters `ticket.ownerId === req.user.id`; query
   parameters cannot choose another owner's private inbox.
3. **Saving a ticket:** `saveTicket()` adds the server-created record to JSON storage.
   File helpers write a temporary file and rename it after writing; malformed existing
   data is preserved and produces a safe error instead of being replaced with `[]`.
4. **Safe DOM rendering:** ticket cards use `createElement()` and `textContent` for
   customer messages and other fields. HTML-looking text stays text; CSS preserves
   line breaks. Browser validation helps usability, while server validation protects
   the saved records even when browser checks are bypassed.

The login foundation remains: bcrypt hashes/compares passwords without trimming them;
server checks require at least 8 characters and at most 72 UTF-8 bytes. A **password
hash** belongs to an account and is stored in local JSON. The **session secret** stays
in `.env` and signs cookies. The browser's **session ID cookie** identifies server-side
login state; it contains neither the password nor the secret. Login regenerates that
session; logout destroys it. Private requests always repeat the server login check.

## Test this checkpoint

Use fictional accounts and messages throughout.

1. After updating, log in with an existing Phase C account. Copy its public feedback
   link; no account reset should be needed.
2. Open the link in a private/incognito window, without logging in. Submit `Bug` with
   `The checkout page freezes on my phone.` Confirm the saved message before submitting
   anything else. Empty/short/whitespace-only messages must be rejected.
3. Return to the owner's dashboard and refresh the inbox. Confirm the message, category,
   `New` status, date, and `Not analyzed` label appear.
4. Restart the server. Log in again and confirm the ticket remains: JSON records persist,
   but in-memory login sessions do not survive a restart.
5. Register/log in as account B. Its inbox must not show A's ticket. Submit a different
   ticket through B's public link; each account must see only its own messages. Opening
   `/api/tickets?ownerId=another-id` must still use the currently signed-in account.
6. Submit `<img src=x onerror=alert(1)>` as fictional feedback. It must appear literally
   in the inbox without an alert or an inserted image.
7. Open `/feedback.html` without an owner and try an unknown owner link: both should
   explain the problem without saving a ticket. Log out and try `/dashboard` and
   `/api/tickets`: expect a login redirect and 401 respectively.
8. Check phone width, visible keyboard focus, and multiple-line messages. Direct requests
   to `/.env`, `/data/users.json`, `/data/tickets.json`, and `/views/dashboard.html` must
   return 404. Existing wrong-password, duplicate-account, and invalid-input checks
   should still show readable errors.

## GitHub and limitations

Repository: https://github.com/nadirtaleb2/SOEN-287-project

The application is FeedDev; the working branch is `main`. Use small commits and
inspect them with `git log --oneline`. Cloning preserves history; GitHub's Download
ZIP does not. A private submission needs instructor/TA collaborator access before
submission. Do not create the `final` tag at this milestone.

This is a local, single-process JSON demonstration. Temporary-file renaming reduces
partial writes; it is not a production database. express-session's default MemoryStore
is development-only and is lost on restart. Public hosting needs HTTPS, suitable
persistent/session storage, and abuse protection; this version has no rate limiting.
It has no real AI, ticket editing/deletion/status updates, or replies yet. Recommend
Phase F's required milestone review and code walkthrough after testing Phase D;
optional Phase E AI can follow if requested. No next phase starts without your go-ahead.
