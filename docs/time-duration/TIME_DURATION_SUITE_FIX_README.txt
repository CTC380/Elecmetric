Elecmetric Time Duration suite (6 modes): arranged into the v1.99.152 repo layout and fixed to match the full suite
Copy the folders into the repo at the same paths. Nothing else in the repo is touched.

!! DECISIONS FOR YOU (not changed by me)
  1. SAME URL AS THE TIME PACKAGE: calculators/time-duration-calculator/ is Mode 01 here ("Time Between Two Times") and also Mode 01 of the Time Calculator package I returned earlier ("Time Duration Calculator"). Only one can live at that URL.
  2. OVERLAP: this suite also covers the same ground as Hours Calculator Modes 03 to 06 (decimal hours, multiple durations, hours/minutes/seconds) and Time Calculator Mode 05 (decimal hours). Keeping all of them will put several near-identical pages on the site.
  3. The slugs come from the README's canonical list (/date-time/<slug>/ there, /calculators/<slug>/ here). Rename if you prefer others.

ARRANGED
  The suite came as standalone files (index.html, modes/td-mode-0n-*.html, engine/, tests/). It is now:
    calculators/<slug>/index.html (six pages), tools/td-engine-*.js (the four engine files, unchanged), tests/td_engine_smoke_test.js (path changed to tools/).
  The standalone hub page (index.html) is not included: the repo has no matching hub. The original README is kept as README-original-time-duration-suite.md; its file paths are the old ones.

FIXED TO MATCH THE SUITE (all six pages rebuilt)
  - Standalone hero band replaced by the suite's h1 and lede; suite header, skip link and footer (build_nav), nav.css / nav.js / share.js
  - Breadcrumb Home > Everyday Life & Home > Date > page; Pin to My Tools; Share This Calculator
  - Mode strip "Time Duration Calculator: Mode 01 to Mode 06" (the pages did not link to each other) with chip styling
  - Section anchors and the "On this page" chip bar; FAQ turned from <details> into <section id="faq"> with h3/p, which is the form the site build reads to create FAQ schema
  - Suite security policy and Google Tag Manager in the head (applied with the repo's own standalonePage function), icons and manifest links. The pages had a placeholder canonical (/date-time/...) and their own FAQ/app JSON-LD; both were removed, as in the other committed pages, and the site build regenerates them
  - Mode 03: the table header showed a literal "\u2212"; it now shows the minus sign

CHECKED (pages dropped into a copy of v1.99.152)
  engine smoke test 29 passed, 0 failed
  Live "Verification cases" panels inside the pages: 14 / 17 / 22 / 23 / 33 / 26 rows, every row Pass
  Mode 01 calculates (8h 32m 15s on the default inputs); Mode 06 CSV and Excel downloads work under the suite security policy
  nav_test 24/24, share_test 19/19, category_pages_test 6,209/6,209, deploy-gate suite passes, every link points to a file that exists
  Rendered at 1280 px and 390 px: no sideways scroll, no script errors

NOT DONE (add in your suite): site_pages.json, engine registry, master_architecture.json, search-index.js, sitemap.xml, sw.js, hub and category pages
NOTE: the pages now say Google Tag Manager is loaded; their privacy wording ("runs in your browser") was left as written. Add the suite's privacy FAQ sentence if you want it on them.
