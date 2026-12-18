# ECVR: Laplace Transform Reference Tool (Standard Pairs, F(s) at a Complex s, Time Delay, Initial and Final Value)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | laplace-transform |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/laplace-transform/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | b1950f26ab5d7455 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | F(s) = ∫ f(t) e^(−st) dt from 0 to ∞, s = σ + jΩ     Delay: K f(t − T) u(t − T) ↔ K e^(−sT) F(s)     Linearity: K f(t) ↔ K F(s); Step 1/s     Ramp 1/s²     tⁿ n!/s^(n+1)     e^(−at) 1/(s + a)     t e^(−at) 1/(s + a)²     tⁿ e^(−at) n!/(s + a)^(n+1); sin ωt ω/(s² + ω²)     cos ωt s/(s² + ω²)     e^(−at) sin ωt ω/((s + a)² + ω²)     e^(−at) cos ωt (s + a)/((s + a)² + ω²); Initial value f(0+) = lim sF(s) as s → ∞     Final value f(∞) = lim sF(s) as s → 0, only if every pole of sF(s) is in the left half-plane |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): F(s)=∫f(t)e^(−st)dt; standard pairs, delay theorem and initial/final value theorems. |
| Reference | F(s) = ∫ f(t) e^(−st) dt from 0 to ∞, s = σ + jΩ Delay: K f(t − T) u(t − T) ↔ K e^(−sT) F(s) Linearity: K f(t) ↔ K F(s) Step 1/s Ramp 1/s² tⁿ n!/s^(n+1) e^(−at) 1/(s + a) t e^(−at) 1/(s + a)² tⁿ e^(−at) n!/(s + a)^(n+1) sin ωt ω/(s² + ω²) cos ωt s/(s² + ω²) e^(−at) sin ωt ω/((s + a)² + ω²) e^(−at) cos ωt (s + a)/((s + a)² + ω²) Initial value f(0+) = lim sF(s) as s → ∞ Final value f(∞) = lim sF(s) as s → 0, only if every pole of sF(s) is in the left half-plane |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook Laplace transform (defining integral, standard transform pairs, linearity, the second shifting theorem for a time delay, the initial and final value theorems, region of convergence); no governing standard, so this is a scope screen to confirm. |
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

- A table lookup for ten one-sided transform pairs with real constants, an amplitude K and one optional time delay. Sums, products of different forms, transforms of derivatives or integrals and the inverse transform of a general ratio of polynomials are not handled
- The transform is the one-sided Laplace transform: the function is zero before t = 0 (or before the delay T). The value at a single instant has no effect on F(s)
- F(s) is evaluated at one point s = σ + jΩ with σ above the abscissa of convergence. It is not a frequency response unless the poles are in the left half-plane and σ is allowed to go to 0, which this tool does not do
- The final value is given only for the step (K) and for the forms with e^(−at) (0). The ramp, tⁿ, sine and cosine have no final value, because their poles are at the origin or on the imaginary axis, so the final value theorem cannot be used
- The numerical check is Simpson integration of K f(t − T) e^(−st) from T over a length of 60 / (σ − abscissa), at least 120 points per cycle of the fastest oscillation, so it is a cross-check of the table, not a second method for a point close to the abscissa of convergence

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| ft | Time function f(t) for t ≥ 0 | choice | 8 | one of 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 |
| K | Amplitude K multiplying the function | (none) | 1 | no minimum, no maximum |
| a | Decay rate a (1/s) | (none) | 2 | > 0, no maximum |
| w | Angular frequency ω (rad/s) | (none) | 3 | > 0, no maximum |
| n | Power n (whole number, 1 to 8) | (none) | 2 | >= 1, <= 8 |
| T0 | Time delay T (s) | (none) | 0 | >= 0, no maximum |
| sig | Real part σ of s (1/s) | (none) | 3 | no minimum, no maximum |
| om | Imaginary part Ω of s (rad/s) | (none) | 2 | no minimum, no maximum |
| t | Time t at which to read f(t) (s) | (none) | 0.5 | >= 0, no maximum |

## Output units

- Fre: F(s), real part
- Fim: F(s), imaginary part (coefficient of j)
- Fmag: F(s), magnitude |F|
- Fph: F(s), phase angle (degrees)
- sc: Abscissa of convergence (F(s) exists for σ above this)
- fval: Time function f(t) at the chosen time
- f0: Initial value f(0+)
- fv: Final value f(∞) (only where it exists)
- dF: Check: difference between the numerical integral and F(s)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (12 reference, 0 unit, 13 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 66 of 66 passed |
| ETAF boundary, invalid and extreme tests | 27 of 27 passed (5 boundary, 8 extreme, 13 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 66)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"ft":8,"K":-1.27,"a":1.368,"w":2.744,"n":2,"T0":0,"sig":2.936,"om":0,"t":0.924}` | `{"Fre":"-0.1337562916","Fim":"0","Fmag":"0.1337562916","Fph":"180","fval":"-0.2044020431","f0":"0","fv":"0"}` | `{"Fre":"-0.1337562916","Fim":"0","Fmag":"0.1337562916","Fph":"180","fval":"-0.2044020431","f0":"0","fv":"0"}` |
| `{"ft":2,"K":1.01,"a":4.716,"w":1.239,"n":3,"T0":0.56,"sig":4.41,"om":0,"t":0.381}` | `{"Fre":"0.004394510863","Fim":"0","Fmag":"0.004394510863","Fph":"0","fval":"0","f0":"0"}` | `{"Fre":"0.004394510863","Fim":"0","Fmag":"0.004394510863","Fph":"0","fval":"0","f0":"0"}` |
| `{"ft":6,"K":1,"a":2,"w":4.5,"n":2,"T0":1.5,"sig":0.8,"om":-3,"t":4}` | `{"Fre":"0.01801906722","Fim":"-0.1041570511","Fmag":"0.1057042009","Fph":"-80.18503341","fval":"-0.9678079975","f0":"0"}` | `{"Fre":"0.01801906722","Fim":"-0.1041570511","Fmag":"0.1057042009","Fph":"-80.18503341","fval":"-0.9678079975","f0":"0"}` |

## Limitations: what is not checked

- Sums or products of different forms, transforms of derivatives, integrals or convolutions, and the inverse transform of a general ratio of polynomials; partial-fraction work is not done here.
- Use as a frequency response: F(s) is read at one point with σ above the abscissa of convergence, not along the imaginary axis.
- A point very close to the abscissa of convergence, where the transform is large and the numerical check converges slowly.

## Open evidence gaps

- None recorded.
