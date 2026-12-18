# Elecmetric Time Calculator: Mode 07, Time Expression (standalone) - final mode

Files (same relative paths in your suite):
- calculators/time-expression-calculator/index.html     NEW
- calculators/time-duration-calculator/index.html       Mode 01  (all pages rebuilt on the final engine; replace your copies)
- calculators/add-subtract-time-calculator/index.html   Mode 02
- calculators/date-time-calculator/index.html           Mode 03
- calculators/work-hours-calculator/index.html          Mode 04
- calculators/decimal-hours-calculator/index.html       Mode 05
- calculators/time-zone-calculator/index.html           Mode 06
- tools/time_engine.js                                   the one shared engine for all 7 modes
- tests/time_expr_test.js + time_expr_vectors.json       Mode 07 tests (700 expressions built independently in Python with Fraction arithmetic)

Run everything:
  for t in time_duration time_arith time_datetime time_work time_decimal time_zone time_expr; do node tests/${t}_test.js; done
Results: 1,860 + 1,282 + 3,334 + 4,040 + 1,547 + 3,047 + 1,494 = 16,604 checks, 0 failed. Each page's inlined engine is asserted equal to tools/time_engine.js.

Grammar (no eval, no Function, no dynamic code; a hand-written tokenizer/parser):
  expression := [sign] operand { ('+' | '-') operand }
  operand    := quantity { quantity }  |  clock             (2h 30m is ONE operand: 5h - 2h 30m subtracts 2h 30m)
  quantity   := number unit    number := digits ['.' digits] | '.' digits (<= 6 decimals, <= 12 integer digits)
  unit       := d|day|days, h|hr|hrs|hour|hours, m|min|mins|minute|minutes, s|sec|secs|second|seconds (any case)
  clock      := H:MM or H:MM:SS (minutes/seconds 0-59), standalone operand
Accepted minus signs: -, U+2212, U+2013. Rejected with a message and highlighted position: * / x ( ) ^ %, commas, exponents, bare numbers,
unknown units (months, years, ms), repeated unit inside one operand (2h 3h), two operators in a row, trailing operator, > 2,000 characters, > 200 operands.
Unit lookup uses hasOwnProperty, so words like constructor / __proto__ / toString are plain "unknown unit" errors.

Results: exact BigInt arithmetic. Total shown as days + h/m/s, hours-only h:mm:ss (never wraps at 24 h), decimal hours/minutes, total seconds,
and a step-by-step table with signed value and running total per operand. Seconds precision "as needed (exact)" by default or 0-3 decimals;
rounding is disclosed with the exact seconds value. Copy result and CSV download (signed_seconds column, quoted operand text, no formula-leading cells).
Minutes above 59 are allowed inside an expression (3600s + 90m = 2h 30m); the 0-59 limits apply to Mode 02 fields and clock-style input only.

NOT done (standalone, not registered): sitemap, All Tools, search-index, build_pages.js, sw.js/engine.js version bump.
