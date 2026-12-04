// Unit tests for the helpers shared by the pages (Eleventy filters) and the API (Pages Functions).
// Run with `npm test` (Node's built-in test runner, no extra packages).

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import training from "../src/_data/training.js";
import { dayName, longDate, shortDayName, timeRange } from "../src/lib/bulgarian.js";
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
