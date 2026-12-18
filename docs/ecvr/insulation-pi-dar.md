# ECVR: Polarisation Index and Dielectric Absorption Ratio

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | insulation-pi-dar |
| Calculator version | 1.0.0 |
| Division | 32 Testing and Measurement |
| Public page | /calculators/insulation-pi-dar/ |
| Risk category | B (Engineering): Test and measurement interpretation. [rule: division 32] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | 4bf29ca7fd8dd21f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | DAR = R60 / R30     PI = R600 / R60 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): DAR=R60/R30 and PI=R10min/R1min are defined ratios of timed readings. |
| Reference | DAR = R60 / R30 PI = R600 / R60 |
| Method basis | textbook |
| Standard and edition | IEC 60034-27-4, 2018 Ed 1.0 (public scope screened; licensed clause review pending) |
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
| Standards Referenced | Yes |

## Assumptions

- Same test voltage and temperature for all readings
- Readings taken after the insulation is fully discharged

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| R30 | Reading at 30 s | MΩ | 1000 | > 0, no maximum |
| R60 | Reading at 1 min | MΩ | 1500 | > 0, no maximum |
| R600 | Reading at 10 min | MΩ | 4500 | > 0, no maximum |

## Output units

- dar: DAR (60 s ÷ 30 s)
- pi: PI (10 min ÷ 1 min)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (2 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"R30":1341.132,"R60":1889.6549880000002,"R600":5158.7581172400005}` | `{"dar":"1.409","pi":"2.73"}` | `{"dar":"1.409","pi":"2.73"}` |
| `{"R30":1434.269,"R60":1772.756484,"R600":2980.003649604}` | `{"dar":"1.236","pi":"1.681"}` | `{"dar":"1.236","pi":"1.681"}` |
| `{"R30":2750.313,"R60":3418.6390590000005,"R600":12696.825465126001}` | `{"dar":"1.243","pi":"3.714"}` | `{"dar":"1.243","pi":"3.714"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
