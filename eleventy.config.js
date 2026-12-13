/**
 * Eleventy builds the site's pages from the Nunjucks templates in src/ into plain HTML in dist/,
 * which Cloudflare Pages serves as static files. (Tailwind builds dist/css/site.css separately;
 * see package.json.)
 *
 *   src/*.njk          one file per page
 *   src/_includes/     the shared layout and page sections
 *   src/_data/         club details, training, tournaments, standings, gallery (also used by the API)
 *   src/lib/           helpers shared by the pages and the API (functions/)
 */

import { dayName, longDate, shortDayName, timeRange } from "./src/lib/bulgarian.js";
import { groupDays, sessionsOn, weekOf } from "./src/lib/schedule.js";

/** @param {import("@11ty/eleventy").UserConfig} config */
export default function (config) {
  // Escape every value written into a page, as Razor did; mark trusted HTML with `| safe`.
  config.setNunjucksEnvironmentOptions({ autoescape: true, throwOnUndefined: false });

  // Files copied to dist/ as they are.
  config.addPassthroughCopy({ "src/images": "images", "src/js": "js", "src/_headers": "_headers" });

  // Bulgarian text.
  config.addFilter("dayName", dayName);
  config.addFilter("shortDayName", shortDayName);
  config.addFilter("longDate", longDate);
  config.addFilter("timeRange", timeRange);

  // Timetable.
  config.addFilter("sessionsOn", sessionsOn);
  config.addFilter("weekOf", weekOf);
  config.addFilter("groupDays", groupDays);

  // Data for a page script, written into <script type="application/json">; "<" is escaped so the
  // data can never close the tag.
  config.addFilter("jsonScript", (value) => JSON.stringify(value).replace(/</g, "\\u003c"));

  // Lists.
  config.addFilter("take", (items, count) => items.slice(0, count));
  config.addFilter("whereCategory", (images, key) => (key ? images.filter((image) => image.category === key) : images));
  config.addFilter("exceptCategory", (images, key) => images.filter((image) => image.category !== key));
  config.addFilter("findImage", (images, fileName) => images.find((image) => image.fileName === fileName));

  /** Podium in the order it stands in the hall: 2nd, 1st, 3rd. */
  config.addFilter("podiumOrder", (podium) => podium.toSorted((a, b) => podiumSlot(a.place) - podiumSlot(b.place)));

  return {
    dir: { input: "src", output: "dist", includes: "_includes", data: "_data" },
    templateFormats: ["njk"],
    htmlTemplateEngine: "njk",
  };
}

const podiumSlot = (place) => ({ 2: 0, 1: 1 })[place] ?? 2;
