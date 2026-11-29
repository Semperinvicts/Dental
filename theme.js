/* Runs before first paint so a returning visitor never sees a flash of the wrong theme.
   Kept as its own file (not inline) so the Content Security Policy can forbid inline scripts. */
(function () {
  var t = null;
  try { t = localStorage.getItem("theme"); } catch (e) {}
  if (t !== "dark" && t !== "light") t = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", t);
})();
