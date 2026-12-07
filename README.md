# shumi

A calm personal hobby & entertainment app — ADHD-friendly overview without guilt, streaks, or overdue nags.

**shumi** (趣味) means hobby. It helps you see what’s active, on hold, up next, and on the wishlist; pick something that fits the time you have; and log a light “I spent time on this” touch. **No timers.** Pausing is normal. “Let go” is quiet.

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

## iPhone (PWA)

1. Open the site in **Safari**
2. Share → **Add to Home Screen**
3. Launch from the icon — no Apple Developer account required

Data stays in that browser profile. Use **More → Export JSON** before switching devices.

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
