Elecmetric Hours Calculator - Mode 01 (Hours Between Two Times)
================================================================
Page:    calculators/hours-calculator/index.html   (standalone: engine, helpers and page script inlined; primary URL of the Hours Calculator)
Source:  tools/hours_engine.js         shared Hours Engine (one file for all six modes; whole-second core, exact BigInt fractions, Intl timezone support). UMD global HOURS.
         tools/hours_modes.js          mode strip (Mode 01 live; Modes 02-06 shown as "(coming)" until their flag is set to true)
         tools/hours_client_common.js  shared page helpers (history, copy, download, clock fields)
         tools/hours_page_common.js    shared page builder (shell + style + SEO head)
         tools/times_client.js         Mode 01 page script          tools/times_page.js   Mode 01 page builder (run: node tools/times_page.js)
Shell:   built from calculators/bcd-converter/index.html (as for the Permutation & Combination modes). Set HOURS_SHELL=<path> to use another built page.

What it does (CEO note section 4)
  Inputs: start time, end time, 12-hour (AM/PM) or 24-hour, end day (same day / next day / 2 / 3 / custom number of days), optional single break (minutes), decimal places 0-6.
  Outputs: total hours, remaining minutes, total minutes, total seconds, decimal hours, start and end summary, net time after break, working steps, 5-6 self-checks, history, copy summary, download working.
  Rules: 25:75, 12:75, 24:00, 0:30 AM etc. rejected with a specific message; end before start on the same day is refused and "Use next day" is offered (never assumed);
  same start and end = 0 hours unless next day = 24 hours; durations over 24 hours are shown in full (32:00, not 08:00); break longer than the interval or negative is refused;
  seconds allowed (09:30:15); inline AM/PM (9:30 PM) overrides the selector; compact 0930 accepted.

Tests (node tests/times_test.js), vectors in tests/times_vectors.json, generator tools/gen_times_vectors.py (Python datetime / fractions / decimal; shared helpers tools/hvec.py):
  times_test.js 29,904 checks (1,451 random and tabulated intervals, 5,904 clock parses, the CEO verification table, validation cases, built page), all passing.
  UI check: node tests/times_ui_check.js (37 checks in headless Chromium: default result, format switch, overnight refusal and one-click fix, invalid clocks, >24 h, break, custom days, chips, decimal places, seconds, history, download, no overflow at 375 px).
Not done (add in your suite): engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, a categories/date-time/ hub page (the breadcrumb links to ../../categories/date-time/), README test list.
Note: the breadcrumb and "Related" links assume the folder names in tools/hours_modes.js. Change them there if your suite uses /date-time/... URLs.
