/**
 * Bulgarian names for days and dates, written out here (not taken from Intl) so the text is
 * exactly the same in Node at build time and in Cloudflare's runtime.
 */

/** Monday-first week (Bulgarian weeks start on Monday), as the English keys used in the data. */
export const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const DAY_NAMES = {
  Monday: "Понеделник",
  Tuesday: "Вторник",
  Wednesday: "Сряда",
  Thursday: "Четвъртък",
  Friday: "Петък",
  Saturday: "Събота",
  Sunday: "Неделя",
};

const SHORT_DAY_NAMES = { Monday: "Пн", Tuesday: "Вт", Wednesday: "Ср", Thursday: "Чт", Friday: "Пт", Saturday: "Сб", Sunday: "Нд" };

const MONTHS = ["януари", "февруари", "март", "април", "май", "юни", "юли", "август", "септември", "октомври", "ноември", "декември"];

/**
 * Full day name, e.g. "Понеделник".
 * @param {string} day English day name, e.g. "Monday".
 */
export const dayName = (day) => DAY_NAMES[day] ?? day;

/**
 * Short day name, e.g. "Пн".
 * @param {string} day English day name, e.g. "Monday".
 */
export const shortDayName = (day) => SHORT_DAY_NAMES[day] ?? day;

/**
 * Long date, e.g. "29 ноември 2026".
 * @param {string} isoDate A date as "YYYY-MM-DD".
 */
export const longDate = (isoDate) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};

/**
 * A session's times for display, e.g. "17:00 – 18:30".
 * @param {{ start: string, end: string }} slot
 */
export const timeRange = (slot) => `${slot.start} – ${slot.end}`;
