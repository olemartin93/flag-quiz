# Flag Quiz

An installable, offline-ready flag quiz (PWA) built with React, strict TypeScript, Tailwind CSS and Vite.

## Features

- **197 countries**, filtered by continent and difficulty (Easy / Medium / Hard)
- **Points by difficulty**: 100 / 200 / 300 per flag, up to +50% for fast answers, streak multiplier up to 2×. Capitals pays 1.25× and Expert 1.5×. Hints halve the points.
- **Daily Challenge**: 10 flags, the same for everyone each day, with day streaks, a 5-week calendar and a shareable 🟩🟥 result
- **Game modes**: Classic, Reverse (name → flag), Capitals, Expert (type the name, typo-tolerant), Time Attack (60s), Survival (3 lives, gets harder)
- **Practice weak flags**, built from your own mistakes
- **Flag Atlas** with search, capitals and per-flag mastery
- **World map**: pan and pinch-zoom, tap a country to see its flag and capital, flags drawn on the map, colour by continent or by your progress, and a **Find it** mode where you place a flag on the map
- **Historical flags**: 28 flags of countries, empires and unions that are gone or changed their flag (Soviet Union, Yugoslavia, Norway's union mark, Ottoman Empire…), with stories, a timeline, the countries that cover the land today (shown on the map) and a quiz
- **Levels, stats and 24 achievements**
- Sneaky look-alike wrong answers (Chad vs Romania, Indonesia vs Monaco…)
- 50/50 hints, sound effects, vibration, dark mode, keyboard shortcuts (1–4, H)
- Works offline; progress export/import

## Development

```bash
npm install
npm run dev        # dev server
npm run typecheck
npm run build      # production build + service worker in dist/
npm run preview
```

Flag artwork comes from [flag-icons](https://github.com/lipis/flag-icons) (MIT). Historical flags are drawn by hand as SVG in `src/components/HistoricalFlag.tsx` and simplified in places (e.g. emblems).

Map geometry is [world-atlas](https://github.com/topojson/world-atlas) (Natural Earth, public domain), drawn with `d3-geo`. Country centres and areas in `src/data/geo.ts` come from [world-countries](https://github.com/mledoze/countries) (ODbL).

## Deploying to GitHub Pages

`.github/workflows/deploy.yml` builds and deploys on every push to `main` (or run it manually from the Actions tab).

One-time setup: in the repo go to **Settings → Pages** and set **Source** to **GitHub Actions**.

The site will be at `https://<user>.github.io/<repo>/`. The workflow sets `BASE_PATH=/<repo>/` so assets, the manifest and the service worker resolve under that subpath.
