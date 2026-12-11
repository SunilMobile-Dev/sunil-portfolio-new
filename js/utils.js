/* Small shared helpers for the portfolio enhancements. */
(function () {
  "use strict";

  const P = (window.Portfolio = window.Portfolio || {});

  P.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  P.finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  P.motionAllowed = () => !P.reducedMotionQuery.matches;
  P.hasFinePointer = () => P.finePointerQuery.matches;

  P.select = (selector, scope = document) => scope.querySelector(selector);
  P.selectAll = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /**
   * Wrap every word in a masked span while keeping the original text
   * readable by assistive technology (the words stay in DOM order).
   * Elements marked data-no-split are animated as one unit.
   */
  P.splitWords = function (element) {
    if (!element || element.dataset.split === "true") {
      return element ? P.selectAll(".split-word-inner", element) : [];
    }

    element.dataset.split = "true";
    const words = [];

    const wrapWord = (text) => {
      const outer = document.createElement("span");
      outer.className = "split-word";
      const inner = document.createElement("span");
      inner.className = "split-word-inner";
      inner.textContent = text;
      outer.appendChild(inner);
      words.push(inner);
      return outer;
    };

    const process = (parent) => {
      Array.from(parent.childNodes).forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          if (!node.nodeValue || !node.nodeValue.trim()) return;

          const fragment = document.createDocumentFragment();
          node.nodeValue.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              fragment.appendChild(document.createTextNode(part));
            } else {
              fragment.appendChild(wrapWord(part));
            }
          });
          parent.replaceChild(fragment, node);
          return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;
        if (node.classList.contains("sr-only") || node.classList.contains("split-word")) return;

        if (node.hasAttribute("data-no-split")) {
          const outer = document.createElement("span");
          outer.className = "split-word";
          const inner = document.createElement("span");
          inner.className = "split-word-inner";
          parent.insertBefore(outer, node);
          outer.appendChild(inner);
          inner.appendChild(node);
          words.push(inner);
          return;
        }

        process(node);
      });
    };

    process(element);
    return words;
  };

  P.clearAfterReveal = (targets) => {
    if (!window.gsap || !targets) return;
    gsap.set(targets, { clearProps: "opacity,transform" });
  };

  P.yearlyStamp = function () {
    P.selectAll("[data-year]").forEach((node) => {
      node.textContent = String(new Date().getFullYear());
    });
  };

  // Small debounce so tabs, media queries and images can change layout without
  // making ScrollTrigger recalculate on every event.
  let refreshTimer = 0;
  P.refreshScroll = function () {
    if (!window.ScrollTrigger) return;
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(function () {
      try {
        ScrollTrigger.refresh();
      } catch (error) {
        /* A refresh failure should never block the page. */
      }
    }, 140);
  };
})();
