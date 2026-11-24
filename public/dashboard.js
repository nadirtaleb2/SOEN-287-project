const accountEmail = document.getElementById("account-email");
const logoutButton = document.getElementById("logout-button");
const dashboardMessage = document.getElementById("dashboard-message");
const feedbackLink = document.getElementById("feedback-link");
const openFeedbackLink = document.getElementById("open-feedback-link");
const refreshTickets = document.getElementById("refresh-tickets");
const inboxMessage = document.getElementById("inbox-message");
const ticketList = document.getElementById("ticket-list");
let accountReady = false;
let ticketsLoading = false;
let currentTickets = [];
const pendingAnalysis = new Set();
const analysisMessages = {};

async function loadAccount() {
  accountReady = false;
  logoutButton.disabled = true;
  refreshTickets.disabled = true;
  accountEmail.textContent = "Checking your account…";
  feedbackLink.value = "";
  openFeedbackLink.hidden = true;
  currentTickets = [];
  ticketList.textContent = "";
  dashboardMessage.hidden = true;

  try {
    const response = await fetch("/api/me");
    if (response.status === 401) {
      window.location.replace("/login.html");
      return;
    }

    const data = await response.json();
    if (!response.ok) {
      dashboardMessage.textContent = data.message || "Your account could not be loaded. Please reload the page.";
      dashboardMessage.hidden = false;
      return;
    }

    accountEmail.textContent = data.user.email;
    feedbackLink.value = window.location.origin + "/feedback.html?owner=" + encodeURIComponent(data.user.id);
    openFeedbackLink.href = feedbackLink.value;
    openFeedbackLink.hidden = false;
    accountReady = true;
    logoutButton.disabled = false;
    await loadTickets();
  } catch (error) {
    dashboardMessage.textContent = "Your account could not be loaded. Check that the server is running, then reload the page.";
    dashboardMessage.hidden = false;
  }
}

function showTickets(tickets) {
  ticketList.textContent = "";
  if (tickets.length === 0) {
    inboxMessage.textContent = "No feedback yet. Share your public form link to collect feedback.";
    return;
  }

  inboxMessage.textContent = tickets.length + " feedback message(s).";
  tickets.forEach(function (ticket) {
    const item = document.createElement("li");
    item.className = "ticket";

    const heading = document.createElement("h3");
    heading.textContent = ticket.category + " · " + ticket.status;
    const date = document.createElement("p");
    date.className = "hint";
    date.textContent = "Received " + new Date(ticket.createdAt).toLocaleString();
    const message = document.createElement("p");
    message.className = "ticket-message";
    // Customer text must stay text, even when it contains HTML or script tags.
    message.textContent = ticket.message;
    item.appendChild(heading);
    item.appendChild(date);
    item.appendChild(message);
    addAiAnalysis(item, ticket);
    ticketList.appendChild(item);
  });
}

function addAiAnalysis(item, ticket) {
  const ai = ticket.ai;
  if (ai.state === "analyzed") {
    const analysis = document.createElement("section");
    analysis.className = "ai-analysis";
    const heading = document.createElement("h4");
    heading.textContent = "AI Analysis";
    const summary = document.createElement("p");
    summary.textContent = "Summary: " + ai.summary;
    const priority = document.createElement("p");
    priority.textContent = "Suggested priority (AI suggestion): " + ai.suggestedPriority;
    const missingHeading = document.createElement("p");
    missingHeading.textContent = "Missing information:";
    const missingInfo = document.createElement("ul");
    ai.missingInfo.forEach(function (question) {
      const questionItem = document.createElement("li");
      questionItem.textContent = question;
      missingInfo.appendChild(questionItem);
    });
    if (ai.missingInfo.length === 0) {
      const none = document.createElement("li");
      none.textContent = "None identified.";
      missingInfo.appendChild(none);
    }
    const nextStep = document.createElement("p");
    nextStep.textContent = "Recommended next step: " + ai.nextStep;
    analysis.appendChild(heading);
    analysis.appendChild(summary);
    analysis.appendChild(priority);
    analysis.appendChild(missingHeading);
    analysis.appendChild(missingInfo);
    analysis.appendChild(nextStep);
    item.appendChild(analysis);
  } else {
    const state = document.createElement("p");
    state.className = "hint";
    state.textContent = ai.state === "ai_failed" ? "AI: Analysis failed or unavailable" : "AI: Not analyzed";
    item.appendChild(state);
  }

  const analyzeButton = document.createElement("button");
  analyzeButton.type = "button";
  if (pendingAnalysis.has(ticket.id)) {
    analyzeButton.textContent = "Analyzing…";
    analyzeButton.disabled = true;
  } else if (ai.state === "analyzed") {
    analyzeButton.textContent = "Analysis saved";
    analyzeButton.disabled = true;
  } else {
    analyzeButton.textContent = ai.state === "ai_failed" || analysisMessages[ticket.id] ? "Retry AI analysis" : "Analyze with AI";
    analyzeButton.disabled = !accountReady || ticketsLoading;
  }
  analyzeButton.addEventListener("click", function () {
    analyzeTicket(ticket.id);
  });
  item.appendChild(analyzeButton);

  const message = document.createElement("p");
  message.className = "analysis-message";
  message.setAttribute("role", "status");
  message.textContent = pendingAnalysis.has(ticket.id) ? "Gemini is analyzing this feedback…" : analysisMessages[ticket.id] || ai.error || "";
  item.appendChild(message);
}

async function analyzeTicket(ticketId) {
  const ticket = currentTickets.find(function (record) { return record.id === ticketId; });
  if (!accountReady || ticketsLoading || pendingAnalysis.has(ticketId) || !ticket || ticket.ai.state === "analyzed") {
    return;
  }

  // Track each active ticket so repeated clicks cannot send duplicate requests.
  pendingAnalysis.add(ticketId);
  refreshTickets.disabled = true;
  analysisMessages[ticketId] = "";
  showTickets(currentTickets);
  try {
    const response = await fetch("/api/tickets/" + encodeURIComponent(ticketId) + "/analyze", { method: "POST" });
    if (response.status === 401) {
      accountReady = false;
      logoutButton.disabled = true;
      refreshTickets.disabled = true;
      ticketList.textContent = "";
      window.location.replace("/login.html");
      return;
    }

    const data = await response.json();
    // Failure responses can include a saved ai_failed ticket; retain its original text.
    if (data.ticket) {
      currentTickets = currentTickets.map(function (record) {
        return record.id === ticketId ? data.ticket : record;
      });
    }
    if (response.ok && data.ticket) {
      analysisMessages[ticketId] = data.message;
    } else {
      analysisMessages[ticketId] = data.message || "AI analysis could not be confirmed. Please refresh your inbox.";
      if (response.status === 409 || response.status === 404) {
        analysisMessages[ticketId] += " Use Refresh inbox to check for the latest saved result.";
      }
    }
  } catch (error) {
    analysisMessages[ticketId] = "AI analysis could not be confirmed. Check your connection and refresh your inbox before trying again.";
  } finally {
    pendingAnalysis.delete(ticketId);
    refreshTickets.disabled = !accountReady || ticketsLoading || pendingAnalysis.size > 0;
    if (accountReady) {
      showTickets(currentTickets);
    }
  }
}

async function loadTickets() {
  // Keep refresh separate from analysis so an older GET cannot replace a new result.
  if (!accountReady || ticketsLoading || pendingAnalysis.size > 0) {
    return;
  }
  ticketsLoading = true;
  refreshTickets.disabled = true;
  showTickets(currentTickets);
  inboxMessage.textContent = "Loading your inbox…";
  let refreshError = "";

  try {
    // The server decides which tickets belong to the signed-in account.
    const response = await fetch("/api/tickets");
    if (response.status === 401) {
      accountReady = false;
      logoutButton.disabled = true;
      currentTickets = [];
      ticketList.textContent = "";
      window.location.replace("/login.html");
      return;
    }

    const data = await response.json();
    if (!response.ok) {
      refreshError = data.message || "Your inbox could not be loaded. Please try refreshing it.";
      return;
    }
    currentTickets = data.tickets;
    currentTickets.forEach(function (ticket) {
      if (!pendingAnalysis.has(ticket.id)) {
        delete analysisMessages[ticket.id];
      }
    });
  } catch (error) {
    refreshError = "Your inbox could not be loaded. Check your connection, then try refreshing it.";
  } finally {
    ticketsLoading = false;
    refreshTickets.disabled = !accountReady || pendingAnalysis.size > 0;
    if (accountReady) {
      showTickets(currentTickets);
      if (refreshError) {
        inboxMessage.textContent = refreshError;
      }
    }
  }
}

async function logOut() {
  logoutButton.disabled = true;
  dashboardMessage.textContent = "Signing out…";
  dashboardMessage.hidden = false;

  try {
    const response = await fetch("/api/logout", { method: "POST" });
    const data = await response.json();
    if (!response.ok) {
      dashboardMessage.textContent = data.message || "You could not be signed out. Please try again.";
      return;
    }

    window.location.replace("/login.html");
  } catch (error) {
    dashboardMessage.textContent = "You could not be signed out. Check that the server is running, then try again.";
  } finally {
    logoutButton.disabled = false;
  }
}

logoutButton.addEventListener("click", logOut);
refreshTickets.addEventListener("click", loadTickets);
loadAccount();

// A Back navigation can restore an old page; verify the session again in that case.
window.addEventListener("pageshow", function (event) {
  if (event.persisted) {
    loadAccount();
  }
});
