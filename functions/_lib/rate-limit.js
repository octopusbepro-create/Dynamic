/**
 * A simple per-visitor limit kept in Workers KV, shared by the contact form and bookings.
 *
 * The visitor is identified by a hash of their IP address, so no address is stored, and the
 * counter deletes itself when its window ends. KV is eventually consistent, so the count is
 * approximate under bursts; for strict limits, add a Cloudflare rate-limiting rule as well
 * (see README).
 */

/**
 * Counts this request against the visitor's limit; true when they have used it up.
 * @param {KVNamespace} kv
 * @param {Request} request
 * @param {{ scope: string, requests: number, windowSeconds: number }} limit
 */
export async function overRateLimit(kv, request, { scope, requests, windowSeconds }) {
  const visitor = await hash(request.headers.get("CF-Connecting-IP") ?? "unknown");
  const window = Math.floor(Date.now() / (windowSeconds * 1000));
  const key = `rate:${scope}:${visitor}:${window}`;

  const count = Number((await kv.get(key)) ?? 0);
  if (count >= requests) return true;

  await kv.put(key, String(count + 1), { expirationTtl: windowSeconds + 60 });
  return false;
}

/**
 * SHA-256 of a text, as hex.
 * @param {string} value
 */
export async function hash(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
