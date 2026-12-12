/* Navigation, contact form, magnetic buttons and the optional custom cursor. */
(function () {
  "use strict";

  const P = window.Portfolio;

  P.initUI = function () {
    const controller = new AbortController();
    const signal = controller.signal;
    const header = P.select("[data-header]");
    const navToggle = P.select("[data-nav-toggle]");
    const mobileNav = P.select("[data-mobile-nav]");
    const desktopQuery = window.matchMedia("(min-width: 901px)");

    P.yearlyStamp();
    document.documentElement.classList.add("is-enhanced");

    /* Header becomes glassy after the first scroll movement. */
    if (header) {
      const sentinel = document.createElement("div");
      sentinel.setAttribute("aria-hidden", "true");
      sentinel.style.cssText = "position:absolute;top:0;left:0;width:1px;height:2.5rem;pointer-events:none;";
      document.body.appendChild(sentinel);
      sentinel.dataset.scrollSentinel = "";

      if ("IntersectionObserver" in window) {
        const headerObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            header.classList.toggle("is-scrolled", !entry.isIntersecting);
          });
        }, { threshold: 0 });
        headerObserver.observe(sentinel);
        signal.addEventListener("abort", () => headerObserver.disconnect(), { once: true });
      }
    }

    /* Active desktop nav item driven by section visibility. */
    const navLinks = P.selectAll("[data-nav-link]");
    if (navLinks.length && "IntersectionObserver" in window) {
      const sections = navLinks
        .map((link) => {
          const id = link.getAttribute("href");
          return id ? document.querySelector(id) : null;
        })
        .filter(Boolean);

      const setActive = (id) => {
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === `#${id}`;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      };

      const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: "-20% 0px -20% 0px", threshold: 0 });

      sections.forEach((section) => sectionObserver.observe(section));
      signal.addEventListener("abort", () => sectionObserver.disconnect(), { once: true });
    }

    /* Mobile menu */
    if (header && navToggle && mobileNav) {
      const setMenu = (open, restoreFocus) => {
        header.classList.toggle("menu-open", open);
        navToggle.setAttribute("aria-expanded", String(open));
        navToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
        document.body.classList.toggle("menu-open", open);

        if (!open && restoreFocus) {
          navToggle.focus({ preventScroll: true });
        }
      };

      const closeMenu = (restoreFocus = false) => setMenu(false, restoreFocus);

      navToggle.addEventListener("click", () => {
        setMenu(!header.classList.contains("menu-open"), false);
      }, { signal });

      P.selectAll("[data-mobile-link]").forEach((link) => {
        link.addEventListener("click", () => closeMenu(false), { signal });
      });

      document.addEventListener("click", (event) => {
        if (!header.classList.contains("menu-open")) return;
        if (!header.contains(event.target)) closeMenu(false);
      }, { signal });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && header.classList.contains("menu-open")) {
          closeMenu(true);
        }
      }, { signal });

      const onDesktop = (event) => {
        if (event.matches) closeMenu(false);
      };
      if (typeof desktopQuery.addEventListener === "function") {
        desktopQuery.addEventListener("change", onDesktop, { signal });
      }
    }

    /* In-page navigation. CSS scroll-behavior is intentionally left on auto
       because it corrupts ScrollTrigger's pin measurements; tween the scroll
       position here instead, the way a native smooth scroll would feel. */
    let anchorTween = null;

    const cancelAnchorScroll = () => {
      if (!anchorTween) return;
      anchorTween.kill();
      anchorTween = null;
    };

    const scrollToAnchor = (target, immediate) => {
      if (!target) return;

      const root = document.documentElement;
      const padTop = parseFloat(window.getComputedStyle(root).scrollPaddingTop) || 0;
      const maxY = Math.max(0, root.scrollHeight - window.innerHeight);
      const destination = Math.min(
        maxY,
        Math.max(0, target.getBoundingClientRect().top + window.pageYOffset - padTop)
      );

      cancelAnchorScroll();

      if (immediate || !window.gsap || !P.motionAllowed()) {
        window.scrollTo(0, destination);
        return;
      }

      const proxy = { y: window.pageYOffset };
      anchorTween = window.gsap.to(proxy, {
        y: destination,
        duration: Math.min(1.05, Math.max(0.35, Math.abs(destination - proxy.y) / 2200)),
        ease: "power3.inOut",
        onUpdate: () => window.scrollTo(0, proxy.y),
        onComplete: () => {
          anchorTween = null;
        }
      });
    };

    // A tweened scroll should yield immediately if the visitor takes over.
    window.addEventListener("wheel", cancelAnchorScroll, { passive: true, signal });
    window.addEventListener("touchstart", cancelAnchorScroll, { passive: true, signal });
    window.addEventListener("pointerdown", cancelAnchorScroll, { passive: true, signal });
    window.addEventListener("keydown", (event) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
        cancelAnchorScroll();
      }
    }, { signal });

    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = event.target.closest && event.target.closest('a[href^="#"]');
      if (!link) return;

      const hash = link.getAttribute("href");
      if (!hash || hash === "#") return;

      const target = document.getElementById(hash.slice(1));
      if (!target) return;

      event.preventDefault();
      try {
        window.history.pushState(null, "", hash);
      } catch (error) {
        // Local file previews can reject pushState; the scroll still works.
      }
      scrollToAnchor(target);
    }, { signal });

    signal.addEventListener("abort", cancelAnchorScroll, { once: true });

    /* The intro loader locks scrolling, which can prevent the browser from
       honouring a hash on first load. Apply it once the page is released. */
    const applyInitialHash = () => {
      if (signal.aborted || window.pageYOffset > 1) return;

      const hash = window.location.hash;
      if (!hash || hash.length < 2) return;

      let id = hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch (error) {
        return;
      }

      const target = document.getElementById(id);
      if (target) scrollToAnchor(target, true);
    };

    if (typeof P.onIntroComplete === "function") {
      P.onIntroComplete(applyInitialHash);
    } else {
      applyInitialHash();
    }

    /* Contact form: AJAX submit to Formspree. The form action is the native
       fallback when JavaScript is unavailable. */
    const form = P.select("#contact-form");
    const formStatus = P.select("[data-form-status]");
    if (form) {
      const submitButton = P.select(".contact-submit", form);
      const submitLabel = submitButton ? P.select("span", submitButton) : null;
      let submitting = false;

      const setStatus = (message, state) => {
        if (!formStatus) return;
        formStatus.textContent = message;
        if (state) formStatus.setAttribute("data-state", state);
        else formStatus.removeAttribute("data-state");
      };

      const setLoading = (loading) => {
        if (submitButton) {
          submitButton.disabled = loading;
          submitButton.classList.toggle("is-loading", loading);
          submitButton.setAttribute("aria-busy", String(loading));
        }
        if (submitLabel) submitLabel.textContent = loading ? "Sending…" : "Send message";
      };

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (submitting) return;

        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }

        const data = new FormData(form);
        const name = String(data.get("name") || "").trim();
        const email = String(data.get("email") || "").trim();
        const message = String(data.get("message") || "").trim();
        if (!name || !email || !message) {
          form.reportValidity();
          return;
        }

        data.set("_subject", `Portfolio enquiry from ${name}`);

        submitting = true;
        setLoading(true);
        setStatus("Sending your message…", "sending");

        fetch(form.action, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" },
          signal
        }).then((response) => {
          if (!response.ok) {
            throw new Error(`Form submission failed (${response.status})`);
          }
          return response.json().catch(() => ({}));
        }).then(() => {
          form.reset();
          setStatus(`Thanks, ${name}. Your message has been sent.`, "success");
        }).catch(() => {
          if (signal.aborted) return;
          setStatus("Something went wrong. Please email itz.sunil.dev@gmail.com directly.", "error");
        }).finally(() => {
          submitting = false;
          setLoading(false);
        });
      }, { signal });
    }

    return () => {
      controller.abort();
      const sentinel = document.querySelector("[data-scroll-sentinel]");
      if (sentinel) sentinel.remove();
      document.body.classList.remove("menu-open");
    };
  };

  P.initMagneticButtons = function () {
    const gsap = window.gsap;
    if (!gsap || !P.hasFinePointer() || !P.motionAllowed()) return () => {};

    const buttons = P.selectAll("[data-magnetic], .showcase-control, .project-open");
    if (!buttons.length) return () => {};

    const controller = new AbortController();
    const states = buttons.map((button) => {
      const xTo = gsap.quickTo(button, "x", { duration: 0.55, ease: "power3.out" });
      const yTo = gsap.quickTo(button, "y", { duration: 0.55, ease: "power3.out" });

      const reset = () => {
        xTo(0);
        yTo(0);
      };

      const onMove = (event) => {
        const rect = button.getBoundingClientRect();
        const x = event.clientX - (rect.left + rect.width / 2);
        const y = event.clientY - (rect.top + rect.height / 2);
        const strength = 0.22;
        xTo(Math.max(-13, Math.min(13, x * strength)));
        yTo(Math.max(-9, Math.min(9, y * strength)));
      };

      button.addEventListener("pointermove", onMove, { passive: true, signal: controller.signal });
      button.addEventListener("pointerleave", reset, { passive: true, signal: controller.signal });
      button.addEventListener("blur", reset, { signal: controller.signal });

      return { button, xTo, yTo };
    });

    return () => {
      controller.abort();
      states.forEach(({ button }) => {
        gsap.killTweensOf(button);
        gsap.set(button, { clearProps: "transform" });
      });
    };
  };

  P.initCustomCursor = function () {
    const gsap = window.gsap;
    if (!gsap || !P.hasFinePointer() || !P.motionAllowed()) return () => {};

    const layer = P.select("[data-cursor-layer]");
    const dot = P.select("[data-cursor-dot]");
    const ring = P.select("[data-cursor-ring]");
    const label = P.select("[data-cursor-label]");
    if (!layer || !dot || !ring) return () => {};

    const root = document.documentElement;
    const controller = new AbortController();
    const signal = controller.signal;
    let enabled = false;
    let hidden = false;
    let currentInteractive = null;
    let currentMode = "none";

    const dotX = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power2.out" });
    const dotY = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power2.out" });
    const ringX = gsap.quickTo(ring, "x", { duration: 0.38, ease: "power3.out" });
    const ringY = gsap.quickTo(ring, "y", { duration: 0.38, ease: "power3.out" });
    const labelX = label ? gsap.quickTo(label, "x", { duration: 0.42, ease: "power3.out" }) : null;
    const labelY = label ? gsap.quickTo(label, "y", { duration: 0.42, ease: "power3.out" }) : null;
    let ringScaleTween = null;

    const ringScale = (value) => {
      if (ringScaleTween) ringScaleTween.kill();
      ringScaleTween = gsap.to(ring, {
        scale: value,
        duration: 0.3,
        ease: "power3.out",
        overwrite: false
      });
    };

    const setMode = (mode) => {
      currentMode = mode;
      layer.classList.toggle("is-hover", mode === "hover");
      layer.classList.toggle("is-view", mode === "view");
      layer.classList.toggle("is-drag", mode === "drag");
      if (mode === "view") {
        ringScale(2.35);
        if (label) label.textContent = "View";
      } else if (mode === "drag") {
        ringScale(2.1);
        if (label) label.textContent = "Drag";
      } else if (mode === "hover") {
        ringScale(1.6);
        if (label) label.textContent = "";
      } else {
        ringScale(1);
        if (label) label.textContent = "";
      }
    };

    const show = () => {
      layer.classList.remove("is-hidden");
      layer.classList.add("is-visible");
      root.classList.add("has-custom-cursor");
      enabled = true;
      hidden = false;
    };

    const hide = () => {
      layer.classList.remove("is-visible");
      layer.classList.add("is-hidden");
      root.classList.remove("has-custom-cursor");
      enabled = false;
      hidden = true;
      currentInteractive = null;
      setMode("none");
    };

    const onMove = (event) => {
      if (!enabled) {
        gsap.set(dot, { x: event.clientX, y: event.clientY });
        gsap.set(ring, { x: event.clientX, y: event.clientY });
        if (label) gsap.set(label, { x: event.clientX + 22, y: event.clientY + 22 });
        show();
      }

      dotX(event.clientX);
      dotY(event.clientY);
      ringX(event.clientX);
      ringY(event.clientY);
      if (labelX) labelX(event.clientX + 22);
      if (labelY) labelY(event.clientY + 22);

      const field = event.target.closest && event.target.closest("input, textarea, select");
      if (field) {
        layer.classList.add("is-hidden");
        hidden = true;
      } else if (hidden) {
        layer.classList.remove("is-hidden");
        hidden = false;
      }
    };

    const onOver = (event) => {
      const field = event.target.closest && event.target.closest("input, textarea, select");
      if (field) {
        layer.classList.add("is-hidden");
        hidden = true;
        return;
      }

      const interactive = event.target.closest && event.target.closest(
        "[data-project-card], a, button, [role='button'], [data-cursor-drag]"
      );
      if (!interactive || interactive === currentInteractive) return;
      currentInteractive = interactive;

      const draggable = event.target.closest && event.target.closest("[data-cursor-drag]");
      const clickable = event.target.closest && event.target.closest("a, button, [role='button']");

      if (draggable && !clickable) {
        setMode("drag");
      } else if (interactive.closest("[data-project-card]") || interactive.hasAttribute("data-cursor-view")) {
        setMode("view");
      } else {
        setMode("hover");
      }
    };

    const onOut = (event) => {
      if (!currentInteractive) return;
      const next = event.relatedTarget;
      if (next && currentInteractive.contains(next)) return;
      const nextInteractive = next && next.closest
        ? next.closest("[data-project-card], a, button, [role='button'], [data-cursor-drag]")
        : null;
      if (nextInteractive === currentInteractive) return;

      currentInteractive = null;
      setMode("none");
    };

    const onDown = () => {
      if (currentMode === "view") ringScale(1.95);
      else if (currentMode === "drag") ringScale(1.7);
      else if (currentMode === "hover") ringScale(1.32);
      else ringScale(0.82);
    };

    const onUp = () => {
      if (currentMode === "view") ringScale(2.35);
      else if (currentMode === "drag") ringScale(2.1);
      else if (currentMode === "hover") ringScale(1.6);
      else ringScale(1);
    };

    window.addEventListener("pointermove", onMove, { passive: true, signal });
    document.addEventListener("pointerover", onOver, { passive: true, signal });
    document.addEventListener("pointerout", onOut, { passive: true, signal });
    document.addEventListener("pointerdown", onDown, { passive: true, signal });
    document.addEventListener("pointerup", onUp, { passive: true, signal });
    document.addEventListener("pointerout", (event) => {
      if (!event.relatedTarget) hide();
    }, { passive: true, signal });
    window.addEventListener("blur", hide, { signal });

    return () => {
      controller.abort();
      gsap.killTweensOf([dot, ring, label].filter(Boolean));
      layer.classList.remove("is-visible", "is-hidden", "is-hover", "is-view", "is-drag");
      root.classList.remove("has-custom-cursor");
      gsap.set([dot, ring, label].filter(Boolean), { clearProps: "transform" });
    };
  };
})();
