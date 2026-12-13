/**
 * Training groups with their weekly sessions, and the hall's opening hours.
 * Used by the home, training and contact pages, and by GET /api/training(/today).
 *
 * `capacity` is how many people can sign up for one session on the "Запиши се" page
 * (src/lib/booking.js uses 12 when it is missing).
 *
 * Days are English day names ("Monday" … "Sunday"); times are 24-hour "HH:MM" in Bulgarian time.
 *
 * TODO(client): the groups, age ranges, times, capacities and opening hours below are SAMPLE DATA for the
 * prototype and must be confirmed with the club before launch.
 */

export default {
  groups: [
    {
      id: "kids",
      capacity: 12,
      name: "Деца",
      audience: "7 – 12 години",
      description: "Първи стъпки в тениса на маса: хватка, основни удари, координация и много игра. Подходящо за начинаещи.",
      slots: [
        { day: "Monday", start: "17:00", end: "18:30" },
        { day: "Wednesday", start: "17:00", end: "18:30" },
        { day: "Friday", start: "17:00", end: "18:30" },
      ],
    },
    {
      id: "juniors",
      capacity: 12,
      name: "Юноши",
      audience: "13 – 18 години",
      description: "Техника, тактика и физическа подготовка за участие в турнири и държавни първенства.",
      slots: [
        { day: "Tuesday", start: "17:30", end: "19:00" },
        { day: "Thursday", start: "17:30", end: "19:00" },
        { day: "Saturday", start: "10:00", end: "12:00" },
      ],
    },
    {
      id: "adults",
      capacity: 12,
      name: "Възрастни",
      audience: "18+ / любители и състезатели",
      description: "Тренировки и игра за любители и ветерани. Подготовка за турнирите от веригата Spirit of Bulgaria.",
      slots: [
        { day: "Monday", start: "19:30", end: "21:00" },
        { day: "Wednesday", start: "19:30", end: "21:00" },
        { day: "Friday", start: "19:30", end: "21:00" },
      ],
    },
    {
      id: "individual",
      capacity: 1,
      name: "Индивидуални",
      audience: "Всички възрасти",
      description: "Тренировка един към един с треньор. Денят и часът се уговарят предварително.",
      slots: [
        { day: "Tuesday", start: "19:30", end: "21:00" },
        { day: "Thursday", start: "19:30", end: "21:00" },
      ],
    },
  ],

  openingHours: [
    { days: "Понеделник – Петък", hours: "16:30 – 21:30" },
    { days: "Събота", hours: "10:00 – 13:00" },
    { days: "Неделя", hours: "Турнири и по уговорка" },
  ],
};
