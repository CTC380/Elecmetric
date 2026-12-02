Permutation & Combination Calculator - Mode 06 (Repeated-Letter & Multiset Permutations)
Page:    calculators/repeated-letter-permutation-calculator/index.html
Source:  tools/combo_engine.js (adds solveMulti, parseMulti, multisetLen, previewMulti2 - REPLACES earlier copy), tools/combo_modes.js (Mode 06 link enabled),
         tools/multi_client.js, tools/multi_page.js (rebuild: node tools/multi_page.js)
Also refreshed (mode strip now links Mode 06): the Mode 01-05 pages under calculators/
Tests:   tests/multi_test.js (1,212 checks), tools/gen_multi_vectors.py + tests/multi_vectors.json (distinct itertools.permutations of real words, distinct r-length sequences,
         Python math.factorial, sha256 of large values); circ 1,723, fact 1,256, perm 1,351, comb 1,312, rep 1,174 still pass
Not yet wired into the suite: engine.js registry, search-index.js, sitemap.xml, sw.js, home-data.js, categories hub, README test list.
