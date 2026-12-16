# Safar · Smart Trip Planner (Next.js 16 Static Export)

Full-parity Next.js `16.4.6` (App Router, React 19, TypeScript) implementation of **Safar · Smart Trip Planner** (`https://safar.genisisiq.com/`), built as a zero-database static application (`output: "export"`) ready for one-click **GitHub Pages** deployment.

## Features

- **Interactive 3D Globe (`/`):** MapLibre GL 3D globe with custom India official boundary overlay (`borders.geojson`), auto-rotating intro view, great-circle route arcs, animated flight planes, and colour-coded destination pins.
- **Complete Trip & Budget Engine:**
  - **22 Indian starting cities** & **41 curated destinations** (30 across India + 11 budget-friendly international destinations).
  - **12 vibes**, logarithmic **USD 24 – USD 12,048** / **CNY 174 – CNY 86,957** display slider + quick presets, per-person vs total-group mode, days (`1–21`) & travellers (`1–12`) steppers, stay comfort (`Hostel` / `Budget` / `3★–4★` / `Luxury`), transport filter + per-destination mode switcher (`Flight` / `Train` / `Bus` / `Drive`), max one-way travel hours, month & weather preference, 6 smart toggles, and 4 sort modes.
  - **Live Flight Fares:** Proxied `/api/fare` in `next dev`, optional `NEXT_PUBLIC_FARE_API` Worker override, and build-time `public/fares-cache.json` snapshot (`scripts/fetch-fares.mjs`) so static GitHub Pages deployments show real Aviasales/Travelpayouts return fares without CORS errors.
  - **Detail View:** Stacked rupee breakdown bar, round-trip transport comparison, live booking links (Skyscanner, Ixigo, RedBus, Booking.com, Agoda, Hostelworld, Klook, Airalo eSIM), day-by-day timeline itinerary, local food chips, tips/skips, group bill splitter, and 1-tap WhatsApp / clipboard / Web Share URL hash deep links (`#trip=goa`, `#from=delhi&budget=10000&days=4`).
- **50 Static SEO Travel Guides (`/guides/` & `/guides/[slug]/`):**
  - 41 destination budget & itinerary guides + 9 city budget roundup guides (`trips-under-10000-from-delhi`, etc.) with `CollectionPage`, `Article`, `TouristDestination`, `ItemList`, `FAQPage`, and `BreadcrumbList` JSON-LD schemas.
- **Installable PWA & Android App Pages (`/app/`, `/get-app/`):**
  - Service worker (`public/sw.js`), Web App Manifest (`/manifest.webmanifest`), iOS Home Screen install sheet, Android APK download (`/downloads/safar-trip-planner.apk`), `/robots.txt`, and `/sitemap.xml`.
- **Responsive Mobile UI & Day/Night Theme:** Bottom tab bar (`Map` / `Filters` / `Trips`), collapsible bottom sheet, and persistent Day/Night theme toggle.
- **English / 简体中文 & USD / CNY:** A visible, persistent preference switch is available site-wide. Planner labels, destination names and practical guide content are localized, and user-facing prices use the selected currency.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. In development, `/api/fare` automatically proxies live flight queries to `https://safar-fares.safar-trips.workers.dev/api/fare`.

## Testing, Linting & Static Export

```bash
npm test          # Vitest unit suite for pricing, transport, itinerary & guide parity
npm run lint      # ESLint (Next.js core-web-vitals + TypeScript)
npm run build     # Prefetches live fares into public/fares-cache.json & exports static site to ./out
```

The production build is published at the custom domain root. To build for a GitHub Pages project subpath instead:

```bash
NEXT_PUBLIC_BASE_PATH=/safar-trip NEXT_PUBLIC_SITE_URL=https://<owner>.github.io npm run build
```

Set `NEXT_PUBLIC_CARTO_API_KEY` in the build environment to authenticate CARTO basemap requests. GitHub Pages reads this value from the repository Actions secret with the same name.

The CARTO token must remain an environment/Actions secret and must never be committed to source.

### Display currency rates

Safar's engine still stores its established planning estimates internally in INR. User-facing values are converted at these deliberately fixed, approximate planning rates:

- `1 USD = 83 INR`
- `1 CNY = 11.50 INR`

These are not live exchange rates or booking quotes. The selected USD/CNY display and English/Simplified Chinese language are persisted in local storage.

## GitHub Pages Deployment

`.github/workflows/deploy.yml` configures GitHub Pages, sets the `https://safar.genisisiq.com` build origin, snapshots fresh live flight fares, builds `./out`, and deploys the site on every push to `main`. The `public/CNAME` file keeps the custom domain attached to the deployed artifact.

