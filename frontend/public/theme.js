// Applies the saved light/dark choice before the page is drawn, so there is no
// flash of the other theme. Without a saved choice the device setting applies.
(function () {
  try {
    var theme = window.localStorage.getItem("hamarino.theme");
    if (theme === "light" || theme === "dark") {
      document.documentElement.dataset.theme = theme;
    }
    // The unused name is kept so that older browsers can parse this file.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (e) {
    // Storage can be blocked: keep the device setting.
  }
})();
