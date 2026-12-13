/**
 * The site's API, as a Cloudflare Pages Function: answers every request under /api/.
 * Same endpoints and responses as the ASP.NET minimal API it replaces:
 *
 *   GET  /api/club                     club name, address and contact details
 *   GET  /api/training                 training groups and the hall's opening hours
 *   GET  /api/training/today           today's sessions (Bulgarian time)
 *   GET  /api/tournaments              all tournaments, newest first
 *   GET  /api/tournaments/{id}         one tournament, or 404
 *   GET  /api/standings                the current season table
 *   GET  /api/gallery?category=hall    gallery photos, optionally one category (hall, tournaments, results)
 *   POST /api/contact                  a message from the contact form
 *   GET|POST /api/bookings, DELETE /api/bookings/{date}/{session}/{id}
 *                                      sign-ups for training sessions (see _lib/booking-endpoint.js)
 *
 * The data comes from src/_data/, the same files the pages are built from.
 * Errors use the ProblemDetails shape: { title, status, errors?: { field: [messages] } }.
 */

import club from "../../src/_data/club.js";
import gallery from "../../src/_data/gallery.js";
import standings from "../../src/_data/standings.js";
import tournaments from "../../src/_data/tournaments.js";
import training from "../../src/_data/training.js";
import { sessionsOn, todayInBulgaria } from "../../src/lib/schedule.js";
import { handleBookings } from "../_lib/booking-endpoint.js";
import { handleContact } from "../_lib/contact-endpoint.js";
import { json, problem } from "../_lib/responses.js";

/**
 * Entry point for every /api/* request.
 * @param {EventContext<Env, "path", unknown>} context
 */
export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
  const [resource, id, ...rest] = path.split("/");

  if (path === "contact") {
    return request.method === "POST" ? handleContact(context) : problem(405, "Method not allowed.", undefined, { Allow: "POST" });
  }

  if (resource === "bookings") {
    return handleBookings(context, path.split("/").slice(1));
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return problem(405, "Method not allowed.", undefined, { Allow: "GET, HEAD" });
  }

  if (rest.length === 0) {
    switch (resource) {
      case "club":
        if (!id) return json(club);
        break;
      case "training":
        if (!id) return json(training);
        if (id === "today") {
          const day = todayInBulgaria();
          return json({ day, sessions: sessionsOn(training.groups, day) });
        }
        break;
      case "tournaments":
        if (!id) return json(tournaments);
        return findTournament(id);
      case "standings":
        if (!id) return json(standings);
        break;
      case "gallery":
        if (!id) return listGallery(url.searchParams.get("category"));
        break;
    }
  }

  return problem(404, "Not found.");
}

/**
 * One tournament by id (case-insensitive), or 404.
 * @param {string} id
 */
const findTournament = (id) => {
  const tournament = tournaments.find((t) => t.id.toLowerCase() === decodeURIComponent(id).toLowerCase());
  return tournament ? json(tournament) : problem(404, "Not found.");
};

/**
 * Gallery photos, filtered by category when one is given (case-insensitive).
 * @param {string | null} category
 */
const listGallery = (category) => {
  if (!category || !category.trim()) return json(gallery.images);

  const keys = gallery.categories.map((c) => c.key).filter(Boolean);
  const key = category.trim().toLowerCase();
  if (!keys.includes(key)) {
    return problem(400, "One or more validation errors occurred.", {
      category: [`Unknown category. Use one of: ${keys.join(", ")}.`],
    });
  }
  return json(gallery.images.filter((image) => image.category === key));
};
