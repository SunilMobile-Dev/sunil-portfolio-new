/* Selected-work rail: native, touch-friendly scrolling on smaller screens and
   a pinned horizontal journey on desktop. Also hosts the secondary build reel. */
(function () {
  "use strict";

  const P = window.Portfolio;
  const pad = (value) => String(value).padStart(2, "0");
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  P.initShowcaseUI = function () {
    const root = P.select("[data-projects-showcase]");
    const pinTarget = P.select("[data-projects-stage]");
    const viewport = P.select("[data-projects-viewport]");
    const track = P.select("[data-projects-track]");
    const cards = P.selectAll("[data-showcase-slide]");
    const ambient = P.select("[data-projects-ambient]");
    const progress = P.select("[data-projects-progress]");
    const count = P.select("[data-showcase-count]");
    const status = P.select("[data-showcase-status]");
    const prev = P.select("[data-showcase-prev]");
    const next = P.select("[data-showcase-next]");

    if (!root || !pinTarget || !viewport || !track || !cards.length) {
      return () => {};
    }

    const controller = new AbortController();
    const signal = controller.signal;
    let index = 0;
    let mode = "native";
    let frame = 0;
    let pinScroll = null;

    const cardTitle = (card) => {
      const heading = P.select(".project-title-row h3", card);
      return heading ? heading.textContent.trim() : "Project";
    };

    const state = {
      root,
      pinTarget,
      viewport,
      track,
      cards,
      get mode() {
        return mode;
      },
      get index() {
        return index;
      },
      setMode(nextMode) {
        if (nextMode === mode) return;
        mode = nextMode;
        pinTarget.classList.toggle("is-pinned", mode === "pinned");
        root.classList.toggle("is-horizontal", mode === "pinned");

        if (mode === "pinned") {
          viewport.scrollLeft = 0;
        } else {
          pinScroll = null;
          if (window.gsap) gsap.set(track, { clearProps: "transform" });
          viewport.scrollLeft = 0;
          state.refreshNative();
        }
      },
      setIndex(nextIndex, options = {}) {
        const safe = clamp(nextIndex, 0, cards.length - 1);
        index = safe;
        pinTarget.classList.add("has-active");

        cards.forEach((card, cardIndex) => {
          card.classList.toggle("is-current", cardIndex === safe);
        });

        if (count) count.textContent = `${pad(safe + 1)} / ${pad(cards.length)}`;

        if (prev) prev.disabled = safe === 0;
        if (next) next.disabled = safe === cards.length - 1;

        if (ambient) {
          const accent = cards[safe].getAttribute("data-accent");
          if (accent) ambient.style.backgroundColor = accent;
        }

        if (progress && options.progress == null) {
          const ratio = cards.length > 1 ? safe / (cards.length - 1) : 1;
          progress.style.transform = `scaleX(${ratio})`;
        }

        if (options.announce && status) {
          status.textContent = `Project ${safe + 1} of ${cards.length}: ${cardTitle(cards[safe])}`;
        }
      },
      applyProgress(ratio, options = {}) {
        const safeRatio = clamp(ratio, 0, 1);
        if (progress) progress.style.transform = `scaleX(${safeRatio})`;

        const nextIndex = Math.round(safeRatio * (cards.length - 1));
        if (nextIndex !== index) state.setIndex(nextIndex, { progress: safeRatio });
        else if (progress) progress.style.transform = `scaleX(${safeRatio})`;

        if (options.announce && status) {
          status.textContent = `Project ${index + 1} of ${cards.length}: ${cardTitle(cards[index])}`;
        }
      },
      refreshNative() {
        if (mode !== "native") return;
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(() => {
          const rect = viewport.getBoundingClientRect();
          const scrollLeft = viewport.scrollLeft;
          let best = 0;
          let bestDistance = Infinity;

          cards.forEach((card, cardIndex) => {
            const cardRect = card.getBoundingClientRect();
            const cardLeft = cardRect.left - rect.left + scrollLeft;
            // The scroll position that would centre this card in the rail.
            const desired = clamp(
              cardLeft + cardRect.width / 2 - rect.width / 2,
              0,
              Math.max(0, viewport.scrollWidth - viewport.clientWidth)
            );
            const distance = Math.abs(desired - scrollLeft);
            if (distance < bestDistance - 1) {
              bestDistance = distance;
              best = cardIndex;
            }
          });

          const max = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
          const ratio = max > 0 ? clamp(viewport.scrollLeft / max, 0, 1) : 0;
          if (progress) progress.style.transform = `scaleX(${ratio})`;
          state.setIndex(best, { progress: ratio });
        });
      },
      scrollTo(nextIndex, options = {}) {
        const target = clamp(nextIndex, 0, cards.length - 1);

        if (mode === "pinned" && typeof pinScroll === "function") {
          pinScroll(target);
        } else {
          cards[target].scrollIntoView({
            behavior: P.motionAllowed() ? "smooth" : "auto",
            block: "nearest",
            inline: "center"
          });
          state.setIndex(target, { announce: options.announce });
        }

        if (options.announce && mode !== "pinned") {
          state.setIndex(target, { announce: true });
        }
      },
      setPinScroller(fn) {
        pinScroll = typeof fn === "function" ? fn : null;
        if (!pinScroll && mode === "pinned") state.setMode("native");
      }
    };

    P.showcase = state;

    const step = (direction, announce) => {
      state.scrollTo(index + direction, { announce });
    };

    if (prev) {
      prev.addEventListener("click", () => step(-1, true), { signal });
    }
    if (next) {
      next.addEventListener("click", () => step(1, true), { signal });
    }

    viewport.addEventListener("scroll", () => {
      if (mode !== "native") return;
      state.refreshNative();
    }, { passive: true, signal });

    viewport.addEventListener("keydown", (event) => {
      switch (event.key) {
        case "ArrowLeft":
          event.preventDefault();
          step(-1, true);
          break;
        case "ArrowRight":
          event.preventDefault();
          step(1, true);
          break;
        case "Home":
          event.preventDefault();
          state.scrollTo(0, { announce: true });
          break;
        case "End":
          event.preventDefault();
          state.scrollTo(cards.length - 1, { announce: true });
          break;
        default:
          break;
      }
    }, { signal });

    let pointerAt = 0;
    viewport.addEventListener("pointerdown", () => {
      pointerAt = Date.now();
    }, { passive: true, signal });

    viewport.addEventListener("focusin", (event) => {
      const card = event.target.closest && event.target.closest("[data-showcase-slide]");
      if (!card) return;

      const cardIndex = cards.indexOf(card);
      if (cardIndex < 0 || cardIndex === index) return;
      if (Date.now() - pointerAt < 700) return;

      if (mode === "native") {
        card.scrollIntoView({ behavior: "auto", block: "nearest", inline: "center" });
        state.setIndex(cardIndex, { announce: true });
      } else if (typeof pinScroll === "function") {
        pinScroll(cardIndex);
      }
    }, { signal });

    const onResize = () => {
      if (mode === "native") state.refreshNative();
      if (window.ScrollTrigger) P.refreshScroll();
    };
    window.addEventListener("resize", onResize, { passive: true, signal });

    state.setIndex(0, { announce: false });
    state.refreshNative();

    return () => {
      controller.abort();
      window.cancelAnimationFrame(frame);
      state.setPinScroller(null);
      pinTarget.classList.remove("is-pinned", "has-active");
      root.classList.remove("is-horizontal");
      cards.forEach((card) => card.classList.remove("is-current"));
      if (window.gsap) gsap.set(track, { clearProps: "transform" });
      pinScroll = null;
      P.showcase = null;
    };
  };

  P.initShowcaseMotion = function () {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const state = P.showcase;
    if (!gsap || !ScrollTrigger || !state || !P.motionAllowed()) return () => {};

    const mm = gsap.matchMedia();

    mm.add("(min-width: 1101px)", () => {
      const distance = () =>
        Math.max(0, state.track.scrollWidth - state.viewport.clientWidth);

      if (distance() < 60) return () => {};

      state.setMode("pinned");

      const shift = gsap.to(state.track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: state.pinTarget,
          start: "top 96px",
          end: () => `+=${Math.max(distance() * 1.12, window.innerHeight * 0.7, window.innerHeight)}`,
          pin: true,
          pinSpacing: true,
          scrub: 0.75,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => state.applyProgress(self.progress),
          onRefresh: () => state.setMode("pinned"),
          onToggle: (self) => {
            if (self.isActive) state.setMode("pinned");
          }
        }
      });

      const st = shift.scrollTrigger;
      let navTween = null;

      const pinScroll = (targetIndex) => {
        if (!st) return;
        const ratio = state.cards.length > 1
          ? clamp(targetIndex / (state.cards.length - 1), 0, 1)
          : 0;
        const targetY = st.start + (st.end - st.start) * ratio;
        const proxy = { y: window.scrollY };

        if (navTween) navTween.kill();
        state.applyProgress(ratio, { announce: true });

        navTween = gsap.to(proxy, {
          y: targetY,
          duration: 0.85,
          ease: "power3.inOut",
          onUpdate: () => window.scrollTo(0, proxy.y),
          onComplete: () => {
            navTween = null;
          }
        });
      };

      state.setPinScroller(pinScroll);
      // Boot-time refreshes are queued by main.js. Refreshing here as well can
      // measure the page while the intro loader still locks scrolling.

      return () => {
        if (navTween) navTween.kill();
        state.setPinScroller(null);
        state.setMode("native");
        if (st) st.kill();
        shift.kill();
        gsap.set(state.pinTarget, {
          clearProps: "position,top,left,right,bottom,width,height,maxWidth,maxHeight,margin,transform"
        });
        gsap.set(state.track, { clearProps: "transform" });
      };
    });

    return () => {
      mm.revert();
      if (state) state.setMode("native");
    };
  };

  /* ---------- Build detail reel ---------- */

  P.initBuildReel = function () {
    const root = P.select("[data-build-reel]");
    if (!root) return () => {};

    const viewport = P.select("[data-build-viewport]", root);
    const slides = P.selectAll("[data-build-slide]", root);
    const dots = P.selectAll("[data-build-dot]", root);
    const prev = P.select("[data-build-prev]", root);
    const next = P.select("[data-build-next]", root);
    const count = P.select("[data-build-count]", root);
    const progress = P.select("[data-build-progress]", root);
    const status = P.select("[data-build-status]", root);

    if (!viewport || !slides.length) return () => {};

    const controller = new AbortController();
    const signal = controller.signal;
    let active = 0;
    let timeline = null;
    let incoming = null;
    let enhanced = false;

    const titleOf = (slide) => {
      const heading = P.select("h4", slide);
      return heading ? heading.textContent.trim() : "Project";
    };

    const syncControls = (announce) => {
      if (count) count.textContent = `${pad(active + 1)} / ${pad(slides.length)}`;
      if (progress) progress.style.transform = `scaleX(${(active + 1) / slides.length})`;

      dots.forEach((dot, index) => {
        const current = index === active;
        dot.classList.toggle("is-active", current);
        if (current) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });

      if (announce && status) {
        status.textContent = `Build detail ${active + 1} of ${slides.length}: ${titleOf(slides[active])}`;
      }
    };

    const applyAccessibility = () => {
      slides.forEach((slide, index) => {
        if (!enhanced) {
          slide.hidden = false;
          slide.removeAttribute("aria-hidden");
          return;
        }

        if (index === active) {
          slide.hidden = false;
          slide.removeAttribute("aria-hidden");
        } else if (slide !== incoming) {
          slide.hidden = true;
          slide.setAttribute("aria-hidden", "true");
        }
      });
    };

    const finishTransition = () => {
      if (!timeline) return;
      timeline.kill();
      timeline = null;

      if (incoming) {
        slides.forEach((slide) => slide.classList.remove("is-active"));
        incoming.classList.add("is-active");
        incoming.classList.remove("is-incoming");
        if (window.gsap) gsap.set(incoming, { opacity: 1, x: 0 });
        incoming = null;
      }

      applyAccessibility();
    };

    const go = (target, options = {}) => {
      if (!enhanced) return;

      const safe = (target + slides.length) % slides.length;
      if (safe === active && !options.force) return;

      if (timeline) finishTransition();

      const outgoing = slides[active];
      const incomingSlide = slides[safe];
      const direction = options.direction || (safe > active ? 1 : -1);

      incoming = incomingSlide;
      incomingSlide.hidden = false;
      incomingSlide.removeAttribute("aria-hidden");
      incomingSlide.classList.add("is-incoming");
      active = safe;
      syncControls(true);

      if (!window.gsap || !P.motionAllowed()) {
        slides.forEach((slide, index) => {
          slide.classList.toggle("is-active", index === safe);
        });
        outgoing.hidden = true;
        outgoing.setAttribute("aria-hidden", "true");
        incoming.classList.remove("is-incoming");
        incoming = null;
        return;
      }

      timeline = gsap.timeline({
        defaults: { ease: "power2.out" },
        onComplete: () => {
          outgoing.hidden = true;
          outgoing.setAttribute("aria-hidden", "true");
          slides.forEach((slide) => slide.classList.remove("is-active"));
          incomingSlide.classList.add("is-active");
          incomingSlide.classList.remove("is-incoming");
          incoming = null;
          timeline = null;
          applyAccessibility();
        }
      });

      gsap.set(incomingSlide, { opacity: 0, x: direction * 34 });
      gsap.set(outgoing, { opacity: 1, x: 0 });

      timeline.to(outgoing, {
        opacity: 0,
        x: -direction * 20,
        duration: 0.26
      }, 0).to(incomingSlide, {
        opacity: 1,
        x: 0,
        duration: 0.42
      }, 0.07);

      const content = P.selectAll(
        ".build-slide__kicker, h4, .build-slide__body > p, .build-slide__stack li, .build-slide__actions",
        incomingSlide
      );
      if (content.length) {
        timeline.fromTo(content, {
          y: 12,
          opacity: 0
        }, {
          y: 0,
          opacity: 1,
          duration: 0.34,
          stagger: 0.025
        }, 0.1);
      }
    };

    const enhance = () => {
      if (enhanced) return;
      enhanced = true;
      root.classList.add("is-enhanced");
      slides.forEach((slide, index) => {
        slide.classList.toggle("is-active", index === active);
      });
      applyAccessibility();
      syncControls(false);
    };

    const unenhance = () => {
      if (!enhanced && !timeline) return;
      finishTransition();
      enhanced = false;
      timeline = null;
      root.classList.remove("is-enhanced");
      slides.forEach((slide) => {
        slide.hidden = false;
        slide.classList.remove("is-active", "is-incoming");
        slide.removeAttribute("aria-hidden");
        if (window.gsap) gsap.set(slide, { clearProps: "opacity,transform" });
      });
      incoming = null;
    };

    const motionPreference = () => {
      if (P.motionAllowed()) enhance();
      else unenhance();
    };

    const step = (direction) => go(active + direction);

    if (prev) prev.addEventListener("click", () => step(-1), { signal });
    if (next) next.addEventListener("click", () => step(1), { signal });

    dots.forEach((dot, index) => {
      dot.addEventListener("click", () => go(index), { signal });
    });

    viewport.addEventListener("keydown", (event) => {
      switch (event.key) {
        case "ArrowLeft":
          event.preventDefault();
          step(-1);
          break;
        case "ArrowRight":
          event.preventDefault();
          step(1);
          break;
        case "Home":
          event.preventDefault();
          go(0);
          break;
        case "End":
          event.preventDefault();
          go(slides.length - 1);
          break;
        default:
          break;
      }
    }, { signal });

    let startX = 0;
    let startY = 0;
    let tracking = false;

    viewport.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      startX = event.clientX;
      startY = event.clientY;
      tracking = true;
    }, { passive: true, signal });

    viewport.addEventListener("pointerup", (event) => {
      if (!tracking) return;
      tracking = false;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
      step(dx < 0 ? 1 : -1);
    }, { passive: true, signal });

    viewport.addEventListener("pointercancel", () => {
      tracking = false;
    }, { signal });

    motionPreference();
    syncControls(false);

    if (P.reducedMotionQuery) {
      const onChange = () => motionPreference();
      if (typeof P.reducedMotionQuery.addEventListener === "function") {
        P.reducedMotionQuery.addEventListener("change", onChange, { signal });
      } else if (typeof P.reducedMotionQuery.addListener === "function") {
        P.reducedMotionQuery.addListener(onChange);
      }
    }

    return () => {
      controller.abort();
      finishTransition();
      root.classList.remove("is-enhanced");
      slides.forEach((slide) => {
        slide.hidden = false;
        slide.classList.remove("is-active", "is-incoming");
        slide.removeAttribute("aria-hidden");
        if (window.gsap) gsap.set(slide, { clearProps: "opacity,transform" });
      });
    };
  };
})();
