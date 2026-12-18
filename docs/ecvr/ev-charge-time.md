# ECVR: EV Charging Time

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ev-charge-time |
| Calculator version | 1.0.0 |
| Division | 27 EV Charging |
| Public page | /calculators/ev-charge-time/ |
| Risk category | A (Standard): Low-consequence estimate. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | fbee1262a44a05c5 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Eb = capacity × (target − start)     Eg = Eb / η     t = Eg / P |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Battery energy change over charger efficiency divided by charger power. |
| Reference | Eb = capacity × (target − start) Eg = Eb / η t = Eg / P |
| Method basis | simplified: Constant-power charging estimate |
| Standard and edition | Not applicable: Energy divided by charging power is a general estimate. EV charging standards specify EVSE characteristics, connection and safety, not a universal charging-time equation for all vehicles and charge profiles. |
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

- Constant charging power
- Vehicle onboard charger is not the limit

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| cap | Battery capacity | kWh | 60 | > 0, no maximum |
| from | Start charge (%) | (none) | 20 | >= 0, <= 100 |
| to | Target charge (%) | (none) | 80 | >= 0, <= 100 |
| P | Charger power (AC supply) | kW | 11 | > 0, no maximum |
| eff | Charging efficiency | (none) | 0.9 | > 0, <= 1 |

## Output units

- Eb: Energy into battery (kWh)
- Eg: Energy from grid (kWh)
- T: Charging time (h)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (2 reference, 2 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 24 of 24 passed (8 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"cap":75.245,"from":24.029,"to":63.913,"P":26.787,"eff":0.945}` | `{"Eb":"30.0107158","Eg":"31.75737122","T":"1.185551619"}` | `{"Eb":"30.0107158","Eg":"31.75737122","T":"1.185551619"}` |
| `{"cap":61.7,"from":25.311,"to":78.827,"P":25.776,"eff":0.826}` | `{"Eb":"33.019372","Eg":"39.97502663","T":"1.5508623"}` | `{"Eb":"33.019372","Eg":"39.97502663","T":"1.5508623"}` |
| `{"cap":42.603,"from":28.654,"to":95.635,"P":33.845,"eff":0.907}` | `{"Eb":"28.53591543","Eg":"31.46186927","T":"0.929586919"}` | `{"Eb":"28.53591543","Eg":"31.46186927","T":"0.929586919"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
