# CivicFix AI 2.0: submission

Developed by **Saad Ullah**

| Item | Where |
| --- | --- |
| Demo video (2 min 43 s, 1080p, captions, no sound) | [demo-video.mp4](demo-video.mp4) |
| Screenshots | [screenshots](screenshots) |
| Full documentation and setup | [README.md](../README.md) in the project folder |
| Database scripts | `supabase/migrations` |
| GitHub repository | https://github.com/Code-With-SAADULLAH/civicfix-ai |
| Live site | https://civicfix-ai-lemon.vercel.app |

## Run it

With [Node.js](https://nodejs.org) 24, in the project folder:

```bash
npm install
npm run dev
```

Open http://localhost:3000. Use "Continue as demo citizen" on the sign-in page, or "Continue as demo
administrator" on the staff sign-in page. No password or key is needed.

## What was tested

In demo mode, in Chrome, against the production build:

- Registration, sign-in, wrong password, sign-out, and blocking citizens and visitors from the admin panel
- An Urdu report with a photo, suggested category and priority, map location, reference number and tracking
- Admin dashboard, search, assignment, message to the citizen, resolving, notifications
- City map, hotspots, filters, analytics, charts and settings
- 16 pages at phone, tablet and desktop width: no sideways scrolling and no console errors
- The live site: the same pages at the same three widths, and the full flow from an Urdu report with a photo to the resolved notification
- 77 automated tests, type check, lint and production build

## Demo mode and limits

- Everything shown uses invented sample data stored in a local file, not a live database.
- Category and priority come from keyword rules. Claude, which can also read photos, is built in but needs an API key; it has only been tested against a mock server.
- Supabase support is written, and its SQL is tested on an in-memory PostgreSQL, but not yet on a live project.
- The live site runs in the same demo mode. Its data is temporary and not shared between Vercel's servers, so a new account or report can disappear, more often when several people use it at once. The one-click demo accounts always work.
- Notifications appear inside the app only; there is no email or SMS.
