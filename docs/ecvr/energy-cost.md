# ECVR: Appliance Running Cost (Energy and Cost)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | energy-cost |
| Calculator version | 1.2.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/electricity-cost/ |
| Risk category | A (Standard): Simple energy x tariff arithmetic; tariff accuracy is the user's input. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | a5df8071d197e488 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E per day = P × (run-at % / 100) × hours per day     per 30-day month = × 30     per average month = × 365 / 12     per year = × 365     Cost = E × tariff |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): E=P·t; cost = E × tariff. |
| Reference | E per day = P × (run-at % / 100) × hours per day per 30-day month = × 30 per average month = × 365 / 12 per year = × 365 Cost = E × tariff |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook power and energy identity (single-phase, three-phase, power factor, per-unit); no governing standard |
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

- Constant draw at the run-at percentage while on
- Hours per week are spread over 7 days and hours per month over 365 / 12 = 30.42 days
- Flat tariff, no demand charges
- Typical appliance wattages are indicative, not measured values

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Load | kW | 2 | > 0, no maximum |
| cap | Run at (% of the load) | (none) | 100 | > 0, <= 100 |
| h | Hours of use | (none) | 8 | >= 0, no maximum |
| per | Hours of use are per | choice | 0 | one of 0, 1, 2 |
| d | Days to total | (none) | 30 | > 0, no maximum |
| t | Tariff per kWh | (none) | 8 | >= 0, no maximum |
| cur | Currency symbol on the results | choice | 0 | one of 0, 1, 2, 3, 4 |

## Output units

- E: Energy (days entered) (kWh)
- cost: Cost (days entered)
- costDay: Cost per day
- costMonth: Cost per average month (365 ÷ 12 days)
- costYear: Cost per year
- Eday: Energy per day (kWh)
- Emonth: Energy per average month (365 ÷ 12 days) (kWh)
- Eyear: Energy per year (365 days) (kWh)
- E30: Energy per 30-day month (kWh)
- cost30: Cost per 30-day month

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 26 of 26 passed (15 reference, 1 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 26 of 26 passed |
| ETAF boundary, invalid and extreme tests | 20 of 20 passed (4 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 26)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":48.224,"h":15.408,"d":30,"t":3.61}` | `{"E":"22291.06176","cost":"80470.73295"}` | `{"E":"22291.06176","cost":"80470.73295"}` |
| `{"P":7.548,"cap":80,"h":11.96,"per":0,"d":365,"t":5.65}` | `{"Eday":"72.219264","Emonth":"2196.66928","Eyear":"26360.03136","E":"26360.03136","cost":"148934.1772","costDay":"408.0388416","costMonth":"12411.18143","costYear":"148934.1772"}` | `{"Eday":"72.219264","Emonth":"2196.66928","Eyear":"26360.03136","E":"26360.03136","cost":"148934.1772","costDay":"408.0388416","costMonth":"12411.18143","costYear":"148934.1772"}` |
| `{"P":2,"PUnit":"TR","cap":100,"h":10,"per":0,"d":30,"t":8}` | `{"Eday":"70.33705684","E":"2110.111705","costYear":"205384.206"}` | `{"Eday":"70.33705684","E":"2110.111705","costYear":"205384.206"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
