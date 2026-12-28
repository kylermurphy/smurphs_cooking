/**
 * theme.js
 * Light and dark themes. Loaded in the <head> without `defer`, so the theme is
 * set before the first paint. Follows the device until the visitor picks one.
 */

(function () {
  "use strict";

  const KEY    = "theme";
  const root   = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: light)");

  // Storage can be blocked (private browsing); the button still works then,
  // but the choice only lasts for the current page.
  function saved() {
    try {
      const value = localStorage.getItem(KEY);
      return value === "light" || value === "dark" ? value : null;
    } catch (e) {
      return null;
    }
  }

  function save(theme) {
    try { localStorage.setItem(KEY, theme); } catch (e) { /* not remembered */ }
  }

  function apply(theme) {
    root.dataset.theme = theme;

    const button = document.querySelector(".theme-toggle");
    if (button) {
      button.setAttribute("aria-label", "Switch to " + (theme === "dark" ? "light" : "dark") + " mode");
      button.hidden = false;
    }

    // Color of the browser bar on phones
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#17161a" : "#f7f6f3";
  }

  function preferred() {
    return saved() || (system.matches ? "light" : "dark");
  }

  apply(preferred());

  document.addEventListener("DOMContentLoaded", function () {
    apply(root.dataset.theme);

    const button = document.querySelector(".theme-toggle");
    if (!button) return;
    button.addEventListener("click", function () {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      save(next);
      apply(next);
    });
  });

  system.addEventListener("change", function () {
    if (!saved()) apply(preferred());
  });

  // The back button can restore a page from before the theme was changed
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && saved()) apply(saved());
  });
}());
