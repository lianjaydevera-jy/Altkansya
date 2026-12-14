import {
  formatMoney,
  renderLedgerRows,
  showFeedback
} from "../cash-wallet.js";
import { loadAccountState } from "../account-store.js";

let state = null;
const feedbackEl = document.getElementById("receive-feedback");

function renderReceivePage() {
  document.getElementById("balance-display").textContent = formatMoney(state.balance);
  const receivedTransactions = state.transactions.filter(
    transaction => transaction.type === "receive"
  );
  const receivedTotal = receivedTransactions.reduce(
    (sum, transaction) => sum + transaction.amount,
    0
  );

  document.getElementById("received-total").textContent = `+${formatMoney(receivedTotal)}`;
  document.getElementById("received-count").textContent =
    `${receivedTransactions.length} incoming transfers`;
  renderLedgerRows(
    document.getElementById("received-ledger-body"),
    state.transactions,
    "receive"
  );
}

async function initializeReceivePage() {
  try {
    const accountState = await loadAccountState();
    state = accountState.wallet;
    document.getElementById("receive-handler").textContent =
      accountState.user.displayName || accountState.user.fullName || "—";
    document.getElementById("receive-mobile").textContent =
      accountState.user.phoneNumber || "—";
    renderReceivePage();
  } catch (error) {
    showFeedback(feedbackEl, error.message || "Could not load wallet data.", "error");
  }
}

initializeReceivePage();
