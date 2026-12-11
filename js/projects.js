/* Project cards: scroll reveals, pointer tilt and accessible case-study dialog. */
(function () {
  "use strict";

  const P = window.Portfolio;

  P.initProjectReveals = function () {
    const gsap = window.gsap;
    if (!gsap || !P.motionAllowed()) return () => {};

    const cards = P.selectAll("[data-project-card]");
    if (!cards.length) return () => {};

    // Desktop cards travel inside a pinned rail, so their vertical reveal
    // triggers all fire at once. Keep those cards steady and let the pinned
    // horizontal movement own the desktop experience; reveal per card below it.
    const mm = gsap.matchMedia();

    mm.add("(max-width: 1100px)", () => {
      let ctx;

      try {
        ctx = gsap.context(() => {
          cards.forEach((card) => {
            const media = P.select(".project-media", card);
            const tags = P.selectAll(".project-tags li", card);

            gsap.from(card, {
              y: 44,
              opacity: 0,
              duration: 0.85,
              ease: "power3.out",
              scrollTrigger: {
                trigger: card,
                start: "top 86%",
                once: true
              },
              onComplete: () => P.clearAfterReveal(card)
            });

            if (media) {
              gsap.from(media, {
                clipPath: "inset(14% 7% 14% 7% round 24px)",
                duration: 1.05,
                ease: "power3.inOut",
                scrollTrigger: {
                  trigger: card,
                  start: "top 82%",
                  once: true
                },
                onComplete: () => gsap.set(media, { clearProps: "clipPath" })
              });
            }

            if (tags.length) {
              gsap.from(tags, {
                y: 8,
                opacity: 0,
                duration: 0.45,
                stagger: 0.04,
                ease: "power2.out",
                scrollTrigger: {
                  trigger: card,
                  start: "top 82%",
                  once: true
                },
                onComplete: () => P.clearAfterReveal(tags)
              });
            }
          });
        });
      } catch (error) {
        console.error("Project card animations could not initialise.", error);
        if (ctx) ctx.revert();
        return () => {};
      }

      return () => ctx.revert();
    });

    return () => mm.revert();
  };

  P.initProjectTilt = function () {
    const gsap = window.gsap;
    if (!gsap || !P.hasFinePointer() || !P.motionAllowed()) return () => {};

    const cards = P.selectAll("[data-project-card]");
    if (!cards.length) return () => {};

    const controller = new AbortController();
    const states = [];

    cards.forEach((card) => {
      const inner = P.select(".project-card__inner", card);
      if (!inner) return;

      gsap.set(inner, { transformPerspective: 1000 });

      const rotateX = gsap.quickTo(inner, "rotationX", { duration: 0.55, ease: "power2.out" });
      const rotateY = gsap.quickTo(inner, "rotationY", { duration: 0.55, ease: "power2.out" });

      const reset = () => {
        rotateX(0);
        rotateY(0);
        inner.classList.remove("is-tilting");
        inner.style.setProperty("--mx", "50%");
        inner.style.setProperty("--my", "0%");
      };

      const onEnter = () => {
        inner.classList.add("is-tilting");
      };

      const onMove = (event) => {
        const rect = card.getBoundingClientRect();
        const x = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
        const y = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);

        rotateX((0.5 - y) * 4.2);
        rotateY((x - 0.5) * 4.2);
        inner.style.setProperty("--mx", `${(x * 100).toFixed(2)}%`);
        inner.style.setProperty("--my", `${(y * 100).toFixed(2)}%`);
      };

      card.addEventListener("pointerenter", onEnter, { passive: true, signal: controller.signal });
      card.addEventListener("pointermove", onMove, { passive: true, signal: controller.signal });
      card.addEventListener("pointerleave", reset, { passive: true, signal: controller.signal });
      card.addEventListener("pointercancel", reset, { passive: true, signal: controller.signal });

      states.push({ card, inner, rotateX, rotateY });
    });

    return () => {
      controller.abort();
      states.forEach(({ inner }) => {
        gsap.killTweensOf(inner);
        gsap.set(inner, { clearProps: "transform,transformPerspective" });
        inner.classList.remove("is-tilting");
        inner.style.removeProperty("--mx");
        inner.style.removeProperty("--my");
      });
    };
  };

  P.initProjectModal = function () {
    const dialog = P.select("#project-dialog");
    const content = P.select("[data-modal-content]", dialog || document);
    const closeButton = P.select("[data-modal-close]", dialog || document);
    const backdrop = P.select("[data-modal-backdrop]", dialog || document);
    const panel = P.select("[data-modal-panel]", dialog || document);

    if (!dialog || !content || !closeButton || !backdrop || !panel) {
      return () => {};
    }

    const controller = new AbortController();
    let activeTrigger = null;
    let activeTimeline = null;
    let isClosing = false;

    const motionOn = () => Boolean(window.gsap) && P.motionAllowed();

    const clearPanelStyles = () => {
      if (!window.gsap) return;
      gsap.killTweensOf([panel, backdrop]);
      panel.style.removeProperty("opacity");
      panel.style.removeProperty("transform");
      backdrop.style.removeProperty("opacity");
    };

    const openDialog = () => {
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    };

    const closeDialogElement = () => {
      if (typeof dialog.close === "function" && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    };

    const finishClose = () => {
      const trigger = activeTrigger;
      closeDialogElement();
      document.body.classList.remove("modal-open");
      isClosing = false;
      activeTrigger = null;
      content.replaceChildren();
      if (trigger && document.contains(trigger)) {
        trigger.focus({ preventScroll: true });
      }
    };

    const closeProject = () => {
      if (isClosing) return;
      if (!dialog.open && !dialog.hasAttribute("open")) return;

      isClosing = true;
      if (activeTimeline) {
        activeTimeline.kill();
        activeTimeline = null;
      }

      if (motionOn()) {
        activeTimeline = gsap.timeline({ onComplete: finishClose });
        activeTimeline.to(panel, {
          opacity: 0,
          y: 16,
          scale: 0.987,
          duration: 0.24,
          ease: "power2.in"
        }, 0).to(backdrop, {
          opacity: 0,
          duration: 0.24,
          ease: "power2.in"
        }, 0);
      } else {
        finishClose();
      }
    };

    const openProject = (trigger) => {
      const id = trigger.getAttribute("data-project");
      const template = id ? document.getElementById(`tpl-${id}`) : null;
      if (!template || isClosing) return;

      if (activeTimeline) {
        activeTimeline.kill();
        activeTimeline = null;
      }

      content.replaceChildren(template.content.cloneNode(true));
      content.scrollTop = 0;

      const title = content.querySelector(".case-study__title");
      dialog.setAttribute("aria-label", title ? `${title.textContent} — project case study` : "Project case study");

      activeTrigger = trigger;

      if (window.gsap) {
        gsap.killTweensOf([panel, backdrop]);

        if (motionOn()) {
          gsap.set(backdrop, { opacity: 0 });
          gsap.set(panel, { opacity: 0, y: 24, scale: 0.986 });
        } else {
          gsap.set(backdrop, { opacity: 1 });
          gsap.set(panel, { opacity: 1, y: 0, scale: 1 });
        }
      }

      try {
        openDialog();
      } catch (error) {
        console.error("The project dialog could not be opened.", error);
        activeTrigger = null;
        content.replaceChildren();
        return;
      }

      document.body.classList.add("modal-open");
      closeButton.focus({ preventScroll: true });

      if (motionOn()) {
        activeTimeline = gsap.timeline({
          defaults: { ease: "power3.out" },
          onComplete: () => {
            activeTimeline = null;
          }
        });

        activeTimeline
          .to(backdrop, { opacity: 1, duration: 0.35 }, 0)
          .to(panel, { opacity: 1, y: 0, scale: 1, duration: 0.5 }, 0.04);
      }
    };

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-project]");
      if (!trigger) return;
      event.preventDefault();
      openProject(trigger);
    }, { signal: controller.signal });

    closeButton.addEventListener("click", closeProject, { signal: controller.signal });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog || event.target === backdrop) {
        closeProject();
      }
    }, { signal: controller.signal });

    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeProject();
    }, { signal: controller.signal });

    // Native <dialog> keeps the page inert, but Chrome can still move Tab to
    // browser chrome. Keep the cycle inside the panel for a predictable flow.
    dialog.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;

      const focusables = P.selectAll(
        "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
        panel
      ).filter((element) => element.getClientRects().length > 0);

      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }, { signal: controller.signal });

    dialog.addEventListener("close", () => {
      document.body.classList.remove("modal-open");
    }, { signal: controller.signal });

    return () => {
      controller.abort();
      if (activeTimeline) activeTimeline.kill();
      clearPanelStyles();
      content.replaceChildren();
      document.body.classList.remove("modal-open");
    };
  };
})();
