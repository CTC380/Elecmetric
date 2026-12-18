# ECVR: Transformer Efficiency and Losses

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-efficiency |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-efficiency/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | ac42940cc35d20af (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | η = x S pf / (x S pf + Pfe + x² Pcu)     x(max η) = √(Pfe / Pcu) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): η=xS pf/(xS pf+Pfe+x²Pcu); maximum at x=√(Pfe/Pcu) by differentiation. |
| Reference | η = x S pf / (x S pf + Pfe + x² Pcu) x(max η) = √(Pfe / Pcu) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook machine relation (slip, torque, shaft power, transformer efficiency); inputs come from the data sheet |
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

- Iron loss constant with load
- Copper loss scales with load squared
- Stray and harmonic losses ignored

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| S | Rating | kVA | 1000 | > 0, no maximum |
| Pfe | No-load (iron) loss | kW | 1.7 | > 0, no maximum |
| Pcu | Full-load copper loss | kW | 10.5 | > 0, no maximum |
| x | Load (fraction of rating) | (none) | 1 | > 0, <= 1.5 |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |

## Output units

- eff: Efficiency (%)
- loss: Total loss (kW)
- xo: Load at maximum efficiency

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (2 reference, 3 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 20 of 20 passed (4 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"S":869.283,"Pfe":2.313,"Pcu":6.247,"x":0.434,"pf":0.796}` | `{"eff":"98.85131337","loss":"3.489659932"}` | `{"eff":"98.85131337","loss":"3.489659932"}` |
| `{"S":958.969,"Pfe":2.382,"Pcu":15.816,"x":0.901,"pf":0.993}` | `{"eff":"98.25682894","loss":"15.22144462"}` | `{"eff":"98.25682894","loss":"15.22144462"}` |
| `{"S":1741.552,"Pfe":2.963,"Pcu":11.616,"x":0.41,"pf":0.973}` | `{"eff":"99.29743613","loss":"4.9156496"}` | `{"eff":"99.29743613","loss":"4.9156496"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
