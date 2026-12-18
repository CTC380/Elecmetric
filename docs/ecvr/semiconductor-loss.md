# ECVR: Semiconductor Loss Calculator (MOSFET, IGBT or Diode in a Switching Stage: Conduction, Switching, Gate, Output Capacitance and Recovery Loss with Junction Temperature)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | semiconductor-loss |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/semiconductor-loss/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 76c338345fbe443f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Conduction  Pc = Vo × I × D + Ron(Tj) × I² × D     Ron(Tj) = Ron25 × (1 + tc/100 × (Tj − 25))\nSwitching  Eon = ½ V I tr and Eoff = ½ V I tf, or the data-sheet energies × (V / Vref) × (I / Iref);  Psw = (Eon + Eoff) × fsw\nCoss  Poss = ½ Coss V² fsw     Recovery  Prr = Qrr × V × fsw     Gate  Pg = Qg × Vg × fsw\nLoss inside the device  Pd = Pc + Psw + Poss + Prr     Total  Pt = Pd + Pg\nJunction  Tj = Ta + Rth × Pd, solved with Ron at Tj:  Tj = (Ta + Rth (a + b (1 − 25 k) + Pother)) / (1 − Rth b k), with a = Vo I D, b = Ron25 I² D, k = tc/100\nHighest frequency  fmax = ((Tjmax − Ta) / Rth − Pc(Tjmax)) / (Eon + Eoff + Eoss + Err) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Conduction I²Rds(on) or VceI; switching ½VIt f; gate Qg·Vg·f; diode and Coss losses. |
| Reference | Conduction Pc = Vo × I × D + Ron(Tj) × I² × D Ron(Tj) = Ron25 × (1 + tc/100 × (Tj − 25))\nSwitching Eon = ½ V I tr and Eoff = ½ V I tf, or the data-sheet energies × (V / Vref) × (I / Iref); Psw = (Eon + Eoff) × fsw\nCoss Poss = ½ Coss V² fsw Recovery Prr = Qrr × V × fsw Gate Pg = Qg × Vg × fsw\nLoss inside the device Pd = Pc + Psw + Poss + Prr Total Pt = Pd + Pg\nJunction Tj = Ta + Rth × Pd, solved with Ron at Tj: Tj = (Ta + Rth (a + b (1 − 25 k) + Pother)) / (1 − Rth b k), with a = Vo I D, b = Ron25 I² D, k = tc/100\nHighest frequency fmax = ((Tjmax − Ta) / Rth − Pc(Tjmax)) / (Eon + Eoff + Eoss + Err) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook power-semiconductor loss relations (conduction offset plus Ron I squared D, linear overlap or scaled data-sheet switching energy, half Coss V squared, Qrr V, Qg Vg fsw, junction temperature from a thermal resistance and the highest frequency for a temperature limit); every device figure is the user's data-sheet value and no standard sets the calculation, so this is a scope screen to confirm, not a clause review. |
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

- One device in a hard-switched stage, at a steady operating point. The conduction loss uses the on-state current as an RMS value while on (Vo I D for the offset and Ron I² D for the resistance), so a current that is not flat while on (a ramp in an inductor) needs its RMS value entered
- With the times, the switching loss is the linear overlap estimate ½ V I (tr + tf) fsw: the voltage is held at V while the current rises and the current is held at I while the voltage rises. It leaves out ringing, the Miller plateau, and the IGBT turn-off tail unless you use the data-sheet energies, which include it for the test conditions
- With the energies, Eon and Eoff are scaled in proportion to the voltage and the current from the test point. The real dependence is not exactly linear (the energy rises faster than linearly with current for some IGBTs and with temperature), so a warning is given when the voltage or the current is above the test point and the energies should be taken at the junction temperature you expect
- The gate loss Qg × Vg × fsw is dissipated mostly in the gate driver and gate resistor, not in the device: it is in the total, not in the loss inside the device that heats the junction. The output capacitance and recovery energies are taken as lost in the device itself, and the recovery loss as Qrr × V (the whole recovery charge at the full voltage), which is an upper estimate for a soft diode
- Only the resistive part of the on-state voltage changes with temperature (linearly, through the coefficient); the offset, switching energies, Coss and Qrr are taken as constants. The thermal path is a single resistance to ambient with no heat capacity, so this is a steady-state temperature and not a transient or pulsed one; heating of the sink by neighbouring parts is not included
- Third-quadrant (body-diode) conduction, dead-time loss, soft-switching or zero-voltage turn-on, parallel devices sharing current, and the diode or inductor losses of the rest of the converter are not calculated

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Switched (off-state) voltage | V | 48 | > 0, no maximum |
| I | On-state current | A | 10 | > 0, no maximum |
| D | Duty cycle D (fraction of the period the device conducts) | (none) | 0.5 | > 0, < 1 |
| fsw | Switching frequency | kHz | 100 | > 0, no maximum |
| Vo | Conduction offset voltage (0 for a MOSFET) | V | 0 | >= 0, no maximum |
| Ron | On-resistance at 25 °C (Rds(on), rce or the diode slope resistance) | mΩ | 10 | >= 0, no maximum |
| tc | On-resistance temperature coefficient (% per K) | (none) | 0 | >= 0, <= 2 |
| sw | Switching loss from | choice | 0 | one of 0, 1 |
| tr | Current rise time tr (ns), used with the times | (none) | 20 | >= 0, no maximum |
| tf | Voltage rise time tf (ns), used with the times | (none) | 20 | >= 0, no maximum |
| Eon | Turn-on energy Eon at the test point (µJ), used with the energies | (none) | 100 | >= 0, no maximum |
| Eoff | Turn-off energy Eoff at the test point (µJ), used with the energies | (none) | 60 | >= 0, no maximum |
| Vref | Test voltage of Eon and Eoff | V | 400 | > 0, no maximum |
| Iref | Test current of Eon and Eoff | A | 10 | > 0, no maximum |
| Qg | Total gate charge Qg (0 for a diode) | nC | 50 | >= 0, no maximum |
| Vg | Gate drive voltage | V | 10 | >= 0, no maximum |
| Coss | Output capacitance Coss (0 to leave out) | pF | 0 | >= 0, no maximum |
| Qrr | Reverse recovery charge Qrr of the diode that commutates with it (0 to leave out) | nC | 0 | >= 0, no maximum |
| Rth | Junction-to-ambient thermal resistance (°C/W) | (none) | 30 | > 0, no maximum |
| Ta | Ambient temperature (°C) | (none) | 40 | >= -50, <= 150 |
| Tjm | Maximum junction temperature (°C) | (none) | 150 | >= 25, <= 300 |

## Output units

- Rhot: On-resistance at the junction temperature (mΩ)
- Pc: Conduction loss (W)
- Eon: Turn-on energy per cycle (µJ)
- Eoff: Turn-off energy per cycle (µJ)
- Eoss: Output capacitance energy per cycle (µJ)
- Err: Reverse recovery energy per cycle (µJ)
- Psw: Switching loss (W)
- Poss: Output capacitance loss (W)
- Prr: Reverse recovery loss (W)
- Pg: Gate drive loss (in the driver, not the device) (W)
- Pd: Loss inside the device (conduction, switching, Coss and recovery) (W)
- Pt: Total loss including the gate drive (W)
- Tj: Junction temperature (°C)
- marg: Margin to the maximum junction temperature (°C, negative means over)
- Pdm: Highest loss inside the device the junction allows at this ambient (W)
- fmax: Highest switching frequency that keeps the junction within its limit (kHz)
- sh: Switching, Coss, recovery and gate loss, % of the total

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 62 of 62 passed (11 reference, 11 unit, 40 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 80 of 80 passed (20 boundary, 20 extreme, 39 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":400,"I":1,"D":0.4,"fsw":200,"Vo":0.5,"Ron":20,"tc":0,"sw":0,"tr":5,"tf":120,"Eon":1500,"Eoff":60,"Vref":48,"Iref":30,"Qg":0,"Vg":0,"Coss":50,"Qrr":20,"Rth":25,"Ta":-20,"Tjm":125}` | `{"Rhot":"20","Pc":"0.208","Eon":"1","Eoff":"24","Eoss":"4","Err":"8","Psw":"5","Poss":"0.8","Prr":"1.6","Pd":"7.608","Pt":"7.608","Tj":"170.2","marg":"-45.2","Pdm":"5.8","sh":"97.26603575","fmax":"151.1351351"}` | `{"Rhot":"20","Pc":"0.208","Eon":"1","Eoff":"24","Eoss":"4","Err":"8","Psw":"5","Poss":"0.8","Prr":"1.6","Pd":"7.608","Pt":"7.608","Tj":"170.2","marg":"-45.2","Pdm":"5.8","sh":"97.26603575","fmax":"151.1351351"}` |
| `{"V":600,"I":50,"D":0.25,"fsw":200,"Vo":0.6,"Ron":12,"tc":0,"sw":1,"tr":90,"tf":8,"Eon":400,"Eoff":10,"Vref":600,"Iref":50,"Qg":50,"Vg":15,"Coss":0,"Qrr":0,"Rth":12,"Ta":85,"Tjm":150}` | `{"Rhot":"12","Pc":"15","Eon":"400","Eoff":"10","Psw":"82","Pg":"0.15","Pd":"97","Pt":"97.15","Tj":"1249","marg":"-1099","Pdm":"5.416666667","sh":"84.55995883"}` | `{"Rhot":"12","Pc":"15","Eon":"400","Eoff":"10","Psw":"82","Pg":"0.15","Pd":"97","Pt":"97.15","Tj":"1249","marg":"-1099","Pdm":"5.416666667","sh":"84.55995883"}` |
| `{"V":48,"I":40,"D":0.8,"fsw":100,"Vo":0,"Ron":30,"tc":0,"sw":0,"tr":20,"tf":20,"Eon":100,"Eoff":60,"Vref":400,"Iref":10,"Qg":50,"Vg":10,"Coss":0,"Qrr":0,"Rth":20,"Ta":80,"Tjm":150}` | `{"Rhot":"30","Pc":"38.4","Eon":"19.2","Eoff":"19.2","Psw":"3.84","Pg":"0.05","Pd":"42.24","Pt":"42.29","Tj":"924.8","marg":"-774.8","Pdm":"3.5","sh":"9.198392055"}` | `{"Rhot":"30","Pc":"38.4","Eon":"19.2","Eoff":"19.2","Psw":"3.84","Pg":"0.05","Pd":"42.24","Pt":"42.29","Tj":"924.8","marg":"-774.8","Pdm":"3.5","sh":"9.198392055"}` |

## Limitations: what is not checked

- Device data: no on-resistance, offset voltage, switching energy, gate charge, Coss, Qrr or thermal resistance is embedded, and their change with gate voltage, current, voltage and temperature (other than the linear on-resistance coefficient) is not modelled; the figures must be taken from the data sheet at the junction temperature expected.
- Ringing, the Miller plateau and the IGBT turn-off tail (unless the data-sheet energies are used), dead-time and third-quadrant conduction, soft or zero-voltage switching, parallel devices and the sharing of current between them, and a current that is not flat while on (its RMS value must be entered).
- Transient, pulsed or short-circuit thermal behaviour (the thermal path is one steady resistance with no heat capacity), heating by neighbouring parts, the sink and the rest of the converter's losses, and any derating or safe-operating-area rule of a device maker or standard.

## Open evidence gaps

- None recorded.
