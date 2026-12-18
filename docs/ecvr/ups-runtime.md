# ECVR: UPS Battery Runtime

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ups-runtime |
| Calculator version | 1.0.0 |
| Division | 15 Batteries and UPS |
| Public page | /calculators/ups-runtime/ |
| Risk category | B (Engineering): Battery and UPS sizing and runtime. [rule: division 15] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 92e64a7f8d31bef6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E = Vb × Ah × DoD × ageing     t = E / (Load / η) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Usable energy over load/efficiency. |
| Reference | E = Vb × Ah × DoD × ageing t = E / (Load / η) |
| Method basis | simplified: Runtime estimate; discharge-rate effects are simplified |
| Standard and edition | IEC 62040-3; IEEE 485, IEC 62040-3:2021 Ed 3.0; IEEE 485-2020 (active) (public scope screened; licensed clause review pending) |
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

- Constant power load
- Capacity is the rated value at the stated discharge rate

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Pl | Load | kW | 10 | > 0, no maximum |
| eff | UPS efficiency | (none) | 0.95 | > 0, <= 1 |
| Vb | Battery bank voltage | V | 240 | > 0, no maximum |
| Ah | Battery capacity | Ah | 100 | > 0, no maximum |
| dod | Usable depth of discharge | (none) | 0.8 | > 0, <= 1 |
| age | Ageing and temperature factor | (none) | 0.8 | > 0, <= 1 |

## Output units

- E: Usable battery energy (kWh)
- T: Runtime (min)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 17 of 17 passed (2 reference, 3 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 25 of 25 passed (6 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Pl":1.051,"eff":0.869,"Vb":120,"Ah":227.305,"dod":0.651,"age":0.747}` | `{"E":"13.26452875","T":"658.051883"}` | `{"E":"13.26452875","T":"658.051883"}` |
| `{"Pl":13.64,"eff":0.945,"Vb":48,"Ah":283.542,"dod":0.78,"age":0.87}` | `{"E":"9.235756858","T":"38.39203914"}` | `{"E":"9.235756858","T":"38.39203914"}` |
| `{"Pl":29.391,"eff":0.852,"Vb":240,"Ah":184.543,"dod":0.575,"age":0.672}` | `{"E":"17.11377965","T":"29.76613302"}` | `{"E":"17.11377965","T":"29.76613302"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
