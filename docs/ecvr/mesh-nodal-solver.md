# ECVR: Mesh and Nodal Analysis Solver (Bridge Network with a Source, by Mesh Currents or Node Voltages)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | mesh-nodal-solver |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/mesh-nodal-solver/ |
| Risk category | B (Engineering): Circuit analysis feeding design work. [rule: division 04] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | a7a6a1baf95048dd (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | The source E with Rs feeds node A; node D is 0 V. R₁ joins A to B, R₂ joins B to D, R₃ joins A to C, R₄ joins C to D and R₅ joins B to C. Gk = 1/Rk.; Mesh currents i₁ (A→B→C→A), i₂ (B→D→C→B), i₃ (source loop D→A→C→D):     (R₁+R₅+R₃) i₁ − R₅ i₂ − R₃ i₃ = 0     −R₅ i₁ + (R₂+R₄+R₅) i₂ − R₄ i₃ = 0     −R₃ i₁ − R₄ i₂ + (Rs+R₃+R₄) i₃ = E; Then Is = i₃, I₁ = i₁, I₂ = i₂, I₃ = i₃ − i₁, I₄ = i₃ − i₂, I₅ = i₁ − i₂.; Node voltages (KCL at A, B and C):     (Gs+G₁+G₃) V_A − G₁ V_B − G₃ V_C = E Gs     −G₁ V_A + (G₁+G₂+G₅) V_B − G₅ V_C = 0     −G₃ V_A − G₅ V_B + (G₃+G₄+G₅) V_C = 0; Then Ik = (voltage across Rk) / Rk and Is = (E − V_A) / Rs.     Balanced bridge: R₁ R₄ = R₂ R₃ (V_B = V_C, no current in R₅) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): KVL for mesh currents or KCL for node voltages gives a linear system solved by elimination. |
| Reference | The source E with Rs feeds node A; node D is 0 V. R₁ joins A to B, R₂ joins B to D, R₃ joins A to C, R₄ joins C to D and R₅ joins B to C. Gk = 1/Rk. Mesh currents i₁ (A→B→C→A), i₂ (B→D→C→B), i₃ (source loop D→A→C→D): (R₁+R₅+R₃) i₁ − R₅ i₂ − R₃ i₃ = 0 −R₅ i₁ + (R₂+R₄+R₅) i₂ − R₄ i₃ = 0 −R₃ i₁ − R₄ i₂ + (Rs+R₃+R₄) i₃ = E Then Is = i₃, I₁ = i₁, I₂ = i₂, I₃ = i₃ − i₁, I₄ = i₃ − i₂, I₅ = i₁ − i₂. Node voltages (KCL at A, B and C): (Gs+G₁+G₃) V_A − G₁ V_B − G₃ V_C = E Gs −G₁ V_A + (G₁+G₂+G₅) V_B − G₅ V_C = 0 −G₃ V_A − G₅ V_B + (G₃+G₄+G₅) V_C = 0 Then Ik = (voltage across Rk) / Rk and Is = (E − V_A) / Rs. Balanced bridge: R₁ R₄ = R₂ R₃ (V_B = V_C, no current in R₅) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook circuit identity (mesh-current and node-voltage analysis, Ohm's law, bridge balance, power balance for a resistive DC network); no governing standard |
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

- A linear resistive DC network of exactly this shape: a source with its resistance and a five-resistor bridge. A network with a different layout needs its own equations (use the matrix or simultaneous-equations calculator)
- Ideal constant resistors and one ideal source in series with Rs. Rs must be above zero, so an ideal voltage source is entered as a very small Rs
- The mesh currents all run in the same sense, so the shared resistors appear with a minus sign in the off-diagonal terms. A negative branch current means the real current flows opposite to the direction written in the label, which is normal
- Both methods are always solved. The one you choose is shown in the working and the outputs; the other is used as an independent check
- DC steady state. For AC with reactances the same equations hold with complex impedances, which this calculator does not handle

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| meth | Method shown | choice | 1 | one of 1, 2 |
| E | Source voltage E | V | 24 | >= -1000000, <= 1000000 |
| Rs | Source resistance Rs | Ω | 1 | > 0, <= 1000000000 |
| R1 | Resistor R₁ (A to B) | Ω | 10 | > 0, <= 1000000000 |
| R2 | Resistor R₂ (B to D) | Ω | 20 | > 0, <= 1000000000 |
| R3 | Resistor R₃ (A to C) | Ω | 30 | > 0, <= 1000000000 |
| R4 | Resistor R₄ (C to D) | Ω | 40 | > 0, <= 1000000000 |
| R5 | Bridge resistor R₅ (B to C) | Ω | 50 | > 0, <= 1000000000 |

## Output units

- VA: Voltage of node A above D (bridge input) (V)
- VB: Voltage of node B above D (V)
- VC: Voltage of node C above D (V)
- Vbc: Voltage across R₅ (V_B − V_C) (V)
- Is: Current drawn from the source (A)
- I1: Current in R₁ (A to B) (A)
- I2: Current in R₂ (B to D) (A)
- I3: Current in R₃ (A to C) (A)
- I4: Current in R₄ (C to D) (A)
- I5: Current in R₅ (B to C) (A)
- Req: Resistance of the bridge seen at A and D (Ω)
- Pin: Power delivered by the source (W)
- Pr: Power lost in Rs and the five resistors (W)
- dI: Check: largest current difference between the mesh and nodal solutions (A)
- kvl: Check: voltage round the outer loop E, Rs, R₁, R₂ (V)
- pb: Check: source power minus resistor power (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (4 reference, 7 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 46 of 46 passed |
| ETAF boundary, invalid and extreme tests | 36 of 36 passed (15 boundary, 7 extreme, 13 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 46)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"meth":2,"E":271.01,"Rs":13.73,"R1":4429,"R2":1026.1,"R3":2373.7,"R4":2284.5,"R5":2801.9}` | `{"VA":"269.4670599","VB":"64.82861587","VC":"112.3920397","Vbc":"-47.56342383","Is":"0.1123772812","I1":"0.04620420954","I2":"0.06317962759","I3":"0.06617307167","I4":"0.04919765362","I5":"-0.01697541805","Req":"2397.878441","Pin":"30.45536698","Pr":"30.45536698"}` | `{"VA":"269.4670599","VB":"64.82861587","VC":"112.3920397","Vbc":"-47.56342383","Is":"0.1123772812","I1":"0.04620420954","I2":"0.06317962759","I3":"0.06617307167","I4":"0.04919765362","I5":"-0.01697541805","Req":"2397.878441","Pin":"30.45536698","Pr":"30.45536698"}` |
| `{"meth":1,"E":-186.73,"Rs":1.25,"R1":4755.7,"R2":392.7,"R3":1718.7,"R4":274.9,"R5":2563.5}` | `{"VA":"-186.5674437","VB":"-15.54888051","VC":"-24.86477114","Vbc":"9.315890633","Is":"-0.1300450471","I1":"-0.03596075513","I2":"-0.03959480648","I3":"-0.09408429194","I4":"-0.09045024059","I5":"0.003634051349","Req":"1434.637058","Pin":"24.28331164","Pr":"24.28331164"}` | `{"VA":"-186.5674437","VB":"-15.54888051","VC":"-24.86477114","Vbc":"9.315890633","Is":"-0.1300450471","I1":"-0.03596075513","I2":"-0.03959480648","I3":"-0.09408429194","I4":"-0.09045024059","I5":"0.003634051349","Req":"1434.637058","Pin":"24.28331164","Pr":"24.28331164"}` |
| `{"meth":2,"E":5,"Rs":10,"R1":1,"R2":1000,"R3":1000,"R4":1,"R5":100}` | `{"VA":"4.473753396","VB":"4.42555429","VC":"0.04819910613","Vbc":"4.377355184","Is":"0.05262466042","I1":"0.04819910613","I2":"0.00442555429","I3":"0.00442555429","I4":"0.04819910613","I5":"0.04377355184","Req":"85.01248959","Pin":"0.2631233021","Pr":"0.2631233021"}` | `{"VA":"4.473753396","VB":"4.42555429","VC":"0.04819910613","Vbc":"4.377355184","Is":"0.05262466042","I1":"0.04819910613","I2":"0.00442555429","I3":"0.00442555429","I4":"0.04819910613","I5":"0.04377355184","Req":"85.01248959","Pin":"0.2631233021","Pr":"0.2631233021"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
