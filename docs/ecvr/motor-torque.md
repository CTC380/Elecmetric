# ECVR: Motor Shaft Torque

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | motor-torque |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/motor-torque/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | a3e0e4d04ff09a5a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | T = P / ω = 60 × P / (2π × N) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): T=P/ω with ω=2πN/60. |
| Reference | T = P / ω = 60 × P / (2π × N) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook machine relation (slip, torque, shaft power, transformer efficiency); inputs come from the data sheet |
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

- Power is mechanical shaft output
- Speed is the loaded rotor speed, not synchronous speed

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Shaft power | kW | 75 | > 0, no maximum |
| N | Rated speed | rpm | 1480 | > 0, no maximum |

## Output units

- T: Shaft torque (N·m)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 7 of 7 passed (2 reference, 1 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":252.093,"N":720}` | `{"T":"3343.487256"}` | `{"T":"3343.487256"}` |
| `{"P":331.793,"N":1480}` | `{"T":"2140.803893"}` | `{"T":"2140.803893"}` |
| `{"P":51.369,"N":980}` | `{"T":"500.5487921"}` | `{"T":"500.5487921"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
