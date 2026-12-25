# CivicFix: project status and handover

To resume: read this file, run `git log --oneline` and `git status`, then continue from
the first unticked task. Update this file with every checkpoint.

## Status

Done
- [x] Project setup, data model, demo store and Supabase store
- [x] Supabase migrations (tables, row level security, triggers), tested on in-memory PostgreSQL
- [x] AI triage (Claude with a keyword fallback), Urdu/Roman Urdu detection, duplicates, analytics logic
- [x] Citizen pages written: home, map, track, register, login, report, my complaints, detail, notifications
- [x] Server actions for citizens and admins
- [x] Admin panel: dashboard, complaints, detail, map, analytics, settings
- [x] Browser test in demo mode: register, Urdu report with photo, assign, resolve, notifications, tracking, duplicates, access control, phone width
- [x] Tests, lint, type check and production build
- [x] Final polish: footer and author credit (Saad Ullah), full retest, screenshots and demo video in `submission/`
- [x] Fixed: after signing in, "Report a problem" could show the sign-in page again. Signing in and out now loads the next page in full (`components/ui/session-form.tsx`)
- [x] Hosted demo on Vercel: https://civicfix-ai-lemon.vercel.app (project `civicfix-ai`, `DEMO_MODE=true`). Every push to `main` on GitHub deploys it automatically
- [x] Renamed to CivicFix (name and tagline in `lib/brand.ts`; the package, repository and site address keep their old names on purpose)
- [x] Redesign: navy and teal palette, new home page, staff queues, complaint table, progress steps, map list and legend, more analytics
- [x] Accessibility scan (axe, WCAG 2.2 AA) of every page at phone and desktop width
- [x] `.env.example`, README, GitHub Actions checks, Vercel instructions

Next steps, in order (they need the owner's accounts; README explains each)
1. Create the Supabase project, run both migrations, fill in `.env.local`.
2. Repeat the browser test against live Supabase, including photo upload and email confirmation.
3. Add a Claude key and try real photos and the "Ask Claude" button on Analytics.
4. Add the Supabase and Claude variables to the Vercel project, remove `DEMO_MODE`, and redeploy. This also makes hosted data permanent.

Needs the owner's accounts (the app runs in demo mode without them)
- [ ] Live Supabase project: run both files in `supabase/migrations`, then promote one user to admin
- [ ] Live Claude key: photo analysis has only been tested against a local mock server
- [x] GitHub repository: https://github.com/Code-With-SAADULLAH/civicfix-ai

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

## Known issues and unfinished work

- Live Supabase and live Claude are untested (see the next steps).
- "Use my location" was tested only with a simulated position.
- Build and run with the same `DEMO_MODE` value: pages are partly prepared during the build.
- Critical complaints use their category's target time; priority does not shorten it.
