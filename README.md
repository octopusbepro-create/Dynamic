# Dynamic – website for СКТМ "Динамик"

Prototype website for **СКТМ "Динамик"**, a table tennis club (*клуб по тенис на маса*) in
Petrich, Bulgaria. It shows the club, its training groups and times, tournament results, a photo
gallery, and contact details with a map and a contact form.

The site is in Bulgarian; the code, comments and docs are in English.

| | |
|---|---|
| **Hosting** | [Cloudflare Pages](https://pages.cloudflare.com/): static pages + Pages Functions for the API |
| **Stack** | [Eleventy 3](https://www.11ty.dev/) (Nunjucks templates), Tailwind CSS 4, vanilla JS |
| **Data** | JavaScript files in `src/_data/`, shared by the pages and the API |
| **Storage** | Contact messages in Workers KV (`CLUB_KV`), optional |

> The first version was ASP.NET Core. Cloudflare Pages can't run .NET, so the site was rebuilt
> to look and work the same as static pages plus a small JavaScript API. The .NET code is in the
> git history (before the "Rebuild for Cloudflare Pages" commit).

## Pages

| URL | Page | What it shows |
|---|---|---|
| `/` | Начало (Home) | Hero, where/when/phone, today's training, groups, latest tournament, photos |
| `/about` | За клуба (About) | Who the club is, what it offers, the hall |
| `/training` | Тренировки (Training) | Groups, weekly timetable (today highlighted), opening hours, first visit tips |
| `/schedule` | Запиши се (Sign up) | Calendar of the next 6 weeks: pick a day, then a session, and sign up with a first name or nickname |
| `/tournaments` | Турнири (Tournaments) | Results with podium, bracket and ranking images, season table |
| `/gallery` | Галерия (Gallery) | All photos; `/gallery/hall`, `/gallery/tournaments`, `/gallery/results` filter them; full-size viewer |
| `/contact` | Контакти (Contact) | Address, phone, hours, Google map, contact form (`?topic=kids` pre-selects a topic) |

Pages are built ahead of time, so "today" (home page card, highlighted timetable column) is
picked in the browser by `src/js/site.js`, using Bulgarian time (`Europe/Sofia`).

## API

Served by `functions/api/[[path]].js`. Errors use the ProblemDetails shape
`{ title, status, errors? }`.

| Method | URL | Returns |
|---|---|---|
| GET | `/api/club` | Name, address, phone, e-mail, links |
| GET | `/api/training` | Groups with their slots, and opening hours |
| GET | `/api/training/today` | Today's sessions (Bulgarian time) |
| GET | `/api/tournaments` | All tournaments, newest first |
| GET | `/api/tournaments/{id}` | One tournament, or 404 |
| GET | `/api/standings` | Season table |
| GET | `/api/gallery?category=hall` | Photos, optionally one category (`hall`, `tournaments`, `results`); 400 for others |
| POST | `/api/contact` | 202 `{ id }`; 400 with per-field errors; 429 after 5 messages in 10 minutes |
| GET | `/api/bookings` | Sign-ups per session for the booking window: `{ first, last, counts: { date: { session: n } } }` (counts only, no names) |
| POST | `/api/bookings` | `{ date, session, name }` → 201 `{ id, token, … }`; 400 with per-field errors; 409 when full; 429 after 10 in 10 minutes |
| DELETE | `/api/bookings/{date}/{session}/{id}` | Cancel with `{ token }` → 204; 403 for a wrong token |

`/api/contact` takes JSON (from the page's script) or a normal form post when JavaScript is off;
form posts are redirected back to `/contact?sent=1` or `?error=1`. A hidden "website" field
catches bots.

## Getting started

### Requirements

- [Node.js](https://nodejs.org/) 22 or later

### Run

```bash
npm install
npm run dev      # builds, watches for changes, serves at http://localhost:8788
```

`npm run dev` uses Cloudflare's own local server (`wrangler pages dev`), so the pages and the
API behave as they will in production. Other scripts:

| Script | Does |
|---|---|
| `npm run build` | Builds the site into `dist/` (Eleventy for HTML, Tailwind for CSS) |
| `npm run serve` | Serves an existing `dist/` with the API |
| `npm test` | Unit tests for the shared helpers (`tests/`) |

`npm run serve` binds a local `CLUB_KV`, so the contact form and bookings are stored on your machine
(in `.wrangler/`). To try notifications locally, add e.g. `--binding NTFY_TOPIC=<topic>` to the command.

## Deploying to Cloudflare

The site deploys through Cloudflare Pages' Git integration: every push builds the site on
Cloudflare. There is no Wrangler deploy step and no `wrangler.toml`; the settings below live in
the dashboard.

In the Cloudflare dashboard: *Workers & Pages → Create → **Pages** tab → Connect to Git* (not
the Workers tab: a Worker would run `npx wrangler deploy`, which this project doesn't use).
Pick this repository, then:

| Setting | Value |
|---|---|
| Framework preset | None |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(leave empty)* |

Node 22 is picked up from `.node-version`. Cloudflare finds the API in `functions/` by itself.
Every push to `main` then deploys, and other branches get preview links.

**Contact message storage.** Without it the form works but messages only reach the Functions log.

1. Create a namespace under *Storage & Databases → KV* (or `npx wrangler kv namespace create CLUB_KV`).
2. In the Pages project, *Settings → Bindings → Add → KV namespace*: name it `CLUB_KV` and
   pick the namespace. Do this for Production (and Preview if wanted), then redeploy.
3. Messages appear in the namespace, keyed `contact:<time>:<id>`.

For a strict limit against floods, also add a rate-limiting rule for `/api/contact` under
*Security → WAF*; the KV counter is approximate.

**Bookings** need the same `CLUB_KV` binding; without it the "Запиши се" page says online sign-up
is not working. Bookings are keyed `booking:<date>:<session>:<id>` and delete themselves two days
after their date.

**Notifications** for new sign-ups and cancellations. Set any of the channels under
*Pages project → Settings → Variables and Secrets* (type **Secret**), for Production, then redeploy:

| Channel | Variables | How to get them |
|---|---|---|
| Telegram | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | In Telegram, message **@BotFather** → `/newbot` → copy the token. Send your new bot any message, then open `https://api.telegram.org/bot<token>/getUpdates` and copy `"chat":{"id": …}`. For a group chat, add the bot to the group and do the same. |
| [ntfy](https://ntfy.sh) | `NTFY_TOPIC` (optional `NTFY_SERVER`) | Install the ntfy app and subscribe to a long, random topic name (anyone who knows the name can read it). |
| E-mail via [Brevo](https://www.brevo.com/) (free: 300/day) | `BREVO_API_KEY`, `NOTIFY_EMAIL_FROM`, `NOTIFY_EMAIL_TO` | In Brevo: *Senders, Domains & Dedicated IPs → Senders → Add a sender* and confirm the e-mail (that address is `NOTIFY_EMAIL_FROM`); *SMTP & API → API Keys → Generate* for the key. `NOTIFY_EMAIL_TO` is the inbox to notify (several: comma-separated). Mark the first e-mail "Not spam" if it lands there. |

Each notification says who signed up (the name they typed), the group, the day and time, and how
many places are taken. With no channel set, it only goes to the Functions log.

**Custom domain.** *Pages project → Custom domains → Set up a domain.*

## Project structure

```
eleventy.config.js        Eleventy setup: folders, filters used by the templates
.node-version             Node version for Cloudflare's build (22)
functions/
  api/[[path]].js         The API: every /api/* request
  _lib/                   Contact and booking endpoints, notifications, rate limit, JSON helpers (not routes)
src/
  _data/                  Content: club, training, tournaments, standings, gallery, nav
  _includes/layouts/      Page frame: header, navigation, footer
  _includes/partials/     Page header and call-to-action blocks
  lib/                    Helpers shared by pages and API: Bulgarian names, schedule, contact and booking checks
  *.njk                   One template per page (gallery.njk builds one page per category)
  js/site.js              Mobile menu, photo viewer, contact form, today's training, booking calendar
  styles/app.css          Tailwind source: brand colours, fonts, components
  images/                 Logo and gallery photos
  _headers                Security and cache headers for Cloudflare
tests/                    Unit tests (node --test)
```

### Design

Colours come from the club logo and are defined once, in `src/styles/app.css`:

| Token | Value | Used for |
|---|---|---|
| `brand-red` | `#e3141b` | Ball and underline in the logo: buttons, accents, highlights |
| `brand-black` | `#0d0d0f` | Swoosh and paddle in the logo: header, footer, dark sections |
| `brand-paper` | `#f6f5f3` | Light alternate section background |

Headings use heavy italic uppercase Montserrat to echo the "Динамик" wordmark.

### Where to change content

Edit the file, commit, push: Cloudflare rebuilds the site.

| To change | Edit |
|---|---|
| Name, address, phone, e-mail, Facebook, map, prototype banner | `src/_data/club.js` |
| Training groups, times, places per session (`capacity`), opening hours | `src/_data/training.js` |
| How far ahead people can sign up, name length | `src/lib/booking.js` (`BOOKING`) |
| Tournaments | `src/_data/tournaments.js` |
| Season table | `src/_data/standings.js` |
| Gallery photos | Add the file to `src/images/gallery/`, then list it in `src/_data/gallery.js` |

## To confirm with the client

The prototype shows a yellow banner (`showPrototypeNotice` in `src/_data/club.js`) until these
are confirmed:

- [ ] **Phone number**: currently the placeholder `+359 000 000 000`
- [ ] **E-mail** and **Facebook page URL**: empty, so they're hidden
- [ ] **Training groups, days and times**: sample data
- [ ] **Opening hours**: sample data
- [ ] Club history for the About page: founding year, coaches, achievements
- [ ] Permission to publish player names (tournament results) and photos of people

Facts taken from the client's own material: the name, the address (ГУМ, 4 етаж, Петрич), the
Spirit of Bulgaria 2026/2027 round II results (29.11.2026) and the season table.

## Roadmap

1. **Database**: move content and messages to [Cloudflare D1](https://developers.cloudflare.com/d1/)
   so staff can edit them without a code change. The API's JSON stays the same.
2. **Staff sign-in**: [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/applications/)
   in front of an `/admin` area to read contact messages and bookings, and edit the schedule, results and gallery.
3. **Notifications for contact messages** too, through the same channels as bookings (`functions/_lib/notify.js`).
4. **News/events** page for upcoming tournaments.
