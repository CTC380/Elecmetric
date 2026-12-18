# Elecmetric Time Calculator: Mode 04, Work Hours & Timesheet (standalone)

Files (same relative paths in your suite):
- calculators/work-hours-calculator/index.html          NEW
- calculators/time-duration-calculator/index.html       Mode 01 (rebuilt on current engine)
- calculators/add-subtract-time-calculator/index.html   Mode 02 (rebuilt on current engine)
- calculators/date-time-calculator/index.html           Mode 03 (rebuilt on current engine)
- tools/time_engine.js                                   shared engine; adds workHours, csvWork
- tests/time_work_test.js + time_work_vectors.json       Mode 04 tests (500 vectors computed independently in Python with datetime/Fraction/Decimal)

Run all: for t in time_duration time_arith time_datetime time_work; do node tests/${t}_test.js; done
Results: 1,860 + 1,282 + 3,334 + 4,040 checks, 0 failed. Each page's inlined engine is asserted equal to tools/time_engine.js.

Rules implemented (CEO note section 7):
- Shift = clock-in, clock-out, optional work date, unpaid breaks. Breaks typed as minutes, several as 30+15 or 30,15.
- Clock-out earlier than clock-in = overnight (+24 h), counted on the start date. Equal times = 0 (with a note). Breaks longer than the shift are rejected.
- Daily overtime: hours above the threshold on each work date (shifts on the same date combine).
- Weekly overtime: applied to hours still regular after daily overtime (no pyramiding). Week starts Monday or Sunday.
- Overtime and weekly/monthly totals need a date on every shift (mixed dated/undated is rejected). Without dates each shift is its own day.
- Pay estimate: regular h x rate + overtime h x rate x multiplier (multiplier 1 to 10), exact BigInt arithmetic, rounded once to 2 dp. Rate up to 4 decimals.
- Outputs: net, clock time, breaks, regular, overtime, decimal hours, pay estimate, shift/daily/weekly/monthly tables, copy summary, CSV download (opens in Excel/Sheets; a native .xlsx is not included).
- The page states this is a simple estimate, not payroll or legal advice. Not covered: paid breaks, rounding rules (e.g. nearest 15 min), night differentials, public holidays, rest-period rules, tax.

NOT done (standalone, not registered): sitemap, All Tools, search-index, build_pages.js, sw.js/engine.js version bump.
Next: Mode 05 Decimal Hours & Converter.
