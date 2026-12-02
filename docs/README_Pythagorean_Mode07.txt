ELECMETRIC - Right Triangle & Engineering Geometry Calculator
Mode 07: Pythagorean Triples Generator   (adds to Modes 01 to 06; unzip into the repo root)

FILES
  calculators/pythagorean-triples-calculator/index.html      the finished page (self-contained: it needs no other engine)
  calculators/pythagorean-theorem-calculator/, right-triangle-checker/, right-triangle-calculator/, diagonal-calculator/, 3d-space-diagonal-calculator/, 3-4-5-right-angle-calculator/   Modes 01 to 06 pages REBUILT (strip now links Mode 07) - replace the earlier copies
  tools/pytriples_engine.js, tools/pytriples_client.js, tools/pytriples_page.js     engine, browser script, generator
  tools/pyth_modes.js      UPDATED: Mode 07 marked built - replace the earlier copy
  tests/pytriples_test.js, tests/pytriples_vectors.json, tests/gen_pytriples_vectors.py    2,739 checks against independent vectors
  Needs: tools/pyth_modes.js, tools/pyth_extra.css, tools/sqrt_extra.css and calculators/bcd-converter/index.html (page generation only). The page itself is integer-only: no Quad or square-root engine.

TESTS
  node tests/pytriples_test.js -> 2739 checks, 0 failed;  pysquare 12869;  pyspace 22372;  pydiag 18052;  pytri 16018;  pychk 8155;  pyth 10053;  check_site 25/25
  gen_pytriples_vectors.py needs numpy, sympy.

TO ADD TO THE FULL SUITE (not done here): sitemap.xml, search-index.js, sw.js precache list, category hub, master register, internal links.

BEHAVIOUR (all four CEO bullets plus Euclid)
  List: every triple with hypotenuse from a minimum to a maximum (up to 1,000,000), primitive / non-primitive / both, in order of hypotenuse, paged (10 to 500 rows), exact counts, copy and save as CSV.
  Search by a known side (up to 10^12): all triples with it as a leg (divisor pairs of x^2) and as the hypotenuse (primes 4k+1), with exact counts; first 300 of each shown.
  Euclid's formula: from m and n, with the primitive root, the scale and the multiples up to a chosen hypotenuse (additional integer combinations).
  Check / extend: three whole numbers in any order, whether they are a triple, primitive or not, its m and n, and its multiples.
  The seven triples in the CEO note are exactly the primitive triples with hypotenuse up to 41 (tested). Counts: 52 triples up to 100 (16 primitive); 1,980,642 up to one million (159,139 primitive).
  Decimals and fractions are refused (whole numbers only) with a pointer to the Pythagorean Solver.
