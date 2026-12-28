/**
 * wake.js
 * "Keep screen on" switch for recipe pages, using the Screen Wake Lock API.
 * The switch stays hidden in browsers that don't support it.
 */

(function () {
  "use strict";

  const HINTS = {
    off:    "Stops your phone dimming while you cook.",
    on:     "On. Your screen won’t dim or lock while this page is open.",
    failed: "Your device didn’t allow it. Low power mode can block this."
  };

  document.addEventListener("DOMContentLoaded", function () {
    const button = document.querySelector(".wake-toggle");
    if (!button || !("wakeLock" in navigator)) return;

    const hint = button.querySelector(".wake-hint");
    let wanted = false;   // what the visitor asked for
    let lock   = null;    // the lock we hold, if any
    let asking = false;   // a request is in progress

    function show(state) {
      button.setAttribute("aria-checked", String(state === "on"));
      hint.textContent = HINTS[state];
    }

    async function acquire() {
      if (lock || asking) return;
      asking = true;
      try {
        const granted = await navigator.wakeLock.request("screen");
        if (!wanted) {
          // Switched off while the request was in progress
          granted.release();
          return;
        }
        lock = granted;
        lock.addEventListener("release", function () {
          if (lock !== granted) return;   // we released it ourselves
          lock = null;
          // Leaving the tab releases the lock; we ask again on return. If it is
          // released while the page is showing, the system ended it.
          if (wanted && document.visibilityState === "visible") {
            wanted = false;
            show("failed");
          }
        });
      } catch (e) {
        // Refused because the page was hidden: ask again on return
        if (wanted && document.visibilityState === "visible") {
          wanted = false;
          show("failed");
        }
      } finally {
        asking = false;
      }
    }

    button.addEventListener("click", function () {
      wanted = !wanted;
      show(wanted ? "on" : "off");
      if (wanted) {
        acquire();
      } else if (lock) {
        const held = lock;
        lock = null;
        held.release();
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (wanted && document.visibilityState === "visible") acquire();
    });

    show("off");
    button.hidden = false;
  });
}());
