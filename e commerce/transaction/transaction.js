import { loadState, formatMoney } from "../cash-wallet.js";
import { showReceipt } from "../forReceipt/receipt.js";

const ledger = document.getElementById("transaction-ledger");
const typeFilter = document.getElementById("type-filter");
const searchFilter = document.getElementById("search-filter");
const resultCount = document.getElementById("result-count");
const labels = {
  cash_in: "Cash In",
  cash_out: "Cash Out",
  send: "Sent",
  receive: "Received"
};
let state = null;

function transactionDate(transaction) {
  const date = new Date(transaction.createdAt || transaction.date);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-PH", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(date);
}

function createCell(text, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) cell.className = className;
  return cell;
}

function renderTransactions() {
  if (!state) return;

  const query = searchFilter.value.trim().toLowerCase();
  const selectedType = typeFilter.value;
  const transactions = [...state.transactions]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .filter(transaction => {
      const type = labels[transaction.type] || transaction.type;
      const matchesType = selectedType === "all" || transaction.type === selectedType;
      const searchable = [
        type,
        transaction.method,
        transaction.counterparty,
        transaction.note,
        transaction.date,
        transaction.status
      ].join(" ").toLowerCase();
      return matchesType && searchable.includes(query);
    });

  ledger.replaceChildren();

  if (transactions.length === 0) {
    const row = document.createElement("tr");
    const emptyCell = createCell(
      state.transactions.length === 0
        ? "No transactions recorded yet."
        : "No transactions match your filters.",
      "history-empty"
    );
    emptyCell.colSpan = 6;
    row.append(emptyCell);
    ledger.append(row);
  } else {
    transactions.forEach(transaction => {
      const row = document.createElement("tr");
      const status = transaction.status || "Unknown";
      const statusCell = createCell("");
      const statusLabel = document.createElement("span");
      statusLabel.className = `transaction-status transaction-status--${status.toLowerCase()}`;
      statusLabel.textContent = status;
      statusCell.append(statusLabel);

      const incoming = transaction.type === "cash_in" || transaction.type === "receive";
      const receiptCell = document.createElement("td");
      const receiptButton = document.createElement("button");
      receiptButton.type = "button";
      receiptButton.className = "btn btn-secondary btn-sm";
      receiptButton.textContent = "View receipt";
      receiptButton.addEventListener("click", () => showReceipt(transaction));
      receiptCell.append(receiptButton);

      row.append(
        createCell(labels[transaction.type] || transaction.type),
        createCell([
          transaction.method,
          transaction.counterparty
        ].filter(Boolean).join(" · ") || "—"),
        createCell(transactionDate(transaction)),
        statusCell,
        createCell(
          `${incoming ? "+" : "−"}${formatMoney(Math.abs(Number(transaction.amount) || 0))}`,
          `text-right num ${incoming ? "amount-in" : "amount-out"}`
        ),
        receiptCell
      );
      ledger.append(row);
    });
  }

  resultCount.textContent =
    `${transactions.length} transaction${transactions.length === 1 ? "" : "s"} shown`;
}

function updateSummary() {
  const cashIn = state.transactions
    .filter(transaction => transaction.type === "cash_in")
    .reduce((total, transaction) => total + (Number(transaction.amount) || 0), 0);
  const cashOut = state.transactions
    .filter(transaction => transaction.type === "cash_out")
    .reduce((total, transaction) => total + (Number(transaction.amount) || 0), 0);

  document.getElementById("balance-display").textContent = formatMoney(state.balance);
  document.getElementById("cash-in-total").textContent = formatMoney(cashIn);
  document.getElementById("cash-out-total").textContent = formatMoney(cashOut);
}

typeFilter.addEventListener("change", renderTransactions);
searchFilter.addEventListener("input", renderTransactions);

async function initialize() {
  typeFilter.disabled = true;
  searchFilter.disabled = true;

  try {
    state = await loadState();
    updateSummary();
    renderTransactions();
  } catch (error) {
    resultCount.textContent = error.message || "Could not load transaction history.";
    const row = document.createElement("tr");
    const cell = createCell("Unable to load transactions.", "history-empty");
    cell.colSpan = 6;
    row.append(cell);
    ledger.replaceChildren(row);
  } finally {
    typeFilter.disabled = false;
    searchFilter.disabled = false;
  }
}

initialize();
