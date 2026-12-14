const signupForm = document.querySelector(".signup-form");

function setError(input, message) {
  input.classList.toggle("invalid", Boolean(message));
  document.querySelector(`#${input.id}-error`).textContent = message;
}

signupForm?.addEventListener("submit", event => {
  event.preventDefault();

  const name = document.querySelector("#full-name");
  const email = document.querySelector("#signup-email");
  const password = document.querySelector("#signup-password");
  const confirmPassword = document.querySelector("#confirm-password");
  const pin = document.querySelector("#signup-pin");
  const status = document.querySelector("#signup-status");
  const passwordsMatch = password.value === confirmPassword.value;
  const hasUppercase = /[A-Z]/.test(password.value);
  const hasLowercase = /[a-z]/.test(password.value);
  const hasNumber = /[0-9]/.test(password.value);
  let passwordError = "";

  setError(name, name.validity.valueMissing ? "Please enter your name." : "");
  setError(email, email.validity.valueMissing
    ? "Please enter your email."
    : email.validity.typeMismatch
      ? "Please enter a valid email address."
      : "");
  if (password.validity.valueMissing) {
    passwordError = "Please enter a password.";
  } else if (password.value.length < 8) {
    passwordError = "Password must be at least 8 characters.";
  } else if (!hasUppercase) {
    passwordError = "Include at least one uppercase letter.";
  } else if (!hasLowercase) {
    passwordError = "Include at least one lowercase letter.";
  } else if (!hasNumber) {
    passwordError = "Include at least one number.";
  }
  setError(password, passwordError);
  setError(confirmPassword, confirmPassword.validity.valueMissing
    ? "Please confirm your password."
    : !passwordsMatch
      ? "Passwords don't match."
      : "");
  setError(pin, pin.validity.valueMissing
    ? "Please enter a 4-digit PIN."
    : pin.validity.patternMismatch
      ? "PIN must contain exactly 4 digits."
      : "");

  if (!signupForm.checkValidity() || !passwordsMatch) {
    status.textContent = "";
    return;
  }

  status.textContent = "Account successfully created";
  signupForm.reset();
});
