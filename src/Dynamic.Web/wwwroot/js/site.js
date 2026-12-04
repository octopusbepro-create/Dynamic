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

  // ---- 4. Home hero backhand video ----------------------------------------------------------
  //
  // The hero background is a short clip of a backhand (see Pages/Index.cshtml). It never plays on
  // its own: the scroll position picks the frame, so it plays forward when scrolling down and
  // rewinds when scrolling up. Progress p runs from 0 to 1 once the video is fully on screen
  // (at once on desktop; after a little scrolling on phones, where it sits below the buttons).
  // Visitors who prefer reduced motion still get it, because they drive it themselves by scrolling.

  const rally = document.querySelector("[data-rally]");
  const video = rally && rally.querySelector("[data-rally-video]");

  if (video) {
    /** Last moment to seek to; seeking exactly to the end can show a blank frame in some browsers. */
    const lastFrame = () => Math.max(0, (video.duration || 0) - 0.05);

    /** Scroll progress 0..1; the whole clip takes ~60% of the video's height (at least 340px). */
    const progress = () => {
      const box = video.getBoundingClientRect();
      const fullyVisibleAt = Math.max(0, box.bottom + window.scrollY - window.innerHeight);
      const range = Math.max(340, box.height * 0.6);
      return Math.min(1, Math.max(0, (window.scrollY - fullyVisibleAt) / range));
    };

    let frameRequested = false;
    let pendingTime = null;

    // Only one seek runs at a time; if the visitor keeps scrolling meanwhile, the latest target
    // is applied when the current seek finishes, so fast scrolling never queues up stale frames.
    const seek = (time) => {
      if (video.seeking) {
        pendingTime = time;
      } else if (Math.abs(video.currentTime - time) > 0.001) {
        video.currentTime = time;
      }
    };

    video.addEventListener("seeked", () => {
      if (pendingTime !== null) {
        const time = pendingTime;
        pendingTime = null;
        seek(time);
      }
    });

    const render = () => {
      frameRequested = false;
      if (video.readyState >= 1) seek(progress() * lastFrame());
    };

    const requestRender = () => {
      if (!frameRequested) {
        frameRequested = true;
        window.requestAnimationFrame(render);
      }
    };

    video.pause();
    video.addEventListener("loadedmetadata", requestRender);
    window.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", requestRender);

    // iOS Safari only loads frames for a video that has started playing once; a muted, inline
    // play-then-pause is allowed without a tap and makes scrubbing work there too.
    const unlock = video.play();
    if (unlock) unlock.then(() => { video.pause(); requestRender(); }).catch(() => {});

    requestRender();
  }
})();
