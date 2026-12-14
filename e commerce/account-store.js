import {
  DEMO_ACCOUNTS,
  requireDemoAccount,
  signOutDemoAccount
} from "./demo-auth.js";

const ACCOUNT_STORAGE_KEY = "altkansya.demo.accounts";
const INITIAL_BALANCE = 0;
const MAX_TRANSACTION_AMOUNT = 1000000000;
const ALLOWED_TRANSACTION_TYPES = new Set(["cash_in", "cash_out", "send", "receive"]);
const ALLOWED_VERIFICATION_TYPES = new Set(["student_id", "philippine_id"]);

function readAccounts() {
  const saved = localStorage.getItem(ACCOUNT_STORAGE_KEY);
  if (!saved) return {};

  let accounts;
  try {
    accounts = JSON.parse(saved);
  } catch {
    throw new Error("Saved demo account data is unreadable.");
  }

  if (!accounts || typeof accounts !== "object" || Array.isArray(accounts)) {
    throw new Error("Saved demo account data has an invalid format.");
  }
  return accounts;
}

function writeAccounts(accounts) {
  localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(accounts));
}

function createAccountState(account) {
  const walletId = Array.from({ length: 12 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("").toUpperCase();
  const fullName = account.fullName || "";
  const initialVerification = account.initialVerification || null;

  return {
    user: {
      id: account.email.trim().toLowerCase(),
      email: account.email,
      fullName,
      displayName: fullName,
      personalNote: "",
      walletId: `EW-${walletId}`,
      status: initialVerification?.status === "verified" ? "Verified" : "Unverified",
      verificationRequest: initialVerification,
      avatarColor: "#0f4c4a"
    },
    wallet: {
      balance: INITIAL_BALANCE,
      currency: "PHP",
      transactions: []
    }
  };
}

function getAccountState(account, accounts = readAccounts(), persistMissing = true) {
  const key = account.email.trim().toLowerCase();
  if (!accounts[key]) {
    accounts[key] = createAccountState(account);
    if (persistMissing) writeAccounts(accounts);
  }
  const state = accounts[key];
  if (!state.user || !state.wallet || !Array.isArray(state.wallet.transactions)) {
    throw new Error("Saved demo account data has an invalid format.");
  }
  // Apply seeded verification defaults to accounts saved before that default existed.
  if (account.initialVerification?.status === "verified") {
    const request = state.user.verificationRequest;
    if (
      state.user.status !== "Verified" ||
      request?.type !== account.initialVerification.type ||
      request?.status !== "verified"
    ) {
      state.user.status = "Verified";
      state.user.verificationRequest = account.initialVerification;
      if (persistMissing) writeAccounts(accounts);
    }
  }
  return { accounts, key, state };
}

function formatTransaction(transaction) {
  return {
    ...transaction,
    date: new Intl.DateTimeFormat("en-PH", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(transaction.createdAt))
  };
}

function formatAccountUser(user, account) {
  const storedFullName = user.fullName || account.fullName;
  const displayName = !user.displayName || user.displayName === storedFullName
    ? account.fullName
    : user.displayName;

  return {
    ...user,
    fullName: account.fullName,
    displayName,
    phoneNumber: account.phoneNumber
  };
}

export async function loadAccountState() {
  const account = requireDemoAccount();
  const { state } = getAccountState(account);
  return {
    user: formatAccountUser(state.user, account),
    wallet: {
      ...state.wallet,
      transactions: state.wallet.transactions.map(formatTransaction)
    }
  };
}

export async function updateProfile(input) {
  const account = requireDemoAccount();
  const { accounts, key, state } = getAccountState(account);
  state.user = {
    ...state.user,
    displayName: input.displayName.trim(),
    personalNote: input.personalNote.trim(),
    avatarColor: input.avatarColor
  };
  accounts[key] = state;
  writeAccounts(accounts);
  return formatAccountUser(state.user, account);
}

export async function requestAccountVerification(type) {
  if (!ALLOWED_VERIFICATION_TYPES.has(type)) {
    throw new Error("Choose a valid verification type.");
  }

  const account = requireDemoAccount();
  const { accounts, key, state } = getAccountState(account);
  if (state.user.status === "Verified") {
    throw new Error("This account is already verified.");
  }
  if (state.user.verificationRequest?.status === "pending") {
    throw new Error("A verification request is already pending.");
  }

  state.user = {
    ...state.user,
    status: "Pending Review",
    verificationRequest: {
      type,
      status: "pending",
      requestedAt: new Date().toISOString()
    }
  };
  accounts[key] = state;
  writeAccounts(accounts);
  return formatAccountUser(state.user, account);
}

export async function recordWalletTransaction(input) {
  const account = requireDemoAccount();
  const accounts = readAccounts();
  const { key, state } = getAccountState(account, accounts, false);
  const {
    type,
    method,
    amount,
    counterparty = "",
    note = "",
    recipientPhoneNumber = ""
  } = input;

  if (!ALLOWED_TRANSACTION_TYPES.has(type)) {
    return { ok: false, error: "Invalid transaction type." };
  }
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_TRANSACTION_AMOUNT) {
    return { ok: false, error: "Enter a valid transaction amount." };
  }

  let recipientAccount = null;
  if (type === "send") {
    const normalizePhoneNumber = value => value.replace(/[\s()-]/g, "");
    const normalizedRecipientPhoneNumber = normalizePhoneNumber(recipientPhoneNumber);
    recipientAccount = DEMO_ACCOUNTS.find(
      candidate => normalizePhoneNumber(candidate.phoneNumber) === normalizedRecipientPhoneNumber
    );
    if (!recipientAccount) {
      return { ok: false, error: "Account not found." };
    }
    if (recipientAccount.email.trim().toLowerCase() === key) {
      return { ok: false, error: "You cannot send money to your own account." };
    }
  }

  const incoming = type === "cash_in" || type === "receive";
  if (!incoming && amount > state.wallet.balance) {
    return { ok: false, error: "Insufficient wallet balance." };
  }

  let recipientKey = "";
  let recipientState = null;
  if (recipientAccount) {
    const recipient = getAccountState(recipientAccount, accounts, false);
    recipientKey = recipient.key;
    recipientState = recipient.state;
  }

  const transaction = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
    type,
    method: method || "",
    counterparty,
    note,
    amount,
    status: "Completed"
  };

  state.wallet.balance += incoming ? amount : -amount;
  state.wallet.transactions.unshift(transaction);
  accounts[key] = state;

  if (recipientState && recipientAccount) {
    recipientState.wallet.balance += amount;
    recipientState.wallet.transactions.unshift({
      ...transaction,
      type: "receive",
      counterparty: `${formatAccountUser(state.user, account).displayName} (${account.phoneNumber})`
    });
    accounts[recipientKey] = recipientState;
  }

  // Persist both sides of a transfer together so their balances and histories stay in sync.
  writeAccounts(accounts);

  return {
    ok: true,
    transaction: formatTransaction(transaction),
    wallet: {
      ...state.wallet,
      transactions: state.wallet.transactions.map(formatTransaction)
    }
  };
}

export function signOut() {
  signOutDemoAccount();
}
