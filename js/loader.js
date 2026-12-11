/* Short, indeterminate intro loader. It never blocks assistive technology,
   never pretends to show real progress and fails open if anything goes wrong. */
(function () {
  "use strict";

  const P = window.Portfolio;
  const root = document.documentElement;
  let complete = false;
  let introTimer = 0;

  const announce = () => {
    if (complete) return;
    complete = true;
    P.introComplete = true;
    window.clearTimeout(introTimer);
    root.classList.remove("is-intro");
    root.classList.add("intro-complete");

    const loader = P.select("[data-loader]");
    if (loader) {
      if (window.gsap) gsap.set(loader, { autoAlpha: 0 });
      loader.classList.add("is-done");
    }

    document.dispatchEvent(new CustomEvent("portfolio:introcomplete"));
  };

  P.onIntroComplete = function (callback) {
    if (typeof callback !== "function") return;
    if (complete || P.introComplete) {
      callback();
      return;
    }
    document.addEventListener("portfolio:introcomplete", callback, { once: true });
  };

  P.initLoader = function () {
    const loader = P.select("[data-loader]");
    const panel = P.select(".intro-loader__panel", loader || document);

    // Without the full motion stack the page should appear immediately.
    if (!loader || !window.gsap || !P.motionAllowed()) {
      if (loader) loader.classList.add("is-done");
      announce();
      return () => {};
    }

    root.classList.add("is-intro");

    // Timers, not fake progress. The loader only covers the first beat and
    // then releases the page even if a later enhancement is still warming up.
    introTimer = window.setTimeout(announce, 4000);

    let ctx;
    try {
      ctx = gsap.context(() => {
        gsap.set(loader, { autoAlpha: 1 });

        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          onComplete: announce
        });

        if (panel) {
          tl.from(panel, {
            y: 14,
            opacity: 0,
            duration: 0.55
          }, 0);
        }

        tl.to({}, { duration: 0.62 })
          .to(loader, {
            autoAlpha: 0,
            duration: 0.4,
            ease: "power2.inOut"
          }, ">-0.1");
      }, loader);
    } catch (error) {
      console.error("Intro loader could not initialise.", error);
      announce();
      return () => {};
    }

    return () => {
      window.clearTimeout(introTimer);
      if (ctx) ctx.revert();
      announce();
    };
  };
})();
