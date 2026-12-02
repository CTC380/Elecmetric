# Elecmetric Z-Score & Normal Distribution Analyzer: Modes 01 to 07

Seven standalone pages (each one self-contained HTML file with its engines inlined, no network requests), the engines they are built from, the tests, and the independent reference vectors.

| Mode | Page | Engine | Test |
|---|---|---|---|
| 01 Raw Score to Z-Score | z-score-calculator.html | tools/zscore_engine.js (ZS) | tests/zscore_test.js |
| 02 Z-Score to Probability | z-score-to-probability.html | tools/zprob_engine.js (ZP) | tests/zprob_test.js |
| 03 Probability to Z-Score | probability-to-z-score.html | tools/zinv_engine.js (ZI) | tests/zinv_test.js |
| 04 Probability Between Two Values | probability-between-two-values.html | tools/zbetween_engine.js (ZB) | tests/zbetween_test.js |
| 05 Reverse Z-Score | reverse-z-score-calculator.html | tools/zreverse_engine.js (ZR) | tests/zreverse_test.js |
| 06 Z-Table & Critical Values | z-table-calculator.html | tools/ztable_engine.js (ZT) | tests/ztable_test.js |
| 07 Data & Outlier Analysis | z-score-outlier-analysis.html | tools/zdata_engine.js (ZD) | tests/zdata_test.js |

Shared by all modes: `tools/normal_engine.js` (global `NORM`: pdf, cdf, sf, central and two-tailed areas, area between, inverse cdf, inverse area-from-mean, log-tail) and `tools/zscore_engine.js` (global `ZS`: exact number parsing, rational arithmetic, probability formatting).
Every engine works in Node (`module.exports`) and in the browser (a global), so it can be dropped into the Elecmetric build pipeline unchanged.

## Run the tests (Node 16+; no packages needed)
    for t in zscore zprob zinv zbetween zreverse ztable zdata; do node tests/${t}_test.js; done

## Rebuild a page after editing an engine or template
    node tools/build_zscore_mode01.js      # also build_zprob_mode02.js, build_zinv_mode03.js, build_zbetween_mode04.js,
                                           # build_zreverse_mode05.js, build_ztable_mode06.js, build_zdata_mode07.js
Rebuild all seven if you change `normal_engine.js` or `zscore_engine.js`: each page carries its own inlined copy (the tests check this).

## Regenerate the reference vectors (needs Python with mpmath and scipy)
    python3 tests/gen_zscore_vectors.py   # and gen_zprob_vectors.py, gen_zinv_vectors.py, gen_zbetween_vectors.py,
                                          # gen_zreverse_vectors.py, gen_ztable_vectors.py, gen_zdata_vectors.py
The generators do not use the engines: they use exact fractions, mpmath at 60 to 80 digits, and scipy as a cross-check.

## Not done yet (left for your suite)
Search index, sitemap, navigation, canonical URLs and the shared site header/footer. The pages use a neutral navy/orange theme with light and dark modes through CSS variables on `:root`; swap those variables to match the suite.
