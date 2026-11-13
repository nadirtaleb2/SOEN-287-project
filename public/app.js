const messageInput = document.getElementById("feedback-message");
const messageCount = document.getElementById("message-count");

function updateMessageCount() {
  const message = messageInput.value;
  messageCount.textContent = message.length + " / " + messageInput.maxLength + " characters";

  // Spaces count on screen, but cannot satisfy the minimum message length.
  messageInput.setCustomValidity("");
  if (message.length > 0 && message.trim().length < messageInput.minLength) {
    messageInput.setCustomValidity("Please write at least 10 characters, excluding spaces at the beginning and end.");
  }
}

if (messageInput) {
  messageInput.addEventListener("input", updateMessageCount);
  updateMessageCount();
}

const previewForm = document.getElementById("preview-form");
const formResult = document.getElementById("form-result");

if (previewForm) {
  previewForm.addEventListener("submit", function (event) {
    // These previews check input without sending or storing it.
    event.preventDefault();

    if (messageInput) {
      updateMessageCount();
      if (!previewForm.reportValidity()) {
        return;
      }
    }

    formResult.textContent = "Form checked. Nothing has been sent or saved.";
    formResult.hidden = false;
  });

  previewForm.addEventListener("input", function () {
    formResult.hidden = true;
  });

  // Enable checking only after the handler that prevents submission is ready.
  document.getElementById("preview-submit").disabled = false;
}
