/* Cinematic hero entrance, ambient lighting and pointer depth. */
(function () {
  "use strict";

  const P = window.Portfolio;

  P.initHero = function () {
    const gsap = window.gsap;
    const hero = P.select(".hero");
    if (!gsap || !hero || !P.motionAllowed()) return () => {};

    let ctx;

    try {
      ctx = gsap.context(() => {
        const q = (selector) => P.select(selector, hero);

        const header = P.select("[data-header]");
        const logo = header ? P.select(".logo", header) : null;
        const navItems = header ? P.selectAll(".desktop-nav li", header) : [];
        const navToggle = header ? P.select(".nav-toggle", header) : null;
        const headerCta = header ? P.select(".header-cta", header) : null;
        const headerItems = [logo, ...navItems, navToggle, headerCta].filter(Boolean);

        const eyebrow = q('[data-hero="eyebrow"]');
        const name = q("[data-hero-name]");
        const claim = q("[data-hero-claim]");
        const nameWords = P.splitWords(name);
        const claimWords = P.splitWords(claim);
        const role = q('[data-hero="role"]');
        const para = q('[data-hero="para"]');
        const direct = q('[data-hero="direct"]');
        const actions = P.selectAll(".hero-actions .btn", hero);
        const stats = P.selectAll(".hero-stats .stat", hero);
        const visual = q('[data-hero="visual"]');
        const portraitFrame = q(".portrait-frame");
        const portraitImage = portraitFrame ? P.select("img", portraitFrame) : null;
        const aurora = q(".portrait-aurora");
        const heroGlow = q("[data-hero-glow]");
        const floats = P.selectAll("[data-float]", hero);
        const cue = q('[data-hero="cue"]');
        const parallaxLayer = q("[data-parallax-layer]");

        // Essential content: ensure name, claim, role, para, CTA are visible by default.
        // Animation enhances rather than makes content dependent on execution.
        gsap.set(name, { clearProps: "transform" });
        gsap.set(claim, { clearProps: "transform" });
        gsap.set(role, { clearProps: "autoAlpha,transform" });
        gsap.set(para, { clearProps: "autoAlpha,transform" });
        gsap.set(direct, { clearProps: "autoAlpha,transform" });
        gsap.set(actions, { clearProps: "autoAlpha,transform" });
        gsap.set(stats, { clearProps: "transform" });
        gsap.set(visual, { clearProps: "autoAlpha,transform,scale" });

        // Slow ambient light movement. It is atmosphere, not a progress signal.
        // Started only after the entrance so both do not fight over `scale`.
        let ambienceStarted = false;
        const startAmbience = () => {
          if (ambienceStarted) return;
          ambienceStarted = true;

          if (heroGlow) {
            gsap.to(heroGlow, {
              xPercent: 5,
              yPercent: -4,
              scale: 1.05,
              duration: 8,
              yoyo: true,
              repeat: -1,
              ease: "sine.inOut"
            });
          }

          if (aurora) {
            gsap.to(aurora, {
              xPercent: -5,
              yPercent: 4,
              duration: 9,
              yoyo: true,
              repeat: -1,
              ease: "sine.inOut"
            });
          }
        };

        const tl = gsap.timeline({
          paused: true,
          defaults: { ease: "power3.out" },
          onComplete: () => {
            hero.classList.add("is-revealed");
            gsap.set(
              [
                ...headerItems,
                eyebrow,
                role,
                para,
                direct,
                ...actions,
                ...stats,
                visual,
                heroGlow,
                aurora,
                ...floats,
                cue
              ],
              { clearProps: "opacity,visibility" }
            );
            if (portraitFrame) gsap.set(portraitFrame, { clearProps: "clipPath" });
            if (portraitImage) gsap.set(portraitImage, { clearProps: "scale" });
            gsap.set([...nameWords, ...claimWords], { clearProps: "transform" });
            startAmbience();
          }
        });

        tl.to(headerItems, {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.045
        }, 0)
          .to(heroGlow, {
            autoAlpha: 1,
            scale: 1,
            duration: 1.35,
            ease: "power2.out"
          }, 0)
          .to(eyebrow, {
            autoAlpha: 1,
            y: 0,
            duration: 0.55
          }, 0.18)
          .to(nameWords, {
            yPercent: 0,
            duration: 1.02,
            stagger: 0.075,
            ease: "power4.out"
          }, 0.24)
          .to(visual, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 1.15
          }, 0.28)
          .to(portraitFrame, {
            clipPath: "inset(0% 0% 0% 0% round 32px)",
            duration: 1.25,
            ease: "power4.inOut"
          }, 0.34)
          .to(portraitImage, {
            scale: 1.035,
            duration: 1.55,
            ease: "power2.out"
          }, 0.4)
          .to(aurora, {
            autoAlpha: 1,
            scale: 1,
            duration: 1.2
          }, 0.5)
          .to(claimWords, {
            yPercent: 0,
            duration: 0.95,
            stagger: 0.05,
            ease: "power4.out"
          }, 0.66)
          .to(role, {
            autoAlpha: 1,
            y: 0,
            duration: 0.62
          }, 0.88)
          .to(para, {
            autoAlpha: 1,
            y: 0,
            duration: 0.72
          }, 0.96)
          .to(actions, {
            autoAlpha: 1,
            y: 0,
            duration: 0.62,
            stagger: 0.075
          }, 1.08)
          .to(floats, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.7,
            stagger: 0.07
          }, 1.16)
          .to(direct, {
            autoAlpha: 1,
            y: 0,
            duration: 0.55
          }, 1.25)
          .to(stats, {
            autoAlpha: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.06
          }, 1.34)
          .to(cue, {
            autoAlpha: 1,
            y: 0,
            duration: 0.5
          }, 1.55);

        if (parallaxLayer) {
          gsap.to(parallaxLayer, {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: hero,
              start: "top top",
              end: "bottom top",
              scrub: 0.55
            }
          });
        }

        const play = () => tl.play(0);
        P.onIntroComplete(play);
      });
    } catch (error) {
      console.error("Hero animation could not initialise.", error);
      if (ctx) ctx.revert();
      return () => {};
    }

    return () => ctx.revert();
  };

  P.initHeroPointer = function () {
    const gsap = window.gsap;
    const hero = P.select(".hero");
    const light = P.select("[data-pointer-glow]");
    if (!gsap || !hero || !P.hasFinePointer() || !P.motionAllowed()) return () => {};

    const shell = P.select(".portrait-shell", hero);
    const aurora = P.select(".portrait-aurora", hero);
    const heroGlow = P.select("[data-hero-glow]", hero);
    const statusCard = P.select(".float-card--status", hero);
    const codeCard = P.select(".float-card--code", hero);
    const techBadges = P.selectAll(".hero-tech-badge", hero);

    const controller = new AbortController();
    const signal = controller.signal;
    const options = { duration: 0.9, ease: "power3.out" };
    const quick = (target, property) => gsap.quickTo(target, property, options);

    const shellX = shell ? quick(shell, "x") : null;
    const shellY = shell ? quick(shell, "y") : null;
    const auroraX = aurora ? quick(aurora, "x") : null;
    const auroraY = aurora ? quick(aurora, "y") : null;
    const glowX = heroGlow ? quick(heroGlow, "x") : null;
    const glowY = heroGlow ? quick(heroGlow, "y") : null;
    const statusX = statusCard ? quick(statusCard, "x") : null;
    const statusY = statusCard ? quick(statusCard, "y") : null;
    const codeX = codeCard ? quick(codeCard, "x") : null;
    const codeY = codeCard ? quick(codeCard, "y") : null;

    const badges = techBadges.map((badge, index) => ({
      badge,
      x: quick(badge, "x"),
      y: quick(badge, "y"),
      factor: 5 + index * 3
    }));

    let lightVisible = false;
    let lightX = null;
    let lightY = null;

    if (light) {
      lightX = quick(light, "x");
      lightY = quick(light, "y");

      const showLight = (event) => {
        if (!lightVisible) {
          gsap.set(light, { x: event.clientX, y: event.clientY });
          gsap.to(light, { opacity: 1, duration: 0.5, ease: "power2.out" });
          lightVisible = true;
        }
        lightX(event.clientX);
        lightY(event.clientY);
      };

      const hideLight = () => {
        if (!lightVisible) return;
        gsap.to(light, { opacity: 0, duration: 0.35, ease: "power2.inOut" });
        lightVisible = false;
      };

      window.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        showLight(event);
      }, { passive: true, signal });

      document.addEventListener("mouseleave", hideLight, { signal });
      window.addEventListener("blur", hideLight, { signal });
    }

    const reset = () => {
      if (shellX) shellX(0);
      if (shellY) shellY(0);
      if (auroraX) auroraX(0);
      if (auroraY) auroraY(0);
      if (glowX) glowX(0);
      if (glowY) glowY(0);
      if (statusX) statusX(0);
      if (statusY) statusY(0);
      if (codeX) codeX(0);
      if (codeY) codeY(0);
      badges.forEach(({ x, y }) => {
        x(0);
        y(0);
      });
    };

    const onMove = (event) => {
      if (!hero.classList.contains("is-revealed")) return;
      const rect = hero.getBoundingClientRect();
      const x = event.clientX / rect.width - 0.5;
      const y = event.clientY / rect.height - 0.5;

      if (shellX) shellX(x * 12);
      if (shellY) shellY(y * 10);
      if (auroraX) auroraX(x * -24);
      if (auroraY) auroraY(y * -18);
      if (glowX) glowX(x * 26);
      if (glowY) glowY(y * 20);
      if (statusX) statusX(x * 7);
      if (statusY) statusY(y * 7);
      if (codeX) codeX(x * -9);
      if (codeY) codeY(y * -7);

      badges.forEach(({ x: moveX, y: moveY, factor }) => {
        moveX(x * factor);
        moveY(y * factor);
      });
    };

    hero.addEventListener("pointermove", onMove, { passive: true, signal });
    hero.addEventListener("pointerleave", reset, { passive: true, signal });

    return () => {
      controller.abort();
      reset();
      gsap.killTweensOf(
        [shell, aurora, heroGlow, statusCard, codeCard, ...techBadges].filter(Boolean)
      );
      gsap.set(
        [shell, aurora, heroGlow, statusCard, codeCard, ...techBadges].filter(Boolean),
        { clearProps: "transform" }
      );
      if (light) {
        gsap.killTweensOf(light);
        gsap.set(light, { clearProps: "opacity,transform" });
      }
    };
  };
})();
