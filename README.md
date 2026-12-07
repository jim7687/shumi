# shumi

A calm hobby manager — overview without guilt, streaks, or overdue nags.

**shumi** (趣味) means hobby. Track what’s active, on hold, up next, and on the wishlist; pick something that fits the time you have; and log sessions without a timer.

## Stack

- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
- Local-first storage (Zustand + `localStorage`)
- PWA install flow (home card, iOS howto sheet, update toast)
- Cover lookup via AniList, Steam, and Wikipedia (server API routes)

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3847](http://localhost:3847).

## Install (PWA)

- Home card with **Install** / **Not now** (snoozes for two weeks)
- On iPhone: Share → Add to Home Screen (export first if you already have data)
- On Chromium: native install prompt when the browser allows it
- Update banner with download progress, then Restart / Later

Data stays in that browser profile. Use **More → Export JSON** before switching devices or installing on iOS.

## Features

- Short, skippable first-run onboarding (replay from More)
- Dashboard overview + “what next” pick
- Library with filters/sort
- Activity detail (status, interest, progress, edit/delete)
- Soft active-count awareness (warns, never blocks)
- Quick add with web cover/details lookup + image upload
- Touch logging (optional minutes / progress / enjoyment — no timer)
- Back burner review (resume / hold / wishlist / let go)
- Export / import backup

## Note on covers

Lookups use public sources (AniList, Steam, Wikipedia) by category. You can always upload your own cover.
