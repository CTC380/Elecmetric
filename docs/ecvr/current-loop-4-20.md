# ECVR: 4-20 mA Signal Scaling

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | current-loop-4-20 |
| Calculator version | 1.0.0 |
| Division | 31 Instrumentation |
| Public page | /calculators/current-loop-4-20/ |
| Risk category | B (Engineering): Instrumentation and measurement scaling. [rule: division 31] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | 58a71b6cfc63bd1b (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | PV = lo + (I − 4 mA) / 16 mA × (hi − lo) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Linear scaling over 16 mA live span from 4 mA zero. |
| Reference | PV = lo + (I − 4 mA) / 16 mA × (hi − lo) |
| Method basis | textbook |
| Standard and edition | IEC 60381-1, 1982 Ed 2.0 (public scope screened; licensed clause review pending) |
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

- Linear transmitter
- Live-zero 4 mA to 20 mA range

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Loop current | mA | 12 | >= 4, <= 20 |
| lo | Range at 4 mA | (none) | 0 | no minimum, no maximum |
| hi | Range at 20 mA | (none) | 100 | no minimum, no maximum |

## Output units

- PV: Process value
- pct: Span (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (4 reference, 1 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 11 of 11 passed (3 boundary, 3 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":5.41,"lo":0,"hi":200.291}` | `{"PV":"17.65064438","pct":"8.8125"}` | `{"PV":"17.65064437","pct":"8.8125"}` |
| `{"I":17.848,"lo":0,"hi":130.322}` | `{"PV":"112.793691","pct":"86.55"}` | `{"PV":"112.793691","pct":"86.55"}` |
| `{"I":5.819,"lo":0,"hi":457.871}` | `{"PV":"52.05420931","pct":"11.36875"}` | `{"PV":"52.05420931","pct":"11.36875"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
