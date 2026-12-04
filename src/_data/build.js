/**
 * Values fixed at build time.
 *   version  added to CSS/JS links (?v=…) so browsers fetch the new files after each deploy
 *   year     for the copyright line (Cloudflare rebuilds on every push, so it stays current)
 */
const now = new Date();

export default {
  version: now.getTime().toString(36),
  year: now.getFullYear(),
};
