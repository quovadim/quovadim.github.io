(function () {
  const stored = localStorage.getItem("theme");
  if (stored) document.documentElement.setAttribute("data-theme", stored);

  function getEffective() {
    return document.documentElement.getAttribute("data-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }

  function updateButton() {
    const btn = document.getElementById("theme-toggle");
    if (btn) btn.textContent = getEffective() === "dark" ? "[ light ]" : "[ dark ]";
  }

  window.toggleTheme = function () {
    const next = getEffective() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    updateButton();
  };

  document.addEventListener("DOMContentLoaded", updateButton);
})();
