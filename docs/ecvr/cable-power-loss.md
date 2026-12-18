# ECVR: Cable Power Loss (I²R)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | cable-power-loss |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /calculators/cable-power-loss/ |
| Risk category | B (Engineering): Cable resistance, loss and selection support. [rule: division 10] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | e8fbbe6eb92ce026 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Loss = 3 × I² × R × L (three-phase)     2 × I² × R × L (single-phase) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Loss is I²R per conductor; three-phase has three, single-phase out-and-return two. |
| Reference | Loss = 3 × I² × R × L (three-phase) 2 × I² × R × L (single-phase) |
| Method basis | textbook |
| Standard and edition | Not applicable: I²R loss is a textbook circuit identity. Cable resistance and installation data should be taken from the relevant conductor standard and manufacturer, but the equation itself has no separate governing calculation standard. |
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

- Balanced load
- Resistance is the AC value at operating temperature
- Neutral current ignored

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Load current | A | 100 | > 0, no maximum |
| L | Route length | m | 1000 | > 0, no maximum |
| R | Conductor resistance | Ω/km | 0.2 | > 0, no maximum |
| V | System voltage (L-L) | V | 400 | > 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| phase | Phase | choice | 3 | one of 3, 1 |

## Output units

- Pl: Cable loss (W)
- pct: Loss as % of load power

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (2 reference, 4 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 18 of 18 passed (2 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":138.329,"L":1788.839,"R":0.28,"V":415,"pf":0.79,"phase":1}` | `{"Pl":"19168.39528"}` | `{"Pl":"19168.39528"}` |
| `{"I":405.078,"L":2791.85,"R":2.914,"V":415,"pf":0.755,"phase":3}` | `{"Pl":"4004794.143"}` | `{"Pl":"4004794.143"}` |
| `{"I":448.027,"L":48.956,"R":0.327,"V":400,"pf":0.919,"phase":3}` | `{"Pl":"9640.139265"}` | `{"Pl":"9640.139265"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
