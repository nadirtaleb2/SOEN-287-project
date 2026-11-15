const accountEmail = document.getElementById("account-email");
const logoutButton = document.getElementById("logout-button");
const dashboardMessage = document.getElementById("dashboard-message");

async function loadAccount() {
  logoutButton.disabled = true;
  accountEmail.textContent = "Checking your account…";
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
    logoutButton.disabled = false;
  } catch (error) {
    dashboardMessage.textContent = "Your account could not be loaded. Check that the server is running, then reload the page.";
    dashboardMessage.hidden = false;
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
loadAccount();

// A Back navigation can restore an old page; verify the session again in that case.
window.addEventListener("pageshow", function (event) {
  if (event.persisted) {
    loadAccount();
  }
});
