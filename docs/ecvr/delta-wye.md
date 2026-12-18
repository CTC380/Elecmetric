# ECVR: Delta to Star Resistance Conversion

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | delta-wye |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/delta-wye/ |
| Risk category | A (Standard): Textbook transformation. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | b9bbbfff4fad3228 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ra = Rab Rca / Σ     Rb = Rab Rbc / Σ     Rc = Rbc Rca / Σ     Σ = Rab + Rbc + Rca |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Equating resistance between each terminal pair in both networks gives Ra=RabRca/Σ etc. |
| Reference | Ra = Rab Rca / Σ Rb = Rab Rbc / Σ Rc = Rbc Rca / Σ Σ = Rab + Rbc + Rca |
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

- Node A joins Rab and Rca, node B joins Rab and Rbc, node C joins Rbc and Rca

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Rab | Rab | Ω | 30 | > 0, no maximum |
| Rbc | Rbc | Ω | 60 | > 0, no maximum |
| Rca | Rca | Ω | 90 | > 0, no maximum |

## Output units

- Ra: Ra (at node A) (Ω)
- Rb: Rb (at node B) (Ω)
- Rc: Rc (at node C) (Ω)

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
| `{"Rab":21.21,"Rbc":72.13,"Rca":128.752}` | `{"Ra":"12.29594006","Rb":"6.888484502","Rc":"41.81547179"}` | `{"Ra":"12.29594006","Rb":"6.888484502","Rc":"41.81547179"}` |
| `{"Rab":137.284,"Rbc":192.229,"Rca":162.294}` | `{"Ra":"45.30307518","Rb":"53.65919159","Rc":"63.43466711"}` | `{"Ra":"45.30307518","Rb":"53.65919159","Rc":"63.43466711"}` |
| `{"Rab":114.698,"Rbc":121.858,"Rca":47.02}` | `{"Ra":"19.01818193","Rb":"49.28791183","Rc":"20.20538819"}` | `{"Ra":"19.01818193","Rb":"49.28791183","Rc":"20.20538819"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
