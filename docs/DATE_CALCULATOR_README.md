# Elecmetric Date Calculator, Modes 01 to 06 (with the shared engine)

Built against `Elecmetric-v1_99_145.zip`. Everything is plain HTML and JavaScript with no dependencies. Nothing is sent to a server.

## What is in this zip

| Path | What it is |
|---|---|
| `calculators/date-calculator/` | Mode 01 · Date Difference (nav chips updated to link Modes 03 to 06) |
| `calculators/add-subtract-date-calculator/` | Mode 02 · Add / Subtract (nav chips and related text updated) |
| `calculators/business-days-calculator/` | Mode 03 · Business Days: count, add and subtract; custom weekends; holidays |
| `calculators/date-countdown-calculator/` | Mode 04 · Countdown: days, weeks, months, working days, past due, live timer |
| `calculators/holiday-calendar-calculator/` | Mode 05 · Holiday Calendar: saved calendars, India central-government 2026 and 2027 presets, CSV import and export, backup |
| `calculators/week-number-calculator/` | Mode 06 · Week Number: ISO week and week-year, day of year, quarter, week number to dates |
| `tools/date_engine.js` | The shared date engine (Node and browser), Modes 01 to 06 |
| `tests/date_*_test.js`, `tests/date_*_vectors.json` | Four test files and their independent test vectors (Python `datetime`, `dateutil`, `isocalendar`) |
| `registration/*.patch` | Changes to shared repo files (see below) |

Each calculator page contains its own inline copy of the engine, so a page works on its own. `tools/date_engine.js` is the source of truth and is what the tests exercise.

## Install into the repo

1. Unzip over the repo root. Paths match the repo layout.
2. Apply the registration patches from the repo root:
   `for p in registration/*.patch; do patch -p1 < "$p"; done`
   They touch `tools/site_pages.json` (records for Modes 03 to 06), `tools/build_master_architecture.js` (category mapping), `tools/category_roadmap.js`, `tests/category_pages_test.js` and `sitemap.xml`.
3. Regenerate the derived catalogues: `node tools/build_master_architecture.js` then `node tools/build_pages.js`.
   Note: `build_pages.js` also wanted to restyle about 45 unrelated calculator pages when I ran it. I kept only the changes for the date pages and the catalogue files (`calculators/index.html`, `calculators/all-tools/index.html`, `calculators/engineering-mathematics/index.html`, `categories/`, `search-index.js`, `index.html`, `docs/`). Check `git diff` before committing.
4. Run the tests:
   `node tests/date_business_test.js && node tests/date_countdown_test.js && node tests/date_holiday_test.js && node tests/date_week_test.js`
   then `node tests/ci_suite.js gate`.

## Test results when this was packaged

| Test file | Checks |
|---|---|
| `date_business_test.js` | 4,524 |
| `date_countdown_test.js` | 9,917 |
| `date_holiday_test.js` | 19,005 |
| `date_week_test.js` | 77,653 |

`node tests/ci_suite.js gate`: 7 of 7 scripts pass. `tests/category_pages_test.js` has one failure that is not part of the gate and existed before: the sitemap lists two `/lessons/` URLs that have no file.

## Engine functions added after Mode 01 and 02

`addBusiness`, `workingIn`, `workingLoop`, `isWorking` (Mode 03); `countdown` (Mode 04); `PRESETS`, `nationalIndia`, `yearSummary`, `holidaysToCsv` (Mode 05); `dateInfo`, `weekDates`, `isoWeeksInYear`, `isoWeekStart`, `usWeek` (Mode 06). Counting always starts on the day after the start date. A working day is a date that is not a weekend day and not a listed holiday.

## Things to know

- **Holiday presets.** The India presets are the 17 gazetted holidays in Annexure-I of the DoPT Office Memoranda for Central Government offices at Delhi / New Delhi: 2026 from the memorandum dated 3 July 2025, 2027 from the one dated 16 July 2026. I transcribed them from the staffnews.in reproduction, not from the government PDF. All 34 weekdays match the printed weekday column. Restricted holidays, state lists and the separate 14 April 2026 order are not included, and the page says so. Please check the lists against the official documents before publishing.
- **Saved calendars.** Mode 05 stores calendars in the browser under one `localStorage` key, `elecmetric.holidayCalendars.v1`. Modes 03 and 04 can load them from their holiday box. The Mode 03 and 04 tests now allow `localStorage` and still forbid network calls.
- **Category rule.** Adding the third live tool to Everyday Life & Home made the category indexable, and the old test demanded five "best tools". I changed that test to "five, or all of the category's tools when it has fewer" and listed the date tools as the category's best tools. Revert it if you prefer the old rule.
- **Not done.** Version number not bumped. URLs use `/calculators/...`, not the `/date-time/...` suggested in the CEO document. No state-level or non-India holiday calendars, and no time-zone or court-date modes.
