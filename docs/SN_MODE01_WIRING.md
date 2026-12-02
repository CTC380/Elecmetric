# Scientific Notation Calculator, Modes 01 to 05: files and wiring (single package)

Unzip over the project root; nothing existing is overwritten except `tools/` and `tests/` files named `sn_*`. Engines are `tools/sn_conv_engine.js` (Mode 01, required by all others), `sn_arith_engine.js` (02), `sn_eng_engine.js` (03), `sn_sig_engine.js` (04), `sn_ena_engine.js` (05, needs 01, 02 and 03). `tools/build_sn_pages.sh` rebuilds all five pages; `tests/run_sn_tests.sh` runs all five test files (24,379 checks). Each built page is self-contained (its engines are inlined), so a page works on its own.

Built against Elecmetric v1.99.115 (ci-gate). Unzip over the project root; nothing existing is overwritten.

| File | Role |
|---|---|
| `tools/sn_conv_engine.js` | Engine, no DOM. Exact decimal (sign, digit string, power of ten); `SciNotation.run({v, unit, sig})` |
| `tools/sn_conv_client.js` | Page script |
| `tools/sn_conv_page.js` | Builds the page: `node tools/sn_conv_page.js` |
| `tools/sn_modes.js` | Shared Mode 01-05 strip. Set the fifth field of a mode to `true` when you add it |
| `calculators/scientific-notation-calculator/index.html` | Built page (also usable on its own) |
| `tests/sn_conv_test.js` | Run: `node tests/sn_conv_test.js` (3,448 checks) |
| `tests/gen_sn_conv_vectors.py` / `sn_conv_vectors.json` | 283 independent vectors (Python Decimal and exact Fraction, which must agree) |

## Not done, so nothing in your suite changes until you decide
Version bump, `sw.js` cache list, `search-index.js`, `sitemap.xml`, `tools/site_pages.json`, All Tools register, `docs/` counts, and adding `sn_conv_test.js` to `run_tests.js` / `ci_suite.js`. Copy the entries the Log Solver (`calculators/log-solver/`) has in each of those. The page builder reads its style from `calculators/log-solver/index.html` and its shell from `calculators/bcd-converter/index.html`, so rebuild after any change to those. I did not run the full suite, the deploy guard or the link-graph test.

## Behaviour to know
- Rounding is half-up (away from zero on a tie), once, at output; asking for more figures than typed pads zeros (1.5 to 4 sf is 1.500).
- Trailing zeros of a whole number are not counted as significant (1500 = 2 sf, flagged as ambiguous).
- Limits: 1000 digits, exponent within +-100000, plain decimal printed up to 400 characters.
- Unit is text only (no unit conversion); it merges with the SI prefix (4.7 uF).
- Capital E is the exponent letter, so exa cannot be typed as a letter.
- Ids on the page are `nu-*`, as in the Log Calculator modes.


## Mode 02 (Scientific Arithmetic), added
| File | Role |
|---|---|
| `tools/sn_arith_engine.js` | Engine (BigInt, exact); uses `sn_conv_engine.js`. `SciArith.run({op, a, b, sig})`, ops: add, sub, mul, div, pow, sqrt, recip, square |
| `tools/sn_arith_client.js` / `tools/sn_arith_page.js` | Page script / builder: `node tools/sn_arith_page.js` |
| `calculators/scientific-notation-arithmetic/index.html` | Built page |
| `tests/sn_arith_test.js` (3,927 checks), `tests/gen_sn_arith_vectors.py`, `tests/sn_arith_vectors.json` (368 independent vectors) | Tests |

`tools/sn_modes.js` now links Mode 02, so the Mode 01 page was rebuilt (included). Register Mode 02 the same way as Mode 01.
Behaviour: Exact flag means the answer terminates mathematically; selecting significant figures rounds the display only. Division, reciprocal, negative powers and square roots that do not terminate, and results over 1000 digits, are computed from exact digits to the chosen figures (15 on automatic), truncated once then rounded half-up, and labelled Rounded. Power exponent -1000 to 1000; result exponent within +-100000.


## Mode 03 (Engineering Notation Converter), added
| File | Role |
|---|---|
| `tools/sn_eng_engine.js` | Engine; uses `sn_conv_engine.js`. `SciEng.run({v, unit, sig, target, range})` |
| `tools/sn_eng_client.js` / `tools/sn_eng_page.js` | Page script / builder: `node tools/sn_eng_page.js` |
| `calculators/engineering-notation-converter/index.html` | Built page |
| `tests/sn_eng_test.js` (3,287 checks), `tests/gen_sn_eng_vectors.py`, `tests/sn_eng_vectors.json` (310 independent vectors) | Tests |

`tools/sn_modes.js` now links Mode 03, so the Mode 01 and 02 pages were rebuilt (included). Register Mode 03 the same way as Modes 01 and 02.
Behaviour: the number box reads a typed prefix and unit (4.7uF, 2.2 kohm, 5 MHz, 3 cm); the unit box may hold a prefix and unit (mA). A bare prefix letter with no unit is a prefix (10m is milli), as in Mode 01; with the unit box set to m, 5 is five metres. Centi, deci, deca and hecto are read only before a unit. Unknown text in the unit box (rpm) is kept as typed with no prefix attached; in the number box it is refused. The prefix ladder always includes the engineering row, even outside the pico-to-tera range.


## Mode 04 (Significant Figures & Numerical Precision), added
| File | Role |
|---|---|
| `tools/sn_sig_engine.js` | Engine (BigInt error arithmetic); uses `sn_conv_engine.js`. `SciSig.run({v, mode: 'sig'|'dp', n, method, trail})` |
| `tools/sn_sig_client.js` / `tools/sn_sig_page.js` | Page script / builder: `node tools/sn_sig_page.js` |
| `calculators/significant-figures-calculator/index.html` | Built page |
| `tests/sn_sig_test.js` (7,444 checks), `tests/gen_sn_sig_vectors.py`, `tests/sn_sig_vectors.json` (1,541 rounding vectors, 35 typed-number vectors) | Tests |

`tools/sn_modes.js` now links Mode 04, so the Mode 01 to 03 pages were rebuilt (included). Register Mode 04 the same way as the others.
Behaviour: eight rounding methods (half-away is the Mode 01 to 03 rule; half-up toward +inf; half-down toward zero; half-even; truncate; ceiling; floor; away). Significant figures 1 to 100; decimal places -100 to 100 (negative rounds to tens, hundreds). The digit count is preserved (1.5 to 4 sf is 1.500; a carry renormalises: 9.995 to 3 sf is 10.0 = 1.00 x 10^1). Trailing zeros of a whole number typed without a point are not significant by default (setting available). The rounding error is exact; the relative error is shown to 4 figures.


## Mode 05 (Engineering Numerical Analysis), added: the last mode
| File | Role |
|---|---|
| `tools/sn_ena_engine.js` | Engine; uses `sn_conv_engine.js`, `sn_arith_engine.js` and `sn_eng_engine.js`. `SciEna.analyse({v, unit, quantity, sig})` and `SciEna.calculate({fn, values, sig})` |
| `tools/sn_ena_client.js` / `tools/sn_ena_page.js` | Page script / builder: `node tools/sn_ena_page.js` |
| `calculators/engineering-numerical-analysis/index.html` | Built page |
| `tests/sn_ena_test.js` (6,263 checks), `tests/gen_sn_ena_vectors.py`, `tests/sn_ena_vectors.json` (352 calculation vectors, 220 unit-ladder vectors) | Tests |
| `tools/sn_eng_engine.js` (changed) | `V/m` added to the known units so kV/m can be typed. Included in the Mode 05 zip; Mode 03's tests still pass (3,289) |

`tools/sn_modes.js` now links all five modes (Mode 01 to 04 pages rebuilt and included). Register Mode 05 the same way as the others.
Behaviour: two parts on one page. Analyse a quantity (11 quantities; unit ladders; 1 Wh = 3600 J and 1 Ah = 3600 C exact; E-notation row added so the five forms of the brief appear). Calculate (17 formulas: Ohm's law x3, power x3, energy, RC, Xc, XL, resonance, Q = I t, Q = C V, E = V / d, parallel R, series C, voltage divider). Each input needs its unit to be of the right quantity or no unit (base unit assumed). Formulas with pi (60 digits) or a square root are computed with 40 internal digits and rounded half-up once to 15 figures (or your choice), flagged rounded. A bare m after a distance means metres; after a resistance it means milli.
