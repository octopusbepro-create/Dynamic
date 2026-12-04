/**
 * The current season table of the series the club plays in. Used by the tournaments page
 * and by GET /api/standings.
 *
 * Top 10 of the official table after round II. Ties share a rank, as on the original sheet.
 * `roundPoints` has one entry per round played; null means the player missed that round.
 * `roundsPlayed` and each entry's `total` are worked out from the points.
 */

const name = "Spirit of Bulgaria 2026/2027";
const roundCount = 7;

const entries = [
  { rank: 1, player: "Георги Маринков", town: "с. Първомай", roundPoints: [248, 248] },
  { rank: 2, player: "Александър Бакалов", town: "с. Дамяница", roundPoints: [240, 216] },
  { rank: 3, player: "Антонио Бараков", town: "с. Първомай", roundPoints: [208, 224] },
  { rank: 4, player: "Любо Кисов", town: "гр. Сандански", roundPoints: [200, 200] },
  { rank: 5, player: "Георги Георгиев", town: "гр. Петрич", roundPoints: [192, 184] },
  { rank: 5, player: "Димитър Георгиев", town: "гр. Петрич", roundPoints: [144, 232] },
  { rank: 7, player: "Симеон Кисов", town: "гр. Сандански", roundPoints: [152, 192] },
  { rank: 8, player: "Антонио Стоянов", town: "гр. Разлог", roundPoints: [286, null] },
  { rank: 8, player: "Никола Проданов", town: "гр. Петрич", roundPoints: [null, 286] },
  { rank: 10, player: "Венелин Петров", town: "гр. Перник", roundPoints: [null, 240] },
];

export default {
  name,
  roundCount,
  roundsPlayed: Math.max(0, ...entries.map((entry) => entry.roundPoints.length)),
  standings: entries.map((entry) => ({
    ...entry,
    total: entry.roundPoints.reduce((sum, points) => sum + (points ?? 0), 0),
  })),
};
