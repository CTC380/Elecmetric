# ECVR: Superposition Theorem Calculator (Two Voltage Sources, a Current Source and a Load)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | superposition-theorem |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/superposition-theorem/ |
| Risk category | B (Engineering): Circuit analysis feeding design work. [rule: division 04] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 872d49fb99342c78 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Circuit: V₁ in series with R₁, V₂ in series with R₂ and the current source Is all join at node N; the load R₃ runs from N to the common node.     V₁ alone: V′ = V₁ × (R₂‖R₃) / (R₁ + R₂‖R₃)     V₂ alone: V″ = V₂ × (R₁‖R₃) / (R₂ + R₁‖R₃)     Is alone: V‴ = Is × (R₁‖R₂‖R₃)     V_L = V′ + V″ + V‴     I_L = V_L / R₃     P = V_L² / R₃ (not the sum of three powers) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Linear circuit response is the sum of responses to each source acting alone. |
| Reference | Circuit: V₁ in series with R₁, V₂ in series with R₂ and the current source Is all join at node N; the load R₃ runs from N to the common node. V₁ alone: V′ = V₁ × (R₂‖R₃) / (R₁ + R₂‖R₃) V₂ alone: V″ = V₂ × (R₁‖R₃) / (R₂ + R₁‖R₃) Is alone: V‴ = Is × (R₁‖R₂‖R₃) V_L = V′ + V″ + V‴ I_L = V_L / R₃ P = V_L² / R₃ (not the sum of three powers) |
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

- The network is linear: every resistance is constant and does not change with voltage, current or temperature. Diodes, lamps with a hot filament, saturating iron cores and semiconductor loads are not linear
- Superposition applies to voltages and currents only. Power is V² / R, which is not linear, so the three separate powers must never be added; the true load power is found from the total voltage
- To switch a source off, an ideal voltage source is replaced by a short circuit (0 V) and an ideal current source by an open circuit (0 A). Any internal resistance stays in the circuit; here it is the series resistance R₁ or R₂
- Positive voltage means the positive terminal faces node N; positive Is pushes current into N. A negative entry reverses the source
- DC (or a single frequency with all values as phasors) is assumed. For sources of different frequencies the results can only be added as instantaneous values, not as rms values
- The direct node-voltage solution V_N = (V₁/R₁ + V₂/R₂ + Is) / (1/R₁ + 1/R₂ + 1/R₃) is the check; it uses a different route, so a match confirms the sum

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V1 | Voltage source V₁ | V | 12 | >= -1000000, <= 1000000 |
| R1 | Series resistance R₁ of source 1 | Ω | 2 | > 0, no maximum |
| V2 | Voltage source V₂ | V | 6 | >= -1000000, <= 1000000 |
| R2 | Series resistance R₂ of source 2 | Ω | 3 | > 0, no maximum |
| Is | Current source Is into node N | A | 1 | >= -1000000, <= 1000000 |
| R3 | Load resistance R₃ | Ω | 6 | > 0, no maximum |

## Output units

- Vl1: Load voltage from V₁ alone (V₂ shorted, Is open) (V)
- Vl2: Load voltage from V₂ alone (V₁ shorted, Is open) (V)
- Vl3: Load voltage from Is alone (both voltage sources shorted) (V)
- VL: Total load voltage (sum of the three) (V)
- IL: Total load current (A)
- P: Load power P = V² / R₃ (true value) (W)
- Psum: Sum of the three separate powers (not valid) (W)
- I1: Current delivered by V₁ (A)
- I2: Current delivered by V₂ (A)
- chk: Check: difference from the direct node-voltage solution (V)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (7 reference, 6 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 44 of 44 passed |
| ETAF boundary, invalid and extreme tests | 25 of 25 passed (9 boundary, 6 extreme, 9 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 44)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V1":0,"R1":313.26,"V2":0,"R2":31.3,"Is":-1.133,"R3":995.86}` | `{"Vl3":"-31.34572873","VL":"-31.34572873","IL":"-0.03147603953","P":"0.9866393966","Psum":"0.9866393966","I1":"0.1000629788","I2":"1.001460982"}` | `{"Vl3":"-31.34572873","VL":"-31.34572873","IL":"-0.03147603953","P":"0.9866393966","Psum":"0.9866393966","I1":"0.1000629788","I2":"1.001460982"}` |
| `{"V1":0,"R1":383.78,"V2":40,"R2":492.13,"Is":0.059,"R3":462.2}` | `{"Vl2":"11.95071981","Vl3":"8.674928916","VL":"20.62564873","IL":"0.04462494315","P":"0.9204184019","Psum":"0.471817602","I1":"-0.05374341739","I2":"0.03936836054"}` | `{"Vl2":"11.95071981","Vl3":"8.674928916","VL":"20.62564873","IL":"0.04462494315","P":"0.9204184019","Psum":"0.471817602","I1":"-0.05374341739","I2":"0.03936836054"}` |
| `{"V1":12,"R1":0.05,"V2":12.6,"R2":0.02,"Is":-30,"R3":0.5}` | `{"Vl1":"3.333333333","Vl2":"8.75","Vl3":"-0.4166666667","VL":"11.66666667","IL":"23.33333333","P":"272.2222222","Psum":"175.6944444","I1":"6.666666667","I2":"46.66666667"}` | `{"Vl1":"3.333333333","Vl2":"8.75","Vl3":"-0.4166666667","VL":"11.66666667","IL":"23.33333333","P":"272.2222222","Psum":"175.6944444","I1":"6.666666667","I2":"46.66666667"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
