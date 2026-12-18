# Elecmetric Time Calculator: Mode 05, Decimal Hours & Time Converter (standalone)

Files (same relative paths in your suite):
- calculators/decimal-hours-calculator/index.html       NEW
- calculators/time-duration-calculator/index.html       Mode 01 (rebuilt on current engine)
- calculators/add-subtract-time-calculator/index.html   Mode 02 (rebuilt on current engine)
- calculators/date-time-calculator/index.html           Mode 03 (rebuilt on current engine)
- calculators/work-hours-calculator/index.html          Mode 04 (rebuilt on current engine)
- tools/time_engine.js                                   shared engine; adds timeToDecimal, decimalToTime, convertUnit, parseDecimal
- tests/time_decimal_test.js + time_decimal_vectors.json Mode 05 tests (1,500 vectors computed independently in Python Fraction/Decimal)

Run all: for t in time_duration time_arith time_datetime time_work time_decimal; do node tests/${t}_test.js; done
Results: 1,860 + 1,282 + 3,334 + 4,040 + 1,547 checks, 0 failed. Each page's inlined engine is asserted equal to tools/time_engine.js.

Three tools on one page (CEO note section 8):
1. Time to decimal: hours (<= 999,999,999), minutes 0-59, seconds 0-59, sign, 0-10 decimals. Shows decimal hours, decimal minutes, total seconds, decimal days, steps.
2. Decimal to time: decimal value in hours / minutes / seconds / days, seconds shown whole or to 1-3 decimals. Shows H h M min S s (never wrapped at 24 h) plus a days form. 8.75 h = 8 h 45 min.
3. Unit converter: milliseconds, seconds, minutes, hours, days, weeks (exact; week = 7 days). Covers hours<->minutes, minutes<->seconds, days<->hours, hours<->days, decimal minutes and seconds.
Plus engine-generated conversion tables (the CEO table and minutes 1-59 chart).

Input rules: dot decimal separator only (comma rejected with a message, to avoid 1,5 ambiguity), no exponent, up to 12 (decimal-to-time) or 15 (converter) integer digits and 10 decimals. Results are exact BigInt arithmetic, rounded half away from zero, and marked "exact" or "rounded to N dp". Negative zero is never shown.
Not included: years/months (variable length) as units; time zones (Mode 06).

NOT done (standalone, not registered): sitemap, All Tools, search-index, build_pages.js, sw.js/engine.js version bump. The old converters/time-converter.html (unit conversion only) is not replaced.
Next: Mode 06 Time Zone.
