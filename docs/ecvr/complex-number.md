# ECVR: Complex Numbers (Rectangular and Polar)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | complex-number |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/complex-number/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | b4daca93d80ccef0 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Magnitude \|z\| = √(a² + b²)     Angle θ = atan2(b, a)     a = \|z\| cos θ     b = \|z\| sin θ     (a + jb)(c + jd) = (ac − bd) + j(ad + bc)     (a + jb) / (c + jd) = [(ac + bd) + j(bc − ad)] / (c² + d²) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Polar/rectangular conversion with atan2; product and quotient by distribution and conjugate multiplication. |
| Reference | Magnitude \|z\| = √(a² + b²) Angle θ = atan2(b, a) a = \|z\| cos θ b = \|z\| sin θ (a + jb)(c + jd) = (ac − bd) + j(ad + bc) (a + jb) / (c + jd) = [(ac + bd) + j(bc − ad)] / (c² + d²) |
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

- Angles are in degrees from −180° to 180°, measured from the positive real axis (atan2, so the quadrant is correct)
- j is the square root of −1; engineers write j instead of i
- The values are plain numbers: enter resistance, reactance, volts or amps in one consistent unit

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| a | z₁ real part (a) | (none) | 3 | no minimum, no maximum |
| b | z₁ imaginary part (b) | (none) | 4 | no minimum, no maximum |
| op | Operation | choice | 3 | one of 3, 4, 1, 2, 0 |
| c | z₂ real part (c) | (none) | 1 | no minimum, no maximum |
| d | z₂ imaginary part (d) | (none) | -2 | no minimum, no maximum |

## Output units

- mag: Result magnitude |z|
- ang: Result angle (degrees)
- re: Result real part
- im: Result imaginary part (coefficient of j)
- angr: Result angle (radians)
- m1: z₁ magnitude |z₁|
- a1: z₁ angle (degrees)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 18 of 18 passed (14 reference, 0 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 70 of 70 passed |
| ETAF boundary, invalid and extreme tests | 9 of 9 passed (4 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 70)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"a":487.055,"b":-456.771,"op":0,"c":4.142,"d":222.524}` | `{"re":"487.055","im":"-456.771","mag":"667.7292262","ang":"-43.16221392","angr":"-0.7533227453","m1":"667.7292262","a1":"-43.16221392"}` | `{"re":"487.055","im":"-456.771","mag":"667.7292262","ang":"-43.16221392","angr":"-0.7533227453","m1":"667.7292262","a1":"-43.16221392"}` |
| `{"a":-63.604,"b":71.292,"op":0,"c":-458.178,"d":-329.511}` | `{"re":"-63.604","im":"71.292","mag":"95.54066192","ang":"131.7381245","angr":"2.299264022","m1":"95.54066192","a1":"131.7381245"}` | `{"re":"-63.604","im":"71.292","mag":"95.54066192","ang":"131.7381245","angr":"2.299264022","m1":"95.54066192","a1":"131.7381245"}` |
| `{"a":-100,"b":-0.001,"op":0,"c":1,"d":1}` | `{"re":"-100","im":"-0.001","mag":"100","ang":"-179.999427","a1":"-179.999427"}` | `{"re":"-100","im":"-0.001","mag":"100","ang":"-179.999427","a1":"-179.999427"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
