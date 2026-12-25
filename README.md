# CivicFix

**Better Cities, One Report at a Time.**

CivicFix is a civic reporting and municipal management platform for Lahore, Pakistan. Citizens report
problems such as potholes, garbage and open manholes in English, Urdu or Roman Urdu. Municipal staff
review, assign and resolve them, and everyone can follow the progress.

Developed by **Saad Ullah**. Not an official government service. In an emergency, call Rescue 1122.

- **Live site:** https://civicfix-ai-lemon.vercel.app (demo mode with sample data; do not enter real personal details)
- **Source code:** https://github.com/Code-With-SAADULLAH/civicfix-ai
- **Demo video:** [submission/demo-video.mp4](submission/demo-video.mp4)
- **Test report and limitations:** [submission/TESTING.md](submission/TESTING.md)

![Home page](submission/screenshots/01-home.png)

## The problem

City complaints are often made by phone or in person. Citizens get no record and no progress updates, the
same broken road is reported many times, and departments cannot see where problems cluster or which work is late.
CivicFix gives each complaint a reference number, a place on the map, a responsible department, a target
date and a history that both sides can see.

## Features

**Citizens**

- Register and sign in, or track any complaint by reference number without an account
- Describe a problem in English, Urdu or Roman Urdu, add a photo and pin the place on a map
- Get a suggested category, priority and title, and a warning if someone nearby already reported the same problem
- Follow status, history and messages from staff, with notifications inside the app
- Browse the public city map, which never shows names, contact details, photos or descriptions

**Municipal staff**

- Overview of each stage of the work, with critical and overdue complaints first
- Queues with counts (new, under review, assigned, in progress, overdue, resolved, closed), search, filters and sorting
- Assignment to a department and crew, priority, public messages and staff-only notes, duplicate suggestions
- Map with status and category filters and hotspots
- Analytics by period and area: trend, categories, statuses, resolution rates, areas, priorities and departments
- Settings for categories, target times and crews

**Where AI fits.** CivicFix is a complaint management system first. AI is an optional helper that suggests a category, priority,
title and English summary from the text and photo, and can write insights from the analytics figures. It uses Claude and needs an API key.
Without one, as on the live site, keyword rules make the suggestions and the interface says that the photo was not analysed.
People always make the final decision.

## Feature status

| Status | Features |
| --- | --- |
| **Working and tested** (in demo mode) | Everything listed above for citizens and staff, with keyword-rule suggestions and computed insights |
| **Built, not tested live** | Supabase accounts, database and photo storage (the SQL is tested on an in-memory PostgreSQL); Claude photo and text analysis and written insights (tested against a mock server) |
| **Demo only** | One-click demo accounts, the sample complaints, and storage in a local file, which is temporary on the live site |
| **Not included** | Email or SMS notifications, a full Urdu interface, separate logins for each department or crew, native mobile apps |

## Screenshots

| Report with a suggested category | Track a complaint |
| --- | --- |
| ![Report form](submission/screenshots/04-report-suggestion.png) | ![Tracking](submission/screenshots/07-track.png) |
| **Staff dashboard** | **Complaint handling** |
| ![Dashboard](submission/screenshots/08-admin-dashboard.png) | ![Complaint](submission/screenshots/10-admin-complaint.png) |
| **Staff map with hotspots** | **Analytics** |
| ![Map](submission/screenshots/11-admin-map.png) | ![Analytics](submission/screenshots/12-admin-analytics.png) |

They show demo mode with sample data. All of them are in [submission/screenshots](submission/screenshots).

## Run it

You need [Node.js](https://nodejs.org) 24.

```bash
git clone https://github.com/Code-With-SAADULLAH/civicfix-ai.git
cd civicfix-ai
npm install
npm run dev
```

Open http://localhost:3000. With no settings, the app runs in **demo mode**: invented sample complaints
stored in the local `.data` folder, and one-click entry as a demo citizen or administrator.
To start the demo again from scratch, stop the server and delete `.data`.

## Environment variables

None are needed for the local demo. For the rest, copy `.env.example` to `.env.local`, which Git ignores.

| Variable | Needed for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Real accounts, database and photo storage |
| `ANTHROPIC_API_KEY` | Claude: photo analysis and written insights |
| `ANTHROPIC_MODEL` | Optional: another Claude model |
| `SESSION_SECRET` | Any hosted copy: signs demo sessions and AI drafts |
| `DEMO_MODE` | `true` to host the demo without Supabase |

## Connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run `supabase/migrations/0001_schema.sql`, then `0002_catalog.sql`.
3. Copy `.env.example` to `.env.local` and fill in the project URL and the publishable key.
4. Restart the server and register an account in the app.
5. Make that account an administrator in the SQL Editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

Supabase sends a confirmation email by default. Set your site address under
Authentication > URL Configuration so that its link opens the right site.

## Connect Claude

Create an API key in the [Claude Console](https://platform.claude.com) and put it in `ANTHROPIC_API_KEY`, in
`.env.local` on your computer and in your host's settings. The default model is `claude-opus-5-6`, which requires 30-day data retention; change it with `ANTHROPIC_MODEL`.
If a request is declined by the model's safety checks, Anthropic's server-side fallback tries another Claude model.

## Deploy to Vercel

1. Push the repository to GitHub.
2. At [vercel.com/new](https://vercel.com/new), import it. No build settings are needed.
3. Add the variables from `.env.example`: the two Supabase values, `ANTHROPIC_API_KEY` if you have one, and `SESSION_SECRET`.
4. Deploy, then add the site address to Supabase's URL Configuration.

After that, every push to `main` updates the live site automatically. Other branches get a preview, which needs the
same variables set for Vercel's Preview environment.

A deployment without Supabase stops with an error on purpose, because demo mode lets every visitor open the
staff dashboard. To host the demo anyway, set `DEMO_MODE=true` and `SESSION_SECRET` before you build, because pages are partly prepared during the build. Hosted demo data is temporary and resets often, because
Vercel can run several copies of the app that do not share it: a new account or report can disappear, and busy times make that more likely. Connect Supabase for lasting data.
In the hosted demo, the contact details of people who register there are hidden from the staff dashboard.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs the SQL migrations on an in-memory PostgreSQL and checks row level security, status rules and
notifications, along with the suggestion rules, duplicate detection, analytics and the demo store. Claude is tested against a local mock server.
GitHub runs the same checks on every push.

## Architecture

Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase, Leaflet with OpenStreetMap, Recharts and the Anthropic SDK.

| Path | Purpose |
| --- | --- |
| `app/(site)` | Public and citizen pages |
| `app/admin` | Staff sign-in and municipal operations |
| `app/actions` | Server actions, each checking who is asking |
| `lib/store` | One interface with two implementations: a local file and Supabase |
| `lib/ai` | Claude, keyword rules and language detection |
| `lib/brand.ts` | Product name, tagline and description |
| `lib/analytics.ts`, `lib/duplicates.ts` | Figures, hotspots, insights and duplicate matching |
| `supabase/migrations` | Tables, row level security, triggers and the catalogue |

Access is checked twice: in every page and action, and again by row level security in the database. Photos are
private to the citizen and staff. The public map shows titles and places but no descriptions, photos or names.

## Limitations

- Live Supabase and live Claude have not been tested yet: the SQL runs in the tests on an in-memory PostgreSQL, and Claude is a mock server there.
- The interface is in English with Urdu labels for categories. Complaints can be written in either language.
- Notifications appear inside the app; there is no email or SMS.
- Rate limits are kept in memory per server. A busy deployment needs a shared limiter.
- OpenStreetMap's free tiles suit light use only.

## Author

Saad Ullah
