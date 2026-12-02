ELECMETRIC - Right Triangle & Engineering Geometry Calculator
Mode 02: Right Triangle Checker   (adds to the Mode 01 files already delivered; unzip into the repo root)

FILES
  calculators/right-triangle-checker/index.html              the finished page
  calculators/pythagorean-theorem-calculator/index.html      Mode 01 page REBUILT: its mode strip now links to Mode 02 (replace the earlier copy)
  tools/pychk_engine.js, tools/pychk_client.js, tools/pychk_page.js      engine, browser script, generator
  tools/pyth_modes.js                                        UPDATED: Mode 02 marked built (replace the earlier copy)
  tests/pychk_test.js, tests/pychk_vectors.json, tests/gen_pychk_vectors.py    8,155 checks against independent vectors
  Needs from Mode 01: tools/pyth_engine.js, tools/pyth_extra.css, plus tools/quad_engine.js, tools/sqrt_engine.js and calculators/bcd-converter/index.html.

TESTS
  node tests/pychk_test.js -> 8155 checks, 0 failed;  node tests/pyth_test.js -> 10053 checks, 0 failed;  check_site 25/25

TO ADD TO THE FULL SUITE (not done here): sitemap.xml, search-index.js, sw.js precache list, category hub, master register, internal links.

BEHAVIOUR
  All three sides required, any order, each with its own unit. Longest side found automatically.
  Verdicts: right, acute, obtuse, degenerate (s1 + s2 = L), impossible (s1 + s2 < L). Exact rational arithmetic, no float tolerance.
  Optional measurement tolerance in the output unit, tested exactly: (L - t)^2 <= s1^2 + s2^2 <= (L + t)^2, boundary inclusive.
  Largest angle shown (exactly 90 for right, approximate otherwise). Scale diagram for valid triangles.
  The CEO note lists 3, 4, 7 as "Invalid"; the page reports it as "Degenerate (a straight line)", which is the precise term, and says it is not a triangle.
