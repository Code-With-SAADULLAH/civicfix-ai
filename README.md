# CivicFix AI 2.0

Citizens of a city report potholes, garbage, water and lighting problems in English, Urdu or Roman
Urdu. AI suggests the category and priority, staff assign and resolve each complaint, and the
citizen follows it until it is fixed. The city is Lahore, Pakistan.

Developed by **Saad Ullah**. Not an official government service.

- **Live demo:** https://civicfix-ai-lemon.vercel.app (demo mode with invented data; do not enter real personal details)
- **Source code:** https://github.com/Code-With-SAADULLAH/civicfix-ai
- **Demo video:** [submission/demo-video.mp4](submission/demo-video.mp4)

![Home page](submission/screenshots/01-home.png)

## Features

**Citizens** register, describe a problem, add a photo, and pick the place on a map. They are warned if
someone nearby already reported it, get a reference number, and are notified of every status change.
Anyone can track a reference or browse the city map without an account.

**Staff** get a dashboard, search and filters, assignment to departments and crews, notes to the citizen or for staff only,
duplicate suggestions, a map with hotspots, analytics by period and area, and settings
for categories, target times and crews.

**AI** (Claude) reads the text and the photo together and suggests a category, a priority, a title and an English
summary. It can also write insights from the analytics figures. Without an API key, keyword rules do the
sorting and the interface says that the photo was not analysed. People always make the final decision.

## Screenshots

| Report with a suggested category | Track a complaint |
| --- | --- |
| ![Report form](submission/screenshots/04-report-ai-suggestion.png) | ![Tracking](submission/screenshots/07-track.png) |
| **Admin dashboard** | **Complaint handling** |
| ![Dashboard](submission/screenshots/08-admin-dashboard.png) | ![Complaint](submission/screenshots/10-admin-complaint.png) |
| **City map with hotspots** | **Analytics** |
| ![Map](submission/screenshots/11-admin-map.png) | ![Analytics](submission/screenshots/12-admin-analytics.png) |

They show demo mode with invented data. All of them are in [submission/screenshots](submission/screenshots).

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
admin panel. To host the demo anyway, set `DEMO_MODE=true` and `SESSION_SECRET`. Hosted demo data is temporary and resets often, because
Vercel can run several copies of the app that do not share it: a new account or report can disappear, and busy times make that more likely. Connect Supabase for lasting data.
In the hosted demo, the contact details of people who register there are hidden from the admin panel.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs the SQL migrations on an in-memory PostgreSQL and checks row level security, status rules and
notifications, along with the AI rules, duplicate detection, analytics and the demo store. Claude is tested against a local mock server.
GitHub runs the same checks on every push.

## How it works

Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase, Leaflet with OpenStreetMap, Recharts and the Anthropic SDK.

| Path | Purpose |
| --- | --- |
| `app/(site)` | Public and citizen pages |
| `app/admin` | Staff sign-in and admin panel |
| `app/actions` | Server actions, each checking who is asking |
| `lib/store` | One interface with two implementations: a local file and Supabase |
| `lib/ai` | Claude, keyword rules and language detection |
| `lib/analytics.ts`, `lib/duplicates.ts` | Figures, hotspots, insights and duplicate matching |
| `supabase/migrations` | Tables, row level security, triggers and the catalogue |

Access is checked twice: in every page and action, and again by row level security in the database. Photos are
private to the citizen and staff. The public map shows titles and places but no descriptions, photos or names.

## Limits

- Live Supabase and live Claude have not been tested yet: the SQL runs in the tests on an in-memory PostgreSQL, and Claude is a mock server there.
- The interface is in English with Urdu labels for categories. Complaints can be written in either language.
- Notifications appear inside the app; there is no email or SMS.
- Rate limits are kept in memory per server. A busy deployment needs a shared limiter.
- OpenStreetMap's free tiles suit light use only.

## Author

Saad Ullah
