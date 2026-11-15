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

async function loadAccount() {
  accountReady = false;
  logoutButton.disabled = true;
  refreshTickets.disabled = true;
  accountEmail.textContent = "Checking your account…";
  feedbackLink.value = "";
  openFeedbackLink.hidden = true;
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
    const aiState = document.createElement("p");
    aiState.className = "hint";
    aiState.textContent = "AI: Not analyzed";

    item.appendChild(heading);
    item.appendChild(date);
    item.appendChild(message);
    item.appendChild(aiState);
    ticketList.appendChild(item);
  });
}

async function loadTickets() {
  if (!accountReady || ticketsLoading) {
    return;
  }
  ticketsLoading = true;
  refreshTickets.disabled = true;
  ticketList.textContent = "";
  inboxMessage.textContent = "Loading your inbox…";

  try {
    // The server decides which tickets belong to the signed-in account.
    const response = await fetch("/api/tickets");
    if (response.status === 401) {
      accountReady = false;
      logoutButton.disabled = true;
      window.location.replace("/login.html");
      return;
    }

    const data = await response.json();
    if (!response.ok) {
      inboxMessage.textContent = data.message || "Your inbox could not be loaded. Please try refreshing it.";
      return;
    }
    showTickets(data.tickets);
  } catch (error) {
    inboxMessage.textContent = "Your inbox could not be loaded. Check your connection, then try refreshing it.";
  } finally {
    ticketsLoading = false;
    refreshTickets.disabled = !accountReady;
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
