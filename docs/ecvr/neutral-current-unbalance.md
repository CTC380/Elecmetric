# ECVR: Neutral Current from Unbalanced Load

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | neutral-current-unbalance |
| Calculator version | 1.0.0 |
| Division | 06 Three Phase |
| Public page | /calculators/neutral-current-unbalance/ |
| Risk category | B (Engineering): Three-phase current and power used to size equipment. [rule: division 06] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 645df31484a250e9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | In = √(Ia² + Ib² + Ic² − Ia Ib − Ib Ic − Ic Ia)     Unbalance = max deviation from average / average × 100 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): With balanced 120° phasors, \|Ia+Ib+Ic\|=√(Ia²+Ib²+Ic²−IaIb−IbIc−IcIa). |
| Reference | In = √(Ia² + Ib² + Ic² − Ia Ib − Ib Ic − Ic Ia) Unbalance = max deviation from average / average × 100 |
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

- Balanced three-phase supply, loads at the same power factor
- Sinusoidal currents. Triplen harmonics (3rd, 9th) add in the neutral and are not included

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Ia | Phase A current | A | 100 | >= 0, no maximum |
| Ib | Phase B current | A | 80 | >= 0, no maximum |
| Ic | Phase C current | A | 60 | >= 0, no maximum |

## Output units

- In: Neutral current (A)
- unb: Current unbalance (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (4 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (3 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Ia":39.176,"Ib":30.398,"Ic":44.868}` | `{"In":"12.62602566"}` | `{"In":"12.62602566"}` |
| `{"Ia":90.555,"Ib":68.802,"Ic":44.768}` | `{"In":"39.66910343"}` | `{"In":"39.66910343"}` |
| `{"Ia":66.304,"Ib":51.583,"Ic":39.705}` | `{"In":"23.07922796"}` | `{"In":"23.07922796"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
