Elecmetric Time Calculator, all seven modes: checked against v1.99.152 and fixed to match the full suite
Copy the folders into the repo at the same paths. Nothing else in the repo is touched.

!! SAME URL AS THE HOURS PACKAGE: calculators/decimal-hours-calculator/ is Mode 05 of this Time package AND Mode 04 of the Hours package.
   They are different pages (this one is "Decimal Hours Calculator & Time Converter"). Only one can live at that URL.
   Decide which to keep; the other needs a new slug and updated mode-strip links. I did not rename either.

FIXED (all seven page files changed)
  - Suite header, skip link and footer (build_nav), nav.css / nav.js / share.js: the pages had a bare header and no footer
  - Breadcrumb now Home > Everyday Life & Home > Date > page (it was Home > Calculators > page)
  - Pin to My Tools and Share This Calculator
  - Mode strip "Time Calculator: Mode 01 to Mode 07" on every page (the pages did not link to each other)
  - Each section wrapped with an id (FAQ is #faq) and the "On this page" chip bar added (tools/faq_nav.js)
  - Chip styling added, and table headers no longer wrap ("Net" column in Work Hours)
  - No file-name clashes with the repo (checked); no files outside the seven pages were changed

CHECKED (all seven pages dropped into a copy of v1.99.152)
  time_duration 1,860 / arith 1,282 / datetime 3,334 / work 4,040 / decimal 1,547 / zone 3,047 / expr 1,494 checks, 0 failed
  nav_test 24/24, share_test 19/19, category_pages_test 6,209/6,209, deploy-gate suite passes, every link points to a file that exists
  Rendered at 1280 px and 390 px: no sideways scroll, no script errors

NOT DONE (add in your suite): site_pages.json, engine registry, master_architecture.json, search-index.js, sitemap.xml, sw.js, hub and category pages
NOTE: these pages have no privacy FAQ answer, so the Google Tag Manager sentence was not added; add one if you want the privacy wording on them.
NOTE: rebuilding a page with its own generator removes the suite header, strip and chip bar; run build_nav, breadcrumbs and faq_nav again afterwards.

CEO-DOC CHECK, ROUND 2 (v2): four gaps closed
  1. Mode 04 Excel export: "Download Excel (.xlsx)" added next to Download CSV. Native workbook, no library (tools/xlsx_min.js, inlined in the page).
     Text is stored as inline strings so no cell is read as a formula. Verified by opening the downloaded file in openpyxl. New test: tests/time_xlsx_test.js (16 checks).
  3. Missing content: "What is a time calculator?" section on Mode 01; "How to convert 12-hour to 24-hour time" section with a working 12h<->24h converter,
     rule and table on Mode 05 (uses the shared engine's clockSeconds / clockText), plus a FAQ entry and "On this page" chips.
  4. FAQ schema: schema.org FAQPage JSON-LD (id="faq-ld") added to all seven pages, built from each page's own FAQ text.
  5. Zone abbreviations: engine E.zoneAbbr now falls back to a table (IST, GST, SGT, JST, HKT, CET/CEST, AEST/AEDT, NZST/NZDT, MSK, SAST, EAT ...) where the browser only gives "GMT+x".
     Engine changed, so all seven inlined copies were re-synced. 13 new abbreviation checks in time_zone_test.js.
RESULTS: time_duration 1,860 / arith 1,282 / datetime 3,334 / work 4,040 / decimal 1,547 / zone 3,060 / expr 1,494 / xlsx 16 checks, 0 failed.
All seven pages load with no script errors. Not touched: URL structure (/date-time/...), hub page, slug clash on decimal-hours-calculator, Phase 4 engineering tools.
