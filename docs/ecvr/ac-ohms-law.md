# ECVR: AC Ohm's Law (Phasors)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ac-ohms-law |
| Calculator version | 1.0.0 |
| Division | 02 Ohm's Law |
| Public page | /calculators/ac-ohms-law/ |
| Risk category | A (Standard): Single textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 51a97e6c45cf8178 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | V = I × Z (magnitudes multiply, angles add)     S = V × I* (angle = ∠V − ∠I)     P = \|S\| cos θ     Q = \|S\| sin θ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Sinusoidal steady-state voltage and current are represented as phasors; V=I·Z multiplies magnitudes and adds angles. Complex power S=V·I* separates into P=\|S\|cosθ and Q=\|S\|sinθ. |
| Reference | V = I × Z (magnitudes multiply, angles add) S = V × I* (angle = ∠V − ∠I) P = \|S\| cos θ Q = \|S\| sin θ |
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

- Steady-state sinusoidal AC at one frequency
- Voltage and current are RMS values
- Angles in degrees; a positive impedance angle is inductive and the current lags the voltage

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Voltage /V/ | V | 230 | > 0, no maximum; optional |
| Vang | Voltage angle (degrees) | (none) | 0 | >= -360, <= 360; optional |
| I | Current /I/ | A |  | > 0, no maximum; optional |
| Iang | Current angle (degrees) | (none) |  | >= -360, <= 360; optional |
| Z | Impedance /Z/ | Ω | 46 | > 0, no maximum; optional |
| Zang | Impedance angle (degrees) | (none) | 30 | >= -360, <= 360; optional |

## Output units

- V: Voltage |V| (V)
- Vang: Voltage angle (degrees)
- I: Current |I| (A)
- Iang: Current angle (degrees)
- Z: Impedance |Z| (Ω)
- Zang: Impedance angle (degrees)
- S: Apparent power |S| (VA)
- P: Real power P (W)
- Q: Reactive power Q (+ inductive) (VAR)
- pf: Power factor

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 20 of 20 passed (12 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 36 of 36 passed |
| ETAF boundary, invalid and extreme tests | 25 of 25 passed (9 boundary, 6 extreme, 9 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 36)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":588.918,"Vang":-12.4,"I":217.391,"Iang":-95.9}` | `{"Z":"2.709026593","Zang":"83.5","S":"128025.4729","P":"14492.89498","Q":"127202.5067","pf":"0.1132032138"}` | `{"Z":"2.709026593","Zang":"83.5","S":"128025.4729","P":"14492.89498","Q":"127202.5067","pf":"0.1132032138"}` |
| `{"V":220.878,"Vang":28.1,"I":373.394,"Iang":31.6}` | `{"Z":"0.5915413745","Zang":"-3.5","S":"82474.51993","P":"82320.68833","Q":"-5034.948991","pf":"0.9981347984"}` | `{"Z":"0.5915413745","Zang":"-3.5","S":"82474.51993","P":"82320.68833","Q":"-5034.948991","pf":"0.9981347984"}` |
| `{"I":305.506,"Iang":-95.6,"Z":807.83,"Zang":-15.2}` | `{"V":"246796.912","Vang":"-110.8","S":"75397937.39","P":"72760253.23","Q":"-19768523.28","pf":"0.9650164945"}` | `{"V":"246796.912","Vang":"-110.8","S":"75397937.39","P":"72760253.23","Q":"-19768523.28","pf":"0.9650164945"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
