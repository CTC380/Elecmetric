# ECVR: Derivative and Integral Calculator (Polynomial, Sine, Exponential and Power Functions)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | derivative-integral |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/derivative-integral/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | cf953f3984a6a688 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Cubic: f′ = 3a x² + 2b x + c     f″ = 6a x + 2b     F = a x⁴/4 + b x³/3 + c x²/2 + d x; Sine: f′ = a b cos(b x + c)     f″ = −a b² sin(b x + c)     F = −(a/b) cos(b x + c) + d x; Exponential: f′ = a b e^(b x)     f″ = a b² e^(b x)     F = (a/b) e^(b x) + d x; Power: f′ = a b x^(b−1)     f″ = a b (b−1) x^(b−2)     F = a x^(b+1)/(b+1) + d x (a ln x + d x when b = −1); Integral = F(hi) − F(lo)     Mean = Integral / (hi − lo) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Standard derivative and antiderivative rules applied term by term. |
| Reference | Cubic: f′ = 3a x² + 2b x + c f″ = 6a x + 2b F = a x⁴/4 + b x³/3 + c x²/2 + d x Sine: f′ = a b cos(b x + c) f″ = −a b² sin(b x + c) F = −(a/b) cos(b x + c) + d x Exponential: f′ = a b e^(b x) f″ = a b² e^(b x) F = (a/b) e^(b x) + d x Power: f′ = a b x^(b−1) f″ = a b (b−1) x^(b−2) F = a x^(b+1)/(b+1) + d x (a ln x + d x when b = −1) Integral = F(hi) − F(lo) Mean = Integral / (hi − lo) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook calculus (power rule, derivative and integral of sine and exponential functions, fundamental theorem of calculus, Simpson's rule); no governing standard |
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

- The function is one of the four forms shown, with real coefficients; sums or products of different forms are not handled
- The sine takes its angle in radians
- The power function is defined for x above 0 only, so the point and both limits must be above 0; this keeps non-integer and negative exponents real and avoids the singularity at 0
- The integral is the signed area between the curve and the x axis: parts below the axis count as negative
- The mean value is the integral divided by the interval length; it is not the RMS value, which needs the integral of the square

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| ft | Function | choice | 1 | one of 1, 2, 3, 4 |
| a | Coefficient a (x³ term, amplitude or multiplier) | (none) | 1 | no minimum, no maximum |
| b | Coefficient b (x² term, angular rate, rate or exponent) | (none) | -6 | no minimum, no maximum |
| c | Coefficient c (x term or phase in radians) | (none) | 11 | no minimum, no maximum |
| d | Constant d (offset) | (none) | -6 | no minimum, no maximum |
| x0 | Point x at which to find the value and derivatives | (none) | 1.5 | no minimum, no maximum |
| lo | Integral lower limit | (none) | 0 | no minimum, no maximum |
| hi | Integral upper limit | (none) | 3 | no minimum, no maximum |

## Output units

- f0: f(x) at the point
- df: First derivative f′(x) at the point
- d2f: Second derivative f″(x) at the point
- I: Definite integral between the limits
- mean: Mean value of f over the interval
- Isim: Integral by Simpson's rule (check)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (9 reference, 0 unit, 7 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 45 of 45 passed |
| ETAF boundary, invalid and extreme tests | 15 of 15 passed (7 extreme, 7 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 45)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"ft":1,"a":0.79,"b":-4.245,"c":7.376,"d":-4.869,"x0":-2.946,"lo":-1.697,"hi":1.015}` | `{"f0":"-83.63948278","df":"52.95657092","d2f":"-22.45404","I":"-29.84909188","mean":"-11.00630231","Isim":"-29.84909188"}` | `{"f0":"-83.63948278","df":"52.95657092","d2f":"-22.45404","I":"-29.84909188","mean":"-11.00630231","Isim":"-29.84909188"}` |
| `{"ft":3,"a":-0.326,"b":-2.485,"c":0,"d":3.788,"x0":0.656,"lo":0.81,"hi":2.389}` | `{"f0":"3.724137178","df":"0.1586991134","d2f":"-0.3943672968","I":"5.964070878","mean":"3.777118985","Isim":"5.964070878"}` | `{"f0":"3.724137178","df":"0.1586991134","d2f":"-0.3943672968","I":"5.964070878","mean":"3.777118985","Isim":"5.964070878"}` |
| `{"ft":4,"a":1,"b":3,"c":0,"d":0,"x0":2,"lo":3,"hi":1}` | `{"f0":"8","df":"12","d2f":"12","I":"-20","mean":"10","Isim":"-20"}` | `{"f0":"8","df":"12","d2f":"12","I":"-20","mean":"10","Isim":"-20"}` |

## Limitations: what is not checked

- Sums, products or compositions of different functions, and any function not of the four forms offered; there is no symbolic expression input.
- Integrals of the square of a function (RMS values), improper integrals, and functions with a singularity inside the interval.
- Power functions at or below zero, where a non-integer exponent is not real.

## Open evidence gaps

- None recorded.
