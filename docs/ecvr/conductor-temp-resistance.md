# ECVR: Conductor Resistance vs Temperature

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | conductor-temp-resistance |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /calculators/conductor-temp-resistance/ |
| Risk category | B (Engineering): Cable resistance, loss and selection support. [rule: division 10] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 7eaa87a32da26816 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | RT = R20 × (1 + α × (T − 20))     α: copper 0.00393, aluminium 0.00403 per °C |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Linear approximation RT=R20(1+α(T−20)) valid near room temperature. |
| Reference | RT = R20 × (1 + α × (T − 20)) α: copper 0.00393, aluminium 0.00403 per °C |
| Method basis | textbook |
| Standard and edition | IEC 60228, 2023 Ed 4.0 (public scope screened; licensed clause review pending) |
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

- Linear temperature coefficient
- Valid across the normal operating range

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| R20 | Resistance at 20 °C | Ω | 1 | > 0, no maximum |
| T | Operating temperature (°C) | (none) | 70 | >= -50, <= 250 |
| mat | Conductor material | choice | 1 | one of 1, 2 |

## Output units

- RT: Resistance at temperature (Ω)
- chg: Change from 20 °C (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 8 of 8 passed (3 reference, 1 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 9 of 9 passed (3 boundary, 2 extreme, 3 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"R20":0.717,"T":93.935,"mat":1}` | `{"RT":"0.9253347823"}` | `{"RT":"0.9253347823"}` |
| `{"R20":3.093,"T":98.998,"mat":1}` | `{"RT":"4.053259399"}` | `{"RT":"4.053259399"}` |
| `{"R20":7.692,"T":98.133,"mat":1}` | `{"RT":"10.05392621"}` | `{"RT":"10.05392621"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
