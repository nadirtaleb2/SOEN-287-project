# FeedDev: course and documentation verification

Reviewed on November 15, 2026. Scope: implemented Phases A–C, running locally.
Baseline: `fe5bf72`. Corrected application code: `15522a9`.

The review compared the actual code with the supplied course documents and primary
library/web documentation, then ran browser and API checks. It found and corrected
four edge cases described below. This records evidence for the current checkpoint;
it does not establish completion of the final project or readiness for public hosting.

## Course material checked

Page numbers refer to pages in the uploaded PDFs. Course PDFs are not copied into
this repository.

| Topic | Supplied reference | Connection to FeedDev |
| --- | --- | --- |
| HTTP requests and responses | `1.4-Fundamentals.pdf`, pp. 4–9; `2_2-HTML.pdf`, p. 23 | GET loads pages/profile information; POST changes account/session state. Responses use HTML or JSON and HTTP status codes. POST itself does not encrypt a password. |
| Forms and accessible labels | `2_2-HTML.pdf`, pp. 18–20, 24, 27, 29–30 | Ordinary forms, labels with matching input IDs, select, textarea, email and password inputs. |
| Semantic HTML | `2_3-HTML.pdf`, pp. 6, 10, 12 | Document metadata, header, navigation, main content, sections, footer. |
| Plain and responsive CSS | `3_1-CSS.pdf`, pp. 13, 17–22; `3_3-CSS.pdf`, pp. 3–5; `3_4-RWD.pdf`, pp. 4–5, 9–10 | One external stylesheet, selectors, spacing, Flexbox wrapping, viewport metadata, media query. |
| DOM access and safe text | `5_1-DOM-and-element-access.pdf`, pp. 10, 12, 14, 17; `4_6-JavaScript-Pattern.pdf`, p. 20 | DOM lookup and `textContent` for the counter, server messages, and account email. |
| Events and script timing | `5_2-events.pdf`, pp. 7, 12, 15–16 | `addEventListener`, input/submit events, `preventDefault()`, deferred scripts. |
| Validation | `5_3-client-side-validation.pdf`, pp. 5, 7–9, 15; `4_6-JavaScript-Pattern.pdf`, pp. 17, 21–23 | Native constraints, custom validity, explicit types/lengths, and repeating account checks on the server. |
| Files and exceptions: conceptual comparison | `8_2-Python-data-structures.pdf`, pp. 9, 11–13, 15 | File persistence, modules, and handling failures. These examples are Python; Node filesystem APIs need their own explanation. |
| Routes and JSON: conceptual comparison | `9_1-Flask-basics.pdf`, pp. 7, 10, 13–14; `9_2-Flask-templates-forms.pdf`, pp. 3, 7–9 | Request/response and server validation concepts. FeedDev uses Express and JSON requests, rather than Flask/Jinja templates. |

The original simple email regex came directly from `4_6-JavaScript-Pattern.pdf`, p. 17.
Its application-specific limits became clearer when checked against browser email
validation; the correction is recorded below.

No Chapter 6–7 Node/Express or authentication lecture decks were supplied. Middleware,
CommonJS imports, bcrypt, sessions, cookie flags, Origin checks, environment secrets,
and Node filesystem operations therefore rely on the documentation below and require
explanation. `fetch()` and `await res.json()` are briefly mentioned in the Flask notes
(`9_1`, pp. 3 and 13); that is not a complete Express/authentication lesson.

`CourseProject2026.pdf`, pp. 1–2, requires hashed passwords, authentication, protected
routes, per-user authorization, server validation, JSON/file persistence, and source
without secrets. Its p. 3 milestone specifies a working frontend and authentication
skeleton. `FeedDev_proposal.pdf`, p. 4, selects vanilla HTML/CSS/JavaScript, Node/Express,
sessions, password hashing, and JSON files; the implemented stack matches that choice.
The separate `SOEN287_Project_Scope.pdf` mentioned in the handoff was not supplied
and was not independently checked.

## Official documentation checked

| Area and implementation | Verified rule and source |
| --- | --- |
| Passwords: `server.js` | `bcrypt.hash`/`compare` are used asynchronously. A cost of 12 is configured, and `Buffer.byteLength(password, "utf8")` rejects passwords above bcrypt's 72-byte limit before hashing/comparing. Passwords are not trimmed. [bcryptjs security/API documentation](https://github.com/dcodeIO/bcrypt.js#security-considerations), [Node Buffer byte length](https://nodejs.org/docs/latest-v24.x/api/buffer.html#static-method-bufferbytelengthstring-encoding). |
| Sessions: `server.js` | The cookie identifies server-side session data. Login regenerates the session ID and saves the session before returning success. Logout destroys the session and clears the cookie. Cookie path/options match; expiry options are omitted when clearing. [express-session API](https://expressjs.com/en/resources/middleware/session/), [Express response API](https://expressjs.com/en/5x/api/response/). |
| Route protection: `requireLogin()` | Private routes check the server session on every request. `/api/me` returns only that session's ID/email. A supplied query ID cannot select another account. Dashboard HTML lives outside the public static directory. [Express static files](https://expressjs.com/en/starter/static-files/), [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html). |
| Cross-origin state changes | Non-GET/HEAD API requests must have an Origin matching a configured localhost/loopback origin. This is a browser CSRF defense; it does not establish identity or replace `requireLogin()`. [OWASP Origin verification](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#using-standard-headers-to-verify-origin). |
| Body validation and errors | The server checks field types before string operations, email syntax, password limits, and duplicate normalized emails. Parser bodies have a 10 KB limit. Client/parser errors keep appropriate 4xx statuses with fixed messages; unexpected errors use a generic 500 response. Express 5 forwards rejected async route promises to the error handler. [Body-parser errors](https://expressjs.com/en/resources/middleware/body-parser/#errors), [Express error handling](https://expressjs.com/en/guide/error-handling/). |
| Browser validation | HTML constraints and custom validity improve usability. `setCustomValidity("")` clears old errors, and `reportValidity()` reports current ones. The server independently validates real account requests. Email syntax follows the documented HTML ASCII rules, with a 254-character application limit; it does not verify mailbox ownership or delivery. [MDN constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation), [MDN email validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/email#validation). |
| Requests and text rendering | Browser requests check `response.ok`, catch network/JSON failures, and re-enable controls. Dynamic content uses `textContent`, not HTML parsing. [MDN Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), [MDN textContent](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent#differences_from_innerhtml). |
| Configuration and files | Setup generates 32 cryptographically random bytes, encoded as 64 hex characters. It preserves a valid existing key. Invalid configuration recovery respects dotenv parsing/multiline values. Account writes use a temporary file and rename; malformed existing data is preserved. [Node crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptorandombytessize-callback), [dotenv parsing](https://github.com/motdotla/dotenv#multiline-values), [Node filesystem API](https://nodejs.org/docs/latest-v24.x/api/fs.html). |

## Issues found and corrected

| Finding at the baseline | Correction and regression check |
| --- | --- |
| The introductory email regex accepted addresses the browser rejected, such as `a<b@example.com` and `a@b..com`, while rejecting native-valid `developer@localhost`. | `isValidEmail()` checks the local part and each domain label using the same ASCII rules as the documented HTML algorithm. Ten edge cases were compared with actual browser validation; sixteen targeted cases and 50,000 deterministic ASCII samples were also compared against MDN's pattern. |
| Unsupported charset/encoding and excessive URLencoded parameter counts returned 500. | The error handler preserves documented 415/413 statuses without echoing raw error messages or request bodies. Real HTTP checks passed for both unsupported-format cases and 1,001 small parameters. |
| Setup replaced only the first secret assignment. Duplicates could keep an invalid effective secret, and replacing a multiline value could change other settings. | When recovery is needed, setup appends a final generated assignment and verifies its parsed value before writing. Duplicate, exported, and multiline settings were tested; other parsed settings and valid existing keys were preserved. Second runs made no changes. |
| A long valid account email caused a 375-pixel dashboard to expand to 1,271 pixels. | `overflow-wrap: anywhere` was added for the displayed account email. All pages, including that dashboard, fit 320, 375, and 1,280-pixel viewports. [MDN overflow-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap). |

## Executed checks

Tests used fictional accounts in isolated copies of the application. Existing account
files and local configuration in the working project were not used or reset.
Environment: Node.js 24.22.1, Express 5.3.0, express-session 1.19.0, bcryptjs 3.0.3,
dotenv 18.0.10. Browser/API automation used Chromium and Playwright in the workspace;
these are verification tools, not dependencies needed to run FeedDev.

| Check | Result |
| --- | --- |
| Register, remain signed out, log in, display own email, log out | Passed in the browser and through the API. |
| Wrong password and unknown account | Both returned the same generic 401 message. This does not claim equal response timing. |
| Guest dashboard/API access | Dashboard redirected to Login; protected APIs returned 401. |
| Forged/old session IDs and an injected account query ID | Rejected or ignored; the current session determined identity. |
| Password persistence | JSON contained IDs, normalized emails, and bcrypt hashes, with no plaintext password. |
| Duplicate/concurrent registration | Duplicate normalized emails returned 409; simultaneous duplicate requests created one account, and distinct accounts were retained. |
| Restart | Accounts persisted; in-memory sessions were lost when the process stopped; saved credentials could log in again. |
| Missing or malformed account data | A missing file initialized safely; malformed JSON/record structure produced a safe error without replacement, and recovery worked after restoration. |
| Invalid field types, missing fields, invalid JSON, byte/size limits | Rejected with appropriate client errors; server remained usable. |
| Missing/null/foreign Origin, including logout | Rejected with 403; a blocked logout did not change the valid session. |
| Cookie flags and response data | HttpOnly and SameSite=Lax present; no hash or secret returned by profile/login responses; protected/API responses marked no-store. |
| Private source/config/data paths | `.env`, source files, account JSON, Git metadata, and direct `views` paths returned 404. |
| Network failure and invalid response handling | Readable UI errors and retry behavior worked; no JavaScript errors in the normal flow. |
| Feedback preview and JavaScript-disabled forms | Counter/validation remained usable with JavaScript; previews did not save tickets; disabled-JavaScript account buttons stayed disabled with an explanation. |
| Dependency advisory check | `npm audit --omit=dev` reported zero known advisories at review time; this is not proof of absence of all vulnerabilities. |

Independent read-only source checks also covered simulated temporary-write/rename
failures and verified that the original account file was preserved. Filesystem writes
remain synchronous and intended for one Node process; temporary-file renaming reduces
partial writes without promising power-loss durability or multi-process transactions.

## Current boundaries

- Accounts and private-route checks are implemented. `/api/tickets` still returns an
  empty array. Ticket-level owner isolation, feedback server validation, and safe ticket
  rendering must be implemented and tested in Phase D; they have not been certified here.
- `MemoryStore`, loopback-only HTTP, and `secure: false` are local-development choices.
  Public hosting needs HTTPS/secure cookies, suitable session/persistent storage, and
  abuse protection. There is no login rate limiting, email ownership verification, or
  password-reset flow. [Express production security guidance](https://expressjs.com/en/advanced/best-practice-security/).
- Setup generates a strong random key. A minimum string-length check alone cannot
  establish entropy for an arbitrary manually supplied secret.
- The eight-character password minimum is the current demo policy; this review does
  not claim compliance with every production authentication recommendation.
- Final CRUD/replies, AI, deployment, report/AI-collaboration examples, and oral defense
  remain later work. Team-name placeholder, instructor/TA repository access, and Moodle
  submission still require the student's own completion/checks.

## Review on Windows

Stop the server with Ctrl+C. In the existing project folder, run separately:

```powershell
git pull --ff-only
npm.cmd install
npm.cmd run setup
npm.cmd start
```

Register a fictional account, try an incorrect password, log in correctly, log out,
and try `/dashboard` and `/api/tickets` again. Inspect `data/users.json` locally, then
restart and log in again. The README gives the longer walkthrough.

For the code discussion, distinguish authentication (verifying the password),
authorization (checking access on each private request), validation (checking accepted
input), and safe rendering (`textContent`). Each solves a different problem.

## Phase D addendum: connected feedback and owner inbox

Phase D application revision: `7c2cd4f`. Verification completed November 15, 2026.

This addendum covers the later Phase D implementation. The Phases A–C audit above
remains a historical record, including its then-empty ticket endpoint and preview
form. Those earlier descriptions are not the current Phase D behavior.

Phase D keeps existing account records and uses each account's existing ID in
`/feedback.html?owner=<id>`. No slug migration or new package is required. A public
availability request returns only `{ "available": true }`, or a 404 error; it does
not reveal the owner's email or password hash. Public feedback needs no login.

The server resolves the owner from the URL, validates the message and category, and
creates a ticket with a server-generated ID/date, `New` status, and `not_analyzed`
AI state. Original text is preserved in ignored local `data/tickets.json`. The
private ticket route instead selects the owner from the authenticated server
session and filters stored tickets by that ID. Body/query owner IDs do not grant
permission to read a different account's inbox.

The frontend checks that a public owner exists before enabling submission, gives a
saved confirmation, and prevents repeated pending submissions. The dashboard shows
the owner's public link and stored tickets. DOM text nodes/`textContent` render
customer messages literally, with CSS retaining line breaks. This is practical
submission protection, not a guarantee of exactly-once delivery after network failure.

Relevant course references remain `CourseProject2026.pdf`, pp. 1–2 (public ticket
form, owner inbox, validation, persistence, and the helpdesk XSS/access-control focus);
`4_6-JavaScript-Pattern.pdf`, pp. 20–21 (safe text/type checks); and
`5_3-client-side-validation.pdf`, pp. 8–9, 15 (server revalidation and browser feedback).
The primary references used for this phase are [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html),
[MDN textContent](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent#differences_from_innerhtml),
[MDN constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation),
and the [Node filesystem API](https://nodejs.org/docs/latest-v24.x/api/fs.html).

### Phase D verification status

The following browser/API checks passed using fictional data in isolated application
copies. They record implementation verification, not a claim that the student has
reviewed the code or completed the Windows walkthrough. No new packages were added.

| Check | Result |
| --- | --- |
| Upgrade an existing Phase C account | Passed. Existing-format `users.json` remained byte-for-byte unchanged throughout feedback submission and restart; no ID migration or reset. |
| Open a valid owner link anonymously | Passed. Metadata was exactly `{ "available": true }`; anonymous submission returned 201 without a session cookie. |
| Create a real ticket and refresh the owner's inbox | Passed through the API and browser. IDs/dates, `New` status, and `not_analyzed` came from the server; forged client fields were ignored. Original spaces and line breaks were preserved. |
| Resolve the public destination from the URL | Passed. The URL owner took precedence over a body owner ID and over the submitting browser's logged-in account. |
| Isolate accounts A/B | Passed in separate API and browser contexts. Each saw only its own records, including with a forged owner query. No direct ticket-detail endpoint is exposed. |
| Restart and log in again | Passed. Account and ticket files were byte-for-byte unchanged, public links remained valid, and credentials worked after in-memory sessions were lost. |
| Validate feedback independently of the browser | Passed. Invalid types/categories, empty/short/whitespace-only messages, trimmed-length failures, and raw lengths above 2,000 UTF-16 code units returned 400. Bodies above the 10 KB parser limit returned 413. |
| Handle missing, unknown, or unavailable public links | Passed. Generic/unknown/offline owner guidance appeared; an unknown owner returned 404 without creating a ticket file. Foreign Origin returned 403. |
| Render customer text safely | Passed. Literal `<img...>` and `<script...>` text produced no inserted elements or dialogs. Newlines were retained. |
| Prevent ordinary repeated pending submissions | Passed. Repeated submission while waiting created exactly one ticket; success reset the fields. Four separate concurrent valid submissions were all retained. |
| Recover from browser submission/inbox failures | Passed. POST 500/offline failures retained input and showed no false success; inbox 500/retry kept logout and refresh usable. |
| Preserve damaged storage and handle an actual write failure | Passed. Malformed JSON/record schemas caused safe GET/POST 500 responses without replacing the original. An API-level write-failure check also preserved the existing file. |
| Simulate partial-write and rename failures | Passed in separate in-memory tests of the exact ticket module. Both preserved the original file and removed temporary data; these were simulations, not actual API rename failures. |
| Check browser validation, labels, and responsive layout | Passed. Counter/native validation, label pairing, and JavaScript-disabled notices worked. Public feedback and the populated inbox fit 320/375/1,280 pixels, including a 2,000-character unbroken message; existing public/account pages also passed their 375/1,280-pixel regression checks. |
| Recheck authentication and private-file exclusions | Passed. Login/logout, protected routes, and Origin regression checks remained valid. Direct JSON/source paths returned 404. |

Local HTTP, single-process JSON storage, development MemoryStore, and the existing
hosting/abuse-protection limits still apply. Ticket editing/deletion, status changes,
replies, and live AI analysis remain later work. Phase D does not establish final-project completion.
After reviewing and testing it, the required Phase F milestone walkthrough is a
useful next checkpoint; Phase E AI remains optional until explicitly requested.

## Phase E addendum: manual Gemini feedback analysis

Scope: extend the existing Phase D application for a local demonstration. The A–D
sections above remain historical evidence; their statements about absent AI describe
those earlier revisions. Phase E adds only owner-initiated Gemini analysis.

### Implementation and primary references

`POST /api/tickets/:id/analyze` checks the existing login session and stored ownership
before making a provider request. An in-memory ticket-ID guard rejects an active
duplicate with 409; successful stored results return with 200 without a new call.
The provider receives only original message/category as untrusted analysis data.
Neither anonymous submission nor dashboard loading/refresh triggers Gemini.

The backend uses native Node `fetch()` with the supported `generateContent` REST API,
one request, a 15-second timeout, and no automatic retry or paid-model fallback.
`GEMINI_API_KEY` is server-only; `GEMINI_MODEL` defaults to the currently stable,
free-tier-capable `gemini-3.5-flash-lite`. The app does not enable billing. Model/quota
availability remains project-specific; an already paid project can charge for calls.

Structured output is checked again on the server: exact fields `summary` and
`nextStep` (nonempty strings up to 500 characters), `suggestedPriority` (exactly Low,
Medium, High, or Critical), and `missingInfo` (zero to five nonempty strings of at
most 250 characters). Saved AI states are `not_analyzed`, `analyzed`, and `ai_failed`.
Failures have null/empty analysis fields and safe error text, never fabricated results.
Suggested priority does not change real ticket status or establish a technical cause.

After waiting for Gemini, the update helper rereads current JSON and replaces only
the authorized ticket's `ai` object. This preserves feedback and other analyses saved
during the wait. Original customer text remains intact, and the existing temporary
write/rename approach is retained. Existing Phase D records remain supported.
The frontend renders customer and AI text using safe DOM methods.

Official Google references checked for this approach:

- [REST quickstart](https://aistudio.google.com/docs/get-started?generate-content=true) and [generateContent API](https://aistudio.google.com/api-reference/generate-content/generate-content).
- [Structured JSON output](https://aistudio.google.com/docs/structured-output?generate-content=true); schema use does not replace server type/length validation.
- [API-key handling](https://aistudio.google.com/docs/api-key); configure a replacement privately on the user's computer, never the key shared in chat.
- [Stable model](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) and [free-tier pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite).
- [Rate limits](https://aistudio.google.com/docs/rate-limits), [project verification](https://aistudio.google.com/docs/verification#verify-project), [billing](https://aistudio.google.com/docs/billing#about-billing), and [API errors](https://aistudio.google.com/docs/api-errors?generate-content=true).
- [Unpaid-service data use](https://aistudio.google.com/docs/terms#data-use-unpaid): prompts/outputs may be used to improve Google products and reviewed by people; use fictional, non-sensitive demonstration data.

The existing course references for server validation, safe text rendering, HTTP,
and ownership remain applicable. Gemini-specific APIs are additional official
provider documentation, not material claimed to appear in the supplied lectures.

### Phase E verification status

`npm test` ran on Node.js 24.22.3: **42 tests passed, 0 failed, 0 skipped**
(about 2.8 seconds), using Node's built-in runner and mocked provider responses.
Browser checks used Chromium against the real app/HTML/API, with three mocked
provider-fetch calls and zero live Gemini calls. Data was fictional and isolated.
The final ordering checks also passed in Chromium and focused frontend probes.
None of these results claims that the student has reviewed the code or completed
their own Windows walkthrough.

| Check | Result |
| --- | --- |
| Existing accounts and public feedback | Passed. Registration/login/logout, password hashes, protected GETs, and anonymous submission worked. New tickets were `not_analyzed`; submission made no AI call. |
| Reject unauthorized analysis before contacting Gemini | Passed. Guest 401, foreign/unknown ticket 404, and foreign Origin 403 all made zero provider calls. |
| Manually analyze the owner's ticket | Passed. Exactly the four validated result fields were stored in its AI data; original fields and the other owner's ticket were preserved. |
| Reuse results and avoid automatic analysis | Passed. Cached success returned 200 without another call; page loading, refresh, and reload did not analyze tickets. |
| Duplicate pending requests and newly submitted feedback | Passed. The active duplicate returned 409, and feedback submitted during the wait was retained. Browser loading/button guards worked. |
| Concurrent different-ticket analysis | Passed. Two requests completed in reverse order and both saved results were retained. |
| Read old/new states after restart | Passed. `not_analyzed`, `analyzed`, and `ai_failed` records stayed readable; login sessions were lost, as expected. |
| Reject malformed/generated output | Passed. Blocked/truncated responses, invalid JSON, wrong/missing/extra keys, types, priorities, and output lengths were rejected safely. |
| Missing key/configuration and prior features | Passed. Missing key returned 503 with zero fetches; normal feedback still worked. Configurable model was checked, and invalid model/path values returned 503 before fetch. |
| Provider credentials, limits, and failures | Passed with mocks. Provider 400/401/402/403/404 mapped to 503; 429 stayed 429; provider 500/network failures became 502; timeout/abort became 504. Errors were sanitized. |
| Failed analysis and intentional retry | Passed. Invalid output returned 502 and persisted failure without altering the message; quota failure returned 429. Retry required another click, with no automatic request. Arbitrary exception `publicMessage` values were ignored in favor of a generic 502. |
| Storage and ownership changes while waiting | Passed. Rename failure returned 500, preserved original bytes, and removed temporary data. Ownership was rechecked before saving; changed ownership returned 404 without reviving a ticket. Corrupt JSON returned 500 unchanged. |
| Browser loading, cache, and error recovery | Passed. The real dashboard showed manual loading and saved/cached results after reload; 429 and invalid-output failures showed readable Retry behavior without changing original feedback. |
| Safe text and prompt boundaries | Passed for application controls. HTML-looking feedback and AI summary/questions remained literal, with no inserted elements or script execution. Input was treated as analysis data; these mocks do not establish live-model prompt-injection immunity. |
| Phone/desktop layout and logout | Passed. Public feedback and dashboard fit 320/375/1,280-pixel viewports; logout restored 401 for protected API access. |
| REST request and secret handling | Passed with mocks. Configured model, structured response schema, minimal message/category data, timeout/error handling, and sanitized responses were checked; no live key was used. |
| Stale inbox refresh versus a newer analysis result | Passed in Chromium and focused frontend probes. Analyze waited for a held inbox GET; Refresh waited during analysis and the active Analyze button stayed disabled. Success remained visible and reloaded from cache. Different-ticket analyses remain permitted in parallel. |

Live Google behavior, account eligibility, actual quota, and the quality of a generated
recommendation remain unverified until a secure, intentional smoke test is performed.
Mock tests can check application controls and prompt construction; they cannot prove
that every model answer will resist every prompt injection or be factually correct.
No public deployment, ticket management, replies, or subsequent phase is included.

## Phase F addendum: owner ticket management

Scope: status updates, confirmed deletion, status/category filters, and a dashboard
Create ticket link to the existing public form. No notes or reply drafts are included.
The A–E sections above remain historical records; their earlier statements about
absent ticket management do not describe the current Phase F extension.

### Course interpretation and implementation

The previously read `CourseProject2026.pdf` p. 1 requires an authenticated dashboard
where a signed-in user manages their own data “(create, read, update, delete).”
The dashboard's Create ticket action reuses its owner-specific public form; it does
not introduce a second form or create endpoint. This is an application-workflow
interpretation of that wording, not a claim the outline explicitly exempts Create
from the dashboard. Status editing is a genuine Update operation; original customer
messages and AI suggestions remain unchanged. Replies remain a separate gap against
the helpdesk description (outline p. 2) and submitted proposal (p. 1).

This phase uses the course mappings established in the earlier audit: forms and
labels, simple CSS/viewport/Flexbox, arrays and functions, DOM text/events, and server
revalidation. It does not claim fresh PDF retrieval or invented Express lecture
coverage. PATCH/DELETE and the existing filesystem helpers are implementation APIs:
[MDN PATCH](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PATCH),
[MDN DELETE](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/DELETE),
[Express request-body validation](https://expressjs.com/en/5x/api/request/#req.body),
[OWASP authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html),
and the [Node filesystem API](https://nodejs.org/docs/latest-v24.x/api/fs.html) provide
relevant method, per-request access, and persistence guidance.

`PATCH /api/tickets/:ticketId` accepts exactly one editable field, `status`, with a
value from `New`, `In Review`, `Planned`, or `Completed`. Both it and
`DELETE /api/tickets/:ticketId` require the existing login/session protection and
verify stored ownership before changing data. PATCH checks ownership before its
editable-body validation. Expected responses are 200 on success; 401 for no login;
403 for a rejected Origin; consistent 404 for missing/foreign records; 400 for an
invalid PATCH body; and a safe 500 for storage failure. Existing parser limits apply.

`updateTicketStatus()` and `deleteTicket()` reread the latest JSON, check the matching
owner/ID, and save through the existing temporary-file/rename helper. The schema and
old AI states remain compatible. Status updates preserve AI results; Gemini's own
fresh-read update preserves a newer status and does not resurrect a deleted ticket.
Filters operate only on the already authorized client array, and never write records
or contact Gemini. All customer/AI text continues to use safe DOM rendering.

### Phase F verification status

`npm test` passed **50 tests, 0 failed, 0 skipped** on Node.js 24.22.3 (about four
seconds): the earlier 42 tests plus eight CRUD tests. These built-in tests cover
API/provider behavior; browser UI checks are separate, not part of that count.

Chromium exercised the real app/HTML/API with isolated fictional data and one mocked
Gemini call, zero live calls. A full server-process restart reused the same fixture;
its JSON stayed byte-for-byte unchanged and the browser could log in again. Separate
frontend probes covered prior Phase E behavior plus filters, drafts, network/non-JSON
failures, 400/404/409/500/401 responses, focus, and busy controls. These checks require
no new application/UI-test dependency and do not claim the student has reviewed the code.

| Check | Result |
| --- | --- |
| Existing account/authentication/public owner verification and anonymous ticket creation | Passed in built-in tests and Chromium. Register/login/logout and public creation remained functional. |
| Dashboard Create ticket link | Passed in Chromium. Its URL selected the signed-in owner's existing public form. |
| Owner status saving and persistence | Passed. API tests covered every allowed status; browser Save, keyboard selection/Tab/Enter, and restart retained `In Review`. |
| Preserve original fields and AI data | Passed. All three AI states retained identical non-status fields, other records, and users. Browser status saving after analysis preserved original text and all four AI fields. |
| Delete only the selected owned ticket and persist it | Passed. Tests and browser deletion removed one ticket; reload/restart retained the other records and left the deleted feature ticket absent. |
| Cancel or fail deletion safely | Passed in Chromium. Cancel left storage unchanged; an intercepted DELETE 500 kept the card and restored controls. A deliberate retry then deleted successfully. |
| Authentication, Origin, and ownership | Passed. Guest PATCH/DELETE returned 401; rejected Origin returned 403; missing/foreign records consistently returned 404. A second browser account saw an empty inbox and could not modify A's ticket. |
| Editable-body validation | Passed. Null/array/primitive bodies, extra owner/ID/AI/prototype fields, invalid statuses, and malformed JSON returned 400; oversized bodies returned 413. Stored bytes did not change. |
| Storage failure and corrupt-file recovery | Passed. Simulated rename failures returned 500, preserved original bytes, removed temporary files, and allowed manual retry. Malformed stored JSON returned 500 unchanged; restoration recovered normal behavior. |
| Save status while Gemini is waiting | Passed in the API test. The eventual fresh AI update retained the newer status. Browser Save/Delete were disabled during its active analysis request. |
| Delete while Gemini is waiting | Passed in the API test. The late analysis save returned 404 and did not resurrect the deleted ticket. |
| Status/category filters and empty state | Passed in Chromium/probes. Both filters combined with AND, matched the expected records, showed an empty result, and restored all records when cleared. |
| Display-only filters and no automatic AI | Passed. Filtering left JSON unchanged and made zero Gemini calls. Status/deletion API tests also made no AI calls. |
| Busy controls, drafts, and failure recovery | Passed. Saving one card retained another card's draft. PATCH 500 kept the old saved heading, selected draft, and enabled Save; manual retry worked. Focus/conflicting actions and network/non-JSON/error responses passed the focused probes. |
| Safe text rendering | Passed in Chromium. HTML-looking original feedback and AI summary produced no inserted executable elements or JavaScript execution. |
| Labels, keyboard, responsive layout, and prior Gemini | Passed. Every select had a label, keyboard Save worked, and 320/375/1,280-pixel layouts fit even a 2,000-character unbroken message. Manual analysis displayed four fields; cached analysis and edited status persisted through process restart with no new Gemini call. |

No new framework, database, session design, configuration reset, or dependency is
needed. One-process JSON/MemoryStore/local-HTTP limitations still apply. Customer
replies, deployment, report/AI-collaboration examples, final tagging, and code defense
remain later work. This phase does not certify completion of the final project.
