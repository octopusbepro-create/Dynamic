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
  // Scroll position drives the animation, so it plays forward when scrolling down and rewinds
  // when scrolling up. Progress p starts counting once the paddle is fully on screen (at once on
  // desktop; after a little scrolling on phones, where it sits below the buttons):
  //
  //   p 0.00 - 0.30   paddle winds up (rotates back)
  //   p 0.30 - 0.42   fast forward swing; contact at CONTACT, where the ball launches
  //   p 0.42 - 1.00   follow-through and settle, while the ball flies off in an arc and fades
  //
  // Visitors who prefer reduced motion see the paddle and ball at rest, without any movement.

  const rally = document.querySelector("[data-rally]");

  if (rally) {
    const paddle = rally.querySelector("[data-rally-paddle]");
    const ball = rally.querySelector("[data-rally-ball]");
    const burst = rally.querySelector("[data-rally-burst]");
    const trail = Array.from(rally.querySelectorAll("[data-rally-trail]"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    /** Moment of contact: when the forward swing brings the paddle face back to its start angle (0°). */
    const CONTACT = 0.365;

    /**
     * Flight path at full size (desktop stage, 416px wide); scaled down on smaller screens.
     * The rise is front-loaded so the white ball clears the white logo instead of crossing it.
     */
    const FLIGHT = { distance: 640, rise: 520, settle: 150, spins: 2.5 };

    const clamp = (value) => Math.min(1, Math.max(0, value));
    const lerp = (from, to, t) => from + (to - from) * t;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeIn = (t) => t * t;

    /** Paddle rotation in degrees for progress p. Negative = wound back, positive = swung through. */
    const paddleAngle = (p) => {
      if (p < 0.3) return lerp(0, -30, easeOut(p / 0.3));
      if (p < 0.42) return lerp(-30, 25, easeIn((p - 0.3) / 0.12));
      if (p < 0.6) return lerp(25, 35, easeOut((p - 0.42) / 0.18));
      return lerp(35, 10, easeOut((p - 0.6) / 0.4));
    };

    /** Ball offset in px for flight time t (0 at contact, 1 at the end): shoots up steeply, then drifts right. */
    const ballOffset = (t, scale) => {
      const x = FLIGHT.distance * t * scale;
      const y = (-FLIGHT.rise * easeOut(t) + FLIGHT.settle * t) * scale;
      return { x, y };
    };

    /** Places one ball (or trail copy) at flight time t. */
    const placeBall = (element, t, scale) => {
      const { x, y } = ballOffset(t, scale);
      const spin = FLIGHT.spins * 360 * t;
      const size = lerp(1, 0.6, t);
      element.style.transform = `translate(${x}px, ${y}px) rotate(${spin}deg) scale(${size})`;
    };

    /**
     * Animation progress 0..1 for the current scroll position. Counting starts at the scroll
     * position where the whole stage is visible, and the full swing takes about 1.3 stage heights.
     */
    const progress = () => {
      const top = rally.getBoundingClientRect().top + window.scrollY;
      const fullyVisibleAt = Math.max(0, top + rally.offsetHeight + 24 - window.innerHeight);
      const range = Math.max(240, rally.offsetHeight * 1.3);
      return clamp((window.scrollY - fullyVisibleAt) / range);
    };

    let frameRequested = false;

    const render = () => {
      frameRequested = false;

      const p = reducedMotion.matches ? 0 : progress();
      const scale = rally.offsetWidth / 416;
      const flight = clamp((p - CONTACT) / (1 - CONTACT));

      paddle.style.transform = `rotate(${paddleAngle(p)}deg)`;

      // The ball fades out over the last fifth of its flight.
      placeBall(ball, flight, scale);
      ball.style.opacity = String(1 - clamp((flight - 0.8) / 0.2));

      // Each trail copy runs a little behind the ball and is fainter than the one before.
      trail.forEach((copy, index) => {
        const lagged = clamp(flight - (index + 1) * 0.045);
        placeBall(copy, lagged, scale);
        const inFlight = flight > 0 && flight < 1 && lagged > 0;
        copy.style.opacity = inFlight ? String((0.4 - index * 0.09) * (1 - flight)) : "0";
      });

      // Burst flashes briefly around the moment of contact.
      const flash = clamp(1 - Math.abs(p - CONTACT) / 0.06);
      burst.style.opacity = String(flash);
      burst.style.scale = String(0.6 + flash * 0.6);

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
