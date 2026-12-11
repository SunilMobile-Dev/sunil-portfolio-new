/* Engineering journey: pinned, scrubbed stage on desktop and a natural
   top-to-bottom timeline with light scroll-spy behaviour on smaller screens. */
(function () {
  "use strict";

  const P = window.Portfolio;
  const pad = (value) => String(value).padStart(2, "0");

  P.initJourney = function () {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const stage = P.select("[data-process-stage]");
    const steps = P.selectAll("[data-journey-step]", stage || document);
    const fill = P.select("[data-process-fill]", stage || document);
    const current = P.select("[data-journey-current]", stage || document);
    const currentName = P.select("[data-journey-name]", stage || document);

    if (!gsap || !ScrollTrigger || !stage || !steps.length || !P.motionAllowed()) {
      return () => {};
    }

    const verbs = steps.map((step) => {
      const label = P.select(".journey-step__verb", step);
      return label ? label.textContent.trim() : "";
    });

    let active = -1;

    const setActive = (index) => {
      const safe = Math.max(0, Math.min(index, steps.length - 1));
      if (safe === active) return;
      active = safe;

      steps.forEach((step, stepIndex) => {
        step.classList.toggle("is-active", stepIndex === safe);
        step.classList.toggle("is-past", stepIndex < safe);
      });

      stage.setAttribute("data-stage", String(safe));

      if (current) current.textContent = pad(safe + 1);
      if (currentName && verbs[safe]) currentName.textContent = verbs[safe];
    };

    setActive(0);

    const mm = gsap.matchMedia();

    mm.add("(min-width: 1101px)", () => {
      let ctx;

      ctx = gsap.context(() => {
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: () => `+=${Math.max(window.innerHeight * 1.5, 900)}`,
            pin: true,
            scrub: 0.7,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              setActive(Math.round(self.progress * (steps.length - 1)));
            }
          }
        });

        if (fill) {
          timeline.fromTo(fill, { scaleX: 0 }, {
            scaleX: 1,
            duration: 1
          }, 0);
        }

        timeline.fromTo(steps, {
          opacity: 0.55
        }, {
          opacity: 1,
          duration: 0.18,
          stagger: 0.2
        }, 0.02);

        setActive(0);
      }, stage);

      return () => {
        if (ctx) ctx.revert();
      };
    });

    mm.add("(max-width: 1100px)", () => {
      if (!("IntersectionObserver" in window)) return () => {};

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = steps.indexOf(entry.target);
          if (index >= 0) setActive(index);
        });
      }, {
        rootMargin: "-38% 0px -54% 0px",
        threshold: 0
      });

      steps.forEach((step) => observer.observe(step));

      return () => observer.disconnect();
    });

    return () => {
      mm.revert();
      stage.removeAttribute("data-stage");
      steps.forEach((step) => step.classList.remove("is-active", "is-past"));
      if (fill) gsap.set(fill, { clearProps: "transform" });
    };
  };
})();
