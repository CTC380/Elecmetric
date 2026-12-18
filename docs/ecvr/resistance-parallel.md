# ECVR: Resistors in Parallel

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | resistance-parallel |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/resistance-parallel/ |
| Risk category | A (Standard): Textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 03dccbd0c165f816 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | 1/Rt = 1/R1 + 1/R2 + 1/R3 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Reciprocal sum of conductances. |
| Reference | 1/Rt = 1/R1 + 1/R2 + 1/R3 |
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

- Resistors are not coupled

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| R1 | Resistor 1 | Ω | 100 | > 0, no maximum |
| R2 | Resistor 2 | Ω | 220 | > 0, no maximum |
| R3 | Resistor 3 | Ω | 330 | > 0, no maximum |

## Output units

- Rt: Equivalent resistance (Ω)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (2 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"R1":136.242,"R2":361.16,"R3":255.268}` | `{"Rt":"71.29520927"}` | `{"Rt":"71.29520927"}` |
| `{"R1":816.151,"R2":180.31,"R3":113.04}` | `{"Rt":"64.02994097"}` | `{"Rt":"64.02994097"}` |
| `{"R1":779.203,"R2":332.765,"R3":628.902}` | `{"Rt":"170.1097096"}` | `{"Rt":"170.1097096"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
