# ECVR: Energy Unit Converter

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | energy-converter |
| Calculator version | 1.0.0 |
| Division | 36 Converters and Units |
| Public page | /calculators/energy-converter/ |
| Risk category | A (Standard): Unit conversion. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 4a6ff449d18eeeea (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | 1 kWh = 3.6 MJ = 3412.14 BTU = 859.845 kcal |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): 1 kWh=3.6 MJ; BTU and kcal factors from their definitions. |
| Reference | 1 kWh = 3.6 MJ = 3412.14 BTU = 859.845 kcal |
| Method basis | textbook |
| Standard and edition | Not applicable: Unit conversion; no governing standard for the method |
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

- International table BTU and kilocalorie

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E | Energy | kWh | 1 | > 0, no maximum |

## Output units

- MJ: Megajoules (MJ)
- BTU: BTU (BTU)
- kcal: Kilocalories (kcal)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 5 of 5 passed (2 reference, 1 unit, 2 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 4 of 4 passed (1 extreme, 2 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"E":910.325}` | `{"MJ":"3277.17","BTU":"3106157.832","kcal":"782738.6072"}` | `{"MJ":"3277.17","BTU":"3106157.832","kcal":"782738.6071"}` |
| `{"E":719.543}` | `{"MJ":"2590.3548","BTU":"2455182.627","kcal":"618695.6149"}` | `{"MJ":"2590.3548","BTU":"2455182.627","kcal":"618695.6148"}` |
| `{"E":71.231}` | `{"MJ":"256.4316","BTU":"243050.2607","kcal":"61247.63544"}` | `{"MJ":"256.4316","BTU":"243050.2607","kcal":"61247.63543"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
