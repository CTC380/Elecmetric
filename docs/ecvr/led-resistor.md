# ECVR: LED Series Resistor

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | led-resistor |
| Calculator version | 1.0.0 |
| Division | 23 Electronics |
| Public page | /calculators/led-resistor/ |
| Risk category | B (Engineering): Electronic circuit design values. [rule: division 23] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | e758908cdd8bcce7 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R = (Vs − Vf) / If     P = If² × R |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ohm's law across the resistor: R=(Vs−Vf)/If; P=If²R. |
| Reference | R = (Vs − Vf) / If P = If² × R |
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

- Single LED in series with the resistor
- Forward voltage is the datasheet value at the chosen current

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Vs | Supply voltage | V | 5 | > 0, no maximum |
| Vf | LED forward voltage | V | 2 | > 0, no maximum |
| If | LED current | mA | 20 | > 0, no maximum |

## Output units

- R: Resistor value (Ω)
- P: Resistor dissipation (W)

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
| `{"Vs":16.859,"Vf":3.355,"If":6.201}` | `{"R":"2177.713272","P":"0.083738304"}` | `{"R":"2177.713272","P":"0.083738304"}` |
| `{"Vs":13.474,"Vf":2.573,"If":6.683}` | `{"R":"1631.153673","P":"0.072851383"}` | `{"R":"1631.153673","P":"0.072851383"}` |
| `{"Vs":8.015,"Vf":2.455,"If":6.567}` | `{"R":"846.6575301","P":"0.03651252"}` | `{"R":"846.6575301","P":"0.03651252"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
