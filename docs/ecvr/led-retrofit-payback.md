# ECVR: LED Retrofit Savings and Payback

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | led-retrofit-payback |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /calculators/led-retrofit-payback/ |
| Risk category | A (Standard): Simple payback arithmetic. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | b0924e7804c33ead (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Saved energy = n × (Wold − Wnew) × hours     payback = n × cost / yearly saving |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Saved energy=n·ΔW·hours; simple payback=investment/yearly saving. |
| Reference | Saved energy = n × (Wold − Wnew) × hours payback = n × cost / yearly saving |
| Method basis | simplified: Financial estimate from user-entered tariffs |
| Standard and edition | Not applicable: Energy savings and simple payback are arithmetic estimates. Tariff, operating hours, lamp life and project costs are site-specific; no single standard governs the payback equation. |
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

- Fixed hours and tariff
- Maintenance and lamp-replacement savings not included (they shorten payback)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Number of fittings | (none) | 100 | >= 1, <= 100000 |
| Wo | Existing fitting power | W | 150 | > 0, no maximum |
| Wn | LED fitting power | W | 60 | > 0, no maximum |
| h | Operating hours per year | (none) | 4000 | >= 1, <= 8760 |
| tar | Energy tariff (per kWh) | (none) | 8 | > 0, no maximum |
| cost | Cost per new fitting | (none) | 2500 | >= 0, no maximum |

## Output units

- Es: Energy saved per year (kWh)
- cs: Cost saved per year
- pb: Simple payback (years)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (2 reference, 2 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 26 of 26 passed (7 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":336,"Wo":113.565,"Wn":32.187,"h":2000,"tar":11.696,"cost":510.76}` | `{"Es":"54686.016","cs":"639607.6431","pb":"0.2683134916"}` | `{"Es":"54686.016","cs":"639607.6431","pb":"0.2683134916"}` |
| `{"n":203,"Wo":233.305,"Wn":41.709,"h":4000,"tar":10.491,"cost":4672.718}` | `{"Es":"155575.952","cs":"1632147.312","pb":"0.5811741053"}` | `{"Es":"155575.952","cs":"1632147.312","pb":"0.5811741053"}` |
| `{"n":259,"Wo":119.22,"Wn":76.209,"h":8760,"tar":9.071,"cost":3593.664}` | `{"Es":"97585.07724","cs":"885194.2356","pb":"1.051474285"}` | `{"Es":"97585.07724","cs":"885194.2356","pb":"1.051474285"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
