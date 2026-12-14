const receiptDialog = document.getElementById("receipt-dialog");
const receiptFields = {
  status: document.getElementById("receipt-status"),
  reference: document.getElementById("receipt-ref"),
  date: document.getElementById("receipt-date"),
  detailLabel: document.getElementById("receipt-detail-label"),
  detail: document.getElementById("receipt-detail"),
  note: document.getElementById("receipt-note"),
  amount: document.getElementById("receipt-amount"),
  fee: document.getElementById("receipt-fee"),
  totalLabel: document.getElementById("receipt-total-label"),
  total: document.getElementById("receipt-total")
};
const receiptContent = Array.from(receiptDialog.children);
const processingScreen = document.createElement("div");
processingScreen.className = "receipt-processing";
processingScreen.setAttribute("role", "status");
processingScreen.setAttribute("aria-live", "polite");
processingScreen.hidden = true;

const processingSpinner = document.createElement("span");
processingSpinner.className = "receipt-spinner";
processingSpinner.setAttribute("aria-hidden", "true");

const processingLogo = document.createElement("img");
processingLogo.className = "receipt-processing-logo";
processingLogo.src = "../assets/altkansya-logo.png";
processingLogo.alt = "Altkansya";

const processingLabel = document.createElement("p");
processingLabel.id = "receipt-processing-label";
processingLabel.textContent = "Processing Receipt";
processingScreen.append(processingLogo, processingSpinner, processingLabel);
receiptDialog.prepend(processingScreen);

const receiptTypes = {
  send: {
    title: "Send receipt",
    detailLabel: "To",
    totalLabel: "Total deducted",
    detail: transaction => transaction.counterparty
  },
  receive: {
    title: "Receive receipt",
    detailLabel: "From",
    totalLabel: "Total received",
    detail: transaction => transaction.counterparty
  },
  cash_in: {
    title: "Cash in receipt",
    detailLabel: "Method",
    totalLabel: "Total credited",
    detail: transaction => transaction.method
  },
  cash_out: {
    title: "Cash out receipt",
    detailLabel: "Method",
    totalLabel: "Total withdrawn",
    detail: transaction => transaction.method
  }
};

function formatMoney(centavos) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(centavos / 100);
}

export async function showReceipt(transaction) {
  const receiptType = receiptTypes[transaction.type];
  if (!receiptType) {
    throw new Error(`Cannot create a receipt for transaction type "${transaction.type}".`);
  }

  receiptContent.forEach(element => {
    element.hidden = true;
  });
  processingScreen.hidden = false;
  receiptDialog.setAttribute("aria-labelledby", processingLabel.id);
  if (!receiptDialog.open) receiptDialog.showModal();

  await new Promise(resolve => window.setTimeout(resolve, 2000));

  if (!receiptDialog.open) {
    processingScreen.hidden = true;
    receiptContent.forEach(element => {
      element.hidden = false;
    });
    receiptDialog.setAttribute("aria-labelledby", "receipt-title");
    return;
  }

  document.getElementById("receipt-title").textContent = receiptType.title;
  receiptFields.status.textContent = transaction.status;
  receiptFields.reference.textContent = transaction.id;
  receiptFields.date.textContent = transaction.date;
  receiptFields.detailLabel.textContent = receiptType.detailLabel;
  receiptFields.detail.textContent = receiptType.detail(transaction) || "—";
  receiptFields.note.textContent = transaction.note || "—";
  receiptFields.amount.textContent = formatMoney(transaction.amount);
  receiptFields.fee.textContent = formatMoney(0);
  receiptFields.totalLabel.textContent = receiptType.totalLabel;
  receiptFields.total.textContent = formatMoney(transaction.amount);

  processingScreen.hidden = true;
  receiptContent.forEach(element => {
    element.hidden = false;
  });
  receiptDialog.setAttribute("aria-labelledby", "receipt-title");
}

document.getElementById("receipt-print").addEventListener("click", () => window.print());
document.getElementById("receipt-close").addEventListener("click", () => receiptDialog.close());
