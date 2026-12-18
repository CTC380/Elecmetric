# ECVR: Neutral Earthing Resistor

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ngr-sizing |
| Calculator version | 1.0.0 |
| Division | 18 Earthing |
| Public page | /calculators/ngr-sizing/ |
| Risk category | C (Critical): Earthing results decide touch and step voltage safety. [rule: division 18] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M4 Earthing and electrical safety |
| Regulatory-update process | Not applicable |
| Fingerprint | 5136e223db19b43c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R = (V / √3) / If     P = If² × R     E = P × t |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): R=(V/√3)/If; dissipated power If²R and energy P·t. |
| Reference | R = (V / √3) / If P = If² × R E = P × t |
| Method basis | simplified: Source impedance neglected, resistive fault |
| Standard and edition | IEC 60076-25, 2023 Ed 1.0 (public scope screened; licensed clause review pending) |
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

- Single line-to-earth fault, source impedance neglected
- Fault current is purely resistive

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | System voltage (L-L) | kV | 11 | > 0, no maximum |
| If | Earth-fault current to allow | A | 400 | > 0, no maximum |
| t | Fault duration | s | 10 | > 0, no maximum |

## Output units

- R: Resistance (Ω)
- P: Power during fault (kW)
- E: Energy during fault (kWh)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (1 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":33,"If":990.617,"t":6.864}` | `{"R":"19.23302233","P":"18873.78872","E":"35.98602383"}` | `{"R":"19.23302233","P":"18873.78872","E":"35.98602383"}` |
| `{"V":11,"If":740.564,"t":15.866}` | `{"R":"8.575697659","P":"4703.213072","E":"20.72810517"}` | `{"R":"8.575697659","P":"4703.213072","E":"20.72810517"}` |
| `{"V":33,"If":405.971,"t":21.969}` | `{"R":"46.93083714","P":"7734.786382","E":"47.2015339"}` | `{"R":"46.93083714","P":"7734.786382","E":"47.2015339"}` |

## Limitations: what is not checked

- Source impedance and the relay settings.
- The resistor's short-time and thermal rating from the manufacturer.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
