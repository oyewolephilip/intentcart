(() => {
  const STORAGE_KEY = "intentcart.reduceMotion";
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let savedPreference = null;

  try {
    savedPreference = localStorage.getItem(STORAGE_KEY);
  } catch {}

  // Track whether the customer has chosen a personal preference.
  let hasManualPreference = savedPreference !== null;

  let reducedMotion =
    savedPreference === null
      ? mediaQuery.matches
      : savedPreference === "reduce";

  const style = document.createElement("style");

  style.textContent = `
    html[data-motion-reduced="true"] {
      scroll-behavior: auto !important;
    }

    html[data-motion-reduced="true"] *,
    html[data-motion-reduced="true"] *::before,
    html[data-motion-reduced="true"] *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }

    #intentcart-motion-toggle {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 99999;
      padding: 12px 16px;
      border: 1px solid #d1d5db;
      border-radius: 999px;
      background: #ffffff;
      color: #111827;
      font: 600 13px/1.4 Arial, sans-serif;
      box-shadow: 0 4px 16px rgba(0,0,0,0.16);
      cursor: pointer;
    }

    #intentcart-motion-toggle:focus-visible {
      outline: 3px solid #2563eb;
      outline-offset: 3px;
    }

    html:not([data-motion-reduced="false"]) {
      scroll-behavior: auto !important;
    }
  `;

  document.head.appendChild(style);

  const button = document.createElement("button");

  button.id = "intentcart-motion-toggle";
  button.type = "button";

  function applyPreference() {
    document.documentElement.setAttribute(
      "data-motion-reduced",
      String(reducedMotion),
    );

    button.textContent = reducedMotion
      ? "Reduce motion: On"
      : "Reduce motion: Off";

    button.setAttribute("aria-pressed", String(reducedMotion));

    button.setAttribute(
      "aria-label",
      reducedMotion
        ? "Reduced motion is enabled. Click to allow motion."
        : "Reduced motion is disabled. Click to reduce motion.",
    );
  }

  button.addEventListener("click", () => {
    reducedMotion = !reducedMotion;

    // A manual choice takes priority over operating system changes.
    hasManualPreference = true;

    try {
      localStorage.setItem(STORAGE_KEY, reducedMotion ? "reduce" : "full");
    } catch {}

    applyPreference();
  });

  document.body.appendChild(button);
  applyPreference();

  // Follow operating system changes only when there is no manual choice.
  mediaQuery.addEventListener("change", (event) => {
    if (!hasManualPreference) {
      reducedMotion = event.matches;
      applyPreference();
    }
  });
})();
