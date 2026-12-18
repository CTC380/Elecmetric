Elecmetric Hours Calculator - Mode 05 (Hours, Minutes & Seconds Converter)
===========================================================================
Page:    calculators/hours-minutes-seconds-converter/index.html   (standalone; engine and helpers inlined)
Source:  tools/hours_engine.js (shared; REPLACES earlier copy: adds solveConvert; durations beyond 2^53 seconds now stay exact via BigInt display), tools/hours_modes.js (Mode 05 link enabled),
         tools/hours_convert_client.js, tools/hours_convert_page.js (run: node tools/hours_convert_page.js)
         tools/hvec.py (fixed: tiny values no longer print in scientific notation), tools/gen_decimal_vectors.py regenerated.
Also refreshed (mode strip now links Mode 05): the four earlier mode pages.
Suggested URL aliases from the CEO note (/hours-to-minutes-calculator/, /minutes-to-hours-calculator/) can point to this page; they are not duplicated here to avoid thin pages.

What it does (CEO note section 8)
  Enter a value in weeks, days, hours, minutes, seconds, milliseconds or a clock duration (H:MM / H:MM:SS); every unit is shown at once (value to N places and an exact column, repeating values marked "(rounded)"),
  plus the four quick conversions (decimal hours -> h/m, h/m -> decimal, minutes -> decimal hours, seconds -> decimal hours). Formula table: h x 60, h x 3,600, min / 60, min x 60, s / 60, s / 3,600, days x 24, weeks x 7.
  Exact BigInt arithmetic, up to 40 digits; negatives, letters, comma decimals refused. Working steps, 5 checks, history, copy, download.
Tests (node tests/hours_convert_test.js), vectors tests/hours_convert_vectors.json (3,511 cases + 14 invalid), generator tools/gen_hours_convert_vectors.py (Python fractions + decimal):
  hours_convert_test.js 101,877 checks, all passing.   UI check: node tests/hours_convert_ui_check.js (20 checks, headless Chromium).   Modes 01-04 tests still pass (29,909 / 427,782 / 27,481 / 52,497 checks).
Not done (add in your suite): engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, categories/date-time/ hub, README test list.
