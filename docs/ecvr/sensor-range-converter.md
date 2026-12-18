# ECVR: Sensor Range Converter (Process Value to 4-20 mA, 0-10 V Signal)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | sensor-range-converter |
| Calculator version | 1.0.0 |
| Division | 31 Instrumentation |
| Public page | /calculators/sensor-range-converter/ |
| Risk category | B (Engineering): Instrumentation and measurement scaling. [rule: division 31] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | d8e96ba6512c31a4 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Span fraction f = (PV − lo) / (hi − lo)     Signal = s0 + f × (s1 − s0)     PV = lo + (Signal − s0) / (s1 − s0) × (hi − lo)     4-20 mA equivalent = 4 + 16 f |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Span fraction f=(PV−lo)/(hi−lo); signal = s0+f(s1−s0). |
| Reference | Span fraction f = (PV − lo) / (hi − lo) Signal = s0 + f × (s1 − s0) PV = lo + (Signal − s0) / (s1 − s0) × (hi − lo) 4-20 mA equivalent = 4 + 16 f |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook linear scaling between a process range and a standard analogue signal band (4-20 mA, 0-20 mA, 0-10 V, 1-5 V, 0-5 V, 2-10 V); the 3.8 mA and 20.5 mA fault limits follow the NAMUR NE43 recommendation, which is not a standard and is not reviewed here, so this is a scope screen to confirm. |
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

- Linear transmitter between its range low and range high values
- Signal limits s0 and s1: 4 and 20 mA, 0 and 20 mA, 0 and 10 V, 1 and 5 V, 0 and 5 V, or 2 and 10 V
- No square-root, logarithmic or other non-linear characteristic, and no sensor error, loop resistance or burden effect

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| lo | Sensor range low value (0% of span) | (none) | 0 | no minimum, no maximum |
| hi | Sensor range high value (100% of span) | (none) | 10 | no minimum, no maximum |
| type | Signal type | choice | 1 | one of 1, 2, 3, 4, 5, 6 |
| mode | What to find | choice | 1 | one of 1, 2 |
| pv | Process value (used for the first choice) | (none) | 6.5 | no minimum, no maximum |
| sig | Signal level (used for the second choice) | (none) | 12 | no minimum, no maximum |

## Output units

- pct: Percentage of span
- PV: Process value
- sig: Signal level (mA or V, as chosen)
- i420: Equivalent 4-20 mA loop current (mA)
- gain: Process units per mA or volt of signal

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (9 reference, 0 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 41 of 41 passed |
| ETAF boundary, invalid and extreme tests | 9 of 9 passed (4 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 41)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"lo":0,"hi":527.82,"type":2,"mode":1,"pv":205.033,"sig":12}` | `{"pct":"38.84525027","PV":"205.033","sig":"7.769050055","i420":"10.21524004","gain":"26.391"}` | `{"pct":"38.84525027","PV":"205.033","sig":"7.769050055","i420":"10.21524004","gain":"26.391"}` |
| `{"lo":100,"hi":93.62,"type":3,"mode":2,"pv":6.5,"sig":11.132}` | `{"pct":"111.32","PV":"92.897784","sig":"11.132","i420":"21.8112","gain":"-0.638"}` | `{"pct":"111.32","PV":"92.897784","sig":"11.132","i420":"21.8112","gain":"-0.638"}` |
| `{"lo":0,"hi":250,"type":6,"mode":1,"pv":125,"sig":12}` | `{"pct":"50","PV":"125","sig":"6","i420":"12","gain":"31.25"}` | `{"pct":"50","PV":"125","sig":"6","i420":"12","gain":"31.25"}` |

## Limitations: what is not checked

- Non-linear transmitters (square-root flow, logarithmic or characterised outputs) and any sensor, transmitter or loop-resistor error.
- The over-range and fault behaviour of your transmitter, which is set in its configuration and data sheet.

## Open evidence gaps

- None recorded.
