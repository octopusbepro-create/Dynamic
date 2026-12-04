// Small progressive enhancements for the Dynamic site. No framework, no build step.
//  1. Mobile navigation toggle        ([data-nav-toggle] -> #mobile-nav)
//  2. Gallery photo viewer             ([data-lightbox] links -> <dialog id="lightbox">)
//  3. Contact form submission as JSON  ([data-contact-form] -> POST /api/contact)
//  4. Home hero "rally" animation      ([data-rally]: paddle hits the ball as you scroll)
// Tailwind scans this file, so class names used here (e.g. "hidden") are always in site.css.

(() => {
  "use strict";

  // ---- 1. Mobile navigation ---------------------------------------------------------------

  const navToggle = document.querySelector("[data-nav-toggle]");
  const mobileNav = document.getElementById("mobile-nav");

  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!isOpen));
      mobileNav.classList.toggle("hidden", isOpen);
    });
  }

  // ---- 2. Gallery photo viewer ------------------------------------------------------------

  const lightbox = document.getElementById("lightbox");

  if (lightbox instanceof HTMLDialogElement) {
    const image = document.getElementById("lightbox-image");
    const caption = document.getElementById("lightbox-caption");

    document.querySelectorAll("[data-lightbox]").forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        const thumbnail = link.querySelector("img");
        image.src = link.getAttribute("href");
        image.alt = thumbnail ? thumbnail.alt : "";
        caption.textContent = link.dataset.caption || "";
        lightbox.showModal();
      });
    });

    // Clicking the dark backdrop (outside the photo) closes the viewer.
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) lightbox.close();
    });
  }

  // ---- 3. Contact form ----------------------------------------------------------------------

  const form = document.querySelector("[data-contact-form]");

  if (form) {
    const status = form.querySelector("[data-form-status]");
    const submit = form.querySelector("[data-submit]");

    /** Shows the green/red message box under the form. */
    const showStatus = (message, ok) => {
      status.textContent = message;
      status.classList.remove("hidden", "bg-green-50", "text-green-800", "bg-red-50", "text-brand-red");
      status.classList.add(...(ok ? ["bg-green-50", "text-green-800"] : ["bg-red-50", "text-brand-red"]));
    };

    /** Removes all field errors left from a previous attempt. */
    const clearErrors = () => {
      form.querySelectorAll("[data-error-for]").forEach((el) => {
        el.textContent = "";
        el.classList.add("hidden");
      });
      form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    };

    /** Shows per-field errors from a ValidationProblem response ({ errors: { field: [messages] } }). */
    const showErrors = (errors) => {
      for (const [field, messages] of Object.entries(errors || {})) {
        const target = form.querySelector(`[data-error-for="${field}"]`);
        const input = form.elements.namedItem(field);
        if (target) {
          target.textContent = messages.join(" ");
          target.classList.remove("hidden");
        }
        if (input instanceof HTMLElement) input.setAttribute("aria-invalid", "true");
      }
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearErrors();
      status.classList.add("hidden");
      submit.disabled = true;

      const payload = Object.fromEntries(new FormData(form).entries());

      try {
        const response = await fetch(form.action, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });

        if (response.ok) {
          form.reset();
          showStatus("Благодарим! Съобщението е изпратено. Ще се свържем с теб скоро.", true);
        } else if (response.status === 400) {
          const problem = await response.json();
          showErrors(problem.errors);
          showStatus(problem.title || "Моля, проверете попълнените полета.", false);
        } else if (response.status === 429) {
          showStatus("Изпратихте твърде много съобщения. Моля, опитайте отново след няколко минути.", false);
        } else {
          showStatus("Възникна грешка. Моля, опитайте отново или ни се обадете.", false);
        }
      } catch {
        showStatus("Няма връзка със сървъра. Проверете интернета и опитайте отново.", false);
      } finally {
        submit.disabled = false;
      }
    });
  }

  // ---- 4. Home hero "rally" -----------------------------------------------------------------
  //
  // The hero background is an SVG scene (see Pages/Index.cshtml): a paddle at the right end of a
  // table hits the ball over the net; the ball bounces on the far side and flies off to the left.
  // Scroll position drives it, so it plays forward when scrolling down and rewinds when scrolling
  // up. Progress p runs from 0 to 1 once the scene is fully on screen:
  //
  //   p 0.000 - 0.300   backswing: the hand pulls the paddle in towards the body and the wrist
  //                     turns the blade over from the red (forehand) to the black (backhand) side
  //   p 0.300 - 0.385   backhand flick: the hand drives forward and up, the wrist snaps through,
  //                     leaving a motion streak; contact at CONTACT, where the ball launches
  //   p 0.385 - 0.550   follow-through, high and forward
  //   p 0.550 - 1.000   recovery to the ready position, while the ball flies, bounces and leaves
  //
  // There is no hand in the picture: the paddle's position, angle and the "turn" of the blade
  // (a horizontal squash, flipping sides as it passes edge-on) are all a hand would give it.
  //
  // While the page is at the very top, the ball bobs to invite scrolling. Visitors who prefer
  // reduced motion still get the scroll-linked movement (they drive it themselves by scrolling)
  // but not the bobbing, which runs on its own.

  const rally = document.querySelector("[data-rally]");

  if (rally) {
    const scene = rally.querySelector("svg");
    const paddle = rally.querySelector("[data-rally-paddle]");
    const blade = rally.querySelector("[data-rally-blade]");
    const redFace = rally.querySelector('[data-rally-face="red"]');
    const blackFace = rally.querySelector('[data-rally-face="black"]');
    const streak = rally.querySelector("[data-rally-streak]");
    const ball = rally.querySelector("[data-rally-ball]");
    const shadow = rally.querySelector("[data-rally-shadow]");
    const burst = rally.querySelector("[data-rally-burst]");
    const burstLines = rally.querySelector("[data-rally-burst-lines]");
    const trail = Array.from(rally.querySelectorAll("[data-rally-trail]"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    // All positions below are in the scene's 1440×760 viewBox units.

    const clamp = (value) => Math.min(1, Math.max(0, value));
    const lerp = (from, to, t) => from + (to - from) * t;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeIn = (t) => t * t;
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    /**
     * The backhand as keyframes of what the (invisible) hand does:
     *   x, y   where the hand holds the end of the handle
     *   angle  wrist angle in degrees (0 = head straight up, negative = leaning towards the table)
     *   turn   how much of the blade's face we see: 1 = red side square on, negative = black side,
     *          near 0 = edge-on while it turns over
     * "ease" shapes the movement from the previous keyframe into this one.
     */
    const SWING = [
      { p: 0, x: 1400, y: 790, angle: -20, turn: 1 }, // ready, red side showing
      { p: 0.3, x: 1415, y: 820, angle: -5, turn: -0.35, ease: easeOut }, // backswing, blade turned over
      { p: 0.385, x: 1345, y: 760, angle: -55, turn: -0.9, ease: easeIn }, // flick through the ball
      { p: 0.55, x: 1300, y: 720, angle: -15, turn: -0.6, ease: easeOut }, // follow-through, high
      { p: 1, x: 1400, y: 790, angle: -20, turn: 1, ease: easeInOut }, // back to ready
    ];

    /** Progress at which the flick meets the ball (the third keyframe). */
    const CONTACT = SWING[2].p;

    /** Progress at which the ball has left the scene. */
    const FLIGHT_END = 0.95;

    /** Table top surface, for the ball's shadow. */
    const TABLE = { left: 200, right: 1240, top: 690 };

    /**
     * The ball's flight as two quadratic Bézier arcs: over the net to the bounce on the far
     * half, then up and off the end of the table. "share" is each arc's part of the flight time.
     */
    const ARCS = [
      { from: [1140, 652], via: [850, 440], to: [520, 676], share: 0.6 },
      { from: [520, 676], via: [330, 500], to: [-60, 640], share: 0.4 },
    ];

    const bezier = (a, via, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * via + t * t * b;

    /** The paddle's pose at progress p, interpolated between the two surrounding SWING keyframes. */
    const poseAt = (p) => {
      const next = SWING.findIndex((key) => key.p >= p);
      if (next <= 0) return SWING[0];
      const from = SWING[next - 1];
      const to = SWING[next];
      const t = to.ease((p - from.p) / (to.p - from.p));
      return {
        x: lerp(from.x, to.x, t),
        y: lerp(from.y, to.y, t),
        angle: lerp(from.angle, to.angle, t),
        turn: lerp(from.turn, to.turn, t),
      };
    };

    /** Ball position for flight time t (0 = contact, 1 = gone). */
    const ballAt = (t) => {
      const [first, second] = ARCS;
      const arc = t <= first.share ? first : second;
      const local = t <= first.share ? t / first.share : (t - first.share) / second.share;
      return {
        x: bezier(arc.from[0], arc.via[0], arc.to[0], local),
        y: bezier(arc.from[1], arc.via[1], arc.to[1], local),
      };
    };

    /**
     * Animation progress 0..1 for the current scroll position. Counting starts once the whole
     * scene is visible (at once on desktop; after a little scrolling on phones, where the scene
     * sits below the buttons), and the full swing takes ~60% of the scene's height.
     */
    const progress = () => {
      const box = scene.getBoundingClientRect();
      const bottom = box.bottom + window.scrollY;
      const fullyVisibleAt = Math.max(0, bottom - window.innerHeight);
      const range = Math.max(340, box.height * 0.6);
      return clamp((window.scrollY - fullyVisibleAt) / range);
    };

    let frameRequested = false;

    const render = () => {
      frameRequested = false;

      const p = progress();
      const flight = clamp((p - CONTACT) / (FLIGHT_END - CONTACT));
      const position = ballAt(flight);

      // Paddle: hand position and wrist angle on the whole paddle; the blade's turn as a horizontal
      // squash (never fully 0, so the edge stays visible), showing the red or black rubber by side.
      const pose = poseAt(p);
      const turn = Math.sign(pose.turn || 1) * Math.max(0.06, Math.abs(pose.turn));
      paddle.setAttribute("transform", `translate(${pose.x} ${pose.y}) rotate(${pose.angle})`);
      blade.setAttribute("transform", `scale(${turn} 1)`);
      redFace.style.display = turn > 0 ? "" : "none";
      blackFace.style.display = turn > 0 ? "none" : "";

      // Motion streak: visible only during the fast flick, strongest just before contact.
      const flick = clamp((p - 0.3) / (CONTACT - 0.3));
      streak.setAttribute("opacity", p > 0.3 && p < CONTACT + 0.04 ? String(Math.sin(flick * Math.PI * 0.85) * 0.9) : "0");

      // The ball fades out at the very end of its flight.
      ball.setAttribute("transform", `translate(${position.x} ${position.y})`);
      ball.setAttribute("opacity", String(1 - clamp((flight - 0.85) / 0.15)));

      // Shadow on the table: sharper and darker the closer the ball is to the surface.
      const overTable = position.x > TABLE.left && position.x < TABLE.right && flight < 1;
      const height = Math.max(0, TABLE.top - position.y);
      shadow.setAttribute("cx", String(position.x));
      shadow.setAttribute("rx", String(14 + height * 0.06));
      shadow.setAttribute("opacity", overTable ? String(0.55 * (1 - clamp(height / 320))) : "0");

      // Each trail copy runs a little behind the ball and is fainter than the one before.
      trail.forEach((copy, index) => {
        const lagged = clamp(flight - (index + 1) * 0.035);
        const at = ballAt(lagged);
        copy.setAttribute("cx", String(at.x));
        copy.setAttribute("cy", String(at.y));
        const inFlight = flight > 0 && flight < 1 && lagged > 0;
        copy.setAttribute("opacity", inFlight ? String((0.35 - index * 0.07) * (1 - flight)) : "0");
      });

      // Burst flashes briefly around the moment of contact.
      const flash = clamp(1 - Math.abs(p - CONTACT) / 0.05);
      burst.setAttribute("opacity", String(flash));
      burstLines.setAttribute("transform", `scale(${0.6 + flash * 0.7})`);

      // Bob the waiting ball only while the page is at the very top.
      rally.classList.toggle("rally-idle", p === 0 && !reducedMotion.matches);
    };

    const requestRender = () => {
      if (!frameRequested) {
        frameRequested = true;
        window.requestAnimationFrame(render);
      }
    };

    window.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", requestRender);
    reducedMotion.addEventListener("change", requestRender);
    render();
  }
})();
