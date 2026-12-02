# Calculator layout standard (v1.99.117 layout pass)

`tools/layout_standard.js` runs last in `node tools/build_pages.js` (or alone: `node tools/layout_standard.js`, idempotent). On every `calculators/<slug>/index.html` it:

1. replaces the old three-link hero header (69 pages) with the standard sticky compact header and six links;
2. sets one title size (28px, 24px on phones), removes the gold underline, one content width (1120px);
3. gives inputs/selects a 44px height and 16px text, and buttons 40px, on phones and touch screens;
4. guards against sideways scrolling (pre and tables scroll inside themselves, long words wrap, breadcrumb trail scrolls on one line);
5. removes the second, legacy breadcrumb line on 14 pages that showed the trail twice.

Fixed: Rounding Calculator and Engineering Powers & Scientific Notation scrolled sideways on a 390px phone.
Tests: `tests/run_tests.js`, `log_test.js`, `ratio_test.js` compare generator output after the same pass. Full suite 95/95.

v1.99.118 pass 2: 44px touch targets everywhere, 56px phone header with Menu button, intros over 220 characters clamped on phones, aria-labels on unlabelled inputs, standard Reset/Copy/Print row, 12px minimum SVG text on phones.
