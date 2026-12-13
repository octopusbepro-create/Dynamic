/**
 * Sign-ups for training sessions, used by the "Запиши се" page (src/schedule.njk):
 *
 *   GET    /api/bookings                          how many people signed up for each session in the
 *                                                 booking window: { first, last, counts: { date: { session: n } } }
 *                                                 (counts only, never names)
 *   POST   /api/bookings                          sign up: JSON { date, session, name, website? } ->
 *                                                 201 { id, token, date, session, ... }; 400 with per-field
 *                                                 errors; 409 when the session is full; 429 when sending too often
 *   DELETE /api/bookings/{date}/{session}/{id}    cancel: JSON { token } -> 204; 403 for a wrong token; 404
 *
 * Privacy: a booking stores only the date, the session and the first name or nickname typed in.
 * Cancelling needs the secret token returned when signing up; the page keeps it on the visitor's
 * device, and only its hash is stored. Each booking deletes itself two days after its date.
 *
 * Bookings live in the Workers KV namespace bound as CLUB_KV, under
 * booking:<date>:<session>:<id>. Without that binding, the endpoints answer 503.
 * The club is told about every sign-up and cancellation through notify() (see notify.js).
 */

import training from "../../src/_data/training.js";
import { dayName, longDate, timeRange } from "../../src/lib/bulgarian.js";
import { bookingWindow, isIsoDate, normaliseBooking, validateBooking, weekdayOf } from "../../src/lib/booking.js";
import { notify } from "./notify.js";
import { hash, overRateLimit } from "./rate-limit.js";
import { json, problem } from "./responses.js";

/** At most this many sign-ups or cancellations per visitor in each window. */
const RATE_LIMIT = { scope: "booking", requests: 10, windowSeconds: 10 * 60 };

/** Days a booking is kept after its date, so the club can still look it up the day after. */
const KEEP_DAYS_AFTER = 2;

const PREFIX = "booking:";
const SESSION_KEY = /^[a-z0-9-]{1,60}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Answers every request under /api/bookings.
 * @param {EventContext<Env, string, unknown>} context
 * @param {string[]} parts The path after /api/bookings, split on "/".
 */
export async function handleBookings(context, parts) {
  const { request, env } = context;
  const kv = env.CLUB_KV;

  if (parts.length === 0) {
    if (request.method === "GET" || request.method === "HEAD") return kv ? listCounts(kv) : unavailable();
    if (request.method === "POST") return kv ? create(context, kv) : unavailable();
    return problem(405, "Method not allowed.", undefined, { Allow: "GET, HEAD, POST" });
  }

  if (parts.length === 3) {
    if (request.method !== "DELETE") return problem(405, "Method not allowed.", undefined, { Allow: "DELETE" });
    return kv ? cancel(context, kv, parts) : unavailable();
  }

  return problem(404, "Not found.");
}

/**
 * How many people signed up for each session from today to the end of the booking window.
 * @param {KVNamespace} kv
 */
const listCounts = async (kv) => {
  const { first, last } = bookingWindow();
  const counts = {};

  for (const key of await listKeys(kv, PREFIX)) {
    const [, date, session] = key.split(":");
    if (date < first || date > last) continue;
    counts[date] ??= {};
    counts[date][session] = (counts[date][session] ?? 0) + 1;
  }

  return json({ first, last, counts });
};

/**
 * Signs someone up for a session.
 * @param {EventContext<Env, string, unknown>} context
 * @param {KVNamespace} kv
 */
const create = async ({ request, env, waitUntil }, kv) => {
  const body = await readJson(request);
  if (body === null) return problem(400, "The request body is not valid JSON.");

  const booking = normaliseBooking(body);

  // Bots fill the hidden "website" field. Pretend success so they don't retry.
  if (booking.website) return json({ id: null }, 201);

  const { errors, session } = validateBooking(booking, training.groups);
  if (Object.keys(errors).length > 0 || !session) {
    return problem(400, "Моля, коригирайте полетата, отбелязани в червено.", errors);
  }

  if (await overRateLimit(kv, request, RATE_LIMIT)) {
    return problem(429, "Too many requests. Please try again in a few minutes.");
  }

  // KV has no transactions, so two people signing up at the same instant could both get the last
  // place. For a club this size that is rare and harmless; the coach sees the count in the notification.
  const sessionPrefix = `${PREFIX}${booking.date}:${session.key}:`;
  const taken = (await listKeys(kv, sessionPrefix)).length;
  if (taken >= session.capacity) {
    return problem(409, "Няма свободни места за тази тренировка.", { session: ["Няма свободни места за тази тренировка."] });
  }

  const id = crypto.randomUUID();
  const token = randomToken();
  const stored = {
    id,
    date: booking.date,
    session: session.key,
    groupId: session.groupId,
    groupName: session.groupName,
    slot: { start: session.slot.start, end: session.slot.end },
    name: booking.name,
    createdAt: new Date().toISOString(),
    tokenHash: await hash(token),
  };

  await kv.put(`${sessionPrefix}${id}`, JSON.stringify(stored), { expiration: expiresAt(booking.date) });

  waitUntil(
    notify(
      env,
      "Нов записан за тренировка",
      `${booking.name}\n${describe(booking.date, session)}\nЗаписани: ${taken + 1} от ${session.capacity}`,
    ),
  );

  return json(
    {
      id,
      token,
      date: booking.date,
      session: session.key,
      groupName: session.groupName,
      start: session.slot.start,
      end: session.slot.end,
      name: booking.name,
    },
    201,
  );
};

/**
 * Cancels a booking, given the token returned when it was made.
 * @param {EventContext<Env, string, unknown>} context
 * @param {KVNamespace} kv
 * @param {string[]} parts [date, session, id]
 */
const cancel = async ({ request, env, waitUntil }, kv, [date, sessionKey, id]) => {
  if (!isIsoDate(date) || !SESSION_KEY.test(sessionKey) || !UUID.test(id)) return problem(404, "Not found.");

  const body = await readJson(request);
  const token = typeof body?.token === "string" ? body.token : "";

  if (await overRateLimit(kv, request, RATE_LIMIT)) {
    return problem(429, "Too many requests. Please try again in a few minutes.");
  }

  const key = `${PREFIX}${date}:${sessionKey}:${id}`;
  const stored = await kv.get(key, "json");
  if (!stored) return problem(404, "Not found.");
  if (!token || (await hash(token)) !== stored.tokenHash) return problem(403, "Forbidden.");

  await kv.delete(key);

  waitUntil(notify(env, "Отказано записване", `${stored.name}\n${describe(date, stored)}`));

  return new Response(null, { status: 204 });
};

/**
 * Every key with a prefix (KV lists at most 1000 keys per call).
 * @param {KVNamespace} kv
 * @param {string} prefix
 */
const listKeys = async (kv, prefix) => {
  const keys = [];
  let cursor;
  do {
    const page = await kv.list({ prefix, cursor });
    keys.push(...page.keys.map((k) => k.name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return keys;
};

/**
 * A session for people to read, e.g. "Деца, Понеделник, 14 декември 2026, 17:00 – 18:30".
 * @param {string} date
 * @param {{ groupName: string, slot: { start: string, end: string } }} session
 */
const describe = (date, session) => `${session.groupName}, ${dayName(weekdayOf(date))}, ${longDate(date)}, ${timeRange(session.slot)}`;

/**
 * When a booking deletes itself: KEEP_DAYS_AFTER days after its date, in seconds since 1970.
 * @param {string} date
 */
const expiresAt = (date) => Math.floor(new Date(`${date}T00:00:00Z`).getTime() / 1000) + (KEEP_DAYS_AFTER + 1) * 24 * 60 * 60;

/** A random secret for cancelling, as hex. */
const randomToken = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");

/**
 * The JSON body, or null when it cannot be read.
 * @param {Request} request
 */
const readJson = async (request) => {
  try {
    return await request.json();
  } catch {
    return null;
  }
};

const unavailable = () => problem(503, "Записването временно не работи. Моля, обадете се или ни пишете.");
