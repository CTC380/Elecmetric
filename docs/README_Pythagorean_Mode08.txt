ELECMETRIC - Right Triangle & Engineering Geometry Calculator
Mode 08: Engineering Applications   (the last mode; adds to Modes 01 to 07; unzip into the repo root)

FILES
  calculators/engineering-geometry-measurement-calculator/index.html     the finished page
  calculators/ (Modes 01 to 07 pages)                                    REBUILT: the mode strip now links Mode 08 - replace the earlier copies
  tools/pyeng_engine.js, tools/pyeng_client.js, tools/pyeng_page.js      engine, browser script, generator
  tools/pyth_modes.js      UPDATED: Mode 08 marked built - replace the earlier copy
  tests/pyeng_test.js, tests/pyeng_vectors.json, tests/gen_pyeng_vectors.py    15,977 checks
  Needs the engines of Modes 01 to 06 (pyth, pytri, pydiag, pyspace, pysquare) plus tools/quad_engine.js, tools/sqrt_engine.js, calculators/bcd-converter/index.html.

EIGHT APPLICATIONS (CEO note table)
  Electrical panels: diagonal measurement (+ optional measured diagonal and tolerance)         Modes 04 and 06
  Switchgear cabinets: frame squareness from BOTH diagonals, with their difference            Mode 06 twice
  Transformer enclosures: equipment (space) diagonal                                           Mode 05
  Equipment foundations: perpendicularity check at a corner                                    Mode 06
  Cable trays: straight-line offset (2D, or 3D with a rise)                                    new displacement logic
  Cable routing: geometric displacement between two points                                     new displacement logic
  Mounting brackets: right-triangle dimensions (any two of projection, height, brace)          Mode 03
  Equipment rooms: 3D diagonal clearance, with an exact fit test for an item                   Mode 05 + fit test
  Every result carries the CEO note's limitation: a straight-line distance is not an installed cable length. The page states it in a section of its own and under every result.

NEW LOGIC, INDEPENDENTLY TESTED (gen_pyeng_vectors.py)
  displacement (distance, horizontal distance, elevation angle, route along the axes and its ratio), frame verdict with two diagonals and their difference, room fit test and margin, bracket mapping.
  The wrappers of Modes 03 to 06 are tested against those modes directly.

NAMING NOTE
  The CEO note names this mode "Engineering Measurement Analysis". A page with that exact name already exists in the repo (calculators/engineering-measurement-analysis, instrument and meter error),
  so this page is "Engineering Geometry Measurement Calculator" at /engineering-geometry-measurement-calculator/. Rename or move it if you prefer.

TO ADD TO THE FULL SUITE (not done here): sitemap.xml, search-index.js, sw.js precache list, category hub, master register, internal links.
