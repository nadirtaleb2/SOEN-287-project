const authForm = document.getElementById("auth-form");
const authSubmit = document.getElementById("auth-submit");
const formResult = document.getElementById("form-result");

async function submitAccount(event) {
  event.preventDefault();
  if (authSubmit.disabled || !authForm.reportValidity()) {
    return;
  }

  const email = authForm.querySelector('input[name="email"]').value.trim();
  const password = authForm.querySelector('input[name="password"]').value;
  const isLogin = authForm.getAttribute("action") === "/api/login";

  authSubmit.disabled = true;
  formResult.textContent = isLogin ? "Signing in…" : "Creating your account…";
  formResult.hidden = false;

  try {
    const response = await fetch(authForm.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password })
    });
    const data = await response.json();
    formResult.hidden = false;

    if (!response.ok) {
      formResult.textContent = data.message || "The request could not be completed. Please try again.";
      return;
    }

    if (isLogin) {
      window.location.href = "/dashboard";
      return;
    }

    formResult.textContent = data.message;
    authForm.reset();
  } catch (error) {
    formResult.textContent = "FeedDev could not complete this request. Check that the server is running and try again.";
    formResult.hidden = false;
  } finally {
    authSubmit.disabled = false;
  }
}

authForm.addEventListener("submit", submitAccount);
authForm.addEventListener("input", function () {
  formResult.textContent = "";
  formResult.hidden = true;
});

// Keep the button disabled until the handler can send the form safely as JSON.
authSubmit.disabled = false;
