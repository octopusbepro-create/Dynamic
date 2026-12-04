// Small progressive enhancements for the Dynamic site. No framework, no build step.
//  1. Mobile navigation toggle        ([data-nav-toggle] -> #mobile-nav)
//  2. Gallery photo viewer             ([data-lightbox] links -> <dialog id="lightbox">)
//  3. Contact form submission as JSON  ([data-contact-form] -> POST /api/contact)
//  4. Today's training                 ([data-today] card, [data-day] timetable columns)
// Pages are static (built by Eleventy, served by Cloudflare Pages), so anything that depends on
// the visitor or the day happens here or in the API (functions/).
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
    const query = new URLSearchParams(window.location.search);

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

    // Links such as /contact?topic=kids pre-select the matching topic.
    const topic = form.elements.namedItem("topic");
    if (topic instanceof HTMLSelectElement && query.has("topic")) {
      const wanted = query.get("topic");
      if ([...topic.options].some((option) => option.value === wanted)) topic.value = wanted;
    }

    // A form posted without JavaScript comes back as /contact?sent=1 or ?error=1 (see the API).
    if (query.has("sent")) showStatus("Благодарим! Съобщението е изпратено. Ще се свържем с теб скоро.", true);
    if (query.has("error")) showStatus("Съобщението не беше изпратено. Моля, проверете полетата и опитайте отново.", false);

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

  // ---- 4. Today's training (Bulgarian time) -----------------------------------------------
  //
  // Pages are built once, ahead of time, so they cannot know what day it is. They hold every
  // day's information and this picks today's, by the club's clock (Europe/Sofia), wherever the
  // visitor is:
  //   home page      [data-today] card: shows the [data-today-day="<today>"] parts and hides
  //                  the [data-today-fallback] text shown without JavaScript
  //   training page  [data-day="<today>"] column gets the red "today" look and its "днес" tag

  const today = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Sofia", weekday: "long" }).format(new Date());

  const todayCard = document.querySelector("[data-today]");
  if (todayCard) {
    todayCard.querySelectorAll("[data-today-fallback]").forEach((el) => el.classList.add("hidden"));
    todayCard.querySelectorAll(`[data-today-day="${today}"]`).forEach((el) => el.classList.remove("hidden"));
  }

  const todayColumn = document.querySelector(`[data-day="${today}"]`);
  if (todayColumn) {
    todayColumn.classList.replace("ring-1", "ring-2");
    todayColumn.classList.replace("ring-black/5", "ring-brand-red");
    todayColumn.querySelector("[data-day-heading]")?.classList.replace("bg-brand-black", "bg-brand-red");
    todayColumn.querySelector("[data-today-label]")?.classList.remove("hidden");
  }
})();
