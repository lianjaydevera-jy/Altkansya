const BALANCE_MASK = "₱ ••••••";
const HIDDEN_BALANCE_KEY = "altkansya.balance.hidden";
const initiallyHidden = sessionStorage.getItem(HIDDEN_BALANCE_KEY) === "true";

document.querySelectorAll("[data-balance-visibility]").forEach(balance => {
  let actualValue = balance.textContent.trim();
  let hidden = initiallyHidden;
  const wrapper = document.createElement("div");
  wrapper.className = "balance-visibility-wrap";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "balance-visibility";
  button.setAttribute("aria-controls", balance.id);
  button.innerHTML = `
    <svg class="balance-eye-open" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
    <svg class="balance-eye-closed" viewBox="0 0 24 24" aria-hidden="true" hidden>
      <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-4 4.7M6.2 6.2C3.5 8.1 2 12 2 12s3.5 7 10 7a11 11 0 0 0 5.1-1.3"/>
    </svg>`;

  const updateButton = () => {
    button.setAttribute("aria-label", hidden ? "Show balance" : "Hide balance");
    button.setAttribute("aria-pressed", String(hidden));
    button.querySelector(".balance-eye-open").hidden = hidden;
    button.querySelector(".balance-eye-closed").hidden = !hidden;
  };

  balance.before(wrapper);
  wrapper.append(balance, button);
  updateButton();

  if (hidden) balance.textContent = BALANCE_MASK;

  // Keep later balance updates masked until the user chooses to reveal them.
  const observer = new MutationObserver(() => {
    const value = balance.textContent.trim();
    if (value === BALANCE_MASK) return;
    actualValue = value;
    if (hidden) balance.textContent = BALANCE_MASK;
  });
  observer.observe(balance, { childList: true, characterData: true, subtree: true });

  button.addEventListener("click", () => {
    hidden = !hidden;
    sessionStorage.setItem(HIDDEN_BALANCE_KEY, String(hidden));
    balance.textContent = hidden ? BALANCE_MASK : actualValue;
    updateButton();
  });
});
