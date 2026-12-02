# Elecmetric Circle Calculator, Modes 02 to 08

Mode 01 (Universal Circle Calculator) is already in your repo at `calculators/circle-calculator/` and is not repeated here.

## Contents
| File | Mode |
|---|---|
| calculators/arc-length-sector-calculator/index.html | 02 Arc Length and Sector |
| calculators/chord-circular-segment-calculator/index.html | 03 Chord and Circular Segment |
| calculators/annulus-calculator/index.html | 04 Annulus and Hollow Circle |
| calculators/tangent-secant-calculator/index.html | 05 Tangent and Secant |
| calculators/circle-equation-calculator/index.html | 06 Circle Equation and Coordinate Geometry |
| calculators/pcd-bolt-circle-calculator/index.html | 07 PCD and Bolt Circle |
| calculators/engineering-circular-geometry-calculator/index.html | 08 Engineering Circular Geometry |
| circle-engine.js | All seven calculation engines in one file |
| tests/run-tests.js | 40 basic checks of the engine |
| tests/extended-test.js | 47,604 checks against independent reference vectors (all seven modes, including every Mode 08 application), edge cases and page structure |
| tests/vectors.json, tests/gen-vectors.py | The reference vectors and the Python (mpmath, 40 digits) script that makes them |
| tests/browser-sweep.js | Optional Playwright test: every dropdown option on every page, fails on script errors |

## Running the tests
```
node tests/run-tests.js
node tests/extended-test.js
node tests/browser-sweep.js      # optional, needs Playwright
```
`gen-vectors.py` needs `pip install mpmath`. The segment-area reference is a numerical integral of the circle, so it does not share the closed formula the engine uses.

## Using the engine
Browser: `<script src="circle-engine.js"></script>` gives `window.ElecmetricCircle`.
Node: `const C = require('./circle-engine.js')`.

- `C.arcSector(known, x, y, unit)`: known is r_t, r_l, r_a, l_t, a_t or l_a; unit is deg or rad
- `C.segment(known, x, y, unit, size, chord2)`: known is r_t, r_c, r_h, c_h, c_t or h_t
- `C.annulus(known, x, y, basis, length)`: known is R_r, R_w, r_w, R_A, r_A or w_A; basis is r or d
- `C.tangentSecant(cx, cy, r, px, py, phiDeg)`
- `C.coordinateGeometry`: fromCR, fromGeneral, through3, intersect, tanAt, tanFrom, tanSlope
- `C.boltCircle({known, size, n, a0, cx, cy, dir, hd, od})`
- `C.engineering(app, values)`: app is plate, gasket, pipe, cable, mount, cyl, encl or curved

Every function returns `{ error: "message" }` for bad input.

## Notes
- Each page is standalone and carries its own copy of its engine (between the ENGINE-START and ENGINE-END comments). `circle-engine.js` holds the same code. If you change one, change the other; `extended-test.js` fails if the copies drift apart.
- The pages use their own colour tokens (navy and orange, light and dark). Restyle them to match your suite.
- Mode 02 to 07 length units are labels only. Mode 08 converts units for mass.
- The source note value to correct: the minor segment area for r = 5, 60 degrees is 2.264652, not 2.2649.
- Open each page once in a real browser before publishing.
