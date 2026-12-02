ELECMETRIC - Right Triangle & Engineering Geometry Calculator
Mode 04: 2D Diagonal Calculator   (adds to Modes 01 to 03; unzip into the repo root)

FILES
  calculators/diagonal-calculator/index.html                 the finished page
  calculators/pythagorean-theorem-calculator/index.html      Mode 01 page REBUILT (strip now links Mode 04) - replace the earlier copy
  calculators/right-triangle-checker/index.html              Mode 02 page REBUILT - replace the earlier copy
  calculators/right-triangle-calculator/index.html           Mode 03 page REBUILT - replace the earlier copy
  tools/pydiag_engine.js, tools/pydiag_client.js, tools/pydiag_page.js     engine, browser script, generator
  tools/pytri_engine.js                                      UPDATED: adds the rectangle area/perimeter and the raw angle values that Mode 04 shares (Mode 03 behaviour unchanged) - replace the earlier copy
  tools/pyth_modes.js                                        UPDATED: Mode 04 marked built - replace the earlier copy
  tests/pydiag_test.js, tests/pydiag_vectors.json, tests/gen_pydiag_vectors.py    18,052 checks against independent vectors
  Needs from earlier modes: tools/pyth_engine.js, tools/pyth_extra.css, plus tools/quad_engine.js, tools/sqrt_engine.js and calculators/bcd-converter/index.html.

TESTS
  node tests/pydiag_test.js -> 18052 checks, 0 failed;  pytri_test 16018;  pychk_test 8155;  pyth_test 10053;  check_site 25/25

TO ADD TO THE FULL SUITE (not done here): sitemap.xml, search-index.js, sw.js precache list, category hub, master register, internal links.

BEHAVIOUR
  Enter two of L, W, D (each with its own unit); the blank one is found. Three filled is refused (leave one blank).
  Outputs: diagonal (exact radical + decimal), area LW, perimeter 2(L+W), circumscribed radius D/2, angle between the diagonal and each side,
  angle between the two diagonals (acute and obtuse, adding to 180; exactly 90/90 for a square and 60/120 when D = 2W), diagonal in mm, cm, m, in and ft.
  Reuses the shared engines (Mode 01 for sides, units and radicals; Mode 03 for the angle values) as the CEO note's "one shared geometry engine" asks.
  The independent vectors caught a doubled rectangle area in the shared hook while this mode was being built; it is fixed and covered by tests.
