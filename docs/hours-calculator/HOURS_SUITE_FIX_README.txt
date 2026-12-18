Elecmetric Hours Calculator, all six modes: checked against v1.99.152 and fixed to match the full suite
Copy the folders into the repo at the same paths. Nothing else in the repo is touched.

FIXED
1. File-name clash. These files had the same names as your existing Area Unit Converter and Permutation & Combination files and would have overwritten them:
   tools/convert_page.js, convert_client.js, gen_convert_vectors.py, tests/convert_test.js, convert_vectors.json, convert_ui_check.js
   tools/multi_page.js, multi_client.js, gen_multi_vectors.py, tests/multi_test.js, multi_vectors.json, multi_ui_check.js
   They are now named hours_convert_* and hours_multi_* (gen_hours_convert_vectors.py, gen_hours_multi_vectors.py). All references inside the files and READMEs are updated.
   New run commands: node tools/hours_convert_page.js, node tools/hours_multi_page.js, node tests/hours_convert_test.js, node tests/hours_multi_test.js (UI checks: hours_convert_ui_check.js, hours_multi_ui_check.js).
2. Breadcrumb. The pages linked to categories/date-time/, which does not exist in the repo. They now use the suite trail Home > Everyday Life & Home > Date > page, the same as Date Calculator.
3. Suite layout on all six pages: suite header, skip link and footer (build_nav), nav.css/nav.js/share.js, heading and layout standard, Pin to My Tools, Share This Calculator, the "On this page" chip bar, and the Google Tag Manager sentence in the privacy FAQ answer.
4. tests/times_test.js: the "no external scripts" check now allows the suite's own nav-data.js, nav.js and share.js.

CHECKED (all six pages dropped into a copy of v1.99.152)
  times 29,909 / dates 367,425 / night 27,481 / decimal 52,497 / hours_convert 101,877 / hours_multi 26,600 checks, 0 failed
  UI checks in headless Chromium: 37 / 19 / 23 / 26 / 20 / 27, 0 failed
  nav_test 24/24, share_test 19/19, deploy-gate suite passes, every link on the pages points to a file that exists
  Your existing area convert_test (1,152 checks) and permutation multi_test (1,212 checks) still pass
  Rendered at 1280 px and 390 px: no sideways scroll, no script errors

NOT DONE (as before; add in your suite): engine.js registry, master_architecture.json, search-index.js, sitemap.xml, sw.js, home-data.js, hub and category pages
NOTE: rebuilding a page with node tools/<times|dates|night|decimal|hours_convert|hours_multi>_page.js removes the suite header, breadcrumb and chip bar; run the suite's build_nav, breadcrumbs and faq_nav passes again afterwards.
