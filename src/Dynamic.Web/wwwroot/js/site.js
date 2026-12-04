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

  // ---- 4. Home hero close-up backhand -------------------------------------------------------
  //
  // The hero background is a close-up SVG paddle playing a backhand (see Pages/Index.cshtml).
  // Its motion was traced frame by frame from a reference clip of a real backhand: where the
  // hand holds the handle, the wrist angle, and how far the blade has turned. Scroll position
  // drives it, so it plays forward when scrolling down and rewinds when scrolling up. Progress p
  // runs from 0 to 1 once the scene is fully on screen:
  //
  //   p 0.00 - 0.50   the racket rises from the backswing, hanging head-down and edge-on
  //   p 0.50          contact: the ball meets the blade
  //   p 0.50 - 0.60   the wrist flicks: the head whips round to the left and up and the face
  //                   turns open, passing edge-on (where the visible rubber swaps sides)
  //   p 0.60 - 1.00   follow-through, finishing high with the red rubber facing us
  //
  // Visitors who prefer reduced motion still get it, because they drive it themselves by scrolling.

  const rally = document.querySelector("[data-rally]");
  const scene = rally && rally.querySelector("[data-rally-scene]");

  if (scene) {
    const paddle = scene.querySelector("[data-rally-paddle]");
    const blade = scene.querySelector("[data-rally-blade]");
    const redFace = scene.querySelector('[data-rally-face="red"]');
    const blackFace = scene.querySelector('[data-rally-face="black"]');
    const rim = scene.querySelector("[data-rally-rim]");
    const pin = rally.closest("[data-rally-pin]");
    const ball = scene.querySelector("[data-rally-ball]");
    const ghosts = Array.from(scene.querySelectorAll("[data-rally-ghost]"));
    const trail = Array.from(scene.querySelectorAll("[data-rally-trail]"));

    // All positions are in the scene's 1100×760 viewBox units.

    /**
     * The stroke as keyframes, traced from the reference clip (one every 0.1 s of the real stroke,
     * with an extra one inside the fast flick):
     *   x, y   where the (invisible) hand holds the end of the handle
     *   angle  wrist angle in degrees, clockwise from "head straight up" (180 = head down)
     *   turn   how much of the blade's face we see: 1 = red side square on, negative = black side,
     *          near 0 = edge-on
     */
    const STROKE = [
      { p: 0, x: 744, y: 585, angle: 121, turn: -0.15 },
      { p: 0.15, x: 685, y: 573, angle: 131, turn: -0.18 },
      { p: 0.25, x: 656, y: 494, angle: 150, turn: -0.2 },
      { p: 0.33, x: 624, y: 470, angle: 152, turn: -0.25 },
      { p: 0.42, x: 592, y: 422, angle: 158, turn: -0.3 },
      { p: 0.5, x: 560, y: 395, angle: 165, turn: -0.3 },
      { p: 0.55, x: 563, y: 406, angle: 240, turn: 0.15 },
      { p: 0.6, x: 568, y: 417, angle: 315, turn: 0.5 },
      { p: 0.7, x: 552, y: 395, angle: 318, turn: 0.75 },
      { p: 0.8, x: 544, y: 363, angle: 328, turn: 0.95 },
      { p: 0.9, x: 536, y: 355, angle: 330, turn: 1 },
      { p: 1, x: 536, y: 339, angle: 333, turn: 1 },
    ];

    /** Progress at which the blade meets the ball. */
    const CONTACT = 0.5;

    /**
     * The ball's path as two quadratic Bézier arcs: in from the left to the blade, then back out
     * to the left and up. "start"/"end" are the progress values over which each arc is travelled.
     */
    const BALL_IN = { from: [-80, 690], via: [250, 610], to: [558, 620], start: 0.18, end: CONTACT };
    const BALL_OUT = { from: [558, 620], via: [300, 500], to: [-120, 430], start: CONTACT, end: 0.85 };

    const clamp = (value) => Math.min(1, Math.max(0, value));
    const bezier = (a, via, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * via + t * t * b;

    /** Catmull-Rom spline through four values: smooth motion through every keyframe without stops. */
    const spline = (a, b, c, d, t) =>
      0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

    /** The paddle's pose at progress p, smoothly interpolated through the STROKE keyframes. */
    const poseAt = (p) => {
      const last = STROKE.length - 1;
      // Segment k1 -> k2 that contains p (the last segment once p reaches the end).
      const after = STROKE.findIndex((key) => key.p > p);
      const i = after === -1 ? last - 1 : Math.max(0, after - 1);
      const k0 = STROKE[Math.max(0, i - 1)];
      const k1 = STROKE[i];
      const k2 = STROKE[i + 1];
      const k3 = STROKE[Math.min(last, i + 2)];
      const t = clamp((p - k1.p) / (k2.p - k1.p));
      const at = (name) => spline(k0[name], k1[name], k2[name], k3[name], t);
      return { x: at("x"), y: at("y"), angle: at("angle"), turn: Math.max(-1, Math.min(1, at("turn"))) };
    };

    /** Ball position at progress p, or null while it is out of play. */
    const ballAt = (p) => {
      const arc = p <= CONTACT ? BALL_IN : BALL_OUT;
      if (p < arc.start || p > arc.end) return null;
      const t = (p - arc.start) / (arc.end - arc.start);
      return { x: bezier(arc.from[0], arc.via[0], arc.to[0], t), y: bezier(arc.from[1], arc.via[1], arc.to[1], t) };
    };

    const transformOf = (pose) => `translate(${pose.x} ${pose.y}) rotate(${pose.angle})`;

    /** Blade squash for a turn value; never fully 0, so the edge stays visible. */
    const bladeScale = (turn) => `scale(${Math.sign(turn || 1) * Math.max(0.06, Math.abs(turn))} 1)`;

    /**
     * Scroll progress 0..1. On desktop the hero is pinned (sticky) inside a taller wrapper, and the
     * stroke runs while the wrapper scrolls past it. Otherwise it starts once the scene is fully on
     * screen and takes ~45% of the scene's height (at least 260px).
     */
    const progress = () => {
      if (pin && getComputedStyle(rally).position === "sticky") {
        const travel = pin.offsetHeight - rally.offsetHeight;
        const stuckAt = parseFloat(getComputedStyle(rally).top) || 0;
        return travel > 0 ? clamp((stuckAt - pin.getBoundingClientRect().top) / travel) : 0;
      }
      const box = scene.getBoundingClientRect();
      const fullyVisibleAt = Math.max(0, box.bottom + window.scrollY - window.innerHeight);
      const range = Math.max(260, box.height * 0.45);
      return clamp((window.scrollY - fullyVisibleAt) / range);
    };

    let frameRequested = false;

    const render = () => {
      frameRequested = false;
      const p = progress();

      // Paddle: hand position and wrist angle, the blade's turn, and which rubber faces us.
      const pose = poseAt(p);
      paddle.setAttribute("transform", transformOf(pose));
      blade.setAttribute("transform", bladeScale(pose.turn));
      redFace.style.display = pose.turn > 0 ? "" : "none";
      blackFace.style.display = pose.turn > 0 ? "none" : "";
      rim.setAttribute("opacity", String(0.3 + 0.5 * (1 - Math.abs(pose.turn))));

      // Motion trail: each ghost sits a little further back in the stroke, and they only show
      // while the paddle is turning fast (the flick), so the slow parts stay crisp.
      const speed = clamp(Math.abs(pose.angle - poseAt(Math.max(0, p - 0.03)).angle) / 45);
      ghosts.forEach((ghost, index) => {
        const lagged = poseAt(Math.max(0, p - (index + 1) * 0.018));
        ghost.setAttribute("transform", transformOf(lagged));
        ghost.querySelector("[data-rally-ghost-blade]").setAttribute("transform", bladeScale(lagged.turn));
        ghost.setAttribute("opacity", String(speed * (0.22 - index * 0.06)));
      });

      // Ball, and its fading trail once it has been hit.
      const position = ballAt(p);
      ball.setAttribute("opacity", position ? "1" : "0");
      if (position) {
        ball.setAttribute("cx", String(position.x));
        ball.setAttribute("cy", String(position.y));
      }
      trail.forEach((copy, index) => {
        const lagged = p > CONTACT ? ballAt(Math.max(CONTACT, p - (index + 1) * 0.02)) : null;
        copy.setAttribute("opacity", lagged && position ? String(0.3 - index * 0.06) : "0");
        if (lagged) {
          copy.setAttribute("cx", String(lagged.x));
          copy.setAttribute("cy", String(lagged.y));
        }
      });
    };

    const requestRender = () => {
      if (!frameRequested) {
        frameRequested = true;
        window.requestAnimationFrame(render);
      }
    };

    // Desktop (lg, 1024px+) fits the whole scene beside the text. Narrower screens fill the
    // scene's box and crop its empty sides instead, so the racket is drawn larger.
    const wide = window.matchMedia("(min-width: 64rem)");
    const fit = () => scene.setAttribute("preserveAspectRatio", wide.matches ? "xMaxYMid meet" : "xMidYMid slice");
    wide.addEventListener("change", () => { fit(); requestRender(); });
    fit();

    window.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", requestRender);
    render();
  }
})();
