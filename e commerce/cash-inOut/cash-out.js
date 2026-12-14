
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

const form = document.getElementById("cash-out-form");
const methodEl = document.getElementById("cash-out-method");
const amountEl = document.getElementById("cash-out-amount");
const feedbackEl = document.getElementById("cash-out-feedback");
const submitButton = form.querySelector('button[type="submit"]');
submitButton.disabled = true;

function renderCashOutPage() {
  document.getElementById("balance-display").textContent =
    formatMoney(state.balance);

  const transactions = state.transactions.filter(
    transaction => transaction.type === "cash_out"
  );

  const total = transactions.reduce(
    (sum, transaction) => sum + transaction.amount,
    0
  );

  document.getElementById("cash-out-total").textContent =
    formatMoney(total);

  document.getElementById("cash-out-count").textContent =
    `${transactions.length} withdrawals`;

  renderTransactions(
    document.getElementById("cash-out-ledger"),
    state.transactions,
    "cash_out"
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
      "Please select a withdrawal method.",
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

  if (amount > state.balance) {
    showFeedback(
      feedbackEl,
      `Insufficient funds. Your available balance is ${formatMoney(state.balance)}.`,
      "error"
    );
    return;
  }

  submitButton.disabled = true;
  try {
    const result = await addTransaction(
      "cash_out",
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
      `Successfully withdrew ${formatMoney(amount)} through ${method}.`,
      "success"
    );

    form.reset();
    renderCashOutPage();
  } catch (error) {
    showFeedback(feedbackEl, error.message || "Could not save this transaction.", "error");
  } finally {
    submitButton.disabled = false;
  }
});

async function initializeCashOutPage() {
  try {
    state = await loadState();
    renderCashOutPage();
    submitButton.disabled = false;
  } catch (error) {
    showFeedback(feedbackEl, error.message || "Could not load wallet data.", "error");
  }
}

initializeCashOutPage();