# shumi

A calm personal hobby & entertainment app — ADHD-friendly overview without guilt, streaks, or overdue nags.

**shumi** (趣味) means hobby. Track what’s active, on hold, up next, and on the wishlist; pick something that fits the time you have; and log sessions without a timer.

## Stack

- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
- Local-first storage (Zustand + `localStorage`)
- PWA manifest for “Add to Home Screen” on iPhone / desktop
- Cover lookup via AniList, Steam, and Wikipedia (server API routes)

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3847](http://localhost:3847).

## Install (PWA)

shumi uses a Kakitori-style install flow:

- Home card with **Install** / **Not now** (snoozes for two weeks)
- On iPhone: Share → Add to Home Screen instructions (export first if you already have data)
- On Chromium: native install prompt when the browser allows it
- Update banner with download progress, then Restart / Later

No Apple Developer account required. Data stays in that browser profile. Use **More → Export JSON** before switching devices or installing on iOS.

## What shipped in v1

- Short, skippable first-run onboarding (replay from More)
- Dashboard overview + gentle “what next” pick
- Library with filters/sort
- Activity detail (status, interest, progress, edit/delete)
- Soft active-count awareness (warns, never blocks)
- Quick add with web cover/details lookup + image upload
- Touch logging (optional minutes / progress / enjoyment — no timer)
- Back burner review (resume / hold / wishlist / let go)
- Export / import backup

## Note on covers

Anime lookups use AniList. Games prefer Steam library art, with Wikipedia as fallback. Gunpla uses Wikipedia. You can always upload your own cover.
