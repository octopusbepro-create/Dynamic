/**
 * Gallery photos and their categories. Used by the home, about, tournaments and gallery pages
 * and by GET /api/gallery.
 *
 * To add a photo: put the file in src/images/gallery/ and add a line to `images` below.
 * `category` is one of the keys in `categories`; each category gets its own gallery page.
 */

/** The gallery's filters, in order. `key: null` is "all photos". */
const categories = [
  { key: null, label: "Всички" },
  { key: "hall", label: "Залата" },
  { key: "tournaments", label: "Турнири" },
  { key: "results", label: "Резултати" },
];

const images = [
  { fileName: "hall-tables.jpg", alt: "Тренировъчната зала с маси за тенис на маса и ограждения", caption: "Нашата зала", category: "hall" },
  { fileName: "hall-lounge.jpg", alt: "Кът за почивка с масички и столове пред игралните маси", caption: "Кът за почивка", category: "hall" },
  { fileName: "award-stage.jpg", alt: "Подиум за награждаване с логото на клуба на стената", caption: "Подиумът за награждаване", category: "hall" },
  { fileName: "tournament-group.jpg", alt: "Групова снимка на състезателите след турнира", caption: "Участниците в II кръг", category: "tournaments" },
  { fileName: "podium-spirit-r2.jpg", alt: "Тримата призьори на подиума с медали", caption: "Призьорите – Spirit of Bulgaria, II кръг", category: "tournaments" },
  { fileName: "podium-youth.jpg", alt: "Млад победител на първо място на подиума", caption: "Награждаване на подиума", category: "tournaments" },
  { fileName: "medals-closeup.jpg", alt: "Медали за първо, второ и трето място с трикольорни ленти", caption: "Медалите", category: "tournaments" },
  { fileName: "medals-table.jpg", alt: "Масичка с медали пред банер на Spirit of Bulgaria", caption: "Наградите преди церемонията", category: "tournaments" },
  { fileName: "tournament-poster.jpg", alt: "Плакат на националния турнир по тенис на маса на 29 ноември в Петрич", caption: "Плакатът на турнира", category: "tournaments" },
  { fileName: "bracket-spirit-r2.jpg", alt: "Схема на елиминациите за места от 1 до 8", caption: "Схема на елиминациите", category: "results" },
  { fileName: "ranking-spirit-2627.jpg", alt: "Таблица с класирането след втория кръг", caption: "Класиране след II кръг", category: "results" },
];

export default {
  categories,
  images: images.map((image) => ({ ...image, url: `/images/gallery/${image.fileName}` })),
};
