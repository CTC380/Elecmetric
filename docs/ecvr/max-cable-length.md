# ECVR: Maximum Cable Length

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | max-cable-length |
| Calculator version | 1.0.0 |
| Division | 09 Voltage Drop |
| Public page | /calculators/max-cable-length/ |
| Risk category | B (Engineering): Voltage drop is a design check on cable length and size. [rule: division 09] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | e450234625e135c3 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | L = n × (limit% × V) / (√3 × I × (R cos φ + X sin φ))     (n = conductors per phase in parallel) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Solving the voltage-drop equation for L given allowed %Vd. |
| Reference | L = n × (limit% × V) / (√3 × I × (R cos φ + X sin φ)) (n = conductors per phase in parallel) |
| Method basis | textbook |
| Standard and edition | IEC 60364-5-52, 2009 + A1:2024, consolidated Ed 3.1 (public scope screened; licensed clause review pending) |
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

- Balanced load
- R and X are per-km values for one conductor, supplied by the user
- Parallel conductors are identical, the same length and share the current equally
- Single-phase uses out-and-return path

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Load current | A | 100 | > 0, no maximum |
| V | System voltage (L-L) | V | 400 | > 0, no maximum |
| lim | Allowed drop (%) | (none) | 3 | > 0, <= 20 |
| R | Cable resistance | Ω/km | 0.1 | > 0, no maximum |
| X | Cable reactance | Ω/km | 0.08 | >= 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| phase | Phase | choice | 3 | one of 3, 1 |
| n | Conductors per phase in parallel | choice | 1 | one of 1, 2, 3, 4, 5, 6, 7, 8, 9 |

## Output units

- L: Maximum length (m)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 18 of 18 passed (2 reference, 4 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 14 of 14 passed |
| ETAF boundary, invalid and extreme tests | 24 of 24 passed (5 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 14)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":476.499,"V":415,"lim":2,"R":1.607,"X":0.116,"pf":0.902,"phase":3}` | `{"L":"6.706275302"}` | `{"L":"6.706275302"}` |
| `{"I":397.307,"V":230,"lim":5,"R":0.223,"X":0.094,"pf":0.988,"phase":3,"n":2}` | `{"L":"142.3193635"}` | `{"L":"142.3193635"}` |
| `{"I":730.652,"V":230,"lim":5,"R":0.336,"X":0.082,"pf":0.774,"phase":1,"n":3}` | `{"L":"75.67361886"}` | `{"L":"75.67361886"}` |

## Limitations: what is not checked

- Ampacity and short-circuit withstand.
- Earth-fault loop impedance and disconnection time at that length.

## Open evidence gaps

- None recorded.
