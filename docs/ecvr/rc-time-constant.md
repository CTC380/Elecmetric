# ECVR: RC Time Constant and Cutoff

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | rc-time-constant |
| Calculator version | 1.0.0 |
| Division | 23 Electronics |
| Public page | /calculators/rc-time-constant/ |
| Risk category | A (Standard): Textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 65a2506065fb0722 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | τ = R × C     fc = 1 / (2π × R × C) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): τ=RC; fc=1/(2πRC). |
| Reference | τ = R × C fc = 1 / (2π × R × C) |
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

- Ideal resistor and capacitor
- Source and load impedance are negligible

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| R | Resistance | kΩ | 10 | > 0, no maximum |
| C | Capacitance | µF | 0.1 | > 0, no maximum |

## Output units

- tau: Time constant τ (ms)
- fc: Cutoff frequency (Hz)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (3 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"R":13.147,"C":0.728}` | `{"tau":"9.571016","fc":"16.62884516"}` | `{"tau":"9.571016","fc":"16.62884516"}` |
| `{"R":55.243,"C":8.281}` | `{"tau":"457.467283","fc":"0.3479045366"}` | `{"tau":"457.467283","fc":"0.3479045366"}` |
| `{"R":30.065,"C":4.159}` | `{"tau":"125.040335","fc":"1.272828828"}` | `{"tau":"125.040335","fc":"1.272828828"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
