ELECMETRIC - Right Triangle & Engineering Geometry Calculator
Mode 05: 3D Space Diagonal Calculator   (adds to Modes 01 to 04; unzip into the repo root)

FILES
  calculators/3d-space-diagonal-calculator/index.html        the finished page
  calculators/pythagorean-theorem-calculator/, right-triangle-checker/, right-triangle-calculator/, diagonal-calculator/   Modes 01 to 04 pages REBUILT (strip now links Mode 05) - replace the earlier copies
  tools/pyspace_engine.js, tools/pyspace_client.js, tools/pyspace_page.js     engine, browser script, generator
  tools/pytri_engine.js    UPDATED: the angle kit and the exact-number field are now shared exports (Modes 03, 04 and 05 use them); Mode 03 results are unchanged - replace the earlier copy
  tools/pyth_modes.js      UPDATED: Mode 05 marked built - replace the earlier copy
  tools/pyth_client.js, tools/pydiag_client.js   UPDATED: Reset now also forgets the values the Find buttons refill from - replace the earlier copies
  tests/pyspace_test.js, tests/pyspace_vectors.json, tests/gen_pyspace_vectors.py    22,372 checks against independent vectors
  Needs from earlier modes: tools/pyth_engine.js, tools/pyth_extra.css, tools/pydiag_engine.js (for the Mode 04 page), plus tools/quad_engine.js, tools/sqrt_engine.js and calculators/bcd-converter/index.html.

TESTS
  node tests/pyspace_test.js -> 22372 checks, 0 failed;  pydiag_test 18052;  pytri_test 16018;  pychk_test 8155;  pyth_test 10053;  check_site 25/25

TO ADD TO THE FULL SUITE (not done here): sitemap.xml, search-index.js, sw.js precache list, category hub, master register, internal links.

BEHAVIOUR
  Enter any three of L, W, H and D (each with its own unit); the blank one is found. Four filled is refused.
  Outputs (CEO list): the three face diagonals (each on two opposite faces), the space diagonal, the 3D distance between opposite corners, a measurement breakdown (each value, its square, the sum, the root).
  Added: volume LWH, surface area 2(LW+LH+WH), sphere radius D/2, the angle of the space diagonal with each edge and each face (exact for 30/45/60 degrees), the diagonal in mm, cm, m, in and ft.
  A space diagonal that is not longer than the face diagonal of the two known edges is refused with the value of that face diagonal in the message.
  Diagram: an oblique sketch (depth at 45 degrees, scaled 0.35), scaled from the exact lengths.
  Slug 3d-space-diagonal-calculator as in the CEO note's mode list.
