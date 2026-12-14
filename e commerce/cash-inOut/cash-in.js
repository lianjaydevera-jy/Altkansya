
import {
  loadState,
  formatMoney,
  amountToCentavos,
  addTransaction,
  showFeedback,
  renderTransactions
} from "../cash-wallet.js";
import { showReceipt } from "../forReceipt/receipt.js";

let state = null;

const form = document.getElementById("cash-in-form");
const methodEl = document.getElementById("cash-in-method");
const amountEl = document.getElementById("cash-in-amount");
const feedbackEl = document.getElementById("cash-in-feedback");
const submitButton = form.querySelector('button[type="submit"]');
submitButton.disabled = true;

function renderCashInPage() {
  document.getElementById("balance-display").textContent =
    formatMoney(state.balance);

  const transactions = state.transactions.filter(
    transaction => transaction.type === "cash_in"
  );

  const total = transactions.reduce(
    (sum, transaction) => sum + transaction.amount,
    0
  );

  document.getElementById("cash-in-total").textContent =
    formatMoney(total);

  document.getElementById("cash-in-count").textContent =
    `${transactions.length} deposits`;

  renderTransactions(
    document.getElementById("cash-in-ledger"),
    state.transactions,
    "cash_in"
  );
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const submitButton = form.querySelector('button[type="submit"]');
  if (submitButton.disabled) return;

  const method = methodEl.value;
  const amount = amountToCentavos(amountEl.value);

  if (!method) {
    showFeedback(
      feedbackEl,
      "Please select a deposit method.",
      "error"
    );
    return;
  }

  if (amount <= 0) {
    showFeedback(
      feedbackEl,
      "Please enter a valid amount.",
      "error"
    );
    return;
  }

  submitButton.disabled = true;
  try {
    const result = await addTransaction(
      "cash_in",
      method,
      amount
    );

    if (!result.ok) {
      showFeedback(feedbackEl, result.error, "error");
      return;
    }

    state = result.state;
    showReceipt(result.transaction);
    showFeedback(
      feedbackEl,
      `Successfully added ${formatMoney(amount)} through ${method}.`,
      "success"
    );

    form.reset();
    renderCashInPage();
  } catch (error) {
    showFeedback(feedbackEl, error.message || "Could not save this transaction.", "error");
  } finally {
    submitButton.disabled = false;
  }
});

async function initializeCashInPage() {
  try {
    state = await loadState();
    renderCashInPage();
    submitButton.disabled = false;
  } catch (error) {
    showFeedback(feedbackEl, error.message || "Could not load wallet data.", "error");
  }
}

initializeCashInPage();