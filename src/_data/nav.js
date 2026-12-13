/**
 * Main navigation, in the order shown in the header and footer.
 * Each page sets `navKey` in its front matter to the matching key, which marks its link as current.
 */
export default [
  { key: "home", url: "/", label: "Начало" },
  { key: "about", url: "/about", label: "За клуба" },
  { key: "training", url: "/training", label: "Тренировки" },
  { key: "schedule", url: "/schedule", label: "Запиши се" },
  { key: "tournaments", url: "/tournaments", label: "Турнири" },
  { key: "gallery", url: "/gallery", label: "Галерия" },
  { key: "contact", url: "/contact", label: "Контакти" },
];
