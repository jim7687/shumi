# shumi

Hobby manager for tracking what’s active, on hold, up next, and on the wishlist. Pick something that fits the time you have, and log sessions without a timer.

**shumi** (趣味) means hobby.

## Live

Hosted on GitHub Pages: [https://jim7687.github.io/shumi/](https://jim7687.github.io/shumi/)

## Stack

- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
- Local-first storage (Zustand + `localStorage`)
- PWA install flow (home card, iOS howto sheet, update toast)
- Cover lookup via Steam catalog, SteamGridDB, AniList, and Wikipedia/Wikidata (client-side)
- Appearance: Auto / Light / Dark (follows system by default)

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3847](http://localhost:3847).

Static export (same as Pages):

```bash
GITHUB_PAGES=true npm run build:pages
```

Output lands in `out/` with base path `/shumi`. CI uses the Kakitori-style **Test and publish** workflow (`.github/workflows/site.yml`): PRs run `check` + build; pushes to `main` publish to GitHub Pages.

## Install (PWA)

- Home card with **Install** / **Not now** (snoozes for two weeks)
- On iPhone: Share → Add to Home Screen (export first if you already have data)
- On Chromium: native install prompt when the browser allows it
- Update banner with download progress, then Restart / Later

Data stays in that browser profile. Use **Settings → Export JSON** before switching devices or installing on iOS.

## Features

- Short, skippable first-run onboarding (replay from Settings)
- Dashboard overview + “what next” pick
- Library with filters/sort
- Activity detail (status, interest, progress, edit/delete)
- Configurable active-item limit with a confirm dialog
- Quick add with web cover/details lookup + image upload
- Session logging (optional minutes / progress / rating — no timer)
- Back burner review (resume / hold / wishlist / dropped)
- Export / import backup
- Theme: Auto (system), Light, or Dark from Settings

## Note on covers

Game covers come from the Steam catalog and SteamGridDB (via a CORS proxy), with Wikipedia/Wikidata as fallback. Anime uses AniList. You can always upload your own cover.
