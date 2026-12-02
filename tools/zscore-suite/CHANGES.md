# Z-Score & Normal Distribution Analyzer, Modes 01-07: site-ready pages
- The pages had a blue hero header holding the title and intro, no footer or feedback box, and no links between modes.
- Now calculators/<slug>/index.html on the master (v1.99.104) layout: header with logo, title and intro in the page body, feedback/share box, footer, back-to-top; a seven-mode switcher on every page.
- Fixed in the templates (tools/*_template.html) and rebuilt with the build scripts, so a rebuild keeps the layout.
- The flat .html files in the root are the build outputs (the tests and build scripts read them); the site copies are in calculators/. Identical content.
- Slugs = your filenames: z-score-calculator, z-score-to-probability, probability-to-z-score, probability-between-two-values, reverse-z-score-calculator, z-table-calculator, z-score-outlier-analysis.
- Engines and tests unchanged: all seven test files pass (about 76,000 checks).
