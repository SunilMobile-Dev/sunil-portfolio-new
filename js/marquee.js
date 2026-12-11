/* Two-row technology marquee. Both rows are duplicated in the markup so the
   loop is seamless; the original set stays readable and scrollable. */
(function () {
  "use strict";

  const P = window.Portfolio;

  P.initMarquee = function () {
    const gsap = window.gsap;
    if (!gsap || !P.motionAllowed()) return () => {};

    const viewports = P.selectAll("[data-marquee-viewport]");
    if (!viewports.length) return () => {};

    const controller = new AbortController();
    const tweens = [];

    viewports.forEach((viewport) => {
      const track = P.select("[data-marquee-track]", viewport);
      if (!track) return;

      const direction = track.getAttribute("data-direction") === "right" ? "right" : "left";
      viewport.classList.add("is-enhanced");

      const tween = gsap.fromTo(track, {
        xPercent: direction === "right" ? -50 : 0
      }, {
        xPercent: direction === "right" ? 0 : -50,
        duration: direction === "right" ? 42 : 34,
        ease: "none",
        repeat: -1,
        paused: false
      });

      const pause = () => tween.pause();
      const resume = () => tween.play();

      viewport.addEventListener("mouseenter", pause, { passive: true, signal: controller.signal });
      viewport.addEventListener("mouseleave", resume, { passive: true, signal: controller.signal });
      viewport.addEventListener("focusin", pause, { signal: controller.signal });
      viewport.addEventListener("focusout", (event) => {
        if (!viewport.contains(event.relatedTarget)) resume();
      }, { signal: controller.signal });

      tweens.push(tween);
    });

    return () => {
      controller.abort();
      tweens.forEach((tween) => tween.kill());
      viewports.forEach((viewport) => {
        viewport.classList.remove("is-enhanced");
        const track = P.select("[data-marquee-track]", viewport);
        if (track) gsap.set(track, { clearProps: "transform" });
      });
    };
  };
})();
