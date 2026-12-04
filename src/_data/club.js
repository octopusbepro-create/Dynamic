/**
 * The club's name, address and contact details, used by every page and by GET /api/club.
 *
 * Edit the values in `details` below. `phoneHref` and `fullAddress` are worked out from them.
 * Empty strings hide the matching link (e.g. no Facebook button while `facebookUrl` is "").
 */

const details = {
  name: 'СКТМ "Динамик"',
  shortName: "Динамик",
  tagline: "Клуб по тенис на маса",
  city: "Петрич",
  address: "ГУМ",
  addressNote: "4 етаж",

  // TODO(client): confirm the real phone number, e-mail and Facebook page.
  phone: "+359 000 000 000",
  email: "",
  facebookUrl: "",

  /** What Google Maps searches for, for the map and the directions link on the contact page. */
  mapQuery: "ГУМ, Петрич, България",

  /** Shows the yellow "prototype" banner until the client confirms the phone and training times. */
  showPrototypeNotice: true,
};

export default {
  ...details,

  /** "tel:" link for the phone number (spaces removed), or null when there is no phone. */
  phoneHref: details.phone.trim() ? `tel:${details.phone.replace(/\s/g, "")}` : null,

  /** Address on one line, e.g. "ГУМ, 4 етаж, Петрич". */
  fullAddress: [details.address, details.addressNote, details.city].filter((part) => part && part.trim()).join(", "),
};
