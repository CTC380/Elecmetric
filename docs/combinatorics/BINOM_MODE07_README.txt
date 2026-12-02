Elecmetric Permutation & Combination Calculator - Mode 07: Binomial Coefficient & Pascal's Triangle
=====================================================================================================
Page:    calculators/binomial-coefficient-pascals-triangle/index.html  (standalone, engine and script inlined)
Inputs:  n (row, 0 to 5000) and optional k. With k: C(n,k) exact, working, Pascal parents, hockey stick, 11 checks.
         Without k: the whole row. Always: row sum 2^n, middle entry, odd count (Lucas).
Shows:   Pascal's triangle rows 0..min(n,30) with the entry and its parents highlighted; full row table for n<=100;
         binomial expansion (x+y)^n for n<=20; history (localStorage), copy exact, download .txt, reset, clear.
Source:  tools/combo_engine.js (solveBinom, shared by Modes 01-07), tools/combo_modes.js (Mode 07 link now live),
         tools/binom_client.js, tools/binom_page.js (rebuild: node tools/binom_page.js), tools/gen_binom_vectors.py.
Tests:   node tests/binom_test.js (9,981 checks vs Python math.comb, polynomial-convolution rows, itertools, sha256).
         Modes 01-06 suites re-run after the engine change: all pass. Pages for Modes 01-06 rebuilt (mode strip links to Mode 07).
Not done (add in your suite): engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, categories hub.
Mode 08 (Combinatorial Probability) is still plain "(coming)" text in the strip, so there is no dead link.
