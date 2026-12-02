ELECMETRIC - Right Triangle & Engineering Geometry Calculator
Mode 03: Right Triangle Analysis   (adds to Modes 01 and 02; unzip into the repo root)

FILES
  calculators/right-triangle-calculator/index.html           the finished page
  calculators/pythagorean-theorem-calculator/index.html      Mode 01 page REBUILT (strip now links Mode 03) - replace the earlier copy
  calculators/right-triangle-checker/index.html              Mode 02 page REBUILT (strip now links Mode 03) - replace the earlier copy
  tools/pytri_engine.js, tools/pytri_client.js, tools/pytri_page.js      engine, browser script, generator
  tools/pyth_modes.js                                        UPDATED: Mode 03 marked built (replace the earlier copy)
  tests/pytri_test.js, tests/pytri_vectors.json, tests/gen_pytri_vectors.py    16,018 checks against independent vectors
  Needs from Modes 01 and 02: tools/pyth_engine.js, tools/pyth_extra.css, plus tools/quad_engine.js, tools/sqrt_engine.js and calculators/bcd-converter/index.html.

TESTS
  node tests/pytri_test.js -> 16018 checks, 0 failed;  pychk_test 8155;  pyth_test 10053;  check_site 25/25

TO ADD TO THE FULL SUITE (not done here): sitemap.xml, search-index.js, sw.js precache list, category hub, master register, internal links.

BEHAVIOUR
  Two sides: the third is found (Mode 01 logic). Three sides: they must satisfy a^2 + b^2 = c^2 exactly; otherwise the page says why and points to Mode 02 / Triangle Calculator.
  Side c is always the hypotenuse; if another side is the longest, the message says which one to enter as c.
  Outputs (CEO list): angle A = asin(a/c), angle B, right angle, area ab/2, perimeter, altitude ab/c, inradius (a+b-c)/2, circumradius c/2.
  Added: semi-perimeter and the two hypotenuse segments a^2/c, b^2/c (they give extra exact cross-checks).
  Angles in degrees, radians and degrees-minutes-seconds. 30, 45 and 60 degrees are exact, with radians pi/6, pi/4, pi/3. Other angles use 40 guard digits, rounded once.
  All lengths, areas and radii are exact r + s*sqrt(m); the decimal is shown beside them. Area is in the output unit squared.
  Seconds in DMS are shown to min(places, 4) decimals.
