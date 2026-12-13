/**
 * Sends the club a short notification, e.g. "Нов записан: …", to every channel that is set up.
 * Channels are set up with variables in the Pages project (Settings → Variables and Secrets);
 * see "Notifications" in the README:
 *
 *   Telegram  TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID   message from the club's bot
 *   ntfy      NTFY_TOPIC (and optional NTFY_SERVER)     push notification in the ntfy app
 *   E-mail    BREVO_API_KEY, NOTIFY_EMAIL_FROM and      e-mail sent through Brevo (free plan:
 *             NOTIFY_EMAIL_TO (comma-separated)         300 a day); FROM is a sender verified in Brevo
 *
 * With none set, the text only goes to the Functions log. A failed notification is logged and
 * never stops the booking itself.
 */

/**
 * @param {Env} env
 * @param {string} title One line, e.g. "Нов записан".
 * @param {string} body The details, a few lines.
 * @returns {Promise<void>}
 */
export async function notify(env, title, body) {
  const sends = [];

  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    sends.push(
      send("Telegram", `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: `${title}\n\n${body}` }),
      }),
    );
  }

  if (env.NTFY_TOPIC) {
    const server = (env.NTFY_SERVER || "https://ntfy.sh").replace(/\/$/, "");
    sends.push(
      send("ntfy", `${server}/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: env.NTFY_TOPIC, title, message: body, tags: ["ping_pong"] }),
      }),
    );
  }

  if (env.BREVO_API_KEY && env.NOTIFY_EMAIL_FROM && env.NOTIFY_EMAIL_TO) {
    const to = env.NOTIFY_EMAIL_TO.split(",").map((email) => ({ email: email.trim() })).filter((r) => r.email);
    sends.push(
      send("E-mail", "https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", "api-key": env.BREVO_API_KEY },
        body: JSON.stringify({
          sender: { name: "Динамик – записвания", email: env.NOTIFY_EMAIL_FROM.trim() },
          to,
          // The subject carries the first line (the name), so the inbox list is readable at a glance.
          subject: `${title}: ${body.split("\n")[0]}`,
          textContent: body,
        }),
      }),
    );
  }

  if (sends.length === 0) console.log(`Notification (no channel set up): ${title}\n${body}`);
  await Promise.all(sends);
}

/**
 * One request to a notification service; logs instead of throwing.
 * @param {string} channel Name for the log.
 * @param {string} url
 * @param {RequestInit} init
 */
const send = async (channel, url, init) => {
  try {
    const response = await fetch(url, init);
    if (!response.ok) console.error(`${channel} notification failed: HTTP ${response.status} ${await response.text()}`);
  } catch (error) {
    console.error(`${channel} notification failed:`, error);
  }
};
