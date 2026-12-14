import { authenticateDemoAccount } from "../demo-auth.js";

const form = document.querySelector(".login-form:not(.signup-form)");

function setError(input, message) {
  input.classList.toggle("invalid", Boolean(message));
  document.querySelector(`#${input.id}-error`).textContent = message;
}

function formatLockoutMessage(lockedUntil) {
  const minutes = Math.max(1, Math.ceil((lockedUntil - Date.now()) / 60000));
  return `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

form?.addEventListener("submit", event => {
  event.preventDefault();

  const email = document.querySelector("#email");
  const password = document.querySelector("#password");
  const status = document.querySelector("#login-status");

  setError(email, email.validity.valueMissing
    ? "Please enter your email."
    : email.validity.typeMismatch
      ? "Please enter a valid email address."
      : "");
  setError(password, password.validity.valueMissing ? "Please enter your password." : "");

  if (!form.checkValidity()) {
    status.textContent = "";
    return;
  }

  let result;
  try {
    result = authenticateDemoAccount(email.value, password.value);
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : String(error);
    return;
  }
  if (result.lockedUntil) {
    status.textContent = formatLockoutMessage(result.lockedUntil);
    return;
  }
  if (!result.account) {
    const remaining = result.attemptsRemaining;
    status.textContent =
      `Incorrect email or password. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`;
    return;
  }

  location.replace("../dashboard-profile/profile%20nd%20home.html");
});
