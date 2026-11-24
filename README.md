## About FeedDev

FeedDev is a web application designed to help developers and small software teams collect, organize, and manage customer feedback in one place. The idea behind the project is to simplify how developers handle bug reports, feature requests, and usability suggestions instead of having that information scattered across emails or messages. Developers can create an account, log in to a private dashboard, and share a unique public feedback link with their customers. Customers can then submit feedback without needing an account, and their messages appear in the corresponding developer's inbox. The application is built using HTML, CSS, JavaScript, Node.js, and Express, with local JSON files used to store accounts and feedback. For this milestone, we've implemented the frontend, authentication system, feedback submission, and private dashboard. Developers can now choose Analyze with AI on their own tickets to request a Gemini summary, suggested priority, missing-information questions, and recommended next step. Ticket management features remain future work.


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
