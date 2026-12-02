ELECMETRIC - Right Triangle & Engineering Geometry Calculator
Mode 01: Universal Pythagorean Theorem Calculator (Pythagorean Solver)

FILES (unzip into the repo root, paths are relative to it)
  calculators/pythagorean-theorem-calculator/index.html   the finished page (built, self-contained engine + script)
  tools/pyth_engine.js      exact engine (BigInt rationals, exact unit factors, exact radicals via the Square Root engine)
  tools/pyth_client.js      browser script (inputs, units, diagram, results, history, copy / save / print)
  tools/pyth_modes.js       shared strip for Modes 01 to 08; flip the last field of a mode to true when it is built
  tools/pyth_extra.css      extra styles for the three-side form and the diagram
  tools/pyth_page.js        page generator: node tools/pyth_page.js   (needs tools/quad_engine.js, tools/sqrt_engine.js and calculators/bcd-converter/index.html, all already in the repo)
  tests/pyth_test.js, tests/pyth_vectors.json, tests/gen_pyth_vectors.py   10,053 checks against independent vectors (Fractions, sympy, mpmath, Python decimal)

TESTS
  node tests/pyth_test.js          -> pyth_test: 10053 checks, 0 failed
  tests/ci_suite.js picks up tests/*_test.js automatically.

TO ADD TO THE FULL SUITE (not done here)
  sitemap.xml, search-index.js, sw.js precache list, category hub (Mathematics > Geometry), master register / site_pages.json, internal links.

NOTE ON AN EXISTING PAGE
  calculators/pythagorean-theorem/ already exists (quick three-side solver with angles, area, perimeter). This new page has the same H1.
  Decide whether the new page replaces it (add a redirect and keep one canonical page) or whether the old page is retitled, to avoid two pages competing for one search term.

DECISIONS TAKEN
  Slug: pythagorean-theorem-calculator (the CEO note suggests /geometry/pythagorean-theorem-calculator/; move it if the geometry section is created).
  Default decimal places: 4 (the concept in the CEO note shows 5.0000 m). Range 0 to 50.
  Each side may be up to 10^15 in its own unit. Zero, negative and unreadable values are refused.
  A leg equal to or longer than the hypotenuse is refused with an explanation (never zero, never imaginary).
  Three filled sides are refused and the user is pointed to Mode 02 (Right Triangle Checker).
