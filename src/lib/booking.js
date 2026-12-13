/**
 * Rules for signing up for a training session (the "Запиши се" page and /api/bookings).
 *
 * A booking is one session on one date: a group's slot from src/_data/training.js (for example the
 * kids' Monday 17:00 session) on a date whose weekday matches. To keep personal data to a minimum,
 * a booking holds only a first name or nickname: no e-mail, no phone. It is deleted automatically
 * shortly after its date.
 */

import { CLUB_TIME_ZONE, sessionsOn } from "./schedule.js";
import { WEEK_DAYS } from "./bulgarian.js";

export const BOOKING = {
  /** How far ahead people can sign up, counting today. */
  windowDays: 42,
  /** Places in a session when its group sets no `capacity`. */
  defaultCapacity: 12,
  /** Length limits for the name; the page's input uses the same. */
  nameMin: 2,
  nameMax: 40,
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Today's date in Bulgaria, as "YYYY-MM-DD".
 * @param {Date} [now]
 */
export const todayIsoInBulgaria = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: CLUB_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/**
 * The time in Bulgaria, as "HH:MM" (24-hour).
 * @param {Date} [now]
 */
export const timeInBulgaria = (now = new Date()) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: CLUB_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);

/**
 * A date some days later (or earlier, with a negative count).
 * @param {string} isoDate "YYYY-MM-DD"
 * @param {number} days
 */
export const addDays = (isoDate, days) => {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/**
 * True for a real calendar date written as "YYYY-MM-DD" (rejects e.g. "2026-02-30").
 * @param {unknown} value
 */
export const isIsoDate = (value) =>
  typeof value === "string" && ISO_DATE.test(value) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

/**
 * The English day name of a date, e.g. "Monday", as used in the training data.
 * @param {string} isoDate
 */
export const weekdayOf = (isoDate) => WEEK_DAYS[(new Date(`${isoDate}T00:00:00Z`).getUTCDay() + 6) % 7];

/**
 * A session's key, unique within a day: group id and start time, e.g. "kids-1700".
 * @param {string} groupId
 * @param {string} start "HH:MM"
 */
export const sessionKey = (groupId, start) => `${groupId}-${start.replace(":", "")}`;

/**
 * The sessions on a date, earliest first, each with its key and number of places.
 * @param {Array<{ id: string, name: string, capacity?: number, slots: Array<{ day: string, start: string, end: string }> }>} groups
 * @param {string} isoDate
 */
export const sessionsForDate = (groups, isoDate) =>
  sessionsOn(groups, weekdayOf(isoDate)).map((session) => ({
    ...session,
    key: sessionKey(session.groupId, session.slot.start),
    capacity: groups.find((group) => group.id === session.groupId)?.capacity ?? BOOKING.defaultCapacity,
  }));

/**
 * The first and last dates people can sign up for, as of now.
 * @param {Date} [now]
 */
export const bookingWindow = (now = new Date()) => {
  const first = todayIsoInBulgaria(now);
  return { first, last: addDays(first, BOOKING.windowDays - 1) };
};

const text = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Cleans up a submitted booking: trims every field, keeps only the known ones and squeezes
 * runs of spaces in the name.
 * @param {Record<string, unknown>} body The parsed request body.
 */
export const normaliseBooking = (body) => ({
  date: text(body?.date),
  session: text(body?.session),
  name: text(body?.name).replace(/\s+/g, " "),
  website: text(body?.website),
});

/**
 * Checks a booking against the timetable and the booking window. (Free places are checked by the
 * API, which knows how many people have signed up.)
 * @param {ReturnType<typeof normaliseBooking>} booking
 * @param {Parameters<typeof sessionsForDate>[0]} groups
 * @param {Date} [now]
 * @returns {{ errors: Record<string, string[]>, session?: ReturnType<typeof sessionsForDate>[number] }}
 */
export const validateBooking = (booking, groups, now = new Date()) => {
  const errors = {};
  const add = (field, error) => (errors[field] ??= []).push(error);

  if (!booking.name) add("name", "Моля, въведете име или прякор.");
  else if (booking.name.length < BOOKING.nameMin || booking.name.length > BOOKING.nameMax) {
    add("name", `Името трябва да е между ${BOOKING.nameMin} и ${BOOKING.nameMax} символа.`);
  }

  if (!isIsoDate(booking.date)) {
    add("date", "Невалидна дата.");
    return { errors };
  }

  const { first, last } = bookingWindow(now);
  if (booking.date < first || booking.date > last) {
    add("date", `Може да се запишете за следващите ${BOOKING.windowDays} дни.`);
    return { errors };
  }

  const session = sessionsForDate(groups, booking.date).find((s) => s.key === booking.session);
  if (!session) add("session", "В този ден няма такава тренировка.");
  else if (booking.date === first && session.slot.start <= timeInBulgaria(now)) add("session", "Тази тренировка вече е започнала.");

  return { errors, session };
};
