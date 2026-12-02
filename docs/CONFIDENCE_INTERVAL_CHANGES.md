# Confidence Interval Calculator, Modes 01-08: site-ready pages
- Source: the standalone/ pages (engine inside each file). They had a bare brand-only header, no site styling, no footer or feedback box, and no links between modes.
- Now calculators/<slug>/index.html on the master (v1.99.104) layout: header with logo, feedback/share box, footer, back-to-top; eight-mode switcher on every page.
- Slugs (my choice; the zip had filenames only): confidence-interval-calculator (01), t-confidence-interval-calculator (02), proportion-confidence-interval-calculator (03), margin-of-error-calculator (04), two-means-confidence-interval-calculator (05), paired-data-confidence-interval-calculator (06), two-proportions-confidence-interval-calculator (07), raw-data-confidence-interval-calculator (08).
- engine/elecmetric-stats-engine.js and tests/engine.test.js unchanged: 502 checks, 0 failures.
- Left out: modes/ (engine as a separate file), standalone/ copies and the launcher index.html, because the site pages replace them. modes.test.js (optional browser simulation) was not carried over: it points at the old modes/ files.
- Original README kept as README-CI-original.md.

## Fix (audit)
- Modes 05 and 07: interval chart axis used Infinity from one-sided bounds, producing NaN SVG attributes (console errors, broken chart) when a one-sided interval was chosen. The axis range now uses finite values only.
