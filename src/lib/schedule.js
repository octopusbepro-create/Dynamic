/**
 * Timetable helpers over the training groups in src/_data/training.js.
 */

import { WEEK_DAYS } from "./bulgarian.js";

/** The club's time zone: "today" always means today in Bulgaria, wherever the visitor or server is. */
export const CLUB_TIME_ZONE = "Europe/Sofia";

/**
 * All sessions on one day across every group, earliest first.
 * @param {Array<{ id: string, name: string, slots: Array<{ day: string, start: string, end: string }> }>} groups
 * @param {string} day English day name, e.g. "Monday".
 * @returns {Array<{ groupId: string, groupName: string, slot: { day: string, start: string, end: string } }>}
 */
export const sessionsOn = (groups, day) =>
  groups
    .flatMap((group) => group.slots.map((slot) => ({ groupId: group.id, groupName: group.name, slot })))
    .filter((session) => session.slot.day === day)
    .sort((a, b) => a.slot.start.localeCompare(b.slot.start));

/**
 * The week as [{ day, sessions }], Monday first.
 * @param {Parameters<typeof sessionsOn>[0]} groups
 */
export const weekOf = (groups) => WEEK_DAYS.map((day) => ({ day, sessions: sessionsOn(groups, day) }));

/**
 * The days a group trains on, without repeats, e.g. ["Monday", "Wednesday"].
 * @param {{ slots: Array<{ day: string }> }} group
 */
export const groupDays = (group) => [...new Set(group.slots.map((slot) => slot.day))];

/**
 * Today's day of the week in Bulgaria, as an English day name.
 * @param {Date} [now] The moment to check (defaults to now).
 */
export const todayInBulgaria = (now = new Date()) =>
  new Intl.DateTimeFormat("en-US", { timeZone: CLUB_TIME_ZONE, weekday: "long" }).format(now);
