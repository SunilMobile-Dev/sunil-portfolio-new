/* Scroll-driven reveals for the page sections. */
(function () {
  "use strict";

  const P = window.Portfolio;

  P.initSectionAnimations = function () {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger || !P.motionAllowed()) return () => {};

    let ctx;

    try {
      ctx = gsap.context(() => {
        /* Masked section-heading reveals */
        P.selectAll("[data-heading]").forEach((heading) => {
          const words = P.splitWords(heading);
          if (!words.length) return;
          // Essential content should be visible by default; animation enhances it.
          gsap.set(words, { clearProps: "transform" });  // reset any inherited transforms
          gsap.from(words, {
            yPercent: 118,
            duration: 0.95,
            stagger: 0.04,
            ease: "power3.out",
            scrollTrigger: {
              trigger: heading,
              start: "top 88%",
              once: true
            }
          });
        });

        /* Individual copy / visual reveals */
        P.selectAll("[data-reveal]").forEach((element) => {
          // Essential content should be visible by default; animation enhances it.
          gsap.set(element, { clearProps: "transform,opacity" });  // ensure visible default
          gsap.from(element, {
            y: 26,
            opacity: 0,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 88%",
              once: true
            },
            onComplete: () => P.clearAfterReveal(element)
          });
        });

        /* Groups of cards / links / facts */
        P.selectAll("[data-reveal-group]").forEach((group) => {
          const items = P.selectAll("[data-reveal-item]", group);
          if (!items.length) return;

          // Essential content should be visible by default; animation enhances it.
          gsap.set(items, { clearProps: "transform,opacity" });
          gsap.from(items, {
            y: 26,
            opacity: 0,
            duration: 0.75,
            stagger: 0.07,
            ease: "power3.out",
            scrollTrigger: {
              trigger: group,
              start: "top 84%",
              once: true
            },
            onComplete: () => P.clearAfterReveal(items)
          });
        });

        /* Experience timeline */
        const timelineWrap = P.select("[data-timeline]");
        const timelineFill = P.select("[data-timeline-fill]");
        if (timelineWrap && timelineFill) {
          gsap.fromTo(timelineFill, { scaleY: 0 }, {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: timelineWrap,
              start: "top 76%",
              end: "bottom 68%",
              scrub: 0.55
            }
          });
        }

        P.selectAll("[data-timeline-item]").forEach((item) => {
          const card = P.select(".timeline-card", item);
          const marker = P.select(".timeline-marker", item);

          if (card) {
            gsap.set(card, { clearProps: "transform,opacity" });  // visible default
            gsap.from(card, {
              y: 28,
              opacity: 0,
              duration: 0.8,
              ease: "power3.out",
              scrollTrigger: {
                trigger: item,
                start: "top 86%",
                once: true
              },
              onComplete: () => P.clearAfterReveal(card)
            });
          }

          if (marker) {
            gsap.set(marker, { clearProps: "transform,scale" });  // visible default
            gsap.from(marker, {
              scale: 0,
              duration: 0.45,
              ease: "back.out(2)",
              scrollTrigger: {
                trigger: item,
                start: "top 85%",
                once: true
              }
            });
          }
        });

        /* About portrait depth + code details */
        const aboutVisual = P.select("[data-about-visual]");
        if (aboutVisual) {
          const portrait = P.select("[data-about-parallax] img", aboutVisual);
          if (portrait) {
            // Portrait is essential content; ensure it's visible by default.
            gsap.set(portrait, { clearProps: "transform,scale" });
            gsap.to(portrait, {
              yPercent: 7,
              ease: "none",
              scrollTrigger: {
                trigger: aboutVisual,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6
              }
            });
          }

          const chips = P.selectAll(".dev-code__chips span", aboutVisual);
          if (chips.length) {
            // Chips are essential content; ensure visibility default.
            gsap.set(chips, { clearProps: "transform,opacity" });
            gsap.from(chips, {
              y: 8,
              opacity: 0,
              duration: 0.4,
              stagger: 0.06,
              ease: "power2.out",
              scrollTrigger: {
                trigger: aboutVisual,
                start: "top 82%",
                once: true
              },
              onComplete: () => P.clearAfterReveal(chips)
            });
          }
        }

        /* Scroll progress bar */
        const progress = P.select("[data-scroll-progress]");
        if (progress) {
          // Progress bar is decorative; its default scaleX:0 is fine since it's not essential content.
          gsap.fromTo(progress, { scaleX: 0 }, {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: document.documentElement,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.25
            }
          });
        }
      });
    } catch (error) {
      console.error("Section animations could not initialise.", error);
      if (ctx) ctx.revert();
      return () => {};
    }

    return () => ctx.revert();
  };
})();
