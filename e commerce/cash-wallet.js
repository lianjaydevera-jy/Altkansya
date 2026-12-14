import { loadAccountState, recordWalletTransaction } from "./account-store.js";
import { confirmTransactionPin } from "./pin-confirmation.js";

export async function loadState() {
  const { wallet } = await loadAccountState();
  return wallet;
}

export async function addTransaction(type, method, amount, details = {}) {
  const pinConfirmed = await confirmTransactionPin();
  if (!pinConfirmed) {
    return { ok: false, error: "Transaction cancelled because PIN verification is required." };
  }

  const result = await recordWalletTransaction({
    type,
    method,
    amount,
    counterparty: details.counterparty || "",
    note: details.note || "",
    recipientPhoneNumber: details.recipientPhoneNumber || ""
  });

  if (!result.ok) return result;

  return {
    ok: true,
    transaction: result.transaction,
    state: result.wallet
  };
}

export function formatMoney(centavos) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(centavos / 100);
}

export function amountToCentavos(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount * 100);
}

export function showFeedback(element, message, type) {
  element.textContent = message;
  element.className = `feedback is-visible feedback--${type}`;
}

export function renderTransactions(element, transactions, type) {
  element.replaceChildren();
  const filtered = transactions.filter(transaction => transaction.type === type);

  if (filtered.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "No transactions yet.";
    cell.style.textAlign = "center";
    row.append(cell);
    element.append(row);
    return;
  }

  filtered.forEach(transaction => {
    const row = document.createElement("tr");
    const methodCell = document.createElement("td");
    const dateCell = document.createElement("td");
    const statusCell = document.createElement("td");
    const amountCell = document.createElement("td");

    methodCell.textContent = transaction.method || "—";
    dateCell.textContent = transaction.date;
    statusCell.textContent = transaction.status;
    amountCell.className = `text-right ${type === "cash_in" ? "amount-in" : "amount-out"}`;
    amountCell.textContent =
      `${type === "cash_in" ? "+" : "−"}${formatMoney(transaction.amount)}`;

    row.append(methodCell, dateCell, statusCell, amountCell);
    element.append(row);
  });
}

export function renderLedgerRows(element, transactions, type) {
  element.replaceChildren();
  const filtered = transactions.filter(transaction => transaction.type === type);

  if (filtered.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.textContent = "No transactions yet.";
    cell.style.textAlign = "center";
    row.append(cell);
    element.append(row);
    return;
  }

  filtered.forEach(transaction => {
    const row = document.createElement("tr");
    const typeCell = document.createElement("td");
    const counterpartyCell = document.createElement("td");
    const noteCell = document.createElement("td");
    const dateCell = document.createElement("td");
    const amountCell = document.createElement("td");

    counterpartyCell.textContent = transaction.counterparty || "—";
    typeCell.textContent = type === "send" ? "Sent" : "Received";
    noteCell.textContent = transaction.note || "—";
    dateCell.textContent = transaction.date;
    amountCell.className = `text-right num ${type === "receive" ? "amount-in" : "amount-out"}`;
    amountCell.textContent =
      `${type === "receive" ? "+" : "−"}${formatMoney(transaction.amount)}`;

    row.append(counterpartyCell, typeCell, noteCell, dateCell, amountCell);
    element.append(row);
  });
}
