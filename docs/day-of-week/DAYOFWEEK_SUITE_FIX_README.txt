Elecmetric Day-of-the-Week suite (6 pages): checked against v1.99.152
Copy calculators/, tools/ and tests/ into the repo at the same paths. docs/ is the original README (not for the repo).

RESULT: these pages were already built on your v1.99.152 chrome, so only one page file changed.
  - Already correct and untouched: suite header, skip link and footer, Pin to My Tools, Share This Calculator, breadcrumb, mode strip, section anchors and "On this page" bar, security policy and Google Tag Manager, FAQ as h3/p inside <section id="faq">
  - Changed: calculators/monthly-calendar/ only. Its privacy FAQ answer now carries the suite's Google Tag Manager sentence ("This page also loads Google Tag Manager; data collected by tags depends on its configuration.").
  - The other five page files are exactly as you supplied them ("no change" files, returned as the preference you gave for audits).
  - tools/date_engine.js is identical to the one already in v1.99.152. (The Date Calculator Modes 01-06 package I returned earlier ships a larger version of this file; these pages work with either, because they only use the original functions.)

ARRANGED
  tests/test_*.js renamed to tests/<name>_test.js (iso_week_test.js, leap_year_test.js, weekday_core_test.js, zeller_test.js) because your full suite only picks up *_test.js files; the .json reference files are kept as supplied. Nothing else clashes with the repo (checked).

CHECKED (all six pages dropped into a copy of v1.99.152)
  weekday_core ALL PASS; iso_week ALL PASS; leap_year ALL PASS; zeller 479,952 checks, ALL PASS
  The engines embedded in the pages behave identically to tools/weekday_core.js, iso_week_core.js and zeller_steps.js (2,268 sample dates per function, 0 differences, run in Chromium)
  nav_test 24/24, share_test 19/19, category_pages_test 6,209/6,209, deploy-gate suite passes, every link points to a file that exists
  Rendered at 1280 px and 390 px: no sideways scroll, no script errors

NOT DONE (add in your suite): site_pages.json, engine registry, master_architecture.json, search-index.js, sitemap.xml, sw.js, hub and category pages

==== UPDATE: CEO-document gaps closed (this version) ====
1. SEO wording (Weekday Finder page): title is now "Day of the Week Calculator | Find Weekday for Any Date" and the meta/og description is the CEO's wording (it mentions comparing the same date across multiple years).
2. US week number: new tools/us_week_core.js (Sunday-start weeks, week 1 holds 1 January, Excel WEEKNUM system 1). Shown on the Weekday Finder and ISO Week pages (a leap year that starts on a Saturday has a week 54, as in Excel). Tested against Python strftime('%U') for every date 1900-2100 plus sample dates in every other year 1-9999 (tests/us_week_test.js, tests/us_week_ref.json).
3. Batch date checker: new page calculators/batch-weekday-calculator/ (paste or import CSV/text, DD/MM or MM/DD, Gregorian or Julian, sort, copy table, Excel-ready CSV download). Engine tools/batch_core.js, tests/batch_test.js (includes the CEO test register and 4,385 dates compared with the JavaScript Date object).
   ICS and CSV export for the Monthly Calendar page (all days, weekends only, or one marker per ISO week).
4. Localised weekday names in 11 languages (English, Hindi, Spanish, French, German, Portuguese, Italian, Russian, Japanese, Chinese, Arabic): tools/names_core.js, tests/names_test.js (also compared with the browser's own locale data). Used on the Weekday Finder, Monthly Calendar and Batch pages and in CSV/ICS files. Month names stay in English.
All six existing pages now link to the new page ("Mode 07 · Batch Dates" in the mode strip and a chip under Related).

CHECKED (Chromium, 1280 px and 390 px): all 7 pages load with no script errors and no sideways scroll; downloads tested (ICS 28/8/5 events for Feb 2026, CSV, batch CSV); 5,000-row cap and 1,000-row display cap tested.
Earlier suites unchanged and passing: weekday_core, iso_week, leap_year, zeller (479,952 checks).

NOT DONE (add in your suite): register the new page in site_pages.json, engine registry, master_architecture.json, search-index.js, sitemap.xml, sw.js and the Date category page; canonical/JSON-LD pass. Jurisdiction-specific calendar transitions and the reviewer approval record are still open. The CEO document still shows ISO week 32 for 15 Aug 1947; the correct value is 33.
New files: tools/{us_week_core,names_core,batch_core}.js, tests/{us_week,names,batch}_test.js, tests/us_week_ref.json (745 KB), calculators/batch-weekday-calculator/. Changed pages: day-of-the-week-calculator, iso-week-number-calculator, monthly-calendar (content); the other three only gain the Mode 07 links.
