# Elecmetric Time Duration Calculator: six standalone modes

Built from the CEO decision note (calculator.net time-duration competitor analysis).

## Contents
```
index.html                      hub linking the six pages
modes/                          six fully standalone pages (own CSS, engine and live test table)
engine/                         the calculation engines, extracted verbatim from the pages
  td-engine-01-times.js         global TD_Times    (integer seconds)
  td-engine-02-dates.js         global TD_Dates    (integer seconds, civil calendar)
  td-engine-03-multi.js         global TD_Multi    (integer seconds, row sums, CSV cell guard)
  td-engine-04-units.js         global TD_Units    (exact BigInt milliseconds)
  td-engine-05-decimal.js       global TD_Decimal  (exact BigInt milliseconds, rounding, percent)
  td-engine-06-report.js        global TD_Report   (integer seconds, CSV and XLSX writers)
  td-engine-all.js              all six in one file
tests/engine-smoke.js           node tests/engine-smoke.js  (29 checks from the note's verification table)
```

## Modes and canonical URLs (placeholders, adjust to your site map)
| Mode | File | Canonical |
|---|---|---|
| 01 Duration between two times | td-mode-01-time-between-two-times.html | /date-time/time-duration-calculator/ |
| 02 Duration between two dates and times | td-mode-02-time-between-two-dates.html | /date-time/time-between-two-dates/ |
| 03 Multiple durations | td-mode-03-multiple-durations.html | /date-time/multiple-time-duration-calculator/ |
| 04 Breakdown and unit conversion | td-mode-04-duration-breakdown.html | /date-time/duration-in-hours-calculator/ |
| 05 Decimal duration | td-mode-05-decimal-duration.html | /date-time/decimal-duration-calculator/ |
| 06 Duration report and export | td-mode-06-duration-report.html | /date-time/duration-report-generator/ |

## Engine notes for merging
- Every engine is a self-contained IIFE with no dependencies and no DOM access. Each exposes pure functions.
- The pages keep their engine inline so each one still works alone. The files in `engine/` are copies; only the global name differs (`TD` in the pages, `TD_<Name>` in `engine/`). If you move a page to the shared engine, change `TD.` to `TD_<Name>.` or add `var TD = TD_<Name>;` after loading the file.
- Two numeric models are in use:
  - Modes 01, 02, 03 and 06: whole integer seconds (JavaScript numbers, safe far beyond any realistic date range).
  - Modes 04 and 05: exact BigInt milliseconds, so decimal input such as 0.1 h is exact (360,000 ms). Modes 04/05 need BigInt support (all current browsers and Node 10.4+).
- To unify later: Mode 04/05's `parseMs` and `dec` can serve all modes if you convert seconds to ms (multiply by 1000n).
- Mode 06 contains a small dependency-free XLSX writer (stored ZIP, inline strings, CRC-32). Verified by loading the output in openpyxl.

## Behaviour that matches the note
- Clock time and duration are separate types. Overnight and reverse intervals are never guessed: the user chooses (next day, swap or negative).
- Decimal values are derived from the final duration only; exports keep exact seconds.
- Civil time only: no time zone, no daylight saving, no leap seconds. Every page states this. A time-zone-aware mode (the note's Phase 3) is not included.
- Minutes and years are not offered as units because they are not fixed lengths.

## Security notes
- No network requests, no storage, no external scripts or fonts. Everything runs in the browser.
- User-supplied labels are escaped before they are written into the report HTML, and CSV/XLSX cells are neutralised against spreadsheet formula injection (CSV) or written as inline text (XLSX).

## Verification
Each page has a "Verification cases" panel that runs live: 01 (14), 02 (17), 03 (22), 04 (23), 05 (33), 06 (26) cases, all passing at the time of packaging. `tests/engine-smoke.js` runs 29 further checks across all six engines loaded together.
