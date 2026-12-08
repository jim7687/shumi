# shumi

ADHD-friendly hobby manager. Track what’s active, on hold, up next, or on the wishlist; pick something that fits the time you have; log sessions without a timer.

**shumi** (趣味) means hobby. Current app version: **1.0.4**.

## Live

[https://jim7687.github.io/shumi/](https://jim7687.github.io/shumi/)

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui
- Local-first data (Zustand + `localStorage`)
- Static export to GitHub Pages (`/shumi` base path)
- PWA install + service-worker updates
- Cover lookup: Steam, SteamGridDB, AniList, Wikipedia/Wikidata (browser-side)

## Commands

```bash
npm install
npm run dev          # http://localhost:3847
npm run check        # typecheck + lint
npm run build:pages  # static export → out/ (same as CI)
```

GitHub Pages build (what CI runs on `main`):

```bash
GITHUB_PAGES=true NEXT_PUBLIC_BUILD_ID=local npm run build:pages
```

## App surface

| Tab | What it does |
| --- | --- |
| **Home** | Overview, stats, rails for Active / Up next / On hold / Wishlist |
| **Library** | Search, filter by status (including On hold), sort |
| **Pick** | Suggest something for a time budget |
| **Settings** | Theme, accent, active-item limit, export/import, PWA update check |

## Features (current)

- Skippable first-run onboarding (replay from Settings)
- Color-coded status badges (Active, On hold, Wishlist, Dropped, …)
- Add flow: bottom sheet on phone, centered modal on desktop
- Search fills covers/details; results swap into the same Add shell
- Soft active-item limit with a confirm dialog
- Session logging (optional minutes / progress / rating — no timer)
- Theme: Auto / Light / Dark; custom accent color
- PWA: install card, iOS Add to Home Screen howto, update banner

## Data

Everything stays in the browser profile. Use **Settings → Export JSON** before switching devices or installing on iOS.

## Covers

Games: Steam catalog + SteamGridDB (CORS proxy), Wikipedia fallback. Anime: AniList. You can always upload your own image.
