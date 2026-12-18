# ECVR: HP to kW and kW to HP

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | hp-kw-converter |
| Calculator version | 1.0.0 |
| Division | 36 Converters and Units |
| Public page | /calculators/hp-kw-converter/ |
| Risk category | A (Standard): Unit conversion. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | ecbc559a8d64b052 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | 1 HP = 745.6999 W     1 PS = 735.4988 W |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): 1 HP=745.6999 W; 1 PS=735.49875 W. |
| Reference | 1 HP = 745.6999 W 1 PS = 735.4988 W |
| Method basis | textbook |
| Standard and edition | Not applicable: Mechanical horsepower to watt conversion is a unit conversion, not a standards-governed electrical design method. |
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

- HP is mechanical (550 ft·lbf/s)
- Electrical HP of 746 W differs by 0.04%

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Power | HP | 100 | > 0, no maximum |

## Output units

- kw: Kilowatts (kW)
- hp: Mechanical horsepower (HP)
- ps: Metric horsepower (PS)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 5 of 5 passed (2 reference, 1 unit, 2 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 4 of 4 passed (1 extreme, 2 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":431.58}` | `{"kw":"321.8291506","ps":"437.5658702"}` | `{"kw":"321.8291506","ps":"437.5658702"}` |
| `{"P":201.994}` | `{"kw":"150.6268999","ps":"204.7955892"}` | `{"kw":"150.6268999","ps":"204.7955892"}` |
| `{"P":133.835}` | `{"kw":"99.80074231","ps":"135.6912467"}` | `{"kw":"99.80074231","ps":"135.6912467"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
