# Elecmetric Slope, Gradient & Line Equation suite (Modes 01-07)

| Mode | Folder under calculators/ | What it does |
|---|---|---|
| 01 | slope-between-two-points | Slope, rise, run, angle, distance, grade from two points |
| 02 | point-slope-calculator | Line from a point and slope; second point by run, rise, distance or x/y |
| 03 | slope-angle-gradient-converter | Slope, angle, percentage grade and 1:n converted in every direction |
| 04 | line-equation-calculator | All line forms from points, slope, coefficients or a typed equation |
| 05 | midpoint-distance-intercepts-calculator | Midpoint, distance, intercepts, bisector, ratio point, other endpoint |
| 06 | parallel-perpendicular-line-calculator | Parallel/perpendicular lines through a point; compare two lines |
| 07 | engineering-gradient-calculator | Route, ramp, roof, drainage profile and cross-slope gradients |

## Install
- Copy each `calculators/<folder>/index.html` into the site's `calculators/` directory (same relative paths as the BMI pages: `../../` for the site root).
- Every page is self-contained: the engine is embedded in the page, so no extra file is loaded at run time.
- `slope-geometry-engine.js` (v1.6.0) is the single source of the shared engine. Pages were built by inlining it.
  If the engine changes, re-inline it into each page (the `<script id="engine">` block).
- The mode-switcher chips list all seven modes and link to `../<folder>/`.

## Tests (Node 18+, no dependencies)
Run from this folder:  `for t in tests/*_test.js; do node $t | tail -1; done`
Each test file has a matching `*_vectors.json` produced by an independent Python script (`gen_*_vectors.py`, needs `mpmath`).

## Not done here
Sitemap, search index, category pages and the repository's own lint test were not touched.
