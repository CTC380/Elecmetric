Permutation & Combination Calculator - Mode 04 (Factorial)
Page:    calculators/factorial-calculator/index.html
Source:  tools/combo_engine.js (adds solveFact, dfact, trailingZeros; fact() now uses binary splitting and group() is linear - REPLACES earlier copy; 20000! takes ~130 ms),
         tools/combo_modes.js (Mode 04 link enabled), tools/fact_client.js, tools/fact_page.js (rebuild: node tools/fact_page.js)
Also refreshed (mode strip now links Mode 04): calculators/permutation-calculator, combination-calculator, permutation-combination-with-repetition
Tests:   tests/fact_test.js (1,256 checks), tools/gen_fact_vectors.py + tests/fact_vectors.json (Python math.factorial/perm/comb, loop double factorial, sha256 of large values);
         perm_test.js 1,351, comb_test.js 1,312, rep_test.js 1,174 still pass
Not yet wired into the suite: engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, categories hub, README test list.
