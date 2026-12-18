Elecmetric Day Counter & Business Calendar (6 modes): checked against v1.99.152 and fixed to match the full suite
Copy the folders into the repo at the same paths. Nothing else in the repo is touched.

!! DECISIONS FOR YOU (not changed by me)
  1. SAME URL AS THE DATE PACKAGE: calculators/business-days-calculator/ is Mode 03 here ("Business Days Calculator", Day Counter) and also Mode 03 of the Date Calculator Modes 01-06 package I returned earlier. They are different pages; only one can live at that URL.
  2. OVERLAP: the two packages cover the same ground (days between dates, add/subtract days, business days, holiday calendar, plus week/weekday counts). Keeping both puts near-duplicate pages on the site.
  3. COUNTING RULE: this package counts the start date and not the end date; the Date Calculator counts the dates after the start through the end. Calendar-day totals match, weekday/weekend/business-day totals can differ by one (the original README says so).

FIXED (all six page files changed)
  - Suite header, skip link and footer (build_nav), nav.css / nav.js / share.js: the pages still had the old plain header
  - Pin to My Tools ("Day Counter (<mode>, Mode 0n)") and Share This Calculator on every page
  - Google Tag Manager sentence added to the one privacy FAQ answer ("Is my calendar saved?", Holiday Calendar)
  - Breadcrumb (Home > Everyday Life & Home > Date > page), mode strip and "On this page" bar were already correct and are kept
  - No filename clashes with the repo (checked)

CHECKED (all six pages dropped into a copy of v1.99.152)
  day_counter 53 / add 36 / business 23 / holiday 30 / weekday 36 / duration 28 checks, 0 failed
  nav_test 24/24, share_test 19/19, category_pages_test 6,209/6,209, deploy-gate suite passes, every link points to a file that exists
  Rendered at 1280 px and 390 px: no sideways scroll, no script errors

NOT DONE (add in your suite): site_pages.json, engine registry, master_architecture.json, search-index.js, sitemap.xml, sw.js, hub and category pages
NOTE: rebuilding a page with its own generator removes the suite header and share chrome; run build_nav again afterwards.
