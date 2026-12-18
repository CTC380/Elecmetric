# ECVR: Power, Voltage, Current with Power Factor (solve any)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | power-vi-solver |
| Calculator version | 1.0.0 |
| Division | 06 Three Phase |
| Public page | /pages/amps-to-volts.html |
| Risk category | B (Engineering): Three-phase current and power used to size equipment. [rule: division 06] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | d3f57da329eefd03 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | P = k × V × I × PF     k = √3 (three-phase L-L), 3 (three-phase L-N) or 1 (single-phase, DC; PF = 1 for DC) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): P=k·V·I·pf solved for the unknown. |
| Reference | P = k × V × I × PF k = √3 (three-phase L-L), 3 (three-phase L-N) or 1 (single-phase, DC; PF = 1 for DC) |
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

- Balanced load
- Voltage is line-to-line for three-phase unless line-to-neutral is chosen
- Current is the line current
- AC values are RMS

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Real power | kW |  | > 0, no maximum; optional |
| V | Voltage | V | 400 | > 0, no maximum; optional |
| I | Line current | A | 100 | > 0, no maximum; optional |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| phase | Current type | choice | 3 | one of 3, 1, 0 |
| vt | Voltage type (three-phase only) | choice | 0 | one of 0, 1 |

## Output units

- P: Real power (kW)
- V: Line voltage (V)
- I: Line current (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (9 reference, 2 unit, 5 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 48 of 48 passed |
| ETAF boundary, invalid and extreme tests | 15 of 15 passed (2 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 48)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":507.747,"V":230,"pf":0.951,"phase":3}` | `{"I":"1340.22707"}` | `{"I":"1340.227071"}` |
| `{"V":12,"I":31.023,"pf":0.632,"phase":0}` | `{"P":"0.372276"}` | `{"P":"0.372276"}` |
| `{"P":108.74611611,"I":133.557,"pf":0.654,"phase":3,"vt":1}` | `{"V":"415"}` | `{"V":"415"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
