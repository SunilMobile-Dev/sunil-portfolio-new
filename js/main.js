/* Application boot: registers plugins, starts each module and cleans up on demand. */
(function () {
  "use strict";

  const P = window.Portfolio;
  if (!P) return;

  let started = false;
  const uiCleanups = [];
  let modalCleanup = null;
  const motionCleanups = [];
  let refreshTimer = 0;
  let scrollTriggerReady = false;

  const report = (label, error) => {
    // Keep the site usable if an enhancement fails.
    if (window.console && typeof console.error === "function") {
      console.error(`[portfolio] ${label} failed to initialise.`, error);
    }
  };

  const registerPlugins = () => {
    if (!window.gsap || !window.ScrollTrigger) return false;

    try {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
      scrollTriggerReady = true;
      return true;
    } catch (error) {
      report("ScrollTrigger registration", error);
      return false;
    }
  };

  const runUI = (label, initialiser) => {
    if (typeof initialiser !== "function") return;

    try {
      const cleanup = initialiser();
      if (typeof cleanup === "function") {
        uiCleanups.push({ label, cleanup });
      }
    } catch (error) {
      report(label, error);
    }
  };

  const runMotion = (label, initialiser) => {
    if (typeof initialiser !== "function") return;

    try {
      const cleanup = initialiser();
      if (typeof cleanup === "function") {
        motionCleanups.push({ label, cleanup });
      }
    } catch (error) {
      report(label, error);
    }
  };

  const initMotion = () => {
    if (!P.motionAllowed() || !window.gsap) return;

    registerPlugins();

    runMotion("Hero animation", P.initHero);
    runMotion("Technology marquee", P.initMarquee);
    runMotion("Showcase pinning", P.initShowcaseMotion);
    runMotion("Engineering journey", P.initJourney);

    if (scrollTriggerReady) {
      runMotion("Project reveals", P.initProjectReveals);
      runMotion("Section animations", P.initSectionAnimations);
    }

    runMotion("Project tilt", P.initProjectTilt);
    runMotion("Magnetic buttons", P.initMagneticButtons);
    runMotion("Custom cursor", P.initCustomCursor);
    runMotion("Hero pointer", P.initHeroPointer);
  };

  const teardownMotion = () => {
    while (motionCleanups.length) {
      const entry = motionCleanups.pop();
      try {
        entry.cleanup();
      } catch (error) {
        report(entry.label, error);
      }
    }

    if (window.ScrollTrigger) {
      try {
        ScrollTrigger.refresh();
      } catch (error) {
        /* Nothing to recover from here. */
      }
    }
  };

  const refresh = () => {
    if (!window.ScrollTrigger) return;

    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => {
      try {
        ScrollTrigger.refresh();
      } catch (error) {
        /* A refresh failure should never break the page. */
      }
    }, 160);
  };

  const queueRefresh = () => {
    if (!scrollTriggerReady) return;

    const onReady = () => refresh();

    if (document.readyState === "complete") {
      onReady();
    } else {
      window.addEventListener("load", onReady, { once: true });
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(onReady).catch(() => {});
    }

    P.selectAll("img").forEach((image) => {
      if (image.complete) return;
      image.addEventListener("load", onReady, { once: true });
      image.addEventListener("error", onReady, { once: true });
    });

    window.requestAnimationFrame(onReady);
  };

  const registerMotionPreference = () => {
    if (!P.reducedMotionQuery) return;

    const onChange = () => {
      teardownMotion();
      initMotion();
      refresh();
    };

    if (typeof P.reducedMotionQuery.addEventListener === "function") {
      P.reducedMotionQuery.addEventListener("change", onChange);
    } else if (typeof P.reducedMotionQuery.addListener === "function") {
      P.reducedMotionQuery.addListener(onChange);
    }
  };

  const boot = () => {
    if (started) return;
    started = true;

    // Non-motion enhancements always run, even without GSAP.
    runUI("Loader", P.initLoader);
    runUI("Interface setup", P.initUI);
    runUI("Technology tabs", P.initSkills);
    runUI("Project showcase", P.initShowcaseUI);
    runUI("Build reel", P.initBuildReel);

    if (typeof P.initProjectModal === "function") {
      try {
        modalCleanup = P.initProjectModal();
      } catch (error) {
        report("Project dialog", error);
      }
    }

    initMotion();
    queueRefresh();
    registerMotionPreference();

    // Exposed for manual teardown in tests or future page transitions.
    P.destroy = () => {
      teardownMotion();
      while (uiCleanups.length) {
        const entry = uiCleanups.pop();
        try {
          entry.cleanup();
        } catch (error) {
          report(entry.label, error);
        }
      }
      if (typeof modalCleanup === "function") modalCleanup();
      modalCleanup = null;
      window.clearTimeout(refreshTimer);
      started = false;
    };
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
