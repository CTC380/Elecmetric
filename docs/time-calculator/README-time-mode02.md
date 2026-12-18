# Elecmetric Time Calculator: Mode 02, Add / Subtract Time (standalone)

Files (same relative paths in your suite):
- calculators/add-subtract-time-calculator/index.html   NEW (engine inlined)
- calculators/time-duration-calculator/index.html       Mode 01 page REBUILT with the updated shared engine (behaviour unchanged; replace your copy)
- tools/time_engine.js                                   shared engine, now includes sumDurations / hmsText / csvDurations
- tests/time_arith_test.js + time_arith_vectors.json     Mode 02 tests (315 vectors from Python integers/Decimal)
- tests/time_duration_test.js + time_duration_vectors.json  Mode 01 tests (unchanged)

Run: node tests/time_arith_test.js && node tests/time_duration_test.js   (1,282 + 1,860 checks, 0 failed)
Both tests also assert that the engine inlined in each page equals tools/time_engine.js.

Behaviour (CEO note section 5):
- Unlimited rows (cap 1,000), Add/Subtract per row including the first, signed totals, running total per row.
- Duration arithmetic, never wraps at 24 h: shown as days form (1d 8h) and hours-only (32:00:00).
- Fields: days <= 999,999; hours <= 999,999,999 (whole numbers); minutes and seconds 0-59; blank = 0; decimals, negatives, text, exponents rejected.
- Copy result, Download CSV (operation written as add/subtract so no cell starts with + or -), history of last 20 calculations in this browser only (localStorage, clearable).

NOT done (standalone, not registered): sitemap, All Tools, search-index, build_pages.js, sw.js/engine.js version bump.
Next: Mode 03 Date & Time (add/subtract time on a date-time).
