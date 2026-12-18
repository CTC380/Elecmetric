Elecmetric Hours Calculator - Mode 03 (Overnight Hours)
========================================================
Page:    calculators/overnight-hours-calculator/index.html   (standalone; engine and helpers inlined)
Source:  tools/hours_engine.js (shared; REPLACES earlier copy), tools/hours_modes.js (Mode 03 link enabled), tools/night_client.js, tools/night_page.js (run: node tools/night_page.js)
Also refreshed (mode strip now links Mode 03): calculators/hours-calculator, calculators/hours-between-dates-calculator (rebuild: node tools/times_page.js; node tools/dates_page.js)

What it does (CEO note section 6)
  Inputs: shift start and end time (12/24-hour), "the end falls on": the next day / the same day / a specific end date, optional start date (shows weekdays), optional break, optional night window (default 22:00-06:00, may span midnight), decimal places.
  The next day is never assumed: same-day end before start is refused with a one-click "Use next day"; next day with a later end time (e.g. 22:00-23:00 = 25 h) is allowed with a warning.
  Outputs: total hours, decimal hours, passes midnight yes/no, hours on each calendar day (with weekday dates when a start date is given), hours inside the night window, net after break, working steps, checks, history, copy, download.
  Expected result 22:00-06:00 = 8 hours (2 h before midnight + 6 h after).
Tests (node tests/night_test.js), vectors tests/night_vectors.json (2,487 cases), generator tools/gen_night_vectors.py (Python datetime; weekday names; night-window hours counted by brute force, every minute or second):
  night_test.js 27,481 checks, all passing.   UI check: node tests/night_ui_check.js (23 checks, headless Chromium).   Modes 01 and 02 tests still pass (29,909 and 427,782 checks).
Not done (add in your suite): engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, categories/date-time/ hub, README test list.
