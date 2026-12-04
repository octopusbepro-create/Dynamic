/**
 * Rules for messages sent with the contact form (POST /api/contact). Same rules and Bulgarian
 * error messages as the form shows, so the page can put each error under its field.
 */

/** Field length limits; the form's maxlength attributes match these. */
export const LIMITS = { name: 100, email: 200, phone: 30, topic: 50, message: 2000, messageMin: 5 };

/** One "@" with something on both sides; real checking happens when the club replies. */
const EMAIL = /^[^@\s]+@[^@\s]+$/;

/** Digits with the usual separators, optional leading "+". */
const PHONE = /^\+?[\d\s\-().]{6,}$/;

const text = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Cleans up a submitted message: trims every field and keeps only the known ones.
 * @param {Record<string, unknown>} body The parsed request body.
 */
export const normalise = (body) => ({
  name: text(body?.name),
  email: text(body?.email),
  phone: text(body?.phone),
  topic: text(body?.topic),
  message: text(body?.message),
  website: text(body?.website),
});

/**
 * True when the hidden "website" field (the honeypot) was filled in, which only bots do.
 * @param {ReturnType<typeof normalise>} message
 */
export const isSpam = (message) => message.website.length > 0;

/**
 * Checks a message.
 * @param {ReturnType<typeof normalise>} message
 * @returns {Record<string, string[]>} Error messages by field name; empty when the message is valid.
 */
export const validate = (message) => {
  const errors = {};
  const add = (field, error) => (errors[field] ??= []).push(error);

  if (!message.name) add("name", "Моля, въведете име.");
  else if (message.name.length > LIMITS.name) add("name", "Името е твърде дълго.");

  if (message.email && (!EMAIL.test(message.email) || message.email.length > LIMITS.email)) add("email", "Невалиден имейл адрес.");
  if (message.phone && (!PHONE.test(message.phone) || message.phone.length > LIMITS.phone)) add("phone", "Невалиден телефонен номер.");

  if (!message.email && !message.phone) {
    const needOne = "Оставете имейл или телефон, за да можем да ви отговорим.";
    add("email", needOne);
    add("phone", needOne);
  }

  if (message.topic.length > LIMITS.topic) add("topic", "Невалидна тема.");

  if (!message.message) add("message", "Моля, напишете съобщение.");
  else if (message.message.length < LIMITS.messageMin || message.message.length > LIMITS.message) {
    add("message", `Съобщението трябва да е между ${LIMITS.messageMin} и ${LIMITS.message} символа.`);
  }

  return errors;
};
