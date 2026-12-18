Time Card Calculator - all six modes (standalone, not registered in the suite)

Pages (self-contained, same site shell as every other page; the six mode strips link to each other, no "coming" chips left):
  calculators/time-card-calculator/index.html                 Mode 01 Weekly Time Card
  calculators/biweekly-timesheet-calculator/index.html        Mode 02 Biweekly & Custom Period
  calculators/time-card-calculator-with-breaks/index.html     Mode 03 Break & Shift
  calculators/overtime-calculator/index.html                  Mode 04 Overtime
  calculators/pay-calculator-by-hours/index.html              Mode 05 Salary & Pay
  calculators/timesheet-report-export/index.html              Mode 06 Timesheet Report & Export (new)
Modes 01 to 05 were rebuilt so their strips link to Mode 06.

Source (tools/): timecard_engine.js (Mode 01 + shared helpers), timecard2_engine.js (periods, workweeks), timecard3_engine.js (break types, shifts),
  timecard4_engine.js (overtime rule engine; now exposes parseSettings, shared with Mode 06), timecard5_engine.js (pay, equivalents, deductions, salary to rate),
  timecard6_engine.js (whole timesheet), timecard6_export.js (report tables, CSV, hand-written XLSX/ZIP writer), *_client.js (page scripts), *_page.js (page builders), timecard_modes.js.
  The builders also need tools/date_engine.js and calculators/bcd-converter/index.html from your site (both already in Elecmetric-v1_99_146).
Run order to rebuild everything:  for m in "" 2 3 4 5 6; do node tools/timecard${m}_page.js; done

Tests (tests/):
  node tests/timecard_test.js (2,568)  timecard2_test.js (2,695)  timecard3_test.js (2,460)  timecard4_test.js (4,660)  timecard5_test.js (3,459)  timecard6_test.js (3,329)
  python3 tests/gen_timecard*_vectors.py        regenerate the independent oracle vectors (separate Python implementations)
  python3 tests/timecard6_xlsx_check.py         run AFTER node tests/timecard6_test.js: reads 60 generated .xlsx workbooks and CSV files with openpyxl and compares them with the oracle
  python3 tests/timecard*_ui_check.py           browser checks (playwright + chromium); Mode 06's also downloads files, reads them back, and exercises saved timesheets
  (tests/_out/ is written by timecard6_test.js and is not included)

Things to know before you register these pages in the suite
  * Mode 06 is the only page that uses localStorage (key "elecmetric.timesheets.v1", user-triggered Save only, versioned, validated on read, tolerant of blocked/corrupt storage).
    If your deploy guard forbids localStorage on calculator pages, whitelist this page. Modes 01 to 05 store nothing.
  * Mode 06 downloads use Blob + object URL + <a download>. They worked under the site's existing CSP (default-src 'self', no blob: entry) in Chromium; please re-check in Safari and Firefox.
  * Mode 06 writes a real .xlsx (stored ZIP, inline strings, no sharedStrings) - verified with openpyxl; please also open one in Excel and Google Sheets once.
  * Shared fix: TC.parseHoursToMin (timecard_engine.js) uses whole-number arithmetic, so 0.025 h is exactly 1.5 minutes (rounds half up).
  * Nothing is registered: no entry in site_pages.json, sitemap.xml, sw.js, search-index.js, the All Tools catalogue or the category pages. Each page is self-contained under calculators/<slug>/.
  * Stated assumptions (all on the pages): no overtime/double-time rule, rate or break rule is built in; weekly/monthly/yearly equivalents assume an unchanged pay period over a 52-week year
    (weekly = yearly / 52, monthly = yearly / 12); partial workweeks at the edges of a period count only the days present; the pages are estimates, not payroll or tax calculators.
