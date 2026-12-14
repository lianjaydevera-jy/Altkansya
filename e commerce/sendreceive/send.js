import {
  addTransaction,
  amountToCentavos,
  formatMoney,
  loadState,
  renderLedgerRows,
  showFeedback
} from "../cash-wallet.js";
import { showReceipt } from "../forReceipt/receipt.js";
import {
  DEMO_ACCOUNTS,
  findDemoRecipient,
  getCurrentDemoAccount
} from "../demo-auth.js";

let state = null;
const form = document.getElementById("send-form");
const nameEl = document.getElementById("send-name");
const identifierEl = document.getElementById("send-handle");
const amountEl = document.getElementById("send-amount");
const noteEl = document.getElementById("send-note");
const feedbackEl = document.getElementById("send-feedback");
const submitButton = form.querySelector('button[type="submit"]');
const recipientChips = document.getElementById("recipient-chips");
const recipientNameOptions = document.getElementById("recipient-name-options");
const recipientIdentifierOptions = document.getElementById("recipient-identifier-options");
const currentAccount = getCurrentDemoAccount();
const currentEmail = currentAccount ? currentAccount.email.trim().toLowerCase() : "";

const recipientAccounts = DEMO_ACCOUNTS.filter(
  account => account.email.trim().toLowerCase() !== currentEmail
);

recipientAccounts.forEach(account => {
  const recipientButton = document.createElement("button");
  recipientButton.type = "button";
  recipientButton.className = "chip-btn";
  recipientButton.dataset.name = account.fullName;
  recipientButton.dataset.identifier = account.phoneNumber;
  recipientButton.textContent = account.fullName;
  recipientButton.addEventListener("click", () => {
    nameEl.value = account.fullName;
    identifierEl.value = account.phoneNumber;
  });
  recipientChips.append(recipientButton);

  const nameOption = document.createElement("option");
  nameOption.value = account.fullName;
  recipientNameOptions.append(nameOption);

  [account.phoneNumber, account.handle].filter(Boolean).forEach(identifier => {
    const identifierOption = document.createElement("option");
    identifierOption.value = identifier;
    recipientIdentifierOptions.append(identifierOption);
  });
});

identifierEl.addEventListener("change", () => {
  const recipient = findDemoRecipient("", identifierEl.value);
  if (recipient) nameEl.value = recipient.fullName;
});

function renderSendPage() {
  document.getElementById("balance-display").textContent = formatMoney(state.balance);
  const sentTransactions = state.transactions.filter(transaction => transaction.type === "send");
  const sentTotal = sentTransactions.reduce((sum, transaction) => sum + transaction.amount, 0);

  document.getElementById("sent-total").textContent = `−${formatMoney(sentTotal)}`;
  document.getElementById("sent-count").textContent =
    `${sentTransactions.length} outgoing transfers`;
  renderLedgerRows(
    document.getElementById("sent-ledger-body"),
    state.transactions,
    "send"
  );
}

document.querySelectorAll("#amount-chips .chip-btn").forEach(button => {
  button.addEventListener("click", () => {
    amountEl.value = button.dataset.amount;
  });
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submitButton.disabled) return;

  const name = nameEl.value.trim();
  const identifier = identifierEl.value.trim();
  const amount = amountToCentavos(amountEl.value);
  const note = noteEl.value.trim();

  if (!identifier) {
    showFeedback(feedbackEl, "Please enter a recipient phone number or handle.", "error");
    return;
  }
  if (!amount) {
    showFeedback(feedbackEl, "Please enter an amount greater than ₱0.00.", "error");
    return;
  }

  const recipient = findDemoRecipient(name, identifier);
  if (!recipient) {
    showFeedback(feedbackEl, "Account not found.", "error");
    return;
  }

  submitButton.disabled = true;
  try {
    const result = await addTransaction(
      "send",
      "Altkansya transfer",
      amount,
      {
        counterparty: `${recipient.fullName} (${recipient.phoneNumber})`,
        note: note || "Direct transfer",
        recipientPhoneNumber: recipient.phoneNumber
      }
    );

    if (!result.ok) {
      showFeedback(feedbackEl, result.error, "error");
      return;
    }

    state = result.state;
    renderSendPage();
    showReceipt(result.transaction);
    showFeedback(feedbackEl, `Sent ${formatMoney(amount)} to ${recipient.fullName}.`, "success");
    form.reset();
  } catch (error) {
    showFeedback(feedbackEl, error.message || "Could not save this transfer.", "error");
  } finally {
    submitButton.disabled = false;
  }
});

async function initializeSendPage() {
  submitButton.disabled = true;
  try {
    state = await loadState();
    renderSendPage();
    submitButton.disabled = false;
  } catch (error) {
    showFeedback(feedbackEl, error.message || "Could not load wallet data.", "error");
  }
}

initializeSendPage();
