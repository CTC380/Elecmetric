Elecmetric Permutation & Combination Calculator - all 8 modes in one package
============================================================================
Pages (each standalone, engine and script inlined; mode strip links all eight):
  01 calculators/permutation-calculator/                          nPr
  02 calculators/combination-calculator/                          nCr
  03 calculators/permutation-combination-with-repetition/         n^r and C(n+r-1, r)
  04 calculators/factorial-calculator/                            n!, double factorial, trailing zeros, Stirling
  05 calculators/circular-permutation-calculator/                 circular, necklaces/bracelets, seating
  06 calculators/repeated-letter-permutation-calculator/          words and multisets
  07 calculators/binomial-coefficient-pascals-triangle/           C(n,k), Pascal's triangle, expansion
  08 calculators/combinatorial-probability-calculator/            hypergeometric, binomial, dice, birthday, ratio
Shared engine (the one file all modes use):
  tools/combo_engine.js   exact BigInt engine, UMD global COMBO; solve, solveComb, solveRep, solveFact, solveCirc, solveMulti, solveBinom, solveProb
  tools/combo_modes.js    mode strip (all eight are live links)
Per-mode source:  tools/<mode>_client.js (page script) and tools/<mode>_page.js (page builder; run: node tools/<mode>_page.js)
  modes: perm, comb, rep, fact, circ, multi, binom, prob. Pages are built from the shell calculators/bcd-converter/index.html (must be present in the repo).
Tests (node tests/<mode>_test.js), vectors in tests/<mode>_vectors.json, generators tools/gen_<mode>_vectors.py (Python math/fractions/itertools):
  perm 1,351  comb 1,312  rep 1,174  fact 1,256  circ 1,723  multi 1,212  binom 9,981  prob 11,349 checks, all passing.
  Run all: for m in perm comb rep fact circ multi binom prob; do node tests/${m}_test.js | tail -1; done
Not done (add in your suite): engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, categories hub, README test list.
Per-mode notes: PERM_MODE01_README.txt ... PROB_MODE08_README.txt.
