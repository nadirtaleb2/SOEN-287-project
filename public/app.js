// Handles public customer feedback form.

const feedbackForm = document.getElementById("feedback-form");
const feedbackSubmit = document.getElementById("feedback-submit");
const feedbackContext = document.getElementById("feedback-context");
// Updaetes character counter as someone types
const messageInput = document.getElementById("feedback-message");
// Submites feedback when the form is submitted
const messageCount = document.getElementById("message-count");
const formResult = document.getElementById("form-result");
let feedbackUrl = "";
let ownerReady = false;

// Client side validation
function updateMessageCount() {
  const message = messageInput.value;
  messageCount.textContent = message.length + " / " + messageInput.maxLength + " characters";

  // Spaces count on screen, but cannot satisfy the minimum message length.
  messageInput.setCustomValidity("");
  if (message.length > 0 && message.trim().length < messageInput.minLength) {
    messageInput.setCustomValidity("Please write at least 10 characters, excluding spaces at the beginning and end.");
  } else if (message.length > messageInput.maxLength) {
    messageInput.setCustomValidity("Please keep your feedback within 2,000 characters.");
  }
}

// Identifying the devlopper receiving the feedback 
async function loadFeedbackOwner() {
  const ownerId = new URLSearchParams(window.location.search).get("owner"); // 1.retrieves owner id from URL
  if (!ownerId) {
    feedbackContext.textContent = "Use the feedback link shared by your developer to send them feedback.";
    return;
  }

  feedbackUrl = "/api/feedback/" + encodeURIComponent(ownerId);
  try {
    const response = await fetch(feedbackUrl);
    const data = await response.json();
    if (!response.ok || data.available !== true) {
      feedbackContext.textContent = data.message || "This feedback link is not available. Please ask the developer for a new link.";
      return;
    }
    // Reveals the form after server.js returns true 
    feedbackForm.action = feedbackUrl;
    ownerReady = true;
    feedbackForm.hidden = false;
    feedbackSubmit.disabled = false;
    feedbackContext.textContent = "Your feedback will be sent to the developer who shared this link.";
  } catch (error) {
    feedbackContext.textContent = "This feedback link could not be checked. Check your connection and reload the page.";
  }
}

// Customer submitting feedback
async function submitFeedback(event) {
  event.preventDefault();
  if (!ownerReady || feedbackSubmit.disabled) {
    return;
  }
  updateMessageCount();
  if (!feedbackForm.reportValidity()) {
    return;
  }

  feedbackSubmit.disabled = true;
  formResult.textContent = "Submitting your feedback…";
  formResult.hidden = false;
  try { // Sends category and message to the public feedback POST route in server.js
    const response = await fetch(feedbackUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: document.getElementById("category").value,
        message: messageInput.value
      })
    });
    const data = await response.json();
    formResult.hidden = false;
    if (response.status !== 201) {
      formResult.textContent = data.message || "Feedback could not be submitted. Please try again.";
      return;
    }

    feedbackForm.reset();
    updateMessageCount();
    formResult.textContent = data.message;
  } catch (error) {
    formResult.textContent = "FeedDev could not confirm your submission. Check your connection before trying again.";
    formResult.hidden = false;
  } finally {
    feedbackSubmit.disabled = false;
  }
}

if (feedbackForm) {
  messageInput.addEventListener("input", updateMessageCount);
  feedbackForm.addEventListener("submit", submitFeedback);
  feedbackForm.addEventListener("input", function () {
    formResult.hidden = true;
  });
  updateMessageCount();
  // Verify the developer only after the submit handler is ready.
  loadFeedbackOwner();
}
