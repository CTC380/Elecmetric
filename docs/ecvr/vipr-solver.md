# ECVR: Watts, Volts, Amps, Ohms (any two)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | vipr-solver |
| Calculator version | 1.0.0 |
| Division | 02 Ohm's Law |
| Public page | /pages/ohms-law.html |
| Risk category | A (Standard): Textbook identities. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 4f01899206cacb9e (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | V = I × R     P = V × I     P = I² × R     P = V² / R |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ohm's law and power relations rearranged. |
| Reference | V = I × R P = V × I P = I² × R P = V² / R |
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

- Steady DC or purely resistive AC load
- AC values are RMS
- Power factor is 1; for a reactive load use the power, voltage and current calculator

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Voltage | V | 230 | > 0, no maximum; optional |
| I | Current | A | 5 | > 0, no maximum; optional |
| R | Resistance | Ω |  | > 0, no maximum; optional |
| P | Power | W |  | > 0, no maximum; optional |

## Output units

- V: Voltage (V)
- I: Current (A)
- R: Resistance (Ω)
- P: Power (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (10 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 52 of 52 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 52)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":49.941,"I":12.742}` | `{"R":"3.919400408","P":"636.348222"}` | `{"R":"3.919400408","P":"636.348222"}` |
| `{"V":135.991,"P":3085.363808}` | `{"I":"22.688","R":"5.993961566"}` | `{"I":"22.688","R":"5.993961566"}` |
| `{"V":12,"I":3.3,"IUnit":"MA"}` | `{"R":"0.000003636363636","P":"39600000"}` | `{"R":"0.000003636363636","P":"39600000"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
