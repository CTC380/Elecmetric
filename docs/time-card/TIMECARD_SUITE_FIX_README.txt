Elecmetric Time Card Calculator, Modes 01-06: checked against v1.99.152 and fixed to match the full suite
Copy calculators/, tools/ and tests/ into the repo at the same paths. docs/ is the original README (not for the repo).

FIXED (all six page files changed). The pages came from the v1.99.146 shell:
  - Suite header, skip link and footer (build_nav), nav.css / nav.js / share.js
  - Pin to My Tools ("Time Card Calculator (<mode>, Mode 0n)") and Share This Calculator
  - The "On this page" chip bar (the sections already had anchors, FAQ is #faq)
  - Suite security policy and Google Tag Manager re-applied with the repo's own standalonePage function (no change in effect), and the Google Tag Manager sentence added to the privacy FAQ answer in Mode 06 ("Are my timesheets uploaded anywhere?")
  - Kept as supplied: breadcrumb (Home > Everyday Life & Home > Date > Time Card Calculator > page for Modes 02 to 06), mode strip with all six links, FAQ, Related, all content and engines
  - No filename clashes with the repo (checked)

TESTS CHANGED (two small fixes, both test-side)
  - tests/timecard_test.js, timecard2..5_test.js: the "nothing stored" check now ignores the suite's own theme script (it reads localStorage); Modes 01 to 05 still store nothing
  - tests/timecard2_ui_check.py: the "entries are kept by date when the period changes" check assumed the default period starts on a fixed date around 30 Nov. The page starts the default period on the Monday of the current week, so the check failed on any other date (it fails the same way on your original pages today, 9 Dec 2026). It now looks at the actual start date: if the 14 days fit inside one month it expects every entry to be kept, otherwise it expects days outside the month to drop out. The page behaviour is unchanged.

CHECKED (all six pages dropped into a copy of v1.99.152)
  timecard 2,568 / 2 2,695 / 3 2,460 / 4 4,660 / 5 3,459 / 6 3,329 checks pass (counts match the original README)
  Browser checks (Playwright): all six pass with no errors, including Mode 06's file downloads and saved timesheets
  timecard6_xlsx_check.py: 60 generated workbooks and 849 daily rows agree with the independent oracle
  nav_test 24/24, share_test 19/19, category_pages_test 6,209/6,209, deploy-gate suite passes, every link points to a file that exists
  Rendered at 1280 px and 390 px: no sideways scroll, no script errors

TO KNOW
  - Mode 06 is the only page that uses localStorage (key elecmetric.timesheets.v1, Save is user-triggered). Your privacy and cookie/storage notes should mention it.
  - OVERLAP, no URL clash: this suite overlaps Time Calculator Mode 04 (work-hours-calculator, "Work Hours & Timesheet") and Hours Calculator Modes 03 to 06 from the earlier packages. Decide which pages you keep so you do not publish near-duplicates.
  - The original README's open items still apply: re-check Mode 06 downloads in Safari and Firefox, and open a generated .xlsx once in Excel and Google Sheets.
  - NOT DONE (add in your suite): site_pages.json, engine registry, master_architecture.json, search-index.js, sitemap.xml, sw.js, hub and category pages.
  - Rebuilding with node tools/timecard<n>_page.js removes the suite header, share chrome and chip bar; run build_nav and faq_nav again afterwards.

ADDED AFTER THE CEO-DOC CHECK (Mode 06 only: employee profiles and team summary)
  - New card under "Saved timesheets": Employee profiles (Save profile / Apply / Delete) and "Team summary of saved timesheets".
  - A profile holds name, ID, company, pay rate, currency and the overtime rules. Apply leaves times and dates unchanged. Max 50 profiles.
  - Team summary calculates every saved timesheet with its own saved rules and adds hours and pay per employee (pay per currency, never added across currencies). Overlapping periods for one employee would be counted twice; the page says so.
  - STORAGE: profiles use a second localStorage key, elecmetric.profiles.v1 (user-triggered Save only, validated on read). Your privacy/storage notes and deploy guard should now list two keys on this page. The privacy FAQ answer was extended by one sentence.
  - Changed files: calculators/timesheet-report-export/index.html, tools/timecard6_client.js, tools/timecard6_page.js (same code in all three; rebuilding from timecard6_page.js still drops the suite header, so run build_nav and faq_nav afterwards).
  - Checked: scripts parse; in Chromium two profiles were saved, applied and deleted, the team summary matched hand calculation (80:00 regular + 10:30 overtime = 47,875.00 at 500/h and 57,450.00 at 600/h), the current timesheet was restored afterwards, no script errors, no sideways scroll at 390 px.
  - NOT re-run: tests/timecard6_test.js and the other Mode 02/04/06 suites need tools/date_engine.js from your repo. Run them there before release.
  - Mode 02 already had the workweek-by-workweek table and a week 1 vs week 2 comparison; no change was made there.
