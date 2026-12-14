import {
  loadAccountState,
  requestAccountVerification,
  updateProfile as saveProfile,
  signOut
} from "../account-store.js";
import { loadState as loadCashWalletState, formatMoney as formatCashMoney } from "../cash-wallet.js";

const Wallet = (() => {
  const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

  async function getAccount() {
    const account = await loadAccountState();
    return { user: account.user, wallet: account.wallet };
  }
  async function getRecentTransactions(limit = 5) {
    const { transactions } = await loadCashWalletState();
    return [...transactions]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit);
  }
  function validateProfile({ displayName, personalNote }) {
    const e = {};
    const n = (displayName || '').trim();
    if (n.length < 2 || n.length > 40) e.displayName = 'Enter a name between 2 and 40 characters.';
    if ((personalNote || '').length > 200) e.personalNote = 'Personal note must be 200 characters or fewer.';
    return e;
  }
  async function updateProfile(input) {
    const errors = validateProfile(input);
    if (Object.keys(errors).length) throw Object.assign(new Error('Invalid profile'), { errors });
    return saveProfile(input);
  }
  const logout = async () => {
    if (!window.confirm('Are you sure you want to log out?')) return;
    await signOut();
    location.replace('../login/index.html');
  };

  return { getAccount, getRecentTransactions, updateProfile, validateProfile, logout, initials };
})();

/* ================= UI HELPERS ================= */
const $ = id => document.getElementById(id);
const UI = (() => {
  const NAV = [['#home', 'Home'], ['../sendreceive/send.html', 'Send'], ['../sendreceive/receive.html', 'Receive'],
  ['../cash-inOut/cash-in.html', 'Cash in'], ['../cash-inOut/cash-out.html', 'Cash out'],
  ['../transaction/transaction.html', 'History'], ['#profile', 'Profile']];
  const MOBILE = ['#home', '../sendreceive/send.html', '../transaction/transaction.html', '#profile'];
  function el(tag, props = {}, ...kids) {
    const n = Object.assign(document.createElement(tag), props);
    kids.forEach(k => n.append(k)); return n;
  }
  const renderNav = () => {
    const brand = el('a', { href: '../dashboard-profile/profile%20nd%20home.html', className: 'nav-brand' },
      el('img', { src: '../assets/altkansya-logo.png', alt: '' }));
    brand.setAttribute('aria-label', 'Altkansya home');
    $('nav').replaceChildren(brand, ...NAV.map(([href, label]) =>
      el('a', { href, textContent: label, className: MOBILE.includes(href) ? '' : 'more' })));
  };
  const setActive = hash => $('nav').querySelectorAll('a').forEach(a =>
    a.getAttribute('href') === hash ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const avatar = (user, cls = '') => {
    const a = el('a', { className: 'avatar ' + cls, textContent: Wallet.initials(user.displayName || user.fullName) });
    a.style.background = user.avatarColor; a.setAttribute('aria-hidden', 'true'); return a;
  };
  const skeleton = n => Array.from({ length: n }, () => el('div', { className: 'skel' }));
  function errorBox(msg, retry) {
    const box = el('div', { className: 'error', role: 'alert' }, el('p', { textContent: msg }));
    if (retry) box.append(el('button', { className: 'btn ghost', type: 'button', textContent: 'Try again', onclick: retry }));
    return box;
  }
  return { el, renderNav, setActive, avatar, skeleton, errorBox };
})();

/* ================= HOME VIEW ================= */
const TYPES = { cash_in: 'Cash in', cash_out: 'Cash out', send: 'Sent', receive: 'Received' };
const STATUS = { completed: ['Completed', 'ok'], pending: ['Pending', 'pending'], failed: ['Failed', 'bad'] };

function txRow(t) {
  const isIncoming = t.type === 'cash_in' || t.type === 'receive';
  const amount = Number(t.amount) || 0;
  const statusKey = String(t.status || 'unknown').toLowerCase();
  const [label, cls] = STATUS[statusKey] || [t.status || 'Unknown', ''];
  const title = t.type === 'send'
    ? `Sent to ${t.counterparty || 'recipient'}`
    : t.type === 'receive'
      ? `Received from ${t.counterparty || 'sender'}`
      : `${TYPES[t.type] || t.type}${t.method ? ` via ${t.method}` : ''}`;
  const date = new Date(t.createdAt || t.date);
  const dateLabel = Number.isNaN(date.getTime())
    ? t.date || 'Date unavailable'
    : date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });

  return UI.el('div', { className: 'row' },
    UI.el('div', { className: 'main' },
      UI.el('div', { className: 'name', textContent: title }),
      UI.el('div', { className: 'meta' }, dateLabel + ' ',
        UI.el('span', { className: 'chip ' + cls, textContent: label }))),
    UI.el('div', { className: `val num ${isIncoming ? 'pos' : 'neg'}`, textContent: `${isIncoming ? '+' : '−'}${formatCashMoney(Math.abs(amount))}` }));
}

async function loadActivity() {
  const box = $('h-activity'); box.replaceChildren(...UI.skeleton(3)); box.setAttribute('aria-busy', 'true');
  try {
    const list = await Wallet.getRecentTransactions(5);
    box.replaceChildren(...(list.length ? list.map(txRow)
      : [UI.el('div', { className: 'empty' }, UI.el('p', { textContent: 'No wallet activity yet.' }),
        UI.el('a', { className: 'link', href: '../cash-inOut/cash-in.html', textContent: 'Cash in' }))]));
  } catch (error) {
    box.replaceChildren(UI.errorBox(
      `Could not load wallet activity: ${error.message}`,
      loadActivity
    ));
  }
  box.setAttribute('aria-busy', 'false');
}

async function loadHome() {
  try {
    const { user, wallet } = await Wallet.getAccount();
    $('h-greet').textContent = user.displayName;
    const av = UI.avatar(user); av.href = '#profile'; av.setAttribute('aria-label', 'Open profile'); av.removeAttribute('aria-hidden');
    $('h-avatar').replaceChildren(av);
    $('h-bal').textContent = formatCashMoney(wallet.balance);
    $('h-wid').textContent = user.walletId; $('h-status').textContent = user.status;
  } catch (e) {
    $('h-bal').textContent = '—'; $('h-greet').textContent = 'Wallet unavailable';
    $('h-activity').replaceChildren(UI.errorBox(e.message, () => location.reload()));
    $('h-activity').setAttribute('aria-busy', 'false');
    return;
  }
  loadActivity();
}

/* ================= PROFILE VIEW ================= */
const COLORS = [['#0f4c4a', 'Teal'], ['#1d4ed8', 'Blue'], ['#7c3aed', 'Violet'], ['#be185d', 'Pink'], ['#b45309', 'Amber'], ['#374151', 'Slate']];
let user = null;
let verificationStream = null;
let selectedVerificationType = "";

const paintAvatar = () => $('p-avatar').replaceChildren(UI.avatar(user, 'lg'));
function setErrors(errs = {}) {
  ['displayName', 'personalNote'].forEach(k => {
    $(k + '-e').textContent = errs[k] || '';
    $(k).setAttribute('aria-invalid', errs[k] ? 'true' : 'false');
  });
  const first = Object.keys(errs)[0]; if (first) $(first).focus();
}
function say(text, ok) { const m = $('p-msg'); m.hidden = false; m.textContent = text; m.style.color = ok ? 'var(--pos)' : 'var(--neg)'; }

function fillProfile() {
  $('p-full').textContent = user.fullName; $('p-email').textContent = user.email;
  $('p-phone').textContent = user.phoneNumber || '—'; $('p-wid').textContent = user.walletId;
  const s = $('p-status'); s.textContent = user.status; s.className = 'chip ' + (user.status === 'Verified' ? 'ok' : 'pending');
  $('p-verify-hint').textContent = user.status === 'Verified'
    ? ''
    : user.verificationRequest?.status === 'pending'
      ? 'Your account verification request is pending review.'
      : 'Choose a verification type below to request review.';
  renderVerification();
  $('displayName').value = user.displayName; $('personalNote').value = user.personalNote || '';
  $('p-swatches').replaceChildren(...COLORS.flatMap(([hex, name]) => {
    const input = UI.el('input', { type: 'radio', name: 'avatarColor', id: 'c' + hex.slice(1), value: hex, checked: hex === user.avatarColor });
    input.addEventListener('change', () => { user.avatarColor = hex; paintAvatar(); });
    const label = UI.el('label', { htmlFor: input.id }, UI.el('span', { className: 'sr', textContent: name }));
    label.style.background = hex; return [input, label];
  }));
  paintAvatar();
}

const VERIFICATION_LABELS = {
  student_id: 'Student verification (School ID)',
  philippine_id: 'Standard verification (National or valid Philippine ID)'
};

function renderVerification() {
  const form = $('verification-form');
  const feedback = $('verification-feedback');
  const description = $('verification-description');
  const request = user.verificationRequest;
  delete feedback.dataset.error;

  if (user.status === 'Verified') {
    form.hidden = true;
    $('verification-camera').hidden = true;
    $('verification-processing').hidden = true;
    feedback.hidden = false;
    feedback.textContent = request?.type === 'student_id'
      ? 'Verified as a student (School ID).'
      : 'Your account is verified.';
    description.textContent =
      'This demo stores the verification type only; no ID photos or numbers are stored.';
  } else if (request?.status === 'pending') {
    form.hidden = true;
    $('verification-camera').hidden = true;
    $('verification-processing').hidden = true;
    feedback.hidden = false;
    feedback.textContent =
      `${VERIFICATION_LABELS[request.type] || 'Verification'} is pending review.`;
    description.textContent =
      'Your request is pending review. This demo stores only the selected type, not ID photos or numbers.';
  } else {
    form.hidden = false;
    $('verification-camera').hidden = true;
    $('verification-processing').hidden = true;
    feedback.hidden = true;
    feedback.textContent = '';
    description.textContent =
      'Choose a verification type, allow camera access, and take a photo. This demo simulates processing locally, then discards the photo without uploading or storing it.';
  }
}

function stopVerificationCamera() {
  if (verificationStream) {
    verificationStream.getTracks().forEach(track => track.stop());
    verificationStream = null;
  }
  $('verification-video').srcObject = null;
}

function showVerificationError(message) {
  const feedback = $('verification-feedback');
  feedback.textContent = message;
  feedback.dataset.error = 'true';
  feedback.hidden = false;
}

function cameraErrorMessage(error) {
  if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
    return 'Camera access was denied. Allow camera access in your browser and try again.';
  }
  if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
    return 'No camera was found on this device.';
  }
  if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
    return 'The camera could not start. Close other apps using it and try again.';
  }
  return error.message || 'Could not access the camera.';
}

async function loadProfile() {
  try { user = (await Wallet.getAccount()).user; $('p-form').hidden = false; $('p-load-err').replaceChildren(); fillProfile(); }
  catch (e) { $('p-load-err').replaceChildren(UI.errorBox(e.message, () => location.reload())); $('p-form').hidden = true; }
}

$('p-form').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('p-save'); if (btn.disabled) return;           // double-submit guard
  const input = {
    displayName: $('displayName').value, personalNote: $('personalNote').value,
    avatarColor: (document.querySelector('[name=avatarColor]:checked') || {}).value
  };
  const errs = Wallet.validateProfile(input); setErrors(errs); $('p-msg').hidden = true;
  if (Object.keys(errs).length) return;
  btn.disabled = true; btn.textContent = 'Saving…';
  try { user = await Wallet.updateProfile(input); fillProfile(); say('Changes saved.', true); }
  catch (err) { err.errors ? setErrors(err.errors) : say('We couldn’t save your changes. Check your connection and try again.', false); }
  finally { btn.disabled = false; btn.textContent = 'Save changes'; }
});
$('verification-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('verification-submit');
  const feedback = $('verification-feedback');
  selectedVerificationType = document.querySelector('input[name="verificationType"]:checked')?.value || "";

  if (!selectedVerificationType) {
    showVerificationError('Choose a verification type first.');
    return;
  }
  if (button.disabled) return;

  button.disabled = true;
  button.textContent = 'Requesting camera…';
  feedback.hidden = true;
  delete feedback.dataset.error;
  try {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      throw new Error('Camera access is unavailable. Open this page in a supported browser using HTTPS or localhost.');
    }
    verificationStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });
    const camera = $('verification-camera');
    const video = $('verification-video');
    const captureButton = $('verification-capture');
    captureButton.disabled = true;
    camera.hidden = false;
    $('verification-form').hidden = true;
    video.srcObject = verificationStream;
    await video.play();
    if (!video.videoWidth || !video.videoHeight) {
      await new Promise((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          video.removeEventListener('loadedmetadata', handleMetadata);
          reject(new Error('The camera preview did not become ready. Try again.'));
        }, 5000);
        const handleMetadata = () => {
          window.clearTimeout(timeout);
          resolve();
        };
        video.addEventListener('loadedmetadata', handleMetadata, { once: true });
      });
    }
    captureButton.disabled = false;
  } catch (error) {
    stopVerificationCamera();
    $('verification-camera').hidden = true;
    $('verification-form').hidden = false;
    $('verification-capture').disabled = false;
    showVerificationError(cameraErrorMessage(error));
  } finally {
    button.disabled = false;
    button.textContent = 'Open camera';
  }
});

$('verification-capture').addEventListener('click', async () => {
  const captureButton = $('verification-capture');
  const video = $('verification-video');
  const canvas = $('verification-canvas');

  if (captureButton.disabled) return;
  captureButton.disabled = true;
  try {
    if (!verificationStream || !video.videoWidth || !video.videoHeight) {
      throw new Error('The camera is not ready yet. Wait for the preview and try again.');
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not process the captured photo.');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    stopVerificationCamera();
    $('verification-camera').hidden = true;
    $('verification-form').hidden = true;
    $('verification-processing').hidden = false;
    await new Promise(resolve => window.setTimeout(resolve, 2000));
    canvas.width = 0;
    canvas.height = 0;
    user = await requestAccountVerification(selectedVerificationType);
    fillProfile();
  } catch (error) {
    stopVerificationCamera();
    canvas.width = 0;
    canvas.height = 0;
    $('verification-processing').hidden = true;
    $('verification-camera').hidden = true;
    $('verification-form').hidden = false;
    showVerificationError(error.message || 'Could not process the verification photo.');
  } finally {
    captureButton.disabled = false;
  }
});

$('verification-camera-cancel').addEventListener('click', () => {
  stopVerificationCamera();
  $('verification-camera').hidden = true;
  $('verification-form').hidden = false;
});

window.addEventListener('pagehide', stopVerificationCamera);

$('p-logout').addEventListener('click', async () => {
  const button = $('p-logout');
  button.disabled = true;
  try {
    await Wallet.logout();
  } catch (error) {
    say(error.message || 'Could not log out. Please try again.', false);
  } finally {
    button.disabled = false;
  }
});

/* ================= ROUTER ================= */
function route() {
  const view = location.hash === '#profile' ? 'profile' : 'home';
  $('view-home').hidden = view !== 'home';
  $('view-profile').hidden = view !== 'profile';
  UI.setActive('#' + view);
  window.scrollTo(0, 0);
  view === 'home' ? loadHome() : loadProfile();
}
UI.renderNav();
window.addEventListener('hashchange', route);
route();
