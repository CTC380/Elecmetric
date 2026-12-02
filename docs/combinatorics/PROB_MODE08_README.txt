Elecmetric Permutation & Combination Calculator - Mode 08: Combinatorial Probability (final mode)
==================================================================================================
Page:    calculators/combinatorial-probability-calculator/index.html  (standalone, engine and script inlined)
Kinds:   1 Draw without replacement (hypergeometric: N, K, n, k)   2 Repeated independent trials (binomial: n, p, k; p as 1/6, 0.25 or 25%)
         3 Sum of dice (dice, faces, sum)   4 Shared birthday (people, days, default 365; also the 50% threshold)   5 Favourable over possible outcomes
         Events for kinds 1-3: exactly / at least / at most.
Output:  exact reduced fraction, decimal (12 significant digits), percentage, "1 in X" odds, opposite event, working, full distribution with bars
         (up to 61 rows around the target), 4-7 independent checks, history (localStorage), copy percentage/decimal/fraction, download .txt.
Limits:  hypergeometric N<=2000, binomial n<=1000, dice<=100 with <=100 faces, birthday people<=5000 and days<=1,000,000. All exact BigInt.
Source:  tools/combo_engine.js (solveProb, shared by Modes 01-08), tools/combo_modes.js (all 8 modes now live links),
         tools/prob_client.js, tools/prob_page.js (rebuild: node tools/prob_page.js), tools/gen_prob_vectors.py.
Tests:   node tests/prob_test.js (11,349 checks vs Python Fraction/math.comb, itertools brute force, convolution). Suites 01-07 re-run: all pass.
         Pages for Modes 01-07 were rebuilt so every mode strip links to Mode 08. Older tests that asserted "no link to an unbuilt mode" now assert the Mode 08 link.
Not done (add in your suite): engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, categories hub, README test list.
