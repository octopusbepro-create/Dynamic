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

  // ---- 4. Home hero logo breaking into pieces -----------------------------------------------
  //
  // The hero background is the club logo in a white disc (see Pages/Index.cshtml). The script cuts
  // it into irregular pieces, each a polygon filled with the logo pattern, so every piece carries
  // its own part of the picture. Scroll position drives it, so it breaks apart when scrolling down
  // and comes back together when scrolling up. Progress p runs from 0 to 1:
  //
  //   p 0.00          the logo is whole
  //   p 0.00 - 0.15   cracks open: every piece eases a few units away from the centre
  //   p 0.12 - 1.00   pieces break off one after another (each has its own start), drifting
  //                   outward, spinning and dropping a little, until the logo is scattered
  //
  // Visitors who prefer reduced motion still get it, because they drive it themselves by scrolling.

  const hero = document.querySelector("[data-hero]");
  const scene = hero && hero.querySelector("[data-logo-scene]");

  if (scene) {
    const whole = scene.querySelector("[data-logo-whole]");
    const layer = scene.querySelector("[data-logo-pieces]");
    const ring = scene.querySelector("[data-logo-ring]");
    const pin = hero.closest("[data-hero-pin]");
    const SVG_NS = "http://www.w3.org/2000/svg";

    // Positions are in the scene's 1100×760 viewBox units; must match the disc in the markup.
    const DISC = { x: 600, y: 380, r: 240 };

    /** Pieces per side of the cutting grid (each grid cell is cut into two triangles). */
    const GRID = 5;

    /** How long one piece takes to fly off, as a share of the whole scroll range. */
    const FLIGHT = 0.45;

    const clamp = (value) => Math.min(1, Math.max(0, value));
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    /** Small seeded random generator, so the pieces are cut the same way on every visit. */
    const seeded = (seed) => () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const random = seeded(7);

    // Cutting grid over the disc's bounding square. Inner points are jittered so the cracks run
    // at odd angles; points on the outer edge stay put so the pieces still cover the whole disc.
    const cell = (DISC.r * 2) / GRID;
    const points = [];
    for (let row = 0; row <= GRID; row++) {
      points.push([]);
      for (let col = 0; col <= GRID; col++) {
        const inner = row > 0 && row < GRID && col > 0 && col < GRID;
        const jitter = () => (inner ? (random() - 0.5) * cell * 0.7 : 0);
        points[row].push([DISC.x - DISC.r + col * cell + jitter(), DISC.y - DISC.r + row * cell + jitter()]);
      }
    }

    // Two triangles per grid cell, split along a random diagonal. Triangles that fall entirely
    // outside the round disc would be invisible, so they are skipped.
    const triangles = [];
    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        const [a, b, c, d] = [points[row][col], points[row][col + 1], points[row + 1][col + 1], points[row + 1][col]];
        triangles.push(...(random() < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]));
      }
    }
    const insideDisc = ([x, y]) => Math.hypot(x - DISC.x, y - DISC.y) < DISC.r;

    /** Each piece: its polygon, where it is now, and where it goes when it breaks off. */
    const pieces = triangles
      .filter((corners) => corners.some(insideDisc) || insideDisc(corners.reduce(([sx, sy], [x, y]) => [sx + x / 3, sy + y / 3], [0, 0])))
      .map((corners) => {
        const cx = (corners[0][0] + corners[1][0] + corners[2][0]) / 3;
        const cy = (corners[0][1] + corners[1][1] + corners[2][1]) / 3;
        const fromCentre = Math.hypot(cx - DISC.x, cy - DISC.y);
        // Fly away from the centre, give or take 25°.
        const angle = Math.atan2(cy - DISC.y, cx - DISC.x) + (random() - 0.5) * 0.9;

        const polygon = document.createElementNS(SVG_NS, "polygon");
        polygon.setAttribute("points", corners.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" "));
        polygon.setAttribute("fill", "url(#logo-art)");
        layer.appendChild(polygon);

        return {
          polygon,
          cx,
          cy,
          dirX: Math.cos(angle),
          dirY: Math.sin(angle),
          crack: 5 + random() * 5,
          distance: 160 + random() * 320 + fromCentre * 0.8,
          spin: (random() * 2 - 1) * 170,
          drop: 40 + random() * 90,
          // Outer pieces tend to go first, inner ones later, with some randomness: it crumbles.
          start: 0.12 + (1 - fromCentre / DISC.r) * 0.25 + random() * 0.18,
        };
      });

    /**
     * Scroll progress 0..1. On desktop the hero is pinned (sticky) inside a taller wrapper, and the
     * logo breaks apart while the wrapper scrolls past it. Otherwise it starts once the scene is
     * fully on screen and takes ~45% of the scene's height (at least 260px).
     */
    const progress = () => {
      if (pin && getComputedStyle(hero).position === "sticky") {
        const travel = pin.offsetHeight - hero.offsetHeight;
        const stuckAt = parseFloat(getComputedStyle(hero).top) || 0;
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

      // While whole, show the single logo (no hairline seams between pieces).
      const broken = p > 0.001;
      whole.style.display = broken ? "none" : "";
      layer.style.display = broken ? "" : "none";
      ring.setAttribute("opacity", String(0.25 * clamp(p / 0.4)));
      if (!broken) return;

      const crack = easeInOut(clamp(p / 0.15));
      for (const piece of pieces) {
        const t = easeInOut(clamp((p - piece.start) / FLIGHT));
        const away = piece.crack * crack + piece.distance * t;
        const x = piece.dirX * away;
        const y = piece.dirY * away + piece.drop * t * t;
        piece.polygon.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(piece.spin * t).toFixed(1)} ${piece.cx.toFixed(1)} ${piece.cy.toFixed(1)})`);
        piece.polygon.setAttribute("opacity", String(1 - 0.35 * clamp((t - 0.7) / 0.3)));
      }
    };

    const requestRender = () => {
      if (!frameRequested) {
        frameRequested = true;
        window.requestAnimationFrame(render);
      }
    };

    // Desktop (lg, 1024px+) fits the whole scene beside the text. Narrower screens fill the
    // scene's box and crop its empty sides instead, so the logo is drawn larger.
    const wide = window.matchMedia("(min-width: 64rem)");
    const fit = () => scene.setAttribute("preserveAspectRatio", wide.matches ? "xMaxYMid meet" : "xMidYMid slice");
    wide.addEventListener("change", () => { fit(); requestRender(); });
    fit();

    window.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", requestRender);
    render();
  }
})();
