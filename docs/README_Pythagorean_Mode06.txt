ELECMETRIC - Right Triangle & Engineering Geometry Calculator
Mode 06: 3-4-5 Right-Angle Verification   (adds to Modes 01 to 05; unzip into the repo root)

FILES
  calculators/3-4-5-right-angle-calculator/index.html        the finished page
  calculators/pythagorean-theorem-calculator/, right-triangle-checker/, right-triangle-calculator/, diagonal-calculator/, 3d-space-diagonal-calculator/   Modes 01 to 05 pages REBUILT (strip now links Mode 06) - replace the earlier copies
  tools/pysquare_engine.js, tools/pysquare_client.js, tools/pysquare_page.js     engine, browser script, generator
  tools/pyth_modes.js      UPDATED: Mode 06 marked built - replace the earlier copy
  tests/pysquare_test.js, tests/pysquare_vectors.json, tests/gen_pysquare_vectors.py    12,869 checks against independent vectors
  Needs from earlier modes: tools/pyth_engine.js, tools/pytri_engine.js (shared angle kit and exact-number field), tools/pyth_extra.css, plus tools/quad_engine.js, tools/sqrt_engine.js and calculators/bcd-converter/index.html.

TESTS
  node tests/pysquare_test.js -> 12869 checks, 0 failed;  pyspace 22372;  pydiag 18052;  pytri 16018;  pychk 8155;  pyth 10053;  check_site 25/25

TO ADD TO THE FULL SUITE (not done here): sitemap.xml, search-index.js, sw.js precache list, category hub, master register, internal links.

BEHAVIOUR
  Enter the first side A and second side B (a unit each). Presets 3-4-5, 6-8-10, 9-12-15, 12-16-20, 5-12-13, 8-15-17 fill them in metres; any custom sides work (CEO "custom measurement ratios").
  Required diagonal D = sqrt(A^2 + B^2): exact radical + decimal, the whole-number ratio and its scale when there is one, and D in mm, cm, m, in, ft.
  Optional measured diagonal M and optional tolerance T: deviation M - D (exact and decimal, and percent), corner angle by the law of cosines, angle error from 90 degrees (degrees and DMS),
  the sideways error at the end of each side, and a verdict: exactly square, square within tolerance, not square (obtuse = diagonal too long, acute = too short), or "not exactly square" when no tolerance was given.
  Tolerance test is exact and inclusive: (M - T)^2 <= D^2 <= (M + T)^2.
  A measured diagonal that no triangle with sides A and B can have (M >= A + B or M <= |A - B|) is refused as a measurement error.
  The sketch exaggerates the angle error for visibility (the factor is stated under it); all figures are exact.
  The page shows how the same 5 mm tape error gives a smaller angle error on a bigger triangle.
