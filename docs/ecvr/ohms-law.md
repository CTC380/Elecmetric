# ECVR: Ohm's Law

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ohms-law |
| Calculator version | 1.0.0 |
| Division | 02 Ohm's Law |
| Public page | /calculators/ohms-law/ |
| Risk category | A (Standard): Single textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 8d07bd4a3870007e (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | I = V / R     P = V × I |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): V=IR; P=VI. |
| Reference | I = V / R P = V × I |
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
- AC voltage is RMS

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Voltage | V | 230 | > 0, no maximum |
| R | Resistance | Ω | 46 | > 0, no maximum |

## Output units

- I: Current (A)
- P: Power (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (3 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 22 of 22 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 22)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":592.108,"R":3440.286}` | `{"I":"0.1721101095","P":"101.9077727"}` | `{"I":"0.1721101094","P":"101.9077727"}` |
| `{"V":47,"VUnit":"µV","R":330}` | `{"I":"1.424242424e-7","P":"6.693939394e-12"}` | `{"I":"1.424242424e-7","P":"6.693939394e-12"}` |
| `{"V":0.8,"VUnit":"MV","R":1.5}` | `{"I":"533333.3333","P":"426666666700"}` | `{"I":"533333.3333","P":"426666666700"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
