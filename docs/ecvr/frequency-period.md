# ECVR: Frequency and Period

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | frequency-period |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/frequency-period/ |
| Risk category | A (Standard): Definition: f = 1/T. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 6feaeca9ce02531a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | T = 1 / f     ω = 2π f |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): T=1/f, ω=2πf. |
| Reference | T = 1 / f ω = 2π f |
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

- Periodic sinusoidal signal

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| f | Frequency | Hz | 50 | > 0, no maximum |

## Output units

- T: Period (ms)
- w: Angular frequency (rad/s)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 5 of 5 passed (2 reference, 1 unit, 2 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 4 of 4 passed (1 extreme, 2 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"f":613.746}` | `{"T":"1.629338521","w":"3856.27985"}` | `{"T":"1.629338521","w":"3856.27985"}` |
| `{"f":804.57}` | `{"T":"1.242899934","w":"5055.262403"}` | `{"T":"1.242899934","w":"5055.262403"}` |
| `{"f":815.388}` | `{"T":"1.226410004","w":"5123.233901"}` | `{"T":"1.226410004","w":"5123.233901"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
