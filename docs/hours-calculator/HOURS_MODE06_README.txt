Elecmetric Hours Calculator - Mode 06 (Multiple Duration)
=========================================================
Page:    calculators/multiple-duration-calculator/index.html   (standalone; engine and helpers inlined)
Source:  tools/hours_engine.js (shared; solveMulti, parseDuration), tools/hours_modes.js (all six modes now linked), tools/hours_multi_client.js, tools/hours_multi_page.js (run: node tools/hours_multi_page.js)
Also refreshed: all six pages now carry the final six-link mode strip (rebuild with node tools/<times|dates|night|decimal|convert|multi>_page.js).

What it does (CEO note section 9)
  Add as many rows as needed. Each row is either a duration (2:30, 2:30:15, 2h 30m, 90 min, 45s, 2.5h) or a start and end time (with "ends next day"); each row has an optional label.
  Outputs: each row's duration (H:MM and decimal hours), combined total (words, H:MM:SS, decimal hours, minutes, seconds), count, average, longest and shortest row, working, 3 checks, history, copy summary, CSV export.
  Rules: a bare number is refused (could be hours or minutes); minutes or seconds of 60+ in H:MM form refused; blank rows ignored; a bad row is reported by label and does not hide the other rows' totals; negative values refused; exact fractions (BigInt).
Tests: node tests/hours_multi_test.js -> 26,600 checks against tests/hours_multi_vectors.json (1,487 cases + 12 invalid; generator tools/gen_hours_multi_vectors.py, Python fractions / decimal), all passing.
  node tests/hours_multi_ui_check.js -> 27 checks in headless Chromium. Modes 01-05 tests still pass.
Not done (add in your suite): engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, categories/date-time/ hub page.
