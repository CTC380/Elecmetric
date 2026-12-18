# ECVR: Three-Phase Circuit Calculator (Balanced or Unbalanced Star and Delta Load, with Line and Neutral Impedance)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | three-phase-network |
| Calculator version | 1.0.0 |
| Division | 06 Three Phase |
| Public page | /calculators/three-phase-network/ |
| Risk category | B (Engineering): Three-phase current and power used to size equipment. [rule: division 06] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 6fb86e65211098f9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Star: Ik = (Ek − Vn) / (Zk + Zl)     Vn = (Σ Ek / (Zk + Zl)) / (Σ 1 / (Zk + Zl) + 1 / Zn)     delta to star: Za = Zab Zca / ΣZ, Zb = Zab Zbc / ΣZ, Zc = Zbc Zca / ΣZ     delta branch: Jab = Vab / Zab     In = Ia + Ib + Ic     S = Σ \|J\|² Z     I1, I2 = (Ia + a Ib + a² Ic) / 3, (Ia + a² Ib + a Ic) / 3 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Per-phase KVL/KCL for star and delta loads, with neutral impedance as stated. |
| Reference | Star: Ik = (Ek − Vn) / (Zk + Zl) Vn = (Σ Ek / (Zk + Zl)) / (Σ 1 / (Zk + Zl) + 1 / Zn) delta to star: Za = Zab Zca / ΣZ, Zb = Zab Zbc / ΣZ, Zc = Zbc Zca / ΣZ delta branch: Jab = Vab / Zab In = Ia + Ib + Ic S = Σ \|J\|² Z I1, I2 = (Ia + a Ib + a² Ic) / 3, (Ia + a² Ib + a Ic) / 3 |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook three-phase circuit analysis (phasors, star and delta connection, the delta-star transformation, the neutral-point voltage of an unbalanced star, complex power, the sequence-component transformation for the unbalance figures) on a balanced source and linear impedances entered by the user; no standard sets the calculation. Standards such as IEC 60364 (neutral conductor size and voltage drop in installations), IEC 61000-2-2 and EN 50160 (voltage unbalance limits), and IEC 60034-1 (motor operation on an unbalanced supply) govern the limits and the installation, not this arithmetic, so this is a scope screen to confirm, not a clause review. |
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

- A balanced three-phase supply of the line-to-line voltage entered, phase order a-b-c, with phase a as the angle reference: Van = VL / √3 ∠0°, Vbn = ∠−120°, Vcn = ∠+120°. The supply impedance is not modelled; enter it as part of the line impedance if it matters
- The load is three linear impedances of constant resistance and reactance at one frequency (sinusoidal, steady state). A constant-power load such as a motor at changing voltage is not a constant impedance, so use the result as the answer for the impedances entered
- Star: the impedances run from each line to the load star point. With the neutral wire, the star point is joined to the supply neutral through the neutral impedance, and 0 + j0 is an ideal solid neutral. Without it the star point floats and moves to a voltage set by the unbalance. Delta: the impedances sit between lines a-b, b-c and c-a
- The line impedance is the same in all three lines and is in series between the supply and the load. For delta the load is first turned into its equivalent star so the line impedance can be added, and the delta branch voltages and currents are then found from the line voltages at the load terminals
- Power is the real and reactive power in the load impedances (|J|² R and |J|² X, reactive positive for an inductive load). Supply power is the power leaving the source, so supply real power equals the load real power plus the loss in the line and neutral wires, which is shown as a check in the working
- Current unbalance is the largest deviation of a line current from the average line current as a percentage of that average (the NEMA-style definition used for voltage); the negative-sequence share |I2| / |I1| uses the symmetrical-component transformation. Both are screening figures. Voltage unbalance is worked out the same way on the three line voltages at the load
- The warning levels (10% current unbalance, 2% voltage unbalance, 5% voltage drop, 10% movement of the load star point) are common screening values, not limits of one standard

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| conn | Load connection | choice | 0 | one of 0, 1, 2 |
| VL | Supply line-to-line voltage (balanced, phase order a-b-c) | V | 400 | > 0, no maximum |
| Ra | Impedance a: resistance R | Ω | 8 | >= 0, no maximum |
| Xa | Impedance a: reactance X (inductive +, capacitive −) | Ω | 6 | no minimum, no maximum |
| Rb | Impedance b: resistance R | Ω | 8 | >= 0, no maximum |
| Xb | Impedance b: reactance X (inductive +, capacitive −) | Ω | 6 | no minimum, no maximum |
| Rc | Impedance c: resistance R | Ω | 8 | >= 0, no maximum |
| Xc | Impedance c: reactance X (inductive +, capacitive −) | Ω | 6 | no minimum, no maximum |
| Rl | Line impedance in each line: resistance (0 for none) | Ω | 0 | >= 0, no maximum |
| Xl | Line impedance in each line: reactance (0 for none) | Ω | 0 | >= 0, no maximum |
| Rn | Neutral wire impedance: resistance (four-wire star only) | Ω | 0 | >= 0, no maximum |
| Xn | Neutral wire impedance: reactance (four-wire star only) | Ω | 0 | >= 0, no maximum |

## Output units

- Ia: Line current a (A)
- Aa: Line current a angle (degrees, from Van)
- Ib: Line current b (A)
- Ab: Line current b angle (degrees)
- Ic: Line current c (A)
- Ac: Line current c angle (degrees)
- In: Neutral wire current (four-wire star) (A)
- Vn: Shift of the load star point from the supply neutral (star) (V)
- Ja: Current in load impedance a (A)
- Jb: Current in load impedance b (A)
- Jc: Current in load impedance c (A)
- Va: Voltage across load impedance a (V)
- Vb: Voltage across load impedance b (V)
- Vc: Voltage across load impedance c (V)
- Vab: Line voltage at the load, a-b (V)
- Vbc: Line voltage at the load, b-c (V)
- Vca: Line voltage at the load, c-a (V)
- Pa: Real power in impedance a (kW)
- Pb: Real power in impedance b (kW)
- Pc: Real power in impedance c (kW)
- P: Load real power (kW)
- Q: Load reactive power (inductive +, capacitive −) (kVAR)
- S: Load apparent power (kVA)
- pf: Load power factor
- Ploss: Loss in the line and neutral wires (kW)
- Ps: Supply real power (kW)
- Qs: Supply reactive power (kVAR)
- Ss: Supply apparent power (kVA)
- pfs: Supply power factor
- unbI: Line current unbalance, largest deviation from the average (%)
- i2i1: Negative-sequence current as a share of positive-sequence (%)
- vunb: Line voltage unbalance at the load (%)
- vdrop: Drop in the average line voltage at the load below the supply (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 44 of 44 passed (14 reference, 11 unit, 19 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 38 of 38 passed (7 boundary, 11 extreme, 19 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"conn":1,"VL":400,"Ra":5,"Xa":-4,"Rb":0.5,"Xb":-15,"Rc":2,"Xc":25,"Rl":0.05,"Xl":0.5,"Rn":0,"Xn":0}` | `{"Ia":"19.36492221","Ib":"27.50907058","Ic":"19.47333089","Aa":"145.7665385","Ab":"-79.29644266","Ac":"55.9593586","Ja":"19.36492221","Jb":"27.50907058","Jc":"19.47333089","Va":"123.9960028","Vb":"412.8652373","Vc":"488.3886541","Vab":"421.6754109","Vbc":"395.5194776","Vca":"392.1976661","Pa":"1.875001061","Pb":"0.3783744821","Pc":"0.7584212318","P":"3.011796775","Q":"-3.370969913","S":"4.520437807","pf":"0.6662621859","Ploss":"0.07554798961","Ps":"3.087344764","Qs":"-2.615490017","Ss":"4.046292837","pfs":"0.7630057657","unbI":"24.38664767","i2i1":"371.0235005","vunb":"4.600133994","vdrop":"-0.7827128889","Vn":"295.3347916"}` | `{"Ia":"19.36492221","Ib":"27.50907058","Ic":"19.47333089","Aa":"145.7665385","Ab":"-79.29644266","Ac":"55.9593586","Ja":"19.36492221","Jb":"27.50907058","Jc":"19.47333089","Va":"123.9960028","Vb":"412.8652373","Vc":"488.3886541","Vab":"421.6754109","Vbc":"395.5194776","Vca":"392.1976661","Pa":"1.875001061","Pb":"0.3783744821","Pc":"0.7584212318","P":"3.011796775","Q":"-3.370969913","S":"4.520437807","pf":"0.6662621859","Ploss":"0.07554798961","Ps":"3.087344764","Qs":"-2.615490017","Ss":"4.046292837","pfs":"0.7630057657","unbI":"24.38664767","i2i1":"371.0235005","vunb":"4.600133994","vdrop":"-0.7827128889","Vn":"295.3347916"}` |
| `{"conn":2,"VL":230,"Ra":0.5,"Xa":0,"Rb":100,"Xb":25,"Rc":30,"Xc":6,"Rl":0,"Xl":0.5,"Rn":0,"Xn":0}` | `{"Ia":"209.4336925","Ib":"201.865467","Ic":"9.416943059","Aa":"-34.60826184","Ab":"146.9532742","Ac":"109.64846","Ja":"202.7976023","Jb":"1.508057887","Jc":"7.96732829","Va":"101.3988012","Vb":"155.4470489","Vc":"243.7533745","Vab":"101.3988012","Vbc":"155.4470489","Vca":"243.7533745","Pa":"20.56343376","Pb":"0.227423859","Pc":"1.904349602","P":"22.69520722","Q":"0.4377258852","S":"22.69942807","pf":"0.9998140548","Ploss":"0","Ps":"22.69520722","Qs":"42.78813446","Ss":"48.43445964","pfs":"0.4685756254","unbI":"93.28506111","i2i1":"95.39414769","vunb":"46.0769589","vdrop":"27.44938774"}` | `{"Ia":"209.4336925","Ib":"201.865467","Ic":"9.416943059","Aa":"-34.60826184","Ab":"146.9532742","Ac":"109.64846","Ja":"202.7976023","Jb":"1.508057887","Jc":"7.96732829","Va":"101.3988012","Vb":"155.4470489","Vc":"243.7533745","Vab":"101.3988012","Vbc":"155.4470489","Vca":"243.7533745","Pa":"20.56343376","Pb":"0.227423859","Pc":"1.904349602","P":"22.69520722","Q":"0.4377258852","S":"22.69942807","pf":"0.9998140548","Ploss":"0","Ps":"22.69520722","Qs":"42.78813446","Ss":"48.43445964","pfs":"0.4685756254","unbI":"93.28506111","i2i1":"95.39414769","vunb":"46.0769589","vdrop":"27.44938774"}` |
| `{"conn":2,"VL":415,"Ra":12,"Xa":5,"Rb":9,"Xb":0,"Rc":10,"Xc":-3,"Rl":0.2,"Xl":0.1,"Rn":0,"Xn":0}` | `{"Ia":"66.5662603","Ib":"56.59936048","Ic":"64.03272808","Aa":"-5.526035845","Ab":"-123.4984382","Ac":"123.1539614","Ja":"30.21304655","Jb":"43.92947707","Jc":"37.49810633","Va":"392.7696051","Vb":"395.3652937","Vc":"391.4917236","Vab":"392.7696051","Vbc":"395.3652937","Vca":"391.4917236","Pa":"10.95393818","Pb":"17.3681906","Pc":"14.06107979","P":"42.38320857","Q":"0.345816972","S":"42.38461936","pf":"0.9999667146","Ploss":"2.346948976","Ps":"44.73015755","Qs":"1.51929146","Ss":"44.75595201","pfs":"0.999423664","unbI":"9.295096633","i2i1":"9.458727253","vunb":"0.5484157862","vdrop":"5.250873703"}` | `{"Ia":"66.5662603","Ib":"56.59936048","Ic":"64.03272808","Aa":"-5.526035845","Ab":"-123.4984382","Ac":"123.1539614","Ja":"30.21304655","Jb":"43.92947707","Jc":"37.49810633","Va":"392.7696051","Vb":"395.3652937","Vc":"391.4917236","Vab":"392.7696051","Vbc":"395.3652937","Vca":"391.4917236","Pa":"10.95393818","Pb":"17.3681906","Pc":"14.06107979","P":"42.38320857","Q":"0.345816972","S":"42.38461936","pf":"0.9999667146","Ploss":"2.346948976","Ps":"44.73015755","Qs":"1.51929146","Ss":"44.75595201","pfs":"0.999423664","unbI":"9.295096633","i2i1":"9.458727253","vunb":"0.5484157862","vdrop":"5.250873703"}` |

## Limitations: what is not checked

- The supply impedance, an unbalanced or distorted supply voltage, a different impedance in each line, mutual coupling between the lines, a delta supply with a grounded corner and the earth return of a fault: the source is a perfect balanced set and the network is the single load and line impedance entered.
- Harmonics and non-linear loads (the neutral current of triplen harmonics is not modelled), the change of a real load with voltage (motors and constant-power loads are not constant impedances), and the frequency dependence of the impedances: every impedance is taken as the constant resistance and reactance entered at one frequency.
- Equipment ratings, the cable size and its temperature, the protective device, the standards limits on neutral size, voltage drop and voltage unbalance, and a fault or a switching condition: the 10%, 2% and 5% warning levels are common screening values, not limits of any one standard, and the result is not a network study.

## Open evidence gaps

- None recorded.
