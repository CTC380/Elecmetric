# ECVR: Synchronous Motor Calculator (Speed, Back EMF, Load Angle, Torque, Reactive Power and Pull-out Power)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | synchronous-motor |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/synchronous-motor/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | f3f15dc0bbd8376f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ns = 120 f / poles     V = VL / √3     Ia = P / (√3 VL cos φ)     Q = P tan φ (− if leading)\nEb = V − Ia (Ra + j Xs)  (phasors, Ia at −φ lagging or +φ leading)     Eb = \|Eb\|     δ = −arg(Eb)\nPcu = 3 Ia² Ra     Pd = P − Pcu     T = Pd / (2π Ns / 60)\nZs = √(Ra² + Xs²)     θ = atan(Xs / Ra)     Pd(δ) = 3 [V Eb cos(θ − δ) − Eb² cos θ] / Zs     Pmax = Pd at δ = θ = 3 Eb (V − Eb cos θ) / Zs |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ns=120f/p; back-EMF phasor equation; torque from load angle; reactive power from phasor diagram. |
| Reference | Ns = 120 f / poles V = VL / √3 Ia = P / (√3 VL cos φ) Q = P tan φ (− if leading)\nEb = V − Ia (Ra + j Xs) (phasors, Ia at −φ lagging or +φ leading) Eb = \|Eb\| δ = −arg(Eb)\nPcu = 3 Ia² Ra Pd = P − Pcu T = Pd / (2π Ns / 60)\nZs = √(Ra² + Xs²) θ = atan(Xs / Ra) Pd(δ) = 3 [V Eb cos(θ − δ) − Eb² cos θ] / Zs Pmax = Pd at δ = θ = 3 Eb (V − Eb cos θ) / Zs |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook synchronous-machine theory (cylindrical-rotor phasor model with a constant synchronous reactance: back EMF, load angle, developed power and pull-out power); no governing standard for the calculation (IEC 60034 test and rating methods are not applied) |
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

- A cylindrical-rotor (round-rotor) machine with a constant synchronous reactance and constant excitation: saturation and the salient-pole reluctance torque are not included, so a salient-pole machine pulls out at a smaller angle than shown
- Balanced three-phase supply at constant voltage and frequency, and the motor is taken as star connected (the equivalent star values are used for a delta winding)
- The developed power is the electrical input less the armature copper loss. Core loss, friction and windage, and the field excitation power are not taken off, so the shaft output and torque are lower than shown by those losses
- The pull-out power is for the excitation found at this operating point held constant while the load is raised; with an automatic voltage regulator or a field current change the figure changes

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Electrical input power | kW | 1000 | > 0, no maximum |
| VL | Terminal line voltage | V | 6600 | > 0, no maximum |
| poles | Number of poles | (none) | 6 | >= 2, <= 200 |
| f | Supply frequency | Hz | 50 | > 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| lead | Power factor type | choice | 1 | one of 1, 0 |
| Ra | Armature resistance Ra per phase | Ω | 1 | >= 0, no maximum |
| Xs | Synchronous reactance Xs per phase | Ω | 25 | > 0, no maximum |

## Output units

- Ns: Synchronous speed Ns = 120 f / poles (rpm)
- Vph: Terminal voltage per phase (V)
- Ia: Line (armature) current (A)
- S: Apparent power taken (kVA)
- Q: Reactive power (positive taken, negative supplied) (kVAR)
- Eb: Back EMF (excitation voltage) per phase (V)
- Ebl: Back EMF, line to line equivalent (√3 × per phase) (V)
- ratio: Back EMF / terminal voltage
- dl: Load angle δ (back EMF behind the terminal voltage, degrees)
- Pcu: Armature copper loss (kW)
- Pd: Developed (air-gap) power (kW)
- T: Developed torque (N·m)
- Pmax: Pull-out (maximum developed) power at this excitation (kW)
- dmax: Load angle at pull-out (degrees)
- marg: Pull-out power / present developed power

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 31 of 31 passed (12 reference, 5 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 33 of 33 passed |
| ETAF boundary, invalid and extreme tests | 28 of 28 passed (6 boundary, 7 extreme, 14 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 33)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":4609.212,"VL":3300,"poles":16,"f":25,"pf":0.61,"lead":0,"Ra":0.1195,"Xs":3.2919}` | `{"Ns":"187.5","Vph":"1905.255888","Ia":"1321.972076","S":"7556.085246","Q":"5987.452629","Eb":"3014.275101","Ebl":"5220.877623","ratio":"1.582084128","dl":"122.9499199","Pcu":"626.5182458","Pd":"3982.693754","T":"202836.9273","Pmax":"4930.093477","marg":"1.237879129"}` | `{"Ns":"187.5","Vph":"1905.255888","Ia":"1321.972076","S":"7556.085246","Q":"5987.452629","Eb":"3014.275101","Ebl":"5220.877623","ratio":"1.582084128","dl":"122.9499199","Pcu":"626.5182458","Pd":"3982.693754","T":"202836.9273","Pmax":"4930.093477","marg":"1.237879129"}` |
| `{"P":1210.444,"VL":415,"poles":16,"f":50,"pf":0.779,"lead":1,"Ra":0.0021,"Xs":0.1258}` | `{"Ns":"375","Vph":"239.6003617","Ia":"2161.715419","S":"1553.843389","Q":"-974.2969775","Eb":"459.7812412","Ebl":"796.3644701","ratio":"1.91895053","dl":"27.83590522","Pcu":"29.43998538","Pd":"1181.004015","T":"30074.02028","Pmax":"2542.618621","marg":"2.152929702"}` | `{"Ns":"375","Vph":"239.6003617","Ia":"2161.715419","S":"1553.843389","Q":"-974.2969775","Eb":"459.7812412","Ebl":"796.3644701","ratio":"1.91895053","dl":"27.83590522","Pcu":"29.43998538","Pd":"1181.004015","T":"30074.02028","Pmax":"2542.618621","marg":"2.152929702"}` |
| `{"P":300,"VL":440,"poles":4,"f":60,"pf":0.85,"lead":1,"Ra":0.05,"Xs":1.2}` | `{"Ns":"1800","Vph":"254.0341184","Ia":"463.1151892","S":"352.9411765","Q":"-185.9233015","Eb":"715.9980033","Ebl":"1240.14492","ratio":"2.818511181","dl":"42.59279321","Pcu":"32.17135177","Pd":"267.8286482","T":"1420.875109","Pmax":"401.0167763","marg":"1.49728858"}` | `{"Ns":"1800","Vph":"254.0341184","Ia":"463.1151892","S":"352.9411765","Q":"-185.9233015","Eb":"715.9980033","Ebl":"1240.14492","ratio":"2.818511181","dl":"42.59279321","Pcu":"32.17135177","Pd":"267.8286482","T":"1420.875109","Pmax":"401.0167763","marg":"1.49728858"}` |

## Limitations: what is not checked

- A salient-pole machine: the reluctance torque and the direct- and quadrature-axis reactances are not modelled, so the pull-out angle and power differ.
- Saturation of the synchronous reactance, the field current needed for the back EMF (open-circuit characteristic), and the field excitation power.
- Core, friction and windage losses (the output is the developed power, not the shaft power), starting, the damper winding, pull-in and the effect of a supply voltage or frequency change.

## Open evidence gaps

- None recorded.
