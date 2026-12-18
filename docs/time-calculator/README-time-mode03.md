# Elecmetric Time Calculator: Mode 03, Date & Time (standalone)

Files (same relative paths in your suite):
- calculators/date-time-calculator/index.html           NEW
- calculators/time-duration-calculator/index.html       Mode 01 (rebuilt on the current engine; replace your copy)
- calculators/add-subtract-time-calculator/index.html   Mode 02 (rebuilt on the current engine; replace your copy)
- tools/time_engine.js                                   shared engine; adds dateTimeShift, resolveLocal, offsetAt, civilFromDays
- tests/time_datetime_test.js + time_datetime_vectors.json   Mode 03 tests (1,650 vectors from Python datetime + zoneinfo)
- tests for Modes 01 and 02 unchanged

Run: node tests/time_duration_test.js && node tests/time_arith_test.js && node tests/time_datetime_test.js
Results: 1,860 + 1,282 + 3,334 checks, 0 failed. Every page's inlined engine is asserted equal to tools/time_engine.js.
Mode 03 vectors include 250 results landing in a skipped (spring-forward) hour and 253 in a repeated (fall-back) hour, 637 spans that cross an offset change, zones with 30/45-minute offsets (Kolkata, Kathmandu, St John's, Adelaide), and leap days.

Behaviour decisions (CEO note section 6 and 11F):
- Time zone: IANA names resolved by the browser's built-in tz database (Intl); no bundled data, works offline. Years 1900-2200.
  "No time zone" = plain clock arithmetic, years 1-9999. "Other" accepts any IANA name, validated.
- Days = calendar days (same clock time) by default, or exact 24-hour periods (option). Hours/minutes/seconds = elapsed time.
- Start time in a skipped hour: rejected with a message. Start time that occurs twice: user picks first or second occurrence (default first).
- Result landing in a skipped hour: moved forward by the gap, with a note. Result in a repeated hour: same first/second choice, with a note.
- Outputs: result date, weekday, clock time, UTC offset and abbreviation, day change, same instant in UTC, offset change across the span.

Limits: Node/browser tz data and Python's can differ for recently changed rules; vectors use 1995-2040 in well-established zones. Government rule changes can make results differ from the real-world clock; the page says to confirm legal or contractual deadlines.
NOT done (standalone, not registered): sitemap, All Tools, search-index, build_pages.js, sw.js/engine.js version bump.
Next: Mode 04 Work Hours & Timesheet.
