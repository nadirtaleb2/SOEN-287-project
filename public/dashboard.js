const accountEmail = document.getElementById("account-email");
const logoutButton = document.getElementById("logout-button");
const dashboardMessage = document.getElementById("dashboard-message");
const feedbackLink = document.getElementById("feedback-link");
const openFeedbackLink = document.getElementById("open-feedback-link");
const refreshTickets = document.getElementById("refresh-tickets");
const inboxMessage = document.getElementById("inbox-message");
const ticketList = document.getElementById("ticket-list");
const statusFilter = document.getElementById("status-filter");
const categoryFilter = document.getElementById("category-filter");
const ticketActionMessage = document.getElementById("ticket-action-message");
const ticketStatuses = ["New", "In Review", "Planned", "Completed"];
let accountReady = false;
let ticketsLoading = false;
let currentTickets = [];
let pendingTicketChange = null;
const pendingAnalysis = new Set();
const analysisMessages = {};
const statusDrafts = {};

async function loadAccount() {
  accountReady = false;
  logoutButton.disabled = true;
  refreshTickets.disabled = true;
  statusFilter.disabled = true;
  categoryFilter.disabled = true;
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
  statusFilter.disabled = !accountReady;
  categoryFilter.disabled = !accountReady;
  if (tickets.length === 0) {
    inboxMessage.textContent = "No feedback yet. Share your public form link to collect feedback.";
    return;
  }

  // Filters change only the display; the server already selected this owner's records.
  const visibleTickets = tickets.filter(function (ticket) {
    return (statusFilter.value === "" || ticket.status === statusFilter.value) &&
      (categoryFilter.value === "" || ticket.category === categoryFilter.value);
  });
  if (visibleTickets.length === 0) {
    inboxMessage.textContent = "No tickets match these filters. Try another status or category.";
    return;
  }

  inboxMessage.textContent = "Showing " + visibleTickets.length + " of " + tickets.length + " feedback message(s).";
  visibleTickets.forEach(function (ticket) {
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
    addTicketControls(item, ticket);
    addAiAnalysis(item, ticket);
    ticketList.appendChild(item);
  });
}

function addTicketControls(item, ticket) {
  const busy = !accountReady || ticketsLoading || pendingAnalysis.size > 0 || pendingTicketChange !== null;
  const controls = document.createElement("div");
  controls.className = "ticket-controls";
  const label = document.createElement("label");
  label.htmlFor = "ticket-status-" + ticket.id;
  label.textContent = "Ticket status";
  const select = document.createElement("select");
  select.id = label.htmlFor;
  select.disabled = busy;
  ticketStatuses.forEach(function (status) {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = status;
    select.appendChild(option);
  });
  select.value = statusDrafts[ticket.id] || ticket.status;
  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent = select.value !== ticket.status ? "Unsaved status change." : "";
  const actions = document.createElement("div");
  actions.className = "actions";
  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.id = "save-status-" + ticket.id;
  saveButton.textContent = pendingTicketChange && pendingTicketChange.id === ticket.id && pendingTicketChange.action === "save" ? "Saving…" : "Save status";
  saveButton.disabled = busy || select.value === ticket.status;
  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.id = "delete-ticket-" + ticket.id;
  deleteButton.textContent = pendingTicketChange && pendingTicketChange.id === ticket.id && pendingTicketChange.action === "delete" ? "Deleting…" : "Delete";
  deleteButton.disabled = busy;

  select.addEventListener("change", function () {
    // Keep unsaved selections when an AI result, filter, or refresh rebuilds the cards.
    if (select.value === ticket.status) {
      delete statusDrafts[ticket.id];
    } else {
      statusDrafts[ticket.id] = select.value;
    }
    hint.textContent = select.value !== ticket.status ? "Unsaved status change." : "";
    saveButton.disabled = busy || select.value === ticket.status;
    ticketActionMessage.hidden = true;
  });
  saveButton.addEventListener("click", function () { changeTicket(ticket.id, "save"); });
  deleteButton.addEventListener("click", function () { changeTicket(ticket.id, "delete"); });
  actions.appendChild(saveButton);
  actions.appendChild(deleteButton);
  controls.appendChild(label);
  controls.appendChild(select);
  controls.appendChild(hint);
  controls.appendChild(actions);
  item.appendChild(controls);
}

async function changeTicket(ticketId, action) {
  if (!accountReady || ticketsLoading || pendingAnalysis.size > 0 || pendingTicketChange !== null) {
    return;
  }
  const ticket = currentTickets.find(function (record) { return record.id === ticketId; });
  if (!ticket) {
    return;
  }
  const status = statusDrafts[ticketId] || ticket.status;
  if (action === "save" && (status === ticket.status || !ticketStatuses.includes(status))) {
    return;
  }
  if (action === "delete" && !window.confirm("Delete this ticket and its saved AI analysis? This cannot be undone.")) {
    return;
  }

  pendingTicketChange = { id: ticketId, action: action };
  refreshTickets.disabled = true;
  ticketActionMessage.textContent = action === "save" ? "Saving ticket status…" : "Deleting ticket…";
  ticketActionMessage.hidden = false;
  showTickets(currentTickets);
  try {
    const options = { method: action === "save" ? "PATCH" : "DELETE" };
    if (action === "save") {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify({ status: status });
    }
    const response = await fetch("/api/tickets/" + encodeURIComponent(ticketId), options);
    if (response.status === 401) {
      accountReady = false;
      logoutButton.disabled = true;
      statusFilter.disabled = true;
      categoryFilter.disabled = true;
      ticketList.textContent = "";
      window.location.replace("/login.html");
      return;
    }
    const data = await response.json();
    if (!response.ok) {
      ticketActionMessage.textContent = data.message || "The ticket could not be changed. Please try again.";
      return;
    }

    if (action === "save") {
      if (!data.ticket || data.ticket.id !== ticketId || !ticketStatuses.includes(data.ticket.status)) {
        throw new Error("The saved status could not be confirmed.");
      }
      // Merge only the saved status, preserving any AI result already displayed.
      currentTickets.forEach(function (record) {
        if (record.id === ticketId) {
          record.status = data.ticket.status;
        }
      });
    } else {
      if (data.ticketId !== ticketId) {
        throw new Error("The deletion could not be confirmed.");
      }
      currentTickets = currentTickets.filter(function (record) { return record.id !== ticketId; });
      delete analysisMessages[ticketId];
    }
    delete statusDrafts[ticketId];
    ticketActionMessage.textContent = data.message;
  } catch (error) {
    ticketActionMessage.textContent = "The change could not be confirmed. Check your connection and refresh your inbox before trying again.";
  } finally {
    pendingTicketChange = null;
    refreshTickets.disabled = !accountReady || ticketsLoading || pendingAnalysis.size > 0;
    if (accountReady) {
      showTickets(currentTickets);
      // A removed card cannot keep focus; return to its status control or the filters.
      if (!document.activeElement || document.activeElement === document.body) {
        const nextControl = document.getElementById((action === "save" ? "ticket-status-" : "delete-ticket-") + ticketId);
        if (nextControl && !nextControl.disabled) {
          nextControl.focus();
        } else {
          statusFilter.focus();
        }
      }
    }
  }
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
    analyzeButton.disabled = !accountReady || ticketsLoading || pendingTicketChange !== null;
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
  if (!accountReady || ticketsLoading || pendingTicketChange !== null || pendingAnalysis.has(ticketId) || !ticket || ticket.ai.state === "analyzed") {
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
    refreshTickets.disabled = !accountReady || ticketsLoading || pendingAnalysis.size > 0 || pendingTicketChange !== null;
    if (accountReady) {
      showTickets(currentTickets);
    }
  }
}

async function loadTickets() {
  // Keep refresh separate from analysis so an older GET cannot replace a new result.
  if (!accountReady || ticketsLoading || pendingAnalysis.size > 0 || pendingTicketChange !== null) {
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
    refreshTickets.disabled = !accountReady || pendingAnalysis.size > 0 || pendingTicketChange !== null;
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
statusFilter.addEventListener("change", function () { showTickets(currentTickets); });
categoryFilter.addEventListener("change", function () { showTickets(currentTickets); });
loadAccount();

// A Back navigation can restore an old page; verify the session again in that case.
window.addEventListener("pageshow", function (event) {
  if (event.persisted) {
    loadAccount();
  }
});
