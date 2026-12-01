const express = require("express"); //HTTP routing and middleware
const path = require("path"); 
const crypto = require("crypto"); // generate unique ID for each account/ticket
const session = require("express-session"); // server side login session across http requests
const bcrypt = require("bcryptjs");

// importing account related function (exported by users.js)
const { readUsers, saveUsers, findUserByEmail } = require("./users"); // object destructuring from node.js using the modules

// importing the ticket related functions (exported by tickets.js)
const {
  readTickets, saveTicket, updateTicketStatus, deleteTicket, updateTicketAI,
  ticketCategories, ticketStatuses
} = require("./tickets"); 

const ai = require("./ai");

require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true }); // loads the .env configuration into Node.js environment (_dirname is the directory that has the module)
const app = express();
const port = Number(process.env.PORT || 3000);
// In-memory protection by making it refad from the environment instead of hard coding it
const sessionSecret = process.env.SESSION_SECRET;
// prevents simultaneous clicks from making duplicate analysis
const activeAnalyses = new Set(); // tracking tickets currently analyzed by Gemini (resets when server restars so it is temporary)


// Validation of server configuration 
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("PORT must be a number between 1 and 65535.");
  process.exit(1);
}
if (!sessionSecret || sessionSecret.trim().length < 32) {
  console.error("A private SESSION_SECRET is required. Run npm run setup (PowerShell: npm.cmd run setup), then start again.");
  process.exit(1);
} // express-session uses the secret to sign session identifiers and help protect their integrity.

const allowedOrigins = ["http://localhost:" + port, "http://127.0.0.1:" + port]; // origin (protocl, hostname, port)


//Middleware for requests with api
app.use("/api", function (req, res, next) { // request , response, next
  res.set("Cache-Control", "no-store"); // added HTTP response header , for this particular response we dont store cache (API response may have account details, we dont want to leak)
  // Server rejects a request when it uses a method other than get or head and its origin is not allowed
  if (req.method !== "GET" && req.method !== "HEAD" && !allowedOrigins.includes(req.get("Origin"))) {
    return res.status(403).json({ message: "Please use the forms on this FeedDev site." });
  }
  next();
});

app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" })); // for traditional html form submission

// Cookies and Session Section
app.use(session({
  name: "feeddev.sid",
  secret: sessionSecret, // used by Express to sign the session identifier
  resave: false, // not saving unchanged session on every request
  saveUninitialized: false,
  cookie: {
    httpOnly: true, // Prevents browser JavaScript from reading the cookie
    sameSite: "lax", 
    secure: false, // Allows the cookie over HTTP for local development
    maxAge: 2 * 60 * 60 * 1000 // 2 hours in milliseconds
  }
}));


// Input Validation Functions for server side validation
function isValidEmail(email) { // checks wether an email follows accepted format
  if (email.length > 254) {
    return false;
  }

  // Match the ASCII email syntax used by HTML email inputs.
  const parts = email.split("@"); // two halves
  if (parts.length !== 2 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(parts[0])) {
    return false;
  }
  return parts[1].split(".").every(function (label) { // after split check every divided part
    return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(label);
  });
}

function validateCredentials(body) { // checks wether the data supplied is valid during registration and login
  if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
    return "Please provide an email address and a password.";
  }
//body is the JSON that is made accessible to express through req.body
  const email = body.email.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return "Please provide a valid email address.";
  }

  // bcrypt accepts at most 72 bytes; accented characters can use more than one byte (é).
  if (body.password.length < 8 || Buffer.byteLength(body.password, "utf8") > 72) {
    return "Use a password with at least 8 characters and at most 72 bytes.";
  }
  return null; // when validation succeeds
}

function validateFeedback(body) { // checks wether the customer feedback is valid
  if (!body || typeof body.category !== "string" || typeof body.message !== "string") {
    return "Please choose a category and provide a feedback message.";
  }
  if (!ticketCategories.includes(body.category)) { // make sure the categories the customer chooses is included in the list
    return "Please choose one of the listed feedback categories.";
  }
  if (body.message.trim().length < 10 || body.message.length > 2000) { // validation of the message (length in this case)
    return "Use 10–2,000 characters. Spaces at the beginning and end do not satisfy the minimum.";
  }
  return null; // The server performs these checks independently of the frontend to prevent invalid or manipulated submissions.
}

// Validate Ticket Status for developper updates
function validateTicketUpdate(body) {
  // PATCH edits status only. Reject extra fields instead of copying a browser object.
  if (!body || typeof body !== "object" || Array.isArray(body) || // we expect a JS object (only want status)
      Object.keys(body).length !== 1 || !Object.hasOwn(body, "status") || // check wether body has its own status
      typeof body.status !== "string" || !ticketStatuses.includes(body.status)) {
    return "Send only a status: New, In Review, Planned, or Completed.";
  }
  return null;
}



// Used for the link to the public feedback, need to make sure that specific developer exists
function findFeedbackOwner(ownerId) {
  return readUsers().find(function (user) {
    return user.id === ownerId;
  });
}

// Authentication Middleware (make sure request belongs to a logged in developer before allowing acces to private resosurce)
function requireLogin(req, res, next) {
  res.set("Cache-Control", "no-store");
  let user; // declare first since it might change
  if (req.session.userId) { // if the Http request is a session user id
    user = readUsers().find(function (account) {
      return account.id === req.session.userId;
    }); // check again since a session containing an ID does not automatically prove account exists
  }

  if (!user) {
    if (req.path.startsWith("/api/")) {
      return res.status(401).json({ message: "Please log in to continue." });
    }
    return res.redirect("/login.html");
  }

  // attach verified account to the current request and move on to protected route
  req.user = user;
  next();
}

//Registration Logic
app.post("/api/register", async function (req, res) { // used when its a post request
  const errorMessage = validateCredentials(req.body);
  if (errorMessage) {
    return res.status(400).json({ message: errorMessage });// error for message 400
  }

  const email = req.body.email.trim().toLowerCase();
  if (findUserByEmail(email)) { // reject duplicate accounts
    return res.status(409).json({ message: "An account with this email already exists. Try logging in." });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12); // HASHING THE PASSWORD FOR SECURITY
  const users = readUsers();
  // Hashing waits asynchronously; recheck fresh data before the synchronous save.
  if (users.some(function (user) { return user.email === email; })) {
    return res.status(409).json({ message: "An account with this email already exists. Try logging in." });
  }

  users.push({ id: crypto.randomUUID(), email: email, passwordHash: passwordHash }); // Crypto here to 
  saveUsers(users);
  res.status(201).json({ message: "Account created. Sign in to open your dashboard." });
});

//Login Logic 
app.post("/api/login", async function (req, res, next) {
  const errorMessage = validateCredentials(req.body);
  if (errorMessage) {
    return res.status(400).json({ message: errorMessage });
  }

  const user = findUserByEmail(req.body.email.trim().toLowerCase()); // finds account
  if (!user || !await bcrypt.compare(req.body.password, user.passwordHash)) { // compare password to hash
    return res.status(401).json({ message: "Email or password is incorrect." });
  }

  // A fresh session ID prevents a previous session from becoming the logged in session.
  req.session.regenerate(function (error) { // creation of fresh ID
    if (error) {
      return next(error);
    }

    req.session.userId = user.id; // attaches user id to the session

    req.session.save(function (error) { // Session is stored before responding
      if (error) {
        return next(error);
      }
      res.json({ message: "Signed in." });
    });
  });
});

// Logout logic
app.post("/api/logout", function (req, res, next) {
  req.session.destroy(function (error) { // destroy server side session
    if (error) {
      return next(error);
    }
    res.clearCookie("feeddev.sid", { path: "/", httpOnly: true, sameSite: "lax" }); // clears the Cookies
    res.json({ message: "Signed out." });
  });
});

// Tells the dashboard which developper is logged in and vies the frontend the developper id/email to display account info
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


// Public feedback submission: Checks wether a develolper's feedback link is valid (no need for RequireLogin since it is public)
app.post("/api/feedback/:ownerId", function (req, res) {
  const owner = findFeedbackOwner(req.params.ownerId); //Identify the dev receiving feedback
  if (!owner) {
    return res.status(404).json({ message: "This feedback link was not found. Please ask the developer for a new link." });
  }
  const errorMessage = validateFeedback(req.body); // validation the category / message
  if (errorMessage) {
    return res.status(400).json({ message: errorMessage });
  }

  const ticket = {
    id: crypto.randomUUID(), // generate unique ticket ID
    ownerId: owner.id,  // associate ticket with dev
    message: req.body.message, 
    category: req.body.category, 
    status: "New",// give ticket initial status
    createdAt: new Date().toISOString(), // record when the ticket was created
    ai: { // initialize ticket
      state: "not_analyzed",
      summary: null,
      suggestedPriority: null,
      missingInfo: [],
      nextStep: null
    }
  };
  saveTicket(ticket); // saves it 
  res.status(201).json({ message: "Feedback submitted. Thank you!", ticketId: ticket.id });
});


// Retrieving tickets from Dev (dashboard loadTickets())
app.get("/api/tickets", requireLogin, function (req, res) {
  // Always select the owner from the server session, never a query parameter.
  const ownTickets = readTickets().filter(function (ticket) { // filter per user
    return ticket.ownerId === req.user.id; // Authorization, it ensured that the dev can only retrieve their own tickets
  });
  res.json({ tickets: ownTickets.reverse() }); // reverse so that the most recent ticket is first
});


// Patch http method  used to modify (U part of CRUD)
app.patch("/api/tickets/:ticketId", requireLogin, function (req, res) {
  const ticket = readTickets().find(function (savedTicket) { // searches the ticket and checks that you own it
    return savedTicket.id === req.params.ticketId && savedTicket.ownerId === req.user.id; // parms if for the customer, 
  });
  // A foreign ticket and a missing ticket have the same response.
  if (!ticket) {
    return res.status(404).json({ message: "This ticket was not found in your inbox." });
  }
  const errorMessage = validateTicketUpdate(req.body); // Verifies that only a valid status is being submitted
  if (errorMessage) {
    return res.status(400).json({ message: errorMessage });
  }
  const updated = updateTicketStatus(ticket.id, req.user.id, req.body.status); // changes the status and saves it to the JSON
  if (!updated) {
    return res.status(404).json({ message: "This ticket was not found in your inbox." });
  }
  res.json({ message: "Ticket status saved.", ticket: updated });
});


//Delete http method used to delete tickets
app.delete("/api/tickets/:ticketId", requireLogin, function (req, res) {
  // Session identity and the URL select one record; request-body IDs have no authority.
  const deleted = deleteTicket(req.params.ticketId, req.user.id); // arguments 1: which ticket to delete 2: which dev is requesting delete
  if (!deleted) {
    return res.status(404).json({ message: "This ticket was not found in your inbox." });
  }
  res.json({ message: "Ticket deleted.", ticketId: deleted.id });
});



// after dashboard fetch from ai button
app.post("/api/tickets/:ticketId/analyze", requireLogin, async function (req, res) {
  const ticket = readTickets().find(function (savedTicket) {
    return savedTicket.id === req.params.ticketId && savedTicket.ownerId === req.user.id;
  }); // exists and belongs to correctg dev
  // Use the same response for missing and foreign tickets. Neither may call Gemini.
  if (!ticket) {
    return res.status(404).json({ message: "This ticket was not found in your inbox." });
  }
  if (ticket.ai.state === "analyzed") {
    return res.json({ message: "Saved AI analysis loaded.", ticket: ticket });
  }
  if (activeAnalyses.has(ticket.id)) { // edge case HERE
    return res.status(409).json({ message: "This ticket is already being analyzed. Wait, then refresh your inbox." });
  }

  activeAnalyses.add(ticket.id);
  try {
    let savedAI;
    let status = 200;
    let message = "AI analysis saved.";
    try {// we call the function from ai.js, only sending ticket category and message
      const analysis = await ai.analyzeFeedback({ category: ticket.category, message: ticket.message });
      if (!ai.isValidAnalysis(analysis)) { // makes sure the AI analysis is correct
        throw new Error("Invalid analysis.");
      }
      savedAI = { state: "analyzed", ...analysis }; // ...analysis is just the object that has Ai properties of response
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
    const updated = updateTicketAI(ticket.id, req.user.id, savedAI); // called ticket.js to save the result to the JSON
    if (!updated) {
      return res.status(404).json({ message: "This ticket was not found in your inbox." });
    }
    res.status(status).json({ message: message, ticket: updated }); // add the updated analysis)
  } finally { // when try statement finishes (finally)
    activeAnalyses.delete(ticket.id);
  }
});

// Protecting Dashboard with requiredLogin
app.get("/dashboard", requireLogin, function (req, res) {
  res.set("Cache-Control", "no-store");
  res.sendFile(path.join(__dirname, "views", "dashboard.html")); // kept in views so that users cannot bypass authentication
});

// Express acces to all the html files in public, but no backend files should be accessed by browser
app.use(express.static(path.join(__dirname, "public")));


// Error handling Middleware
app.use(function (error, req, res, next) {
  if (res.headersSent) { // checks wether server has already started sending http response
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

// Starting server
if (require.main === module) {
  app.listen(port, "127.0.0.1", function () { // starts server and tells it to listen for requests
    console.log("FeedDev is running at http://localhost:" + port);
  });
}

module.exports = app; // exports express so other files can import 
