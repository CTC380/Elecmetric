# ECVR: Series RLC Impedance

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | impedance-rlc |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/impedance-rlc/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | f964ac82b3d6f8d8 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | X = XL − XC     \|Z\| = √(R² + X²)     φ = atan(X / R) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Series reactance X=XL−XC; \|Z\|=√(R²+X²); φ=atan(X/R). |
| Reference | X = XL − XC \|Z\| = √(R² + X²) φ = atan(X / R) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook circuit identity (Ohm's law, power, series/parallel, AC circuit theory); no governing standard |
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

- Series connection
- Sinusoidal, single frequency

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| R | Resistance | Ω | 10 | > 0, no maximum |
| L | Inductance | mH | 100 | > 0, no maximum |
| C | Capacitance | µF | 100 | > 0, no maximum |
| f | Frequency | Hz | 50 | > 0, no maximum |

## Output units

- Z: Impedance |Z| (Ω)
- phi: Phase angle (degrees, + inductive)
- pf: Power factor

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (2 reference, 4 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"R":17.251,"L":195.962,"C":889.565,"f":50}` | `{"Z":"60.49676674","phi":"73.43184215","pf":"0.2851557352"}` | `{"Z":"60.49676674","phi":"73.43184215","pf":"0.2851557352"}` |
| `{"R":89.653,"L":419.245,"C":412.928,"f":50}` | `{"Z":"153.0161176","phi":"54.13300781","pf":"0.5859055986"}` | `{"Z":"153.0161176","phi":"54.13300781","pf":"0.5859055986"}` |
| `{"R":106.022,"L":252.522,"C":26.634,"f":60}` | `{"Z":"106.1130674","phi":"-2.373917541","pf":"0.9991417894"}` | `{"Z":"106.1130674","phi":"-2.373917541","pf":"0.9991417894"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
