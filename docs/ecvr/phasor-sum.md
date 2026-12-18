# ECVR: Phasor Sum and Difference (Polar Inputs)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | phasor-sum |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/phasor-sum/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 79b17a3c2d5db6a9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Re = Σ sₖ mₖ cos θₖ     Im = Σ sₖ mₖ sin θₖ     \|R\| = √(Re² + Im²)     θ = atan2(Im, Re)     sₖ = +1 for an added phasor, −1 for a subtracted one |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Vector addition in rectangular components then conversion to polar with atan2. |
| Reference | Re = Σ sₖ mₖ cos θₖ Im = Σ sₖ mₖ sin θₖ \|R\| = √(Re² + Im²) θ = atan2(Im, Re) sₖ = +1 for an added phasor, −1 for a subtracted one |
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

- Angles are in degrees, counter-clockwise from the reference axis; the resultant angle is given from −180° to 180° (atan2)
- All phasors have the same frequency and the same kind of value (all RMS or all peak)
- Magnitudes are plain numbers: enter volts, amps or any one quantity in one consistent unit
- Phasor 1 is always added; a magnitude of 0 leaves a phasor out

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| m1 | Phasor 1 magnitude | (none) | 10 | >= 0, no maximum |
| t1 | Phasor 1 angle (degrees) | (none) | 30 | no minimum, no maximum |
| s2 | Phasor 2 is | choice | 1 | one of 1, -1 |
| m2 | Phasor 2 magnitude | (none) | 5 | >= 0, no maximum |
| t2 | Phasor 2 angle (degrees) | (none) | -45 | no minimum, no maximum |
| s3 | Phasor 3 is | choice | 1 | one of 1, -1 |
| m3 | Phasor 3 magnitude | (none) | 0 | >= 0, no maximum |
| t3 | Phasor 3 angle (degrees) | (none) | 0 | no minimum, no maximum |

## Output units

- mag: Resultant magnitude
- ang: Resultant angle (degrees)
- re: Resultant real part
- im: Resultant imaginary part (coefficient of j)
- angr: Resultant angle (radians)
- arith: Sum of the magnitudes (all in phase)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 18 of 18 passed (9 reference, 0 unit, 9 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 36 of 36 passed |
| ETAF boundary, invalid and extreme tests | 19 of 19 passed (3 boundary, 6 extreme, 9 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 36)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"m1":419.532,"t1":212.18,"s2":1,"m2":451.566,"t2":-167.45,"s3":1,"m3":115.506,"t3":-258.71}` | `{"re":"-818.4729361","im":"-208.285349","mag":"844.5594909","ang":"-165.722403","angr":"-2.892401576","arith":"986.604"}` | `{"re":"-818.4729361","im":"-208.285349","mag":"844.5594909","ang":"-165.722403","angr":"-2.892401576","arith":"986.604"}` |
| `{"m1":222.466,"t1":-199.7,"s2":-1,"m2":60.148,"t2":-16.27,"s3":-1,"m3":40.849,"t3":-74.61}` | `{"re":"-278.0252143","im":"131.227771","mag":"307.4390146","ang":"154.7327114","angr":"2.700595275","arith":"323.463"}` | `{"re":"-278.0252143","im":"131.227771","mag":"307.4390146","ang":"154.7327114","angr":"2.700595275","arith":"323.463"}` |
| `{"m1":11000,"t1":0,"s2":-1,"m2":11000,"t2":-120,"s3":1,"m3":0,"t3":0}` | `{"mag":"19052.55888","ang":"30","re":"16500","im":"9526.279442"}` | `{"mag":"19052.55888","ang":"30","re":"16500","im":"9526.279442"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
