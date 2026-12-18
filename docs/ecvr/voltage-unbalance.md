# ECVR: Three-Phase Voltage Unbalance

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | voltage-unbalance |
| Calculator version | 1.0.0 |
| Division | 06 Three Phase |
| Public page | /calculators/voltage-unbalance/ |
| Risk category | B (Engineering): Three-phase current and power used to size equipment. [rule: division 06] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 9f6435343d50c4b6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Unbalance % = (max deviation from average / average) × 100 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Unbalance=maximum deviation from average/average×100. |
| Reference | Unbalance % = (max deviation from average / average) × 100 |
| Method basis | textbook |
| Standard and edition | ANSI/NEMA MG 1, 2021, Part 14.36.2 (public scope screened; licensed clause review pending) |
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

- Line-to-line voltages measured at the motor terminals
- NEMA definition; the IEC method uses symmetrical components and gives slightly different values

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Vab | Line voltage Vab | V | 400 | > 0, no maximum |
| Vbc | Line voltage Vbc | V | 410 | > 0, no maximum |
| Vca | Line voltage Vca | V | 395 | > 0, no maximum |

## Output units

- avg: Average line voltage (V)
- vur: Voltage unbalance (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (3 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Vab":402.789,"Vbc":399.095,"Vca":411.953}` | `{"avg":"404.6123333","vur":"1.814246888"}` | `{"avg":"404.6123333","vur":"1.814246888"}` |
| `{"Vab":407.271,"Vbc":391.705,"Vca":382.041}` | `{"avg":"393.6723333","vur":"3.454310988"}` | `{"avg":"393.6723333","vur":"3.454310988"}` |
| `{"Vab":382.973,"Vbc":416.736,"Vca":408.429}` | `{"avg":"402.7126667","vur":"4.90167514"}` | `{"avg":"402.7126667","vur":"4.90167514"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
