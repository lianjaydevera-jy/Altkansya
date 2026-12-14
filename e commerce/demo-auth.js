export const DEMO_ACCOUNTS = [
  {
    email: "jayrcan@gmail.com",
    password: "altf4pass",
    pin: "1317",
    phoneNumber: "+639 676 969",
    fullName: "Jay-R Cabellon"
  },
  {
    email: "jeffgwapo@gmail.com",
    password: "altf4pass",
    pin: "1317",
    handle: "@jeffjemar.r",
    phoneNumber: "+639 001 1192",
    fullName: "Jeff Jemar Deiparine"
  },
  {
    email: "lianjy@gmail.com",
    password: "altf4pass",
    pin: "1317",
    handle: "@lian.devera",
    phoneNumber: "+639 777 7777",
    fullName: "Lian Jay Devera",
    initialVerification: {
      type: "student_id",
      status: "verified"
    }
  },
  {
    email: "vinzapor@gmail.com",
    password: "altf4pass",
    pin: "1317",
    handle: "@vapor",
    phoneNumber: "+639 111 0000",
    fullName: "Vinz Nino Apor"
  }
];

const SESSION_KEY = "altkansya.demo.session";
const LOGIN_ATTEMPTS_KEY = "altkansya.demo.login-attempts";
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 60 * 60 * 1000;

function readLoginAttempts() {
  const saved = localStorage.getItem(LOGIN_ATTEMPTS_KEY);
  if (!saved) return {};

  let attempts;
  try {
    attempts = JSON.parse(saved);
  } catch {
    throw new Error("Saved login attempt data is unreadable.");
  }

  if (!attempts || typeof attempts !== "object" || Array.isArray(attempts)) {
    throw new Error("Saved login attempt data has an invalid format.");
  }
  return attempts;
}

function writeLoginAttempts(attempts) {
  localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(attempts));
}

function findDemoAccount(email) {
  const normalizedEmail = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find(
    account => account.email.trim().toLowerCase() === normalizedEmail
  );
}

export function findDemoRecipient(name, identifier = "") {
  const normalizedName = name.trim().toLowerCase();
  const normalizeIdentifier = value => value.trim().toLowerCase().replace(/[\s()-]/g, "");
  const normalizedIdentifier = normalizeIdentifier(identifier);
  if (!normalizedIdentifier) return null;

  const account = DEMO_ACCOUNTS.find(candidate =>
    [candidate.phoneNumber, candidate.handle]
      .filter(Boolean)
      .some(value => {
        const normalizedValue = normalizeIdentifier(value);
        return normalizedValue === normalizedIdentifier ||
          normalizedValue.replace(/^@/, "") === normalizedIdentifier;
      })
  );
  if (!account) return null;
  return !normalizedName || account.fullName.trim().toLowerCase() === normalizedName
    ? account
    : null;
}

export function authenticateDemoAccount(email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  const attempts = readLoginAttempts();
  const now = Date.now();
  let attempt = attempts[normalizedEmail];

  if (attempt && attempt.lockedUntil > now) {
    return {
      account: null,
      attemptsRemaining: 0,
      lockedUntil: attempt.lockedUntil
    };
  }

  if (attempt && attempt.lockedUntil && attempt.lockedUntil <= now) {
    delete attempts[normalizedEmail];
    attempt = null;
  }

  const account = findDemoAccount(email);
  if (!account || account.password !== password) {
    const failedAttempts = (attempt?.failedAttempts || 0) + 1;
    const lockedUntil = failedAttempts >= MAX_LOGIN_ATTEMPTS
      ? now + LOGIN_LOCKOUT_MS
      : 0;
    attempts[normalizedEmail] = { failedAttempts, lockedUntil };
    writeLoginAttempts(attempts);
    return {
      account: null,
      attemptsRemaining: Math.max(0, MAX_LOGIN_ATTEMPTS - failedAttempts),
      lockedUntil
    };
  }

  delete attempts[normalizedEmail];
  writeLoginAttempts(attempts);
  sessionStorage.setItem(SESSION_KEY, account.email.trim().toLowerCase());
  return { account, attemptsRemaining: MAX_LOGIN_ATTEMPTS, lockedUntil: 0 };
}

export function getCurrentDemoAccount() {
  const email = sessionStorage.getItem(SESSION_KEY);
  if (!email) return null;

  const account = findDemoAccount(email);
  if (!account) sessionStorage.removeItem(SESSION_KEY);
  return account || null;
}

export function requireDemoAccount() {
  const account = getCurrentDemoAccount();
  if (!account) {
    location.replace(new URL("../login/index.html", document.baseURI).href);
    throw new Error("Please sign in with an authorized demo account.");
  }
  return account;
}

export function verifyCurrentDemoPin(pin) {
  const account = getCurrentDemoAccount();
  return Boolean(account && /^\d{4}$/.test(pin) && account.pin === pin);
}

export function signOutDemoAccount() {
  sessionStorage.removeItem(SESSION_KEY);
}
