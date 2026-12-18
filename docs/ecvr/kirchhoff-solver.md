# ECVR: Kirchhoff Circuit Solver (KCL and KVL for a Two-Loop, Three-Branch DC Network)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | kirchhoff-solver |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/kirchhoff-solver/ |
| Risk category | B (Engineering): Circuit analysis feeding design work. [rule: division 04] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | eadb2f2dd7dfaa8c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Three branches join node A (top) and node B (bottom, 0 V). Branch k holds a source Ek (positive towards A) and a resistor Rk. I₁ and I₂ flow up into A through branches 1 and 2; I₃ flows down through branch 3.     KCL at A: I₁ + I₂ − I₃ = 0     KVL, loop 1 (branches 1 and 3): R₁ I₁ + R₃ I₃ = E₁ − E₃     KVL, loop 2 (branches 2 and 3): R₂ I₂ + R₃ I₃ = E₂ − E₃     With S = R₁R₂ + R₂R₃ + R₁R₃, a = E₁ − E₃, c = E₂ − E₃ (Cramer’s rule):  I₁ = (R₃(a − c) + R₂ a) / S     I₂ = (R₁ c − R₃(a − c)) / S     I₃ = (R₂ a + R₁ c) / S     V_A = E₁ − I₁ R₁     Source power Pk = Ek × (current it pushes up into A); resistor power = I² R |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Two KVL loop equations plus a KCL node equation form a 3×3 linear system solved for branch currents. |
| Reference | Three branches join node A (top) and node B (bottom, 0 V). Branch k holds a source Ek (positive towards A) and a resistor Rk. I₁ and I₂ flow up into A through branches 1 and 2; I₃ flows down through branch 3. KCL at A: I₁ + I₂ − I₃ = 0 KVL, loop 1 (branches 1 and 3): R₁ I₁ + R₃ I₃ = E₁ − E₃ KVL, loop 2 (branches 2 and 3): R₂ I₂ + R₃ I₃ = E₂ − E₃ With S = R₁R₂ + R₂R₃ + R₁R₃, a = E₁ − E₃, c = E₂ − E₃ (Cramer’s rule): I₁ = (R₃(a − c) + R₂ a) / S I₂ = (R₁ c − R₃(a − c)) / S I₃ = (R₂ a + R₁ c) / S V_A = E₁ − I₁ R₁ Source power Pk = Ek × (current it pushes up into A); resistor power = I² R |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook circuit identity (Kirchhoff's current and voltage laws, Ohm's law, power balance for a resistive DC network); no governing standard |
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

- A linear resistive DC network with exactly this shape: three branches between the same two nodes, which gives one current equation and two independent voltage-loop equations. A network with more nodes or meshes needs a larger set of equations (use the matrix or simultaneous-equations calculator)
- Ideal sources and constant resistors. Each source is an ideal EMF in series with its resistor, so a real battery’s internal resistance is added into Rk
- Positive source voltage means its positive terminal faces node A. I₁ and I₂ are positive when the branch pushes current up into A; I₃ is positive when current flows down through branch 3. A negative current means the true direction is opposite to the one assumed, which is normal and not an error
- A source whose power is negative is absorbing energy (a battery being charged), not delivering it
- DC steady state. For AC, enter the values as phasors in a complex-number solver; this page works with real numbers only
- The solution uses Cramer’s rule on the three equations above; the node voltage and the power balance are then computed and compared as independent checks

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E1 | Source E₁ in branch 1 | V | 12 | >= -1000000, <= 1000000 |
| R1 | Resistance R₁ of branch 1 | Ω | 1 | > 0, no maximum |
| E2 | Source E₂ in branch 2 | V | 9 | >= -1000000, <= 1000000 |
| R2 | Resistance R₂ of branch 2 | Ω | 1 | > 0, no maximum |
| E3 | Source E₃ in branch 3 (usually none) | V | 0 | >= -1000000, <= 1000000 |
| R3 | Resistance R₃ of branch 3 (the load) | Ω | 2 | > 0, no maximum |

## Output units

- I1: Current I₁ from source 1 into node A (A)
- I2: Current I₂ from source 2 into node A (A)
- I3: Current I₃ down through branch 3 (node A to B) (A)
- VA: Voltage of node A above node B (V)
- VR1: Voltage across R₁ (I₁ R₁) (V)
- VR2: Voltage across R₂ (I₂ R₂) (V)
- VR3: Voltage across R₃ (I₃ R₃) (V)
- P1: Power delivered by source 1 (negative = absorbed) (W)
- P2: Power delivered by source 2 (negative = absorbed) (W)
- P3: Power delivered by source 3 (negative = absorbed) (W)
- Pr: Total power lost in the three resistors (W)
- kcl: Check: current sum at node A, I₁ + I₂ − I₃ (A)
- kvl: Check: voltage round the outer loop (not used in the solution) (V)
- pb: Check: source power minus resistor power (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 22 of 22 passed (4 reference, 6 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 46 of 46 passed |
| ETAF boundary, invalid and extreme tests | 25 of 25 passed (9 boundary, 6 extreme, 9 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 46)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"E1":-50,"R1":16.62,"E2":50.8,"R2":14.54,"E3":0,"R3":90.32}` | `{"I1":"-3.217006662","I2":"3.255388534","I3":"0.03838187241","VA":"3.466650716","VR1":"-53.46665072","VR2":"47.33334928","VR3":"3.466650716","P1":"160.8503331","P2":"165.3737375","Pr":"326.2240706"}` | `{"I1":"-3.217006662","I2":"3.255388534","I3":"0.03838187241","VA":"3.466650716","VR1":"-53.46665072","VR2":"47.33334928","VR3":"3.466650716","P1":"160.8503331","P2":"165.3737375","Pr":"326.2240706"}` |
| `{"E1":33,"R1":36.44,"E2":-15.3,"R2":38.57,"E3":18.4,"R3":11.06}` | `{"I1":"0.4909486433","I2":"-0.7884322385","I3":"-0.2974835952","VA":"15.10983144","VR1":"17.89016856","VR2":"-30.40983144","VR3":"-3.290168562","P1":"16.20130523","P2":"12.06301325","P3":"5.473698151","Pr":"33.73801663"}` | `{"I1":"0.4909486433","I2":"-0.7884322385","I3":"-0.2974835952","VA":"15.10983144","VR1":"17.89016856","VR2":"-30.40983144","VR3":"-3.290168562","P1":"16.20130523","P2":"12.06301325","P3":"5.473698151","Pr":"33.73801663"}` |
| `{"E1":0,"R1":5,"E2":20,"R2":10,"E3":0,"R3":15}` | `{"I1":"-1.090909091","I2":"1.454545455","I3":"0.3636363636","VA":"5.454545455","VR1":"-5.454545455","VR2":"14.54545455","VR3":"5.454545455","P2":"29.09090909","Pr":"29.09090909"}` | `{"I1":"-1.090909091","I2":"1.454545455","I3":"0.3636363636","VA":"5.454545455","VR1":"-5.454545455","VR2":"14.54545455","VR3":"5.454545455","P2":"29.09090909","Pr":"29.09090909"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
