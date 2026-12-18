# ECVR: kWh to kW and Watts

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | kwh-to-kw |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /pages/kwh-to-kw.html |
| Risk category | A (Standard): Unit relationship between energy, power and time. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | a2cec277f3ad80ba (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | P = E / t |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): P=E/t. |
| Reference | P = E / t |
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

- Average over the stated time
- Energy and time cover the same period

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E | Energy | kWh | 12 | > 0, no maximum |
| t | Time | h | 4 | > 0, no maximum |

## Output units

- P: Average power (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (3 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 16 of 16 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 16)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"E":333.081,"t":2.006}` | `{"P":"166.0423729"}` | `{"P":"166.0423729"}` |
| `{"E":64.935,"t":24.839}` | `{"P":"2.614235678"}` | `{"P":"2.614235678"}` |
| `{"E":57655,"EUnit":"Wh","t":2434.5,"tUnit":"min"}` | `{"P":"1.42094886"}` | `{"P":"1.42094886"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
