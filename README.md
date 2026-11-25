## About FeedDev

FeedDev is a web application designed to help developers and small software teams collect, organize, and manage customer feedback in one place. The idea behind the project is to simplify how developers handle bug reports, feature requests, and usability suggestions instead of having that information scattered across emails or messages. Developers can create an account, log in to a private dashboard, and share a unique public feedback link with their customers. Customers can then submit feedback without needing an account, and their messages appear in the corresponding developer's inbox. The application is built using HTML, CSS, JavaScript, Node.js, and Express, with local JSON files used to store accounts and feedback. For this milestone, we've implemented the frontend, authentication system, feedback submission, and private dashboard. Developers can now choose Analyze with AI on their own tickets to request a Gemini summary, suggested priority, missing-information questions, and recommended next step. Developers can also save ticket statuses, delete their own tickets after confirmation, and filter their inbox by status or category.


## Phase E: manual Gemini analysis

The existing public feedback form, account system, JSON inbox, and owner isolation
remain in place. Analysis happens only when a logged-in owner clicks **Analyze with
AI** on one of their tickets. Anonymous submission and dashboard refresh never call
Gemini. Saved successful results are reused.

The backend sends only the original message and category to Google's Gemini API.
The API key stays on the server. The dashboard displays **AI Analysis** with four
suggestions; the developer must review them. Suggested priority is not ticket status,
and an AI recommendation does not establish the root cause of a bug.

An illustrative result has this shape; this is a schema example, not a live response:

```json
{
  "summary": "Mobile checkout becomes unresponsive during payment.",
  "suggestedPriority": "High",
  "missingInfo": ["Which device and browser were used?"],
  "nextStep": "Reproduce the checkout problem on a mobile device."
}
```

The server accepts only these four fields. Summary and next step must each contain
1–500 characters. Suggested priority must be exactly `Low`, `Medium`, `High`, or
`Critical`. Missing information must be an array of at most five nonempty questions,
each at most 250 characters. These are suggested questions, not invented observations.

The stored `ai.state` distinguishes `not_analyzed`, `analyzed`, and `ai_failed`.
A failure/unavailable result has empty analysis fields and a safe error message;
it does not erase the customer's feedback. An owner may intentionally retry a failed
attempt. An already successful result is loaded from JSON without another API call.

## Update and configure on Windows

Install Node.js 22 or newer if needed. Stop the running server with Ctrl+C. In your
existing `SOEN-287-project` folder, run each command separately:

```powershell
git pull --ff-only
npm.cmd install
npm.cmd run setup
notepad .env
```

Keep your existing `PORT`, `SESSION_SECRET`, and other settings. Add these variables
to the ignored local `.env`; replace the placeholder only on your own computer:

```dotenv
GEMINI_API_KEY=YOUR_REPLACEMENT_KEY
GEMINI_MODEL=gemini-3.5-flash-lite
```

Create a replacement key in Google AI Studio instead of using a key shared in chat.
Never put the real value in README, `.env.example`, browser code, or Git. Setup
preserves a valid session secret; it does not require resetting accounts or tickets.
An older `.env` may lack Gemini entries, so add them manually rather than replacing
the file. `.env.example` documents a blank key placeholder.

Save the file, close the editor, and start the app:

```powershell
npm.cmd start
```

Open http://localhost:3000. `npm.cmd` avoids PowerShell's `npm.ps1` script restriction.
On macOS/Linux, use `npm` and your preferred editor instead. A fresh copy starts with
`git clone https://github.com/nadirtaleb2/SOEN-287-project.git`, then
`cd SOEN-287-project` and the same install/setup/configuration/start steps.

No new dependencies are needed: the integration uses Node's built-in `fetch()` and
the supported Gemini `generateContent` REST endpoint. The default model is the stable
`gemini-3.5-flash-lite`; `GEMINI_MODEL` selects another available model explicitly.
There is no automatic model fallback or billing upgrade.

## Try the workflow and tests

1. Register/log in, copy your dashboard's public feedback link, and open it in a
   private window on the same computer. Submit fictional feedback without logging in.
2. Return to the owner's dashboard and refresh the inbox. The new ticket should say
   **Not analyzed** until you choose its **Analyze with AI** button.
3. Click once and wait. The button is disabled during the request. Success displays
   the four saved fields; an error explains why analysis could not complete.
4. Refresh or restart the server and log in again. Original feedback and successful
   analysis remain stored, and refreshing does not request another analysis.
5. Log in as another developer: that account must not see or analyze the first owner's
   ticket. A missing key or provider outage must not break the earlier feedback/login flow.

Run the automated tests from the project folder:

```powershell
npm.cmd test
```

Tests use Node's built-in test runner and mocked AI responses, so they consume no
Gemini quota. The [verification record](VERIFICATION.md) distinguishes executed
checks from pending checks. No live-provider smoke test is claimed without a securely
configured local key. Use fictional messages for both automated and manual testing.

## Four things to explain for Phase E

1. **Protected endpoint:** `POST /api/tickets/:id/analyze` runs `requireLogin()` and
   checks the stored ticket's owner against the server session before contacting
   Gemini. A browser-supplied owner ID cannot authorize access.
2. **Gemini request:** `ai.js` sends message/category as untrusted data with fixed
   analysis rules and a structured JSON schema. It makes one request with a 15-second
   timeout and no automatic retries. It offers no tools or actions to the model.
3. **Result validation:** structured JSON is still checked on the server for exact
   keys, types, allowed priorities, and length limits. Original and generated text
   reach the browser through safe DOM methods such as `textContent`.
4. **Safe ticket update:** the update function reads the latest ticket file after
   Gemini returns, changes only that owner's ticket's `ai` object, then saves using
   the temporary-file/rename approach. It does not write an old pre-request array
   over feedback received while the request was waiting.

An in-memory guard blocks duplicate analysis of an active ticket with 409. Already
analyzed tickets return their cached result with 200. Other responses distinguish
401 for no login; 404 for an unknown/foreign ticket; 429 for quota limits; 503 for
missing/unavailable configuration or credentials; 504 for timeout; 502 for an invalid
provider response/network failure; and 500 for storage failure. Provider errors are
sanitized rather than exposing keys, headers, or raw request details.

## Phase E file changes

- `ai.js`: Gemini request, structured-result validation, timeout, and safe errors.
- `server.js` and `tickets.js`: protected analysis route, duplicate guard, compatible AI states, and fresh JSON updates.
- `public/dashboard.js`, `public/style.css`, `views/dashboard.html`, `public/feedback.html`: manual analysis controls/results and customer-facing processing notice.
- `.env.example`, `.gitignore`, `package.json`: Gemini setting names, local test-file exclusions, and the test command.
- `test/ai.test.js`, `test/app.test.js`, `test/helpers.js`: mocked built-in tests and isolated test setup.
- `README.md` and `VERIFICATION.md`: setup/explanations and recorded evidence.

## Free-tier and current limits

Google's quotas and model availability depend on the project, model, and region;
some projects require verification. Keep the project on the Free tier with billing
unlinked if you need unpaid access. A free-tier-capable model does not guarantee free
requests for a project that already has paid billing enabled. This application does
not enable billing, retry automatically, or fall back to a paid model.

Google may use unpaid-service prompts and responses to improve its products, including
human review. Use fictional, non-sensitive course feedback and minimize personal
information. Only an owner's intentional click sends the ticket to Gemini.

This is still a local, one-process JSON demonstration. `localhost` links work on the
same computer, not on the public internet. Sessions use development-only MemoryStore
and are lost on restart; JSON accounts, tickets, and analysis remain. Public hosting
would need HTTPS, suitable persistent/session storage, and abuse protection. There is
no login rate limiting. Ticket editing/deletion, manual statuses, replies, email, and
deployment are not part of Phase E. No next phase starts automatically.

Repository: https://github.com/nadirtaleb2/SOEN-287-project. Use small commits, keep
local data/secrets out of Git, and do not create the `final` tag for this phase.
Team member(s): add your name(s) before submission.

Official references: [REST quickstart](https://aistudio.google.com/docs/get-started?generate-content=true),
[structured output](https://aistudio.google.com/docs/structured-output?generate-content=true),
[API keys](https://aistudio.google.com/docs/api-key),
[model](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite),
[pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite),
[rate limits](https://aistudio.google.com/docs/rate-limits),
[project verification](https://aistudio.google.com/docs/verification#verify-project), and
[unpaid data use](https://aistudio.google.com/docs/terms#data-use-unpaid).


## Phase F: ticket status, deletion, and filters

This section describes the current ticket-management extension. The earlier Phase E
section remains the guide to Gemini setup; no Gemini setting, account, or ticket reset
is needed. Status changes and deletion are now included; replies and deployment are not.

### 1. Current repository findings

Existing registration/login/logout, public feedback creation, private reading, JSON
storage, and manual Gemini analysis are retained. The dashboard's **Create ticket**
link opens the existing owner-specific public form, so a developer can create their
own ticket through the same flow customers use. This is not another form or API.

The new controls save a status, confirm deletion, and filter the current owner's
inbox. Allowed statuses stay `New`, `In Review`, `Planned`, and `Completed`.
No developer notes or reply drafts are added.

### 2. Files changed

- `server.js`: protected PATCH/DELETE routes with ownership and input checks.
- `tickets.js`: `updateTicketStatus()` and `deleteTicket()`, using fresh JSON reads and existing safe writes.
- `views/dashboard.html`, `public/dashboard.js`, `public/style.css`: Create ticket link, labelled filters, per-ticket Save/Delete controls, and request feedback.
- `test/app.test.js` and `test/helpers.js`: built-in API tests for status/deletion, isolation, failures, and preservation of earlier behavior. Browser/probe checks run separately; no UI-test dependency is added.
- `README.md` and `VERIFICATION.md`: this walkthrough and separately recorded Phase F evidence.

### 3. How to run

Stop the running server with Ctrl+C. In PowerShell, run each command separately
from your existing project folder:

```powershell
cd "C:\Users\Nadir\Downloads\soen 287 project\SOEN-287-project"
git pull --ff-only
npm.cmd install
npm.cmd test
npm.cmd start
```

Phase F adds no packages or configuration. Keep your existing `.env`, accounts,
tickets, and Gemini instructions above. Open http://localhost:3000, log in, and
refresh the dashboard. On macOS/Linux use `npm` instead of `npm.cmd`.

### 4. API details and important functions

`PATCH` requests a partial change to an existing resource; here it changes only ticket
status. `DELETE` removes the selected ticket. These HTTP methods do not grant access:
both routes still use `requireLogin()` and check the stored owner's ID on the server.
See [MDN PATCH](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PATCH)
and [DELETE](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/DELETE).
[Express documents `req.body` as untrusted input](https://expressjs.com/en/5x/api/request/#req.body),
so the server checks its shape, allowed fields, and value types before using it.

| Route | Accepted input | Success |
| --- | --- | --- |
| `PATCH /api/tickets/:ticketId` | Exactly `{ "status": "In Review" }`, using one allowed status. | 200 with `{ "message": "...", "ticket": { } }`; the ticket contains its saved fields. |
| `DELETE /api/tickets/:ticketId` | Ticket ID in the URL; no request body is needed. | 200 with `{ "message": "...", "ticketId": "..." }`. |

Missing login returns 401; a rejected Origin returns 403; unknown and foreign tickets
both return 404. PATCH checks ownership before validating editable fields. Invalid
bodies, extra fields, or statuses return 400; storage failure returns a safe 500.
IDs, owner, original message, creation date, and AI results are not editable fields.

`updateTicketStatus()` rereads the stored records, finds the authorized ticket, and
changes only `status`. `deleteTicket()` rereads them and removes only that matching
owner/ID. Both use the existing temporary-file/rename save rather than rewriting the
architecture. Gemini's separate fresh-read update preserves a status saved while it
was waiting and cannot restore a ticket deleted during analysis.

Browser handlers wait for successful responses before treating a change as saved or
removing a card. Errors retain the ticket and the user's unsaved status choice.
Controls prevent conflicting repeated requests. Filters use the already authorized
browser array: they change what is displayed, not JSON records or server permissions.
Saving a new status may move a card out of the selected filter.

### 5. Demo script: about 2–3 minutes

1. Log in as developer A. Open **Create ticket**, submit fictional feedback, then
   return to the dashboard and refresh: this shows Create and Read.
2. Choose `In Review` on that card and click Save. Show its new saved status without
   changing the original message or any existing AI analysis.
3. Select a status and category filter. Explain that the browser filters A's returned
   records; show a combination with no matches, then restore All.
4. Click Delete and cancel once to keep the ticket. Click again, confirm, and show
   that only the chosen card disappears.
5. For the security check, log out and open `/api/tickets`: expect 401. In a second
   account, A's records must remain unavailable even through direct API requests.

Restart/persistence and direct PATCH/DELETE attacks are separate checks below;
there is no need to spend the short demo making a live Gemini request.

### 6. Lecture links

The earlier [verification audit](VERIFICATION.md) records the uploaded lecture
references already checked. This phase reuses forms/labels (`2_2-HTML.pdf`, pp. 18–24,
30), simple selectors and responsive Flexbox/media queries (`3_1-CSS.pdf`, pp. 17–22;
`3_4-RWD.pdf`, pp. 4–5, 9–10), DOM lookup/text updates (`5_1`, pp. 12–17), events and
prevented submission (`5_2`, pp. 7, 12), and server revalidation (`5_3`, pp. 8–9, 15).
Filtering uses ordinary arrays and functions. These are existing course mappings,
not a claim that the PDFs were freshly retrieved for this phase.

PATCH/DELETE routing and Node filesystem helpers are implementation-specific APIs;
no Express/authentication lecture citation is invented for them. There is no new
framework, service layer, or state-management library.

### 7. Tests and checks

`npm test` passed **50 tests, with 0 failures or skips**, on Node.js 24.22.3. These
are built-in API/provider tests. Separate Chromium checks exercised the real pages
and API, including filters, confirmation, keyboard use, failure recovery, and restart;
focused frontend probes also passed. The browser used one mocked Gemini call and
zero live calls. Tests used fictional isolated data; they do not claim a live-model
smoke test or that you have completed your own code review. Detailed results are
in the Phase F [verification addendum](VERIFICATION.md).

For your Windows check, save a status, restart/log in, and verify persistence. Delete
one ticket, restart again, and verify the other tickets and their AI results remain.
Test cancel, invalid/failed saving, both filters, and their empty result. Check the
new labels and keyboard focus at phone width. With accounts A/B, directly attempt
PATCH and DELETE on A's ticket while logged in as B: both must return 404 without
modifying it. Guest requests must fail, and a PATCH with an extra `ownerId`, `id`,
or `ai` field must be rejected. Keep any test messages fictional.

### 8. Security and limitations

Every owner operation checks the server session and stored ownership. Browser-side
filtering or a hidden button is not authorization. Customer/AI text remains literal
through `textContent`; status changes cannot alter original feedback or trigger AI.
Delete is permanent in this JSON demo and requires confirmation; there is no undo.

The existing single-process JSON, MemoryStore, local HTTP, and hosting limitations
still apply. Full customer replies are a remaining helpdesk/proposal commitment;
an internal note would not count as a delivered reply. No notes, reply drafts, email,
manual AI edits, deployment, or other feature is included in this phase.

### 9. Git / next phase

Suggested commit: `Add owner-only status updates, deletion, and inbox filters`.
Do not create the `final` tag yet. Next work is a separately agreed review of replies,
deployment, remaining security/usability gaps, report/AI-collaboration examples, and
the code defense. This phase does not establish final-project completion, and no
later phase starts automatically.
