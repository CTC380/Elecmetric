# Elecmetric Amortization Calculator, all six modes (complete suite)

Each mode is one self-contained HTML page (engine, styles and script are inlined; no server, nothing is uploaded).
Copy the six folders into `calculators/` of the site. The `tools/` and `tests/` files are only needed to change or rebuild the pages.

| Mode | Page folder | Generator |
|---|---|---|
| 01 Universal Loan Amortization | calculators/amortization-calculator/ | tools/amort_page.js |
| 02 Monthly Amortization Schedule | calculators/monthly-amortization-schedule/ | tools/amort_monthly_page.js |
| 03 Annual Amortization Summary | calculators/annual-amortization-schedule/ | tools/amort_annual_page.js |
| 04 Extra Payment Optimizer | calculators/extra-payment-calculator/ | tools/amort_extra_page.js |
| 05 Loan Scenario Comparison | calculators/loan-scenario-comparison/ | tools/amort_scen_page.js |
| 06 Reports & Export (PDF, Excel, CSV, print) | calculators/amortization-report/ | tools/amort_report_page.js |

Shared engine: `tools/amort_engine.js` (window.LoanAmort). Mode 06 report/PDF/Excel writer: `tools/amort_report.js`. Mode strip: `tools/amort_modes.js`.

Rebuild all pages from the repo root: `for f in amort_page amort_monthly_page amort_annual_page amort_extra_page amort_scen_page amort_report_page; do node tools/$f.js; done`
Run the tests: `node tests/amort_test.js` (and amort_monthly_test, amort_annual_test, amort_opt_test, amort_scen_test, amort_report_test; the last needs python3 with openpyxl and pdftotext).

Not done by these files: registering the six pages in site_pages.json, sw.js and the sitemap.
