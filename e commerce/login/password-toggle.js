document.querySelectorAll(".password-toggle").forEach(button => {
  const input = document.getElementById(button.getAttribute("aria-controls"));
  const openEye = button.querySelector(".eye-open");
  const closedEye = button.querySelector(".eye-closed");

  button.addEventListener("click", () => {
    const showPassword = input.type === "password";
    input.type = showPassword ? "text" : "password";
    button.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
    button.setAttribute("aria-pressed", String(showPassword));
    openEye.toggleAttribute("hidden", showPassword);
    closedEye.toggleAttribute("hidden", !showPassword);
  });
});
