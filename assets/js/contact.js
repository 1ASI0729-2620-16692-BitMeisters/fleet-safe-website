/*
 * Endpoint that receives the sales requests, for example "https://formspree.io/f/<form id>".
 * While it is empty the form validates the fields but does not send anything.
 */
const CONTACT_ENDPOINT = "";
const SEND_TIMEOUT_MS = 15000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const contactForm = document.querySelector("#contact-form");
const submitButton = contactForm.querySelector(".contact-submit");
const statusMessage = document.querySelector("#contact-status");
const fields = [...contactForm.querySelectorAll(".field input, .field textarea")];

/* Setting data-i18n lets setLanguage() in legal.js translate the message again. */
function showMessage(element, key) {
  element.dataset.i18n = key;
  element.textContent = t(key);
}

function showStatus(key, type = "info") {
  statusMessage.dataset.type = type;
  showMessage(statusMessage, key);
}

function isValid(field) {
  if (field.name === "fleetSize")
    return /^\d+$/.test(field.value) && Number(field.value) >= 1;
  const value = field.value.trim();
  if (field.name === "email") return EMAIL_PATTERN.test(value);
  return value.length > 0;
}

function validateField(field) {
  const valid = isValid(field);
  const error = document.getElementById(field.id + "-error");
  field.setAttribute("aria-invalid", String(!valid));
  error.hidden = valid;
  if (!valid) showMessage(error, error.dataset.errorKey);
  return valid;
}

fields.forEach((field) =>
  field.addEventListener("input", () => {
    if (field.getAttribute("aria-invalid") === "true") validateField(field);
  }),
);

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;
  const invalid = fields.filter((field) => !validateField(field));
  if (invalid.length) {
    showStatus("contact.status.invalid", "error");
    invalid[0].focus();
    return;
  }
  if (!CONTACT_ENDPOINT) {
    showStatus("contact.status.unavailable", "error");
    return;
  }
  const data = new FormData(contactForm);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
  submitButton.disabled = true;
  showStatus("contact.status.sending");
  try {
    const response = await fetch(CONTACT_ENDPOINT, {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    contactForm.reset();
    fields.forEach((field) => field.removeAttribute("aria-invalid"));
    showStatus("contact.status.success", "success");
  } catch (_) {
    showStatus("contact.status.error", "error");
  } finally {
    clearTimeout(timeout);
    submitButton.disabled = false;
  }
});
