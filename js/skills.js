/* Accessible technology tabs with a small GSAP transition when motion is on. */
(function () {
  "use strict";

  const P = window.Portfolio;

  P.initSkills = function () {
    const root = P.select("[data-skills]");
    if (!root) return () => {};

    const tabs = P.selectAll("[data-skill-tab]", root);
    const panels = P.selectAll("[data-skill-panel]", root);
    if (!tabs.length || tabs.length !== panels.length) return () => {};

    const controller = new AbortController();
    const signal = controller.signal;
    let active = 0;
    let transition = null;

    const panelParts = (panel) => {
      if (!panel) return [];
      return [
        panel,
        ...P.selectAll("[data-skill-item]", panel),
        ...P.selectAll(
          ".skill-panel__eyebrow, .skill-panel__head h3, .skill-panel__head > p:last-child",
          panel
        )
      ];
    };

    const clearTransitionProps = (panel) => {
      if (!window.gsap) return;
      const parts = panelParts(panel);
      if (parts.length) gsap.set(parts, { clearProps: "opacity,transform" });
    };

    const animateIn = (panel) => {
      if (!window.gsap || !P.motionAllowed()) {
        return;
      }

      if (transition) transition.kill();
      const items = P.selectAll("[data-skill-item]", panel);
      const copy = P.selectAll(
        ".skill-panel__eyebrow, .skill-panel__head h3, .skill-panel__head > p:last-child",
        panel
      );

      transition = gsap.timeline({
        defaults: { ease: "power2.out" },
        onComplete: () => {
          gsap.set([panel, ...items, ...copy], { clearProps: "opacity,transform" });
          transition = null;
        }
      });

      transition.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0);

      if (copy.length) {
        transition.fromTo(copy, {
          y: 12,
          opacity: 0
        }, {
          y: 0,
          opacity: 1,
          duration: 0.42,
          stagger: 0.05
        }, 0.03);
      }

      if (items.length) {
        transition.fromTo(items, {
          y: 14,
          opacity: 0
        }, {
          y: 0,
          opacity: 1,
          duration: 0.4,
          stagger: 0.035
        }, 0.08);
      }
    };

    const activate = (index, options = {}) => {
      const next = Math.max(0, Math.min(index, tabs.length - 1));
      if (next === active && !options.force) {
        if (options.focus) tabs[next].focus();
        return;
      }

      const previousPanel = panels[active];
      const nextPanel = panels[next];

      if (transition) {
        transition.kill();
        transition = null;
        clearTransitionProps(previousPanel);
        clearTransitionProps(nextPanel);
      }

      tabs.forEach((tab, tabIndex) => {
        const selected = tabIndex === next;
        tab.classList.toggle("is-active", selected);
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
      });

      if (previousPanel && previousPanel !== nextPanel) {
        previousPanel.hidden = true;
        previousPanel.classList.remove("is-active");
      }

      nextPanel.hidden = false;
      nextPanel.classList.add("is-active");
      active = next;

      animateIn(nextPanel);
      if (options.focus) tabs[next].focus();
      if (window.ScrollTrigger) P.refreshScroll();
    };

    root.classList.add("is-enhanced");
    panels.forEach((panel, index) => {
      panel.hidden = index !== 0;
      panel.classList.toggle("is-active", index === 0);
    });

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(index), { signal });

      tab.addEventListener("keydown", (event) => {
        let target = null;

        switch (event.key) {
          case "ArrowRight":
          case "ArrowDown":
            target = (active + 1) % tabs.length;
            break;
          case "ArrowLeft":
          case "ArrowUp":
            target = (active - 1 + tabs.length) % tabs.length;
            break;
          case "Home":
            target = 0;
            break;
          case "End":
            target = tabs.length - 1;
            break;
          default:
            return;
        }

        event.preventDefault();
        activate(target, { focus: true });
      }, { signal });
    });

    // Keep the interface honest if someone lands on the section with a hash.
    const onHash = () => {
      if (window.location.hash === "#skills") activate(0, { force: true });
    };
    onHash();

    return () => {
      controller.abort();
      if (transition) {
        transition.kill();
        transition = null;
      }
      if (window.gsap) {
        gsap.killTweensOf(panels);
        panels.forEach((panel) => clearTransitionProps(panel));
      }
      root.classList.remove("is-enhanced");
      tabs.forEach((tab, index) => {
        tab.classList.toggle("is-active", index === 0);
        tab.setAttribute("aria-selected", String(index === 0));
        tab.tabIndex = index === 0 ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.hidden = false;
        panel.classList.remove("is-active");
      });
      panels[0] && panels[0].classList.add("is-active");
    };
  };
})();
