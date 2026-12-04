/**
 * Tournaments the club hosted or played in, newest first. Used by the home and tournaments
 * pages and by GET /api/tournaments.
 *
 * Results are copied from the club's published sheets for "Spirit of Bulgaria 2026/2027",
 * round II (29.11.2026, СКТМ "Динамик", Petrich). `images` are file names in images/gallery/,
 * described in gallery.js.
 */

const tournaments = [
  {
    id: "spirit-of-bulgaria-2026-27-r2",
    name: "Spirit of Bulgaria 2026/2027 – II кръг",
    date: "2026-11-29",
    venue: 'СКТМ "Динамик", ГУМ – 4 етаж, Петрич',
    summary:
      "Вторият кръг от националния турнир по тенис на маса Spirit of Bulgaria се проведе в нашата зала. " +
      "Състезатели от Петрич, Сандански, Разлог, Перник и региона се срещнаха в групова фаза и елиминации за местата от 1 до 8.",
    podium: [
      { place: 1, player: "Никола Проданов" },
      { place: 2, player: "Георги Маринков" },
      { place: 3, player: "Венелин Петров" },
    ],
    images: ["bracket-spirit-r2.jpg", "ranking-spirit-2627.jpg", "podium-spirit-r2.jpg"],
  },
];

// Always newest first, whatever order they are written in above.
export default tournaments.toSorted((a, b) => b.date.localeCompare(a.date));
