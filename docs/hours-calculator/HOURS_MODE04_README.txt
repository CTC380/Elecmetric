Elecmetric Hours Calculator - Mode 04 (Decimal Hours)
======================================================
Page:    calculators/decimal-hours-calculator/index.html   (standalone; engine and helpers inlined)
Source:  tools/hours_engine.js (shared; REPLACES earlier copy; adds solveDecimal, solveDecimalList, parseDuration, describeRat, roundIncrement), tools/hours_modes.js (Mode 04 link enabled),
         tools/decimal_client.js, tools/decimal_page.js (run: node tools/decimal_page.js)
Also refreshed (mode strip now links Mode 04): calculators/hours-calculator, hours-between-dates-calculator, overnight-hours-calculator

What it does (CEO note section 7)
  H + M/60 + S/3600 = decimal hours, and back. Exact BigInt fractions: inputs may be decimals (7.5 h, 90.5 min); minutes/seconds of 60 or more are carried over with a note.
  Decimal places 0-10 (default 2); repeating values (1 h 20 min = 1.3333...) are flagged; clock form is rounded to the nearest second only when needed.
  Billing increments 1/5/6/10/15/30/60 min with nearest (halves up) / up / down, shown beside the exact value. List converter (H:MM, H:MM:SS, "2h 30m", decimal hours per line) with total and CSV copy.
  CEO reference table 00:15 -> 0.25 ... 24:00 -> 24.00 is on the page and in the tests; "8 h 30 min is 8.50, not 8.30" is stated, and a note appears when an entered decimal looks like minutes (8.30 h = 8:18).
Tests (node tests/decimal_test.js), vectors tests/decimal_vectors.json (3,008 cases + 300 lists + 15 invalid), generator tools/gen_decimal_vectors.py (Python fractions/decimal, exact rational oracle):
  decimal_test.js 52,497 checks, all passing.   UI check: node tests/decimal_ui_check.js (26 checks, headless Chromium).   Modes 01-03 tests still pass.
Not done (add in your suite): engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, categories/date-time/ hub, README test list.
