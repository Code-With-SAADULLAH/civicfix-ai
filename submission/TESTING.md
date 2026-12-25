# CivicFix: testing report and limitations

Tested on 25 December 2026 by automated browser scripts in Chrome, on a production build and on the live site
https://civicfix-ai-lemon.vercel.app. Everything ran in **demo mode**, with sample data and without a Claude or Supabase key.

## Results

| Check | Result |
| --- | --- |
| Code style (ESLint) | Passed, no warnings |
| TypeScript | Passed |
| Automated tests | 77 of 77 passed |
| Production build | Passed |
| Known vulnerabilities in dependencies (`npm audit`) | 0 |
| Secrets in the repository | None found; `.env` files, local data and build output are ignored |
| 16 pages at 375, 768 and 1366 pixels, locally and live | No sideways scrolling, no console errors |
| 57 internal links | None broken |
| Accessibility scan (axe, WCAG AA rules), every page at phone and desktop width | No issues found |

## Tested in the browser

| Area | What was checked | Where |
| --- | --- | --- |
| Accounts | Registration, sign-in, wrong password, sign-out, continuing to the report form after registering | Local and live |
| Access | Visitors and citizens cannot open staff pages; contact details of people who register on the public demo are hidden from staff | Local and live |
| Reporting | Description in Urdu, photo upload, unusable photo refused, suggested category and priority, area and map pin, simulated device location, submission, reference number | Local and live |
| Tracking | Known and unknown reference numbers, progress and history | Local and live |
| City map | Tiles, markers, hotspots, category filter, list of reports | Local and live |
| Staff work | Overview, every queue and its count, search from the top bar and the page, assignment, message to the citizen, resolving, history | Local. Search, assignment, message, resolving and history also live |
| Staff map, analytics, settings | Pages, charts and figures load; settings page opens | Local and live |
| Notifications | The citizen receives the resolved notice; mark all as read | Local and live |

The automated tests also cover the database scripts, row level security, status rules, duplicate detection, language
detection, analytics figures and the Claude request format, using an in-memory PostgreSQL and a mock Claude server.

## Feature status

| Status | Features |
| --- | --- |
| Fully implemented | Reporting, tracking, history, notifications, city map, staff queues, assignment, analytics, settings and duplicate suggestions |
| Built, not tested live | Supabase accounts, database and photo storage. Claude analysis of text and photos, English summaries and written insights |
| Demo only | One-click demo accounts, sample complaints, local file storage |
| Not implemented | Email and SMS, a full Urdu interface, separate logins for departments and crews, password reset, native mobile apps |

## Limitations

- **Live data is temporary.** Vercel can run several copies of the demo that do not share data, so a new account or report can
  disappear. This happened once while many tests ran at the same time, and passed when repeated. The one-click demo accounts always work.
  Connecting Supabase is meant to solve this.
- Category and priority come from keyword rules. They can be wrong, so citizens and staff can change them. Photos are stored but not analysed.
- Anyone can open the staff side of the public demo, on purpose.
- Rate limits are kept in memory per server; a busy deployment needs a shared limiter.
- Map tiles come from OpenStreetMap's free service, which suits light use only.
- Location was tested with a simulated position, not on a real phone. Only Chrome was tested.
- An automated accessibility scan does not replace testing with people who use a screen reader.
