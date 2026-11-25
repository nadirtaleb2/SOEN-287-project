const express = require("express");
const path = require("path");
const crypto = require("crypto");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const { readUsers, saveUsers, findUserByEmail } = require("./users");
const {
  readTickets, saveTicket, updateTicketStatus, deleteTicket, updateTicketAI,
  ticketCategories, ticketStatuses
} = require("./tickets");
const ai = require("./ai");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });

const app = express();
const port = Number(process.env.PORT || 3000);
const sessionSecret = process.env.SESSION_SECRET;
// In-memory protection for simultaneous clicks in this single-process local demo.
const activeAnalyses = new Set();

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("PORT must be a number between 1 and 65535.");
  process.exit(1);
}

if (!sessionSecret || sessionSecret.trim().length < 32) {
  console.error("A private SESSION_SECRET is required. Run npm run setup (PowerShell: npm.cmd run setup), then start again.");
  process.exit(1);
}

const allowedOrigins = ["http://localhost:" + port, "http://127.0.0.1:" + port];

app.use("/api", function (req, res, next) {
  res.set("Cache-Control", "no-store");
  // A different website must not be able to change this browser's login state.
  if (req.method !== "GET" && req.method !== "HEAD" && !allowedOrigins.includes(req.get("Origin"))) {
    return res.status(403).json({ message: "Please use the forms on this FeedDev site." });
  }
  next();
});

app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(session({
  name: "feeddev.sid",
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: false, // This local demo uses HTTP. Deployment needs HTTPS and a different store.
    maxAge: 2 * 60 * 60 * 1000
  }
}));

function isValidEmail(email) {
  if (email.length > 254) {
    return false;
  }

  // Match the ASCII email syntax used by HTML email inputs (see VERIFICATION.md).
  const parts = email.split("@");
  if (parts.length !== 2 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(parts[0])) {
    return false;
  }
  return parts[1].split(".").every(function (label) {
    return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(label);
  });
}

function validateCredentials(body) {
  if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
    return "Please provide an email address and a password.";
  }

  const email = body.email.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return "Please provide a valid email address.";
  }

  // bcrypt accepts at most 72 bytes; accented characters can use more than one byte.
  if (body.password.length < 8 || Buffer.byteLength(body.password, "utf8") > 72) {
    return "Use a password with at least 8 characters and at most 72 bytes.";
  }
  return null;
}

function validateFeedback(body) {
  if (!body || typeof body.category !== "string" || typeof body.message !== "string") {
    return "Please choose a category and provide a feedback message.";
  }
  if (!ticketCategories.includes(body.category)) {
    return "Please choose one of the listed feedback categories.";
  }
  if (body.message.trim().length < 10 || body.message.length > 2000) {
    return "Use 10–2,000 characters. Spaces at the beginning and end do not satisfy the minimum.";
  }
  return null;
}

function validateTicketUpdate(body) {
  // PATCH edits status only. Reject extra fields instead of copying a browser object.
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).length !== 1 || !Object.hasOwn(body, "status") ||
      typeof body.status !== "string" || !ticketStatuses.includes(body.status)) {
    return "Send only a status: New, In Review, Planned, or Completed.";
  }
  return null;
}

function findFeedbackOwner(ownerId) {
  return readUsers().find(function (user) {
    return user.id === ownerId;
  });
}

function requireLogin(req, res, next) {
  res.set("Cache-Control", "no-store");
  let user;
  if (req.session.userId) {
    user = readUsers().find(function (account) {
      return account.id === req.session.userId;
    });
  }

  if (!user) {
    if (req.path.startsWith("/api/")) {
      return res.status(401).json({ message: "Please log in to continue." });
    }
    return res.redirect("/login.html");
  }

  // Identity comes from the server session, never from an ID supplied by the browser.
  req.user = user;
  next();
}

app.post("/api/register", async function (req, res) {
  const errorMessage = validateCredentials(req.body);
  if (errorMessage) {
    return res.status(400).json({ message: errorMessage });
  }

  const email = req.body.email.trim().toLowerCase();
  if (findUserByEmail(email)) {
    return res.status(409).json({ message: "An account with this email already exists. Try logging in." });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const users = readUsers();
  // Hashing waits asynchronously; recheck fresh data before the synchronous save.
  if (users.some(function (user) { return user.email === email; })) {
    return res.status(409).json({ message: "An account with this email already exists. Try logging in." });
  }

  users.push({ id: crypto.randomUUID(), email: email, passwordHash: passwordHash });
  saveUsers(users);
  res.status(201).json({ message: "Account created. Sign in to open your dashboard." });
});

app.post("/api/login", async function (req, res, next) {
  const errorMessage = validateCredentials(req.body);
  if (errorMessage) {
    return res.status(400).json({ message: errorMessage });
  }

  const user = findUserByEmail(req.body.email.trim().toLowerCase());
  if (!user || !await bcrypt.compare(req.body.password, user.passwordHash)) {
    return res.status(401).json({ message: "Email or password is incorrect." });
  }

  // A fresh session ID prevents a previous session from becoming the logged-in session.
  req.session.regenerate(function (error) {
    if (error) {
      return next(error);
    }
    req.session.userId = user.id;
    req.session.save(function (error) {
      if (error) {
        return next(error);
      }
      res.json({ message: "Signed in." });
    });
  });
});

app.post("/api/logout", function (req, res, next) {
  req.session.destroy(function (error) {
    if (error) {
      return next(error);
    }
    res.clearCookie("feeddev.sid", { path: "/", httpOnly: true, sameSite: "lax" });
    res.json({ message: "Signed out." });
  });
});

app.get("/api/me", requireLogin, function (req, res) {
  res.json({ user: { id: req.user.id, email: req.user.email } });
});

app.get("/api/feedback/:ownerId", function (req, res) {
  const owner = findFeedbackOwner(req.params.ownerId);
  if (!owner) {
    return res.status(404).json({ message: "This feedback link was not found. Please ask the developer for a new link." });
  }
  // A public link can confirm availability without exposing an account's email or hash.
  res.json({ available: true });
});

app.post("/api/feedback/:ownerId", function (req, res) {
  const owner = findFeedbackOwner(req.params.ownerId);
  if (!owner) {
    return res.status(404).json({ message: "This feedback link was not found. Please ask the developer for a new link." });
  }
  const errorMessage = validateFeedback(req.body);
  if (errorMessage) {
    return res.status(400).json({ message: errorMessage });
  }

  const ticket = {
    id: crypto.randomUUID(),
    // The public URL determines the recipient, not the submitter's session or body.
    ownerId: owner.id,
    message: req.body.message,
    category: req.body.category,
    status: "New",
    createdAt: new Date().toISOString(),
    ai: {
      state: "not_analyzed",
      summary: null,
      suggestedPriority: null,
      missingInfo: [],
      nextStep: null
    }
  };
  saveTicket(ticket);
  res.status(201).json({ message: "Feedback submitted. Thank you!", ticketId: ticket.id });
});

app.get("/api/tickets", requireLogin, function (req, res) {
  // Always select the owner from the server session, never a query parameter.
  const ownTickets = readTickets().filter(function (ticket) {
    return ticket.ownerId === req.user.id;
  });
  res.json({ tickets: ownTickets.reverse() });
});

app.patch("/api/tickets/:ticketId", requireLogin, function (req, res) {
  const ticket = readTickets().find(function (savedTicket) {
    return savedTicket.id === req.params.ticketId && savedTicket.ownerId === req.user.id;
  });
  // A foreign ticket and a missing ticket have the same response.
  if (!ticket) {
    return res.status(404).json({ message: "This ticket was not found in your inbox." });
  }
  const errorMessage = validateTicketUpdate(req.body);
  if (errorMessage) {
    return res.status(400).json({ message: errorMessage });
  }
  const updated = updateTicketStatus(ticket.id, req.user.id, req.body.status);
  if (!updated) {
    return res.status(404).json({ message: "This ticket was not found in your inbox." });
  }
  res.json({ message: "Ticket status saved.", ticket: updated });
});

app.delete("/api/tickets/:ticketId", requireLogin, function (req, res) {
  // Session identity and the URL select one record; request-body IDs have no authority.
  const deleted = deleteTicket(req.params.ticketId, req.user.id);
  if (!deleted) {
    return res.status(404).json({ message: "This ticket was not found in your inbox." });
  }
  res.json({ message: "Ticket deleted.", ticketId: deleted.id });
});

app.post("/api/tickets/:ticketId/analyze", requireLogin, async function (req, res) {
  const ticket = readTickets().find(function (savedTicket) {
    return savedTicket.id === req.params.ticketId && savedTicket.ownerId === req.user.id;
  });
  // Use the same response for missing and foreign tickets. Neither may call Gemini.
  if (!ticket) {
    return res.status(404).json({ message: "This ticket was not found in your inbox." });
  }
  if (ticket.ai.state === "analyzed") {
    return res.json({ message: "Saved AI analysis loaded.", ticket: ticket });
  }
  if (activeAnalyses.has(ticket.id)) {
    return res.status(409).json({ message: "This ticket is already being analyzed. Wait, then refresh your inbox." });
  }

  activeAnalyses.add(ticket.id);
  try {
    let savedAI;
    let status = 200;
    let message = "AI analysis saved.";
    try {
      const analysis = await ai.analyzeFeedback({ category: ticket.category, message: ticket.message });
      if (!ai.isValidAnalysis(analysis)) {
        throw new Error("Invalid analysis.");
      }
      savedAI = { state: "analyzed", ...analysis };
    } catch (error) {
      // Only our controlled messages can reach the browser or the local JSON file.
      const failure = ai.getFailureDetails(error);
      status = failure.status;
      message = failure.message;
      savedAI = {
        state: "ai_failed", summary: null, suggestedPriority: null,
        missingInfo: [], nextStep: null, error: message
      };
    }
    // Persistence errors go to the normal error handler, without a second write.
    const updated = updateTicketAI(ticket.id, req.user.id, savedAI);
    if (!updated) {
      return res.status(404).json({ message: "This ticket was not found in your inbox." });
    }
    res.status(status).json({ message: message, ticket: updated });
  } finally {
    activeAnalyses.delete(ticket.id);
  }
});

app.get("/dashboard", requireLogin, function (req, res) {
  res.set("Cache-Control", "no-store");
  res.sendFile(path.join(__dirname, "views", "dashboard.html"));
});

// Only files inside public are available to the browser.
app.use(express.static(path.join(__dirname, "public")));

app.use(function (error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "The request contains invalid JSON." });
  }
  if (error.status === 413) {
    return res.status(413).json({ message: "This request is too large. Please use the FeedDev forms." });
  }
  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    // Keep the parser's client-error status without echoing request bodies or passwords.
    return res.status(error.status).json({ message: "This request format is not supported. Please use the FeedDev forms." });
  }
  console.error("A request failed. Check local JSON storage and session configuration.");
  res.status(500).json({ message: "Unable to complete the request. Please try again later." });
});

// Requiring the app lets Node's tests start an isolated server without launching this one.
if (require.main === module) {
  app.listen(port, "127.0.0.1", function () {
    console.log("FeedDev is running at http://localhost:" + port);
  });
}

module.exports = app;
