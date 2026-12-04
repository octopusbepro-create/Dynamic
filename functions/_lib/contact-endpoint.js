/**
 * POST /api/contact: checks a message from the contact form and stores it.
 *
 * Accepts JSON (sent by src/js/site.js) or a normal form post (when JavaScript is off). JSON callers
 * get 202 Accepted, 400 with per-field errors, or 429 when sending too often. Form posts are sent
 * back to the contact page with ?sent=1 or ?error=1.
 *
 * Storage and rate limiting use the Workers KV namespace bound as CLUB_KV in the Pages project's
 * settings (see "Deploying to Cloudflare" in the README). Without it, messages are only written
 * to the Functions log and there is no rate limit,
 * which is fine for trying the site out but not for real use.
 */

import { isSpam, normalise, validate } from "../../src/lib/contact.js";
import { json, problem } from "./responses.js";

/** At most this many messages per visitor (IP address) in each window. */
const RATE_LIMIT = { messages: 5, windowSeconds: 10 * 60 };

/** How long stored messages are kept: a year, until the club has a proper inbox (planned database). */
const MESSAGE_TTL_SECONDS = 365 * 24 * 60 * 60;

/**
 * @param {EventContext<Env, string, unknown>} context
 * @returns {Promise<Response>}
 */
export async function handleContact({ request, env }) {
  const isForm = !(request.headers.get("Content-Type") ?? "").includes("application/json");
  const kv = env.CLUB_KV;

  const body = await readBody(request, isForm);
  if (body === null) {
    return isForm ? backToForm(request, "error") : problem(400, "The request body is not valid JSON.");
  }

  const message = normalise(body);

  // Bots fill the hidden "website" field. Pretend success so they don't retry.
  if (isSpam(message)) {
    return isForm ? backToForm(request, "sent") : json({ id: null }, 202);
  }

  const errors = validate(message);
  if (Object.keys(errors).length > 0) {
    return isForm ? backToForm(request, "error") : problem(400, "Моля, коригирайте полетата, отбелязани в червено.", errors);
  }

  if (kv && (await overRateLimit(kv, request))) {
    return isForm ? backToForm(request, "error") : problem(429, "Too many messages. Please try again in a few minutes.");
  }

  const stored = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    name: message.name,
    email: message.email || null,
    phone: message.phone || null,
    topic: message.topic || null,
    message: message.message,
  };

  if (kv) {
    // Keys sort by time, so the newest messages are easy to find in the Cloudflare dashboard.
    await kv.put(`contact:${stored.receivedAt}:${stored.id}`, JSON.stringify(stored), { expirationTtl: MESSAGE_TTL_SECONDS });
  } else {
    console.log("Contact message (no CLUB_KV binding, not stored):", JSON.stringify(stored));
  }

  return isForm ? backToForm(request, "sent") : json({ id: stored.id }, 202);
}

/**
 * Reads the body as JSON or as form fields; null when it cannot be read.
 * @param {Request} request
 * @param {boolean} isForm
 */
const readBody = async (request, isForm) => {
  try {
    return isForm ? Object.fromEntries(await request.formData()) : await request.json();
  } catch {
    return null;
  }
};

/**
 * Counts this message against the sender's limit; true when they have used it up.
 * KV is eventually consistent, so the count is approximate under bursts; for strict limits,
 * add a Cloudflare rate-limiting rule for /api/contact as well (see README).
 * @param {KVNamespace} kv
 * @param {Request} request
 */
const overRateLimit = async (kv, request) => {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const window = Math.floor(Date.now() / (RATE_LIMIT.windowSeconds * 1000));
  const key = `rate:contact:${ip}:${window}`;

  const count = Number((await kv.get(key)) ?? 0);
  if (count >= RATE_LIMIT.messages) return true;

  await kv.put(key, String(count + 1), { expirationTtl: RATE_LIMIT.windowSeconds + 60 });
  return false;
};

/**
 * Sends a form post (no JavaScript) back to the contact page with the outcome in the address.
 * @param {Request} request
 * @param {"sent" | "error"} outcome
 */
const backToForm = (request, outcome) => Response.redirect(new URL(`/contact?${outcome}=1#contact-form`, request.url).toString(), 303);
