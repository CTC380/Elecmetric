Elecmetric Rent Affordability & Rental Budget - seven modes plus the Rent-to-Income page (engine v1.5, 49 tests)

calculators/rent-calculator/                       Rent Calculator landing page (hub for the eight calculators and 12 lessons)
calculators/rent-affordability-calculator/        Mode 01 Universal Rent Affordability
calculators/actual-rent-affordability-checker/    Mode 02 Actual Rent Affordability Checker
calculators/rental-budget-calculator/             Mode 03 Total Monthly Rental Expense
calculators/move-in-cost-calculator/              Mode 04 Rental Move-in Cost
calculators/rent-increase-calculator/             Mode 05 Rent Increase & Escalation
calculators/roommate-rent-split-calculator/       Mode 06 Roommate Rent Split
rent-engine.js                                     shared engine v1.5 (also inlined in every page)
rent-export.js                                     PDF + Excel (.xlsx) export v1.0, no libraries (also inlined in all 8 calculator pages)
tests/test-rent-engine.js                          node tests/test-rent-engine.js
tests/test-rent-export.js                          node tests/test-rent-export.js

lessons/how-much-rent-can-i-afford/                  SEO Lesson 01 (of the 12 in the brief)
lessons/how-to-calculate-rent-affordability/          SEO Lesson 02
lessons/gross-vs-take-home-income-rental-budget/     SEO Lesson 03
lessons/existing-emis-and-rental-affordability/      SEO Lesson 04
lessons/rent-to-income-ratio-explained/              SEO Lesson 05
lessons/what-to-include-in-a-rental-budget/          SEO Lesson 06
lessons/security-deposit-vs-advance-rent/            SEO Lesson 07
lessons/how-to-calculate-annual-rent-increases/      SEO Lesson 08
lessons/how-to-split-rent-between-roommates/         SEO Lesson 09
lessons/renting-vs-buying-a-house/                   SEO Lesson 10
lessons/how-to-calculate-the-total-cost-of-renting/  SEO Lesson 11
lessons/how-much-to-save-before-moving-into-a-rental/ SEO Lesson 12 (all 12 lessons built)

Extract at the site root. Every calculator and lesson page links to the hub (breadcrumb and chip); the hub links to all eight calculators and all 12 lessons. The eight chips on every page already link to each other.
Still to do when wiring into the suite: sitemap.xml (add the hub and the 12 lesson URLs), search-index.js, Finance & Money category hub cards (eight pages), canonical tags (added, https://elecmetric.com/), and the
related-calculator links to pages that exist elsewhere in your suite (home-purchase-cost-calculator, percentage-calculator, amortization-calculator).

Export: every calculator page has Download PDF and Download Excel (.xlsx) buttons beside the .txt report. Both files are built in the browser from the same report text, so they match the TXT. In the PDF the rupee sign prints as Rs (the standard PDF font has no rupee glyph). In Excel, amounts are numbers (not text); pages with a CSV button use its exact figures for the table sheet.
