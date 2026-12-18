# ECVR: Voltage Divider

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | voltage-divider |
| Calculator version | 1.0.0 |
| Division | 23 Electronics |
| Public page | /pages/voltage-divider.html |
| Risk category | A (Standard): Textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 301618972fe21d3c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Vout = Vin × R2 / (R1 + R2)     I = Vin / (R1 + R2) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Series current Vin/(R1+R2); Vout=I·R2. |
| Reference | Vout = Vin × R2 / (R1 + R2) I = Vin / (R1 + R2) |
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

- Unloaded output: no current drawn from the midpoint
- Resistors are ideal

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Vin | Input voltage | V | 12 | > 0, no maximum |
| R1 | Upper resistor R1 | kΩ | 10 | > 0, no maximum |
| R2 | Lower resistor R2 | kΩ | 10 | > 0, no maximum |

## Output units

- Vo: Output voltage (V)
- Id: Divider current (mA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (3 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Vin":26.247,"R1":61.945,"R2":74.58}` | `{"Vo":"14.33804256","Id":"0.1922505036"}` | `{"Vo":"14.33804256","Id":"0.1922505036"}` |
| `{"Vin":14.42,"R1":6.841,"R2":5.258}` | `{"Vo":"6.266663361","Id":"1.191834036"}` | `{"Vo":"6.266663361","Id":"1.191834036"}` |
| `{"Vin":22.349,"R1":88.427,"R2":18.146}` | `{"Vo":"3.805325495","Id":"0.2097060231"}` | `{"Vo":"3.805325495","Id":"0.2097060231"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
