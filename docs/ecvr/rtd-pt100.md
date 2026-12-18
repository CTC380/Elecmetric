# ECVR: RTD Resistance to Temperature

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | rtd-pt100 |
| Calculator version | 1.0.0 |
| Division | 31 Instrumentation |
| Public page | /calculators/rtd-pt100/ |
| Risk category | B (Engineering): Instrumentation and measurement scaling. [rule: division 31] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | 9dcc1d1c842e9c12 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R = R0 (1 + A T + B T²)     T = (−A + √(A² − 4B (1 − R/R0))) / 2B     A = 3.9083×10⁻³, B = −5.775×10⁻⁷ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): R=R0(1+AT+BT²); inverse by solving the quadratic. |
| Reference | Callendar-Van Dusen coefficients from the RTD standard: R = R0 (1 + A T + B T²) T = (−A + √(A² − 4B (1 − R/R0))) / 2B A = 3.9083×10⁻³, B = −5.775×10⁻⁷ |
| Method basis | standard-method: Callendar-Van Dusen coefficients from the RTD standard |
| Standard and edition | IEC 60751, 2022 Ed 3 (public scope screened; licensed clause review pending) |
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

- Standard platinum RTD, 0 to 850 °C range
- Lead wire resistance already subtracted or a 3 or 4-wire connection

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| R | Measured resistance | Ω | 138.51 | > 0, no maximum |
| R0 | Resistance at 0 °C | Ω | 100 | > 0, no maximum |

## Output units

- T: Temperature (°C)
- S: Sensitivity at this point (Ω/°C)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (5 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"R":105.01652312809999,"R0":100}` | `{"T":"12.86"}` | `{"T":"12.86"}` |
| `{"R":149.40530058000624,"R0":100}` | `{"T":"128.865"}` | `{"T":"128.865"}` |
| `{"R":164.570920345129,"R0":100}` | `{"T":"169.458"}` | `{"T":"169.458"}` |

## Limitations: what is not checked

- The constants and size lists against the licensed edition of the standard.
- Any check outside the formula shown (see the notes).

## Open evidence gaps

- None recorded.
