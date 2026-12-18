# ECVR: Inductors in Series and Parallel

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | inductance-series-parallel |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/inductance-series-parallel/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | bc38ea4d7e05fcd2 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Series: L = L1 + L2 + L3     Parallel: 1/L = 1/L1 + 1/L2 + 1/L3 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Series inductors add; parallel add reciprocals (no mutual coupling). |
| Reference | Series: L = L1 + L2 + L3 Parallel: 1/L = 1/L1 + 1/L2 + 1/L3 |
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

- No mutual coupling between inductors

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| L1 | Inductor 1 | mH | 10 | > 0, no maximum |
| L2 | Inductor 2 | mH | 22 | > 0, no maximum |
| L3 | Inductor 3 | mH | 47 | > 0, no maximum |

## Output units

- Ls: In series (mH)
- Lp: In parallel (mH)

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
| `{"L1":49.64,"L2":75.504,"L3":12.666}` | `{"Ls":"137.81","Lp":"8.901477595"}` | `{"Ls":"137.81","Lp":"8.901477595"}` |
| `{"L1":84.642,"L2":10.618,"L3":3.929}` | `{"Ls":"99.189","Lp":"2.773833929"}` | `{"Ls":"99.189","Lp":"2.773833929"}` |
| `{"L1":41.566,"L2":3.558,"L3":92.372}` | `{"Ls":"137.496","Lp":"3.165151036"}` | `{"Ls":"137.496","Lp":"3.165151036"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
