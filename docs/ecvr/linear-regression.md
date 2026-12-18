# ECVR: Linear Regression (Line of Best Fit)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | linear-regression |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/linear-regression/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 66557731792cac44 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | m = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)²     c = ȳ − m x̄     r = Σ(x − x̄)(y − ȳ) / √(Σ(x − x̄)² Σ(y − ȳ)²)     r² = r × r     standard error = √(Σ(y − m x − c)² / (n − 2)) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Slope and intercept minimise Σ(y−mx−c)²; r is the Pearson correlation. |
| Reference | m = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)² c = ȳ − m x̄ r = Σ(x − x̄)(y − ȳ) / √(Σ(x − x̄)² Σ(y − ȳ)²) r² = r × r standard error = √(Σ(y − m x − c)² / (n − 2)) |
| Method basis | textbook |
| Standard and edition | Not applicable: Pure mathematics or statistics; no electrical standard governs the method |
| Calculation author | Elecmetric project (author) |
| Technical reviewer | Rahul Sharma, Electrical Engineer (Elecmetric; Internal reviewer) |
| Review date | 2026-12-14 |
| Next review date | 2028-12-14 |
| Test status | Pass |

## Public statuses

| Status | Awarded |
|---|---|
| Formula Documented | Yes |
| Formula Checked | No |
| Tests Passed | Yes |
| Technical Peer-Reviewed | Yes |
| Standards Referenced | No |

## Assumptions

- The relation is assumed to be a straight line, and the line is the one that makes the sum of the squared vertical distances from the points as small as possible; x is treated as exact and y as the measured quantity
- At least two points are needed and the x values must not all be the same, because then the slope is not defined
- With exactly two points the line passes through both, so r² is 1 and the standard error is not defined; a warning is shown
- r² near 1 means the points lie close to the line; it does not prove that the relation is a straight line, so look at the points as well
- If the y values are all equal the line is level and r is not defined, and a warning is shown
- A chosen x outside the entered points is extrapolation and is less reliable

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| x1 | Point 1: x | (none) | 0 | >= -1000000000000, <= 1000000000000 |
| y1 | Point 1: y | (none) | 4 | >= -1000000000000, <= 1000000000000 |
| x2 | Point 2: x | (none) | 25 | >= -1000000000000, <= 1000000000000 |
| y2 | Point 2: y | (none) | 8.1 | >= -1000000000000, <= 1000000000000 |
| x3 | Point 3: x | (none) | 50 | >= -1000000000000, <= 1000000000000; optional |
| y3 | Point 3: y | (none) | 11.9 | >= -1000000000000, <= 1000000000000; optional |
| x4 | Point 4: x | (none) | 75 | >= -1000000000000, <= 1000000000000; optional |
| y4 | Point 4: y | (none) | 16.2 | >= -1000000000000, <= 1000000000000; optional |
| x5 | Point 5: x | (none) | 100 | >= -1000000000000, <= 1000000000000; optional |
| y5 | Point 5: y | (none) | 19.9 | >= -1000000000000, <= 1000000000000; optional |
| x6 | Point 6: x | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| y6 | Point 6: y | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| x7 | Point 7: x | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| y7 | Point 7: y | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| x8 | Point 8: x | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| y8 | Point 8: y | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| x9 | Point 9: x | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| y9 | Point 9: y | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| x10 | Point 10: x | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| y10 | Point 10: y | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| xp | x to predict y at (optional) | (none) |  | >= -1000000000000, <= 1000000000000; optional |

## Output units

- m: Slope m
- c: Intercept c (y at x = 0)
- r: Correlation coefficient r
- r2: Coefficient of determination r²
- see: Standard error of the fit (n − 2)
- n: Number of points
- xbar: Mean of x
- ybar: Mean of y
- yp: y at the chosen x

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 33 of 33 passed (8 reference, 0 unit, 25 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 34 of 34 passed |
| ETAF boundary, invalid and extreme tests | 106 of 106 passed (63 boundary, 21 extreme, 21 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 34)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"x1":-31,"y1":-45.811,"x2":-25,"y2":-33.748,"x3":59,"y3":137.325,"x4":-36,"y4":-57.898,"x5":3,"y5":23.173,"x6":71,"y6":164.654,"x7":"","y7":"","x8":"","y8":"","x9":"","y9":"","x10":"","y10":"","xp":""}` | `{"m":"2.059468045","c":"17.20946836","n":"6","xbar":"6.833333333","ybar":"31.2825","r2":"0.99988623","r":"0.9999431134","see":"1.158954756"}` | `{"m":"2.059468045","c":"17.20946836","n":"6","xbar":"6.833333333","ybar":"31.2825","r2":"0.99988623","r":"0.9999431134","see":"1.158954756"}` |
| `{"x1":85,"y1":35.035,"x2":-33,"y2":-7.676,"x3":22,"y3":11.525,"x4":81,"y4":36.163,"x5":100,"y5":42.845,"x6":74,"y6":35.893,"x7":-31,"y7":-12.95,"x8":72,"y8":28.36,"x9":"","y9":"","x10":"","y10":"","xp":139.47}` | `{"m":"0.4012945388","c":"2.58950258","n":"8","xbar":"46.25","ybar":"21.149375","r2":"0.9860762579","r":"0.9930137249","see":"2.743986495","yp":"58.55805191"}` | `{"m":"0.4012945388","c":"2.58950258","n":"8","xbar":"46.25","ybar":"21.149375","r2":"0.9860762579","r":"0.9930137249","see":"2.743986495","yp":"58.55805191"}` |
| `{"x1":1000000,"y1":2000000,"x2":2000000,"y2":4100000,"x3":3000000,"y3":5900000,"x4":"","y4":"","x5":"","y5":"","x6":"","y6":"","x7":"","y7":"","x8":"","y8":"","x9":"","y9":"","x10":"","y10":"","xp":""}` | `{"m":"1.95","c":"100000","n":"3","xbar":"2000000","ybar":"4000000","r2":"0.9980314961","r":"0.9990152632","see":"122474.4871"}` | `{"m":"1.95","c":"100000","n":"3","xbar":"2000000","ybar":"4000000","r2":"0.9980314961","r":"0.9990152632","see":"122474.4871"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
