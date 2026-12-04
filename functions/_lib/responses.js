/**
 * JSON responses for the API. Folders starting with "_" (like this one) are not routes, so
 * Cloudflare Pages does not serve them; the route files import them.
 */

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

/**
 * A JSON response.
 * @param {unknown} body Serialised with JSON.stringify.
 * @param {number} [status] HTTP status (default 200).
 */
export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });

/**
 * An error in the ProblemDetails shape ASP.NET used, so callers see the same JSON as before.
 * @param {number} status HTTP status.
 * @param {string} title Short, human-readable summary.
 * @param {Record<string, string[]>} [errors] Messages by field name, for validation errors.
 * @param {Record<string, string>} [headers] Extra response headers.
 */
export const problem = (status, title, errors, headers = {}) =>
  new Response(JSON.stringify({ title, status, ...(errors ? { errors } : {}) }), {
    status,
    headers: { ...JSON_HEADERS, "Content-Type": "application/problem+json; charset=utf-8", ...headers },
  });
