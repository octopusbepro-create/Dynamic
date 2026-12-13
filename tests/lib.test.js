// Unit tests for the helpers shared by the pages (Eleventy filters) and the API (Pages Functions).
// Run with `npm test` (Node's built-in test runner, no extra packages).

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { notify } from "../functions/_lib/notify.js";
import training from "../src/_data/training.js";
import { dayName, longDate, shortDayName, timeRange } from "../src/lib/bulgarian.js";
import {
  addDays,
  BOOKING,
  isIsoDate,
  normaliseBooking,
  sessionKey,
  sessionsForDate,
  timeInBulgaria,
  todayIsoInBulgaria,
  validateBooking,
  weekdayOf,
} from "../src/lib/booking.js";
import { isSpam, normalise, validate } from "../src/lib/contact.js";
import { groupDays, sessionsOn, todayInBulgaria, weekOf } from "../src/lib/schedule.js";

describe("bulgarian", () => {
  it("names days and formats dates in Bulgarian", () => {
    assert.equal(dayName("Monday"), "Понеделник");
    assert.equal(shortDayName("Sunday"), "Нд");
    assert.equal(longDate("2026-11-29"), "29 ноември 2026");
    assert.equal(timeRange({ start: "17:00", end: "18:30" }), "17:00 – 18:30");
  });
});

describe("schedule", () => {
  it("lists a day's sessions in start order", () => {
    const friday = sessionsOn(training.groups, "Friday");
    assert.deepEqual(friday.map((s) => s.slot.start), [...friday.map((s) => s.slot.start)].sort());
    assert.ok(friday.length > 0);
  });

  it("covers the whole week, Monday first", () => {
    const week = weekOf(training.groups);
    assert.equal(week.length, 7);
    assert.equal(week[0].day, "Monday");
  });

  it("lists a group's days once each", () => {
    const days = groupDays({ slots: [{ day: "Monday" }, { day: "Monday" }, { day: "Friday" }] });
    assert.deepEqual(days, ["Monday", "Friday"]);
  });

  it("uses the club's clock, not the visitor's", () => {
    // 23:30 UTC on Sunday is already Monday in Sofia (UTC+2 in winter).
    assert.equal(todayInBulgaria(new Date("2026-12-06T23:30:00Z")), "Monday");
  });
});

describe("contact", () => {
  const valid = { name: " Иван ", phone: "+359 888 123 456", message: "Искам да запиша детето." };

  it("accepts a complete message and trims it", () => {
    const message = normalise(valid);
    assert.equal(message.name, "Иван");
    assert.deepEqual(validate(message), {});
  });

  it("asks for a way to reply", () => {
    const errors = validate(normalise({ name: "Иван", message: "Здравейте, въпрос" }));
    assert.ok(errors.email && errors.phone);
  });

  it("rejects bad fields with Bulgarian messages", () => {
    const errors = validate(normalise({ name: "", email: "bad", message: "hi" }));
    assert.deepEqual(Object.keys(errors).sort(), ["email", "message", "name"]);
    assert.equal(errors.name[0], "Моля, въведете име.");
  });

  it("spots the honeypot", () => {
    assert.ok(isSpam(normalise({ ...valid, website: "http://spam" })));
    assert.ok(!isSpam(normalise(valid)));
  });
});

describe("booking", () => {
  // Monday 14 December 2026, 10:00 in Sofia (08:00 UTC).
  const now = new Date("2026-12-14T08:00:00Z");
  const valid = { date: "2026-12-14", session: "kids-1700", name: "  Мими   К. " };

  it("works out dates in the club's time zone", () => {
    assert.equal(todayIsoInBulgaria(new Date("2026-12-13T22:30:00Z")), "2026-12-14");
    assert.equal(timeInBulgaria(now), "10:00");
    assert.equal(weekdayOf("2026-12-14"), "Monday");
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.ok(isIsoDate("2028-02-29"));
    assert.ok(!isIsoDate("2026-02-30") && !isIsoDate("14.12.2026"));
  });

  it("lists a date's sessions with keys and places", () => {
    const sessions = sessionsForDate(training.groups, "2026-12-14");
    assert.deepEqual(sessions.map((s) => s.key), ["kids-1700", "adults-1930"]);
    assert.equal(sessions[0].capacity, 12);
    assert.equal(sessionKey("individual", "19:30"), "individual-1930");
  });

  it("accepts a valid booking and tidies the name", () => {
    const booking = normaliseBooking(valid);
    assert.equal(booking.name, "Мими К.");
    const { errors, session } = validateBooking(booking, training.groups, now);
    assert.deepEqual(errors, {});
    assert.equal(session.groupId, "kids");
  });

  it("rejects sessions that don't exist, have started or are out of range", () => {
    const check = (changes, at = now) => validateBooking(normaliseBooking({ ...valid, ...changes }), training.groups, at).errors;
    assert.ok(check({ session: "juniors-1730" }).session, "juniors don't train on Monday");
    assert.ok(check({}, new Date("2026-12-14T15:30:00Z")).session, "17:00 has started at 17:30");
    assert.ok(check({ date: "2026-12-13" }).date, "yesterday");
    assert.ok(check({ date: addDays("2026-12-14", BOOKING.windowDays) }).date, "past the window");
    assert.ok(check({ name: "" }).name);
    assert.ok(check({ name: "x".repeat(BOOKING.nameMax + 1) }).name);
  });
});

describe("notify", () => {
  it("e-mails through Brevo when it is set up, and only then", async () => {
    const calls = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => (calls.push({ url, init }), new Response("{}", { status: 201 }));
    try {
      await notify({}, "Нов записан за тренировка", "Мими\nДеца");
      assert.equal(calls.length, 0);

      const env = { BREVO_API_KEY: "key", NOTIFY_EMAIL_FROM: "club@example.com", NOTIFY_EMAIL_TO: "a@example.com, b@example.com" };
      await notify(env, "Нов записан за тренировка", "Мими\nДеца");
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, "https://api.brevo.com/v3/smtp/email");
      assert.equal(calls[0].init.headers["api-key"], "key");
      const email = JSON.parse(calls[0].init.body);
      assert.equal(email.subject, "Нов записан за тренировка: Мими");
      assert.deepEqual(email.to, [{ email: "a@example.com" }, { email: "b@example.com" }]);
      assert.equal(email.sender.email, "club@example.com");
      assert.equal(email.textContent, "Мими\nДеца");
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});
