import { verifyCurrentDemoPin } from "./demo-auth.js";

let pinDialog;

function createPinDialog() {
  const dialog = document.createElement("dialog");
  dialog.className = "pin-confirmation";
  dialog.setAttribute("aria-labelledby", "transaction-pin-title");
  dialog.innerHTML = `
    <form class="pin-form" novalidate>
      <div class="pin-brand">
        <img src="../assets/altkansya-logo.png" alt="Altkansya">
      </div>
      <h2 id="transaction-pin-title">Confirm your PIN</h2>
      <p>Enter your 4-digit PIN to continue.</p>
      <label for="transaction-pin-input">PIN</label>
      <input
        id="transaction-pin-input"
        type="password"
        inputmode="numeric"
        autocomplete="off"
        maxlength="4"
        aria-describedby="transaction-pin-error"
        required
      />
      <p id="transaction-pin-error" class="pin-error" role="alert"></p>
      <div class="pin-actions">
        <button type="button" class="btn btn-secondary" data-pin-cancel>Cancel</button>
        <button type="submit" class="btn btn-primary">Confirm</button>
      </div>
    </form>`;
  document.body.append(dialog);
  return dialog;
}

export function confirmTransactionPin() {
  if (!pinDialog) pinDialog = createPinDialog();
  const form = pinDialog.querySelector("form");
  const input = pinDialog.querySelector("#transaction-pin-input");
  const error = pinDialog.querySelector("#transaction-pin-error");
  const cancelButton = pinDialog.querySelector("[data-pin-cancel]");

  return new Promise(resolve => {
    let authorized = false;
    const handleSubmit = event => {
      event.preventDefault();
      if (!/^\d{4}$/.test(input.value)) {
        error.textContent = "Enter your 4-digit PIN.";
      } else if (!verifyCurrentDemoPin(input.value)) {
        error.textContent = "Incorrect PIN. Try again.";
      } else {
        authorized = true;
        pinDialog.close();
      }

      if (!authorized) {
        input.value = "";
        input.focus();
      }
    };
    const handleCancel = () => pinDialog.close();
    const handleClose = () => {
      form.removeEventListener("submit", handleSubmit);
      cancelButton.removeEventListener("click", handleCancel);
      input.value = "";
      resolve(authorized);
    };

    error.textContent = "";
    form.addEventListener("submit", handleSubmit);
    cancelButton.addEventListener("click", handleCancel);
    pinDialog.addEventListener("close", handleClose, { once: true });
    pinDialog.showModal();
    input.focus();
  });
}
