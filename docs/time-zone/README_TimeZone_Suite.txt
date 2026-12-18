Elecmetric Time Zone & World Clock Calculator - complete suite (6 modes, one engine v1.4)

PAGES (calculators/<slug>/index.html, each self-contained: engine and page script inlined, same shell as your Date Calculator page)
  Mode 01  time-zone-calculator                 Universal Time Zone Converter
  Mode 02  world-clock                          World Clock & Multiple City Comparison
  Mode 03  international-meeting-planner        International Meeting Planner (working-hour overlap, .ics, share link)
  Mode 04  time-difference-calculator           Time Difference Calculator (with 12-month change timeline)
  Mode 05  utc-time-converter                   UTC Time Converter (UTC/local both ways, Unix and ISO 8601)
  Mode 06  daylight-saving-time-calculator      Daylight Saving Time Calculator
  The mode chips on every page already link to each other; no "coming" placeholders remain. All six pages carry engine v1.4, so every mode gives the same answers.

ENGINE
  tools/timezone_engine.js  (v1.4, global ElecTZ, also require()-able in Node). Source of truth. If you change it, re-inline it into the six pages (the block starts with "Elecmetric Time Zone Engine v1.4").
  Zones are IANA identifiers; offsets are read from the IANA database built into the browser (Intl.DateTimeFormat), to the second; nothing seasonal is hard-coded. Years 1900 to 2100.

TESTS (run:  sh tests/run_all.sh   needs Node 18+ with full ICU and Python 3.9+ with python-dateutil)
  timezone_test.js            111  converter, parsing, skipped/repeated times; 7,830 vectors vs Python zoneinfo (timezone_vectors.json)
  timezone_planner_test.js     85  meeting planner, 150-case fuzz vs brute force, ICS building
  verify_ics.py                24  python-dateutil reads each generated .ics VTIMEZONE and must reach the engine's UTC instant (12 zones)
  timezone_difference_test.js  57  time difference; 160 zone pairs / 276 changes vs hourly Python scan (timezone_difference_vectors.json)
  timezone_utc_test.js         83  UTC/Unix/ISO; 900 instants, 700 ISO strings, ~380 Unix values vs Python (timezone_utc_vectors.json)
  timezone_dst_test.js         85  DST; 260 zone-years / 307 changes incl. real rule changes vs hourly Python scan (timezone_dst_vectors.json)
  Total 445 checks, all passing. The engine ran on Node 22 with tz database 2026e; the Python vectors were made from tz database 2026e.
  After each IANA release: rerun tests, regenerate vectors if needed, and update "IANA release 2026e" in the Mode 01 page text.

WIRING STILL TO DO (not changed in this package)
  1. sitemap.xml - add:
       https://elecmetric.com/calculators/time-zone-calculator/
       https://elecmetric.com/calculators/world-clock/
       https://elecmetric.com/calculators/international-meeting-planner/
       https://elecmetric.com/calculators/time-difference-calculator/
       https://elecmetric.com/calculators/utc-time-converter/
       https://elecmetric.com/calculators/daylight-saving-time-calculator/
  2. search-index.js, sw.js cache list, and the Everyday Life & Home > Date & Time category card (the pages' breadcrumbs link to ../../categories/everyday-life-home/#date).
  3. The CEO note's /time-zone/ folder layout (e.g. /time-zone/world-clock/) was not used; the pages follow your calculators/<slug>/ layout. Add redirects if you want the other URLs.
  4. Each page's <title>, meta description and canonical are set; canonical uses https://elecmetric.com/calculators/<slug>/.
  5. Related-links sections point to ../date-calculator/, ../add-subtract-date-calculator/, ../percentage-calculator/ (Mode 01) and ../../converters/time-converter.html. All four exist in your v1.99.146 tree (checked).

WHAT HAS AND HAS NOT BEEN CHECKED
  Checked: engine against independent Python implementations (see above); each page's script in jsdom (inputs, buttons, errors, copy, reset) with no script errors; links between the six pages; one H1, title, canonical on each page.
  Not checked: appearance in real browsers (phone, tablet, desktop, dark mode, print), screen readers, opening the .ics in Google Calendar / Outlook / Apple Calendar, browsers older than 2022, and an independent technical review. Please look at each page on a phone before publishing.

KNOWN LIMITS (also stated in each mode's README)
  Browser supplies the tz data: a very old browser or OS can miss a recent rule change. Future dates use rules published today.
  .ics covers one event (VTIMEZONE for clock changes within 400 days of the event), not a repeating series.
  Daylight-saving "observed" means a regular seasonal pattern; Morocco's Ramadan clock and permanent offset changes are listed as offset changes. Dublin and Casablanca model daylight saving negatively in tzdata, so the DST-flag cross-check skips them.
  Meeting planner: one block of working hours per person per day, no hours that cross midnight.
