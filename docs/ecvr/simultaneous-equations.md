# ECVR: Simultaneous Equations Solver

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | simultaneous-equations |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/simultaneous-equations/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 1f060f2477335642 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | a₁x + b₁y = k₁ and a₂x + b₂y = k₂ give D = a₁b₂ − a₂b₁, x = (k₁b₂ − k₂b₁) / D, y = (a₁k₂ − a₂k₁) / D     For three unknowns D is the 3 × 3 determinant and each unknown is Dₓ / D (Cramer's rule)     D = 0: no single solution |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): x=(k1b2−k2b1)/D, y=(a1k2−a2k1)/D with D=a1b2−a2b1. |
| Reference | a₁x + b₁y = k₁ and a₂x + b₂y = k₂ give D = a₁b₂ − a₂b₁, x = (k₁b₂ − k₂b₁) / D, y = (a₁k₂ − a₂k₁) / D For three unknowns D is the 3 × 3 determinant and each unknown is Dₓ / D (Cramer's rule) D = 0: no single solution |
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

- The equations are linear: each unknown appears to the first power and is not multiplied by another unknown
- The determinant D must not be zero. If it is, the equations either contradict each other or repeat each other, and there is no single solution
- The answer is found by elimination with row swapping, which keeps its accuracy when a coefficient is small; the determinant is shown so you can check by Cramer's rule
- When D is very small compared with the size of the coefficients the system is close to having no solution and a small change in an input changes the answer a lot; a warning is shown
- The check error is the largest amount by which the left side of any equation differs from its constant when the answer is put back in

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Number of unknowns | choice | 2 | one of 2, 3 |
| a1 | Equation 1: coefficient of x | (none) | 2 | >= -1000000000000, <= 1000000000000 |
| b1 | Equation 1: coefficient of y | (none) | 3 | >= -1000000000000, <= 1000000000000 |
| c1 | Equation 1: coefficient of z | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| k1 | Equation 1: constant on the right | (none) | 13 | >= -1000000000000, <= 1000000000000 |
| a2 | Equation 2: coefficient of x | (none) | 1 | >= -1000000000000, <= 1000000000000 |
| b2 | Equation 2: coefficient of y | (none) | -1 | >= -1000000000000, <= 1000000000000 |
| c2 | Equation 2: coefficient of z | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| k2 | Equation 2: constant on the right | (none) | -1 | >= -1000000000000, <= 1000000000000 |
| a3 | Equation 3: coefficient of x | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| b3 | Equation 3: coefficient of y | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| c3 | Equation 3: coefficient of z | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| k3 | Equation 3: constant on the right | (none) |  | >= -1000000000000, <= 1000000000000; optional |

## Output units

- x: x
- y: y
- z: z (3 unknowns only)
- det: Determinant of the coefficients
- res: Largest check error (left side minus right side)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (7 reference, 0 unit, 18 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 43 of 43 passed |
| ETAF boundary, invalid and extreme tests | 61 of 61 passed (36 boundary, 12 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 43)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":2,"a1":5,"b1":9,"c1":"","k1":84,"a2":7,"b2":3,"c2":"","k2":12,"a3":"","b3":"","c3":"","k3":""}` | `{"x":"-3","y":"11","det":"-48"}` | `{"x":"-3","y":"11","det":"-48"}` |
| `{"n":3,"a1":1,"b1":6,"c1":4,"k1":57,"a2":0,"b2":8,"c2":2,"k2":66,"a3":-1,"b3":5,"c3":-8,"k3":27}` | `{"x":"5","y":"8","det":"-54","z":"1"}` | `{"x":"5","y":"8","det":"-54","z":"1"}` |
| `{"n":2,"a1":230,"b1":0.5,"c1":"","k1":229,"a2":0.4,"b2":11000,"c2":"","k2":10.5,"a3":"","b3":"","c3":"","k3":""}` | `{"x":"0.9956501775","y":"0.0009183399935","det":"2529999.8"}` | `{"x":"0.9956501775","y":"0.0009183399935","det":"2529999.8"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
