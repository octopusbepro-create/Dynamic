// Small progressive enhancements for the Dynamic site. No framework, no build step.
//  1. Mobile navigation toggle        ([data-nav-toggle] -> #mobile-nav)
//  2. Gallery photo viewer             ([data-lightbox] links -> <dialog id="lightbox">)
//  3. Contact form submission as JSON  ([data-contact-form] -> POST /api/contact)
//  4. Today's training                 ([data-today] card, [data-day] timetable columns)
//  5. Booking calendar                 ([data-booking] -> GET/POST/DELETE /api/bookings)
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

  // ---- 5. Booking calendar ("Запиши се" page) ---------------------------------------------
  //
  // Draws a month calendar of the booking window from the timetable in #booking-data. Picking a
  // day lists its sessions with the free places (GET /api/bookings); a session is booked with a
  // first name or nickname (POST /api/bookings). The visitor's own bookings, with the token needed
  // to cancel them (DELETE /api/bookings/...), are kept in localStorage on this device only.
  // Dates are "YYYY-MM-DD" in the club's time zone, worked out in UTC so they never shift.

  const bookingRoot = document.querySelector("[data-booking]");
  const bookingData = document.getElementById("booking-data");

  if (bookingRoot && bookingData) {
    const data = JSON.parse(bookingData.textContent);
    const STORE_KEY = "dynamic.bookings";
    const NAME_KEY = "dynamic.bookingName";
    const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const DAY_NAMES = { Monday: "Понеделник", Tuesday: "Вторник", Wednesday: "Сряда", Thursday: "Четвъртък", Friday: "Петък", Saturday: "Събота", Sunday: "Неделя" };
    const MONTHS = ["Януари", "Февруари", "Март", "Април", "Май", "Юни", "Юли", "Август", "Септември", "Октомври", "Ноември", "Декември"];

    const $ = (selector) => bookingRoot.querySelector(selector);
    const grid = $("[data-calendar-grid]");
    const monthTitle = $("[data-month-title]");
    const prevButton = $("[data-month-prev]");
    const nextButton = $("[data-month-next]");
    const dayTitle = $("[data-day-title]");
    const dayHint = $("[data-day-hint]");
    const dayList = $("[data-day-sessions]");
    const myList = $("[data-my-bookings]");
    const errorBox = $("[data-booking-error]");

    // ---- Dates and the timetable

    const sofia = (options) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", ...options }).format(new Date());
    const today = sofia({ year: "numeric", month: "2-digit", day: "2-digit" });
    const nowTime = () => sofia({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

    const addDays = (iso, days) => {
      const date = new Date(`${iso}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() + days);
      return date.toISOString().slice(0, 10);
    };
    const weekdayIndex = (iso) => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
    const lastDay = addDays(today, data.windowDays - 1);

    /** "Понеделник, 14 декември" */
    const prettyDate = (iso) => {
      const [, month, day] = iso.split("-").map(Number);
      return `${DAY_NAMES[WEEK[weekdayIndex(iso)]]}, ${day} ${MONTHS[month - 1].toLowerCase()}`;
    };

    /** The sessions on a date, earliest first; the same keys as src/lib/booking.js. */
    const sessionsFor = (iso) => {
      const day = WEEK[weekdayIndex(iso)];
      return data.groups
        .flatMap((group) =>
          group.slots
            .filter((slot) => slot.day === day)
            .map((slot) => ({ key: `${group.id}-${slot.start.replace(":", "")}`, group, start: slot.start, end: slot.end, capacity: group.capacity ?? 12 })),
        )
        .sort((a, b) => a.start.localeCompare(b.start));
    };

    const hasStarted = (iso, session) => iso === today && session.start <= nowTime();
    const isOpenDay = (iso) => iso >= today && iso <= lastDay && sessionsFor(iso).some((s) => !hasStarted(iso, s));

    // ---- State

    let counts = {};
    let countsLoaded = false;
    let selected = null;
    let formFor = null;
    let month = today.slice(0, 7);

    const readStore = (key, fallback) => {
      try {
        return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
      } catch {
        return fallback;
      }
    };
    const writeStore = (key, value) => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Private mode or storage full: bookings still work, they just aren't remembered here.
      }
    };

    // Past bookings are dropped; the server deletes them by itself too.
    let mine = readStore(STORE_KEY, []).filter((b) => b && typeof b.date === "string" && b.date >= today);
    writeStore(STORE_KEY, mine);
    const myBooking = (iso, key) => mine.find((b) => b.date === iso && b.session === key);

    // ---- Small helpers

    const el = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };

    const showError = (message) => {
      errorBox.textContent = message;
      errorBox.classList.toggle("hidden", !message);
    };

    const setHint = (message, ok) => {
      dayHint.textContent = message;
      dayHint.classList.toggle("text-green-700", Boolean(ok));
      dayHint.classList.toggle("font-semibold", Boolean(ok));
      dayHint.classList.toggle("text-neutral-500", !ok);
    };

    const loadCounts = async () => {
      try {
        const response = await fetch("/api/bookings", { headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error(String(response.status));
        counts = (await response.json()).counts ?? {};
        countsLoaded = true;
        showError("");
      } catch {
        countsLoaded = false;
        showError("Онлайн записването не работи в момента. Моля, опитайте по-късно или ни се обадете.");
      }
    };

    const render = () => {
      renderCalendar();
      renderDay();
      renderMine();
    };

    // ---- Calendar

    const renderCalendar = () => {
      const [year, monthNumber] = month.split("-").map(Number);
      monthTitle.textContent = `${MONTHS[monthNumber - 1]} ${year}`;
      prevButton.disabled = month <= today.slice(0, 7);
      nextButton.disabled = month >= lastDay.slice(0, 7);

      grid.replaceChildren();
      for (let i = 0; i < weekdayIndex(`${month}-01`); i++) grid.append(el("span"));

      const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const iso = `${month}-${String(day).padStart(2, "0")}`;
        const button = el("button", "relative aspect-square rounded-lg text-sm font-semibold tabular-nums transition sm:text-base", String(day));
        button.type = "button";
        button.setAttribute("aria-label", prettyDate(iso));

        if (!isOpenDay(iso)) {
          button.disabled = true;
          button.classList.add("text-neutral-300");
        } else if (iso === selected) {
          button.classList.add("bg-brand-red", "text-white", "shadow-md");
          button.setAttribute("aria-pressed", "true");
        } else {
          button.classList.add("bg-white", "ring-1", "ring-black/15", "hover:text-brand-red", "hover:ring-brand-red");
          button.setAttribute("aria-pressed", "false");
        }
        if (iso === today) button.classList.add("underline", "decoration-2", "underline-offset-4");

        if (mine.some((b) => b.date === iso)) {
          const dot = el("span", `absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full ${iso === selected ? "bg-white" : "bg-green-600"}`);
          button.append(dot);
        }

        button.addEventListener("click", () => {
          selected = iso;
          formFor = null;
          setHint("Избери час и група.");
          render();
          // On phones the sessions are below the calendar: bring them into view.
          if (window.matchMedia("(max-width: 1023px)").matches) dayTitle.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        grid.append(button);
      }
    };

    prevButton.addEventListener("click", () => {
      const [year, monthNumber] = month.split("-").map(Number);
      month = new Date(Date.UTC(year, monthNumber - 2, 1)).toISOString().slice(0, 7);
      renderCalendar();
    });
    nextButton.addEventListener("click", () => {
      const [year, monthNumber] = month.split("-").map(Number);
      month = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 7);
      renderCalendar();
    });

    // ---- Sessions on the chosen day

    const renderDay = () => {
      dayList.replaceChildren();
      if (!selected) return;
      dayTitle.textContent = prettyDate(selected);

      for (const session of sessionsFor(selected)) {
        const taken = counts[selected]?.[session.key] ?? 0;
        const free = Math.max(0, session.capacity - taken);
        const booked = myBooking(selected, session.key);

        const item = el("li", "rounded-xl border-l-4 border-brand-red bg-brand-paper p-4");
        const row = el("div", "flex flex-wrap items-start justify-between gap-3");
        const info = el("div");
        info.append(
          el("p", "text-xs font-bold tabular-nums text-neutral-500", `${session.start} – ${session.end}`),
          el("p", "font-bold", session.group.name),
          el("p", "text-xs text-neutral-500", session.group.audience),
        );

        const side = el("div", "text-right");
        if (countsLoaded) {
          side.append(el("p", `text-xs font-semibold ${free ? "text-neutral-600" : "text-brand-red"}`, free ? `Свободни места: ${free} от ${session.capacity}` : "Няма свободни места"));
        }
        if (booked) {
          side.append(el("p", "mt-2 text-sm font-bold text-green-700", "✓ Записан си"));
        } else if (hasStarted(selected, session)) {
          side.append(el("p", "mt-2 text-sm text-neutral-500", "Вече започна"));
        } else if (countsLoaded && free > 0 && formFor !== session.key) {
          const open = el("button", "mt-2 rounded-full bg-brand-red px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-brand-red-dark", "Запиши се");
          open.type = "button";
          open.addEventListener("click", () => {
            formFor = session.key;
            renderDay();
            dayList.querySelector("#booking-name")?.focus();
          });
          side.append(open);
        }

        row.append(info, side);
        item.append(row);
        if (formFor === session.key && !booked) item.append(bookingForm(session));
        dayList.append(item);
      }
    };

    /** The small form under a session: just a name or nickname. */
    const bookingForm = (session) => {
      const form = el("form", "mt-4 border-t border-black/10 pt-4");
      form.noValidate = true;

      const label = el("label", "text-sm font-semibold", "Име или прякор");
      label.htmlFor = "booking-name";
      const input = el("input", "form-input");
      Object.assign(input, { id: "booking-name", name: "name", type: "text", required: true, maxLength: data.nameMax, autocomplete: "given-name" });
      input.value = readStore(NAME_KEY, "");
      const error = el("p", "mt-1 hidden text-sm text-brand-red");

      // Honeypot: hidden from people, filled in by bots. The API ignores bookings that fill it.
      const honeypot = el("input", "hidden");
      Object.assign(honeypot, { name: "website", type: "text", tabIndex: -1, autocomplete: "off" });
      honeypot.setAttribute("aria-hidden", "true");

      const actions = el("div", "mt-3 flex flex-wrap items-center gap-3");
      const submit = el("button", "btn-primary py-2", "Потвърди");
      submit.type = "submit";
      const cancel = el("button", "text-sm font-semibold text-neutral-500 hover:text-brand-ink", "Отказ");
      cancel.type = "button";
      cancel.addEventListener("click", () => {
        formFor = null;
        renderDay();
      });
      actions.append(submit, cancel);
      form.append(label, input, error, honeypot, actions);

      const fail = (message) => {
        error.textContent = message;
        error.classList.remove("hidden");
        input.setAttribute("aria-invalid", "true");
        submit.disabled = false;
      };

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const name = input.value.trim().replace(/\s+/g, " ");
        if (name.length < data.nameMin) return fail("Моля, въведете име или прякор.");
        submit.disabled = true;

        try {
          const response = await fetch("/api/bookings", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ date: selected, session: session.key, name, website: honeypot.value }),
          });
          const body = await response.json().catch(() => ({}));

          if (response.status === 201 && body.id) {
            mine.push({ id: body.id, token: body.token, date: body.date, session: body.session, groupName: body.groupName, start: body.start, end: body.end, name: body.name });
            writeStore(STORE_KEY, mine);
            writeStore(NAME_KEY, name);
            counts[selected] = { ...counts[selected], [session.key]: (counts[selected]?.[session.key] ?? 0) + 1 };
            formFor = null;
            setHint(`Готово! Записан си за ${session.start} – ${session.group.name}. Ще те очакваме!`, true);
            render();
          } else if (response.status === 409) {
            await loadCounts();
            formFor = null;
            setHint("Някой току-що зае последното място. Избери друг час.");
            render();
          } else if (response.status === 400 && body.errors) {
            fail(Object.values(body.errors).flat().join(" "));
          } else if (response.status === 429) {
            fail("Твърде много опити. Моля, опитайте отново след няколко минути.");
          } else {
            fail("Възникна грешка. Моля, опитайте отново или ни се обадете.");
          }
        } catch {
          fail("Няма връзка със сървъра. Проверете интернета и опитайте отново.");
        }
      });

      return form;
    };

    // ---- The visitor's own bookings

    const renderMine = () => {
      myList.replaceChildren();
      if (mine.length === 0) {
        myList.append(el("li", "py-3 text-sm text-neutral-400", "Все още нямаш записвания."));
        return;
      }

      for (const entry of [...mine].sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))) {
        const item = el("li", "flex items-center justify-between gap-4 py-3");
        const info = el("div");
        info.append(el("p", "font-semibold", `${prettyDate(entry.date)}, ${entry.start}`), el("p", "text-sm text-neutral-500", `${entry.groupName} · ${entry.name}`));

        const cancel = el("button", "shrink-0 text-sm font-bold text-brand-red hover:underline", "Отпиши се");
        cancel.type = "button";
        cancel.addEventListener("click", async () => {
          if (!window.confirm(`Да те отпишем ли от ${prettyDate(entry.date)}, ${entry.start}?`)) return;
          cancel.disabled = true;
          try {
            const response = await fetch(`/api/bookings/${entry.date}/${entry.session}/${entry.id}`, {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token: entry.token }),
            });
            // 404: already gone (deleted by the club or expired), so drop it here as well.
            if (response.status !== 204 && response.status !== 404) throw new Error(String(response.status));
            mine = mine.filter((b) => b.id !== entry.id);
            writeStore(STORE_KEY, mine);
            if (response.status === 204 && counts[entry.date]?.[entry.session]) counts[entry.date][entry.session] -= 1;
            showError("");
            render();
          } catch {
            cancel.disabled = false;
            showError("Отписването не беше успешно. Моля, опитайте отново или ни се обадете.");
          }
        });

        item.append(info, cancel);
        myList.append(item);
      }
    };

    // ---- Start: open the first day that still has sessions

    for (let i = 0; i < data.windowDays; i++) {
      const iso = addDays(today, i);
      if (isOpenDay(iso)) {
        selected = iso;
        month = iso.slice(0, 7);
        break;
      }
    }
    if (selected) setHint("Избери час и група.");
    render();
    loadCounts().then(render);
  }
})();
