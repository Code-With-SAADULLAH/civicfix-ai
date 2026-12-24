# CivicFix AI: project status and handover

To resume: read this file, run `git log --oneline` and `git status`, then continue from
the first unticked task. Update this file with every checkpoint.

## Status

Done
- [x] Project setup, data model, demo store and Supabase store
- [x] Supabase migrations (tables, row level security, triggers), tested on in-memory PostgreSQL
- [x] AI triage (Claude with a keyword fallback), Urdu/Roman Urdu detection, duplicates, analytics logic
- [x] Citizen pages written: home, map, track, register, login, report, my complaints, detail, notifications
- [x] Server actions for citizens and admins

Remaining, in order
- [ ] Admin panel: `app/admin/login`, `app/admin/(panel)/` layout, dashboard, complaints list and detail, map, analytics, settings
- [ ] Charts in `components/charts` (Recharts)
- [ ] Browser test of every workflow: register, report with photo, admin assigns and resolves, notification, tracking, access control, mobile
- [ ] Extra tests: demo store, `safePath`, image type check
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` all clean
- [ ] `.env.example`, README rewrite, GitHub and Vercel preparation

Needs the owner's accounts (the app runs in demo mode without them)
- [ ] Live Supabase project: run both files in `supabase/migrations`, then promote one user to admin
- [ ] Live Claude key: photo analysis has only been tested against a local mock server
- [ ] GitHub repository and Vercel project

## Technologies

Next.js 16.5 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, Supabase
(PostgreSQL, Auth, Storage), Leaflet with OpenStreetMap, Recharts, Anthropic SDK, Zod, Vitest, PGlite.

## Architecture

| Path | Purpose |
| --- | --- |
| `app/(site)` | Public and citizen pages |
| `app/admin` | Staff sign-in and admin panel |
| `app/actions` | Server actions: `auth`, `complaints`, `admin` |
| `app/api/complaints/[id]/image` | Serves a private photo after checking the viewer |
| `lib/data.ts` | Picks the store; `requireUser`, `requireAdmin`, `getCatalog` |
| `lib/store/` | One `Store` interface: `demo.ts` (local file) and `supabase.ts` |
| `lib/ai/` | Claude triage, keyword rules, language detection |
| `lib/analytics.ts`, `lib/duplicates.ts` | Figures, hotspots, insights, duplicate matching |
| `components/` | Interface; `maps/` has Leaflet, `charts/` has Recharts |
| `supabase/migrations/` | Database schema and catalogue |

## Database schema

`profiles` (role citizen/admin), `departments`, `categories` (default priority, target hours),
`officers` (crews), `complaints`, `complaint_events` (history, public or staff only),
`notifications`. Photos are in a private storage bucket. Triggers create references, enforce status
transitions, write history and send notifications. Row level security limits citizens to their own
complaints; the public sees only `list_public_complaints` and `track_complaint`.

## Decisions

- Without Supabase settings the app runs in a labelled demo mode, stored in `.data/`. On Vercel this must be allowed with `DEMO_MODE=true`.
- The city is Lahore, set in `lib/city.ts`.
- Without an AI key, keyword rules suggest category and priority, and the interface never claims the photo was analysed.
- AI only suggests; the citizen confirms and staff can change everything.
- `proxy.ts` only refreshes the session. Every page and action checks access itself.
- Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` first.

## Known issues

- None open. The citizen forms have not been tested in the browser yet.
