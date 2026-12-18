# ECVR: Switching Loss Comparison Tool (MOSFET Conduction, Switching and Gate Loss for Two or Three Devices, with the Frequency Where They Break Even)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | switching-loss-comparison |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/switching-loss-comparison/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 070f54e8bbea6dbd (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Conduction  Pc = I² × Rds(on) × D\nSwitching (overlap)  Psw = ½ × V × I × (tr + tf) × fsw\nGate drive  Pg = Qg × Vgs × fsw\nTotal  P = Pc + Psw + Pg;  loss inside the device = Pc + Psw\nWrite P = Pc + k × fsw with k = ½ V I (tr + tf) + Qg Vgs. Two devices break even where Pc,x + kx f = Pc,y + ky f, so f = (Pc,x − Pc,y) / (ky − kx) when this is above 0.  Conduction equals switching plus gate loss at f = Pc / k |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Same loss model as Semiconductor Loss for each device across frequency. |
| Reference | Conduction Pc = I² × Rds(on) × D\nSwitching (overlap) Psw = ½ × V × I × (tr + tf) × fsw\nGate drive Pg = Qg × Vgs × fsw\nTotal P = Pc + Psw + Pg; loss inside the device = Pc + Psw\nWrite P = Pc + k × fsw with k = ½ V I (tr + tf) + Qg Vgs. Two devices break even where Pc,x + kx f = Pc,y + ky f, so f = (Pc,x − Pc,y) / (ky − kx) when this is above 0. Conduction equals switching plus gate loss at f = Pc / k |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook MOSFET loss relations (conduction I squared Rds D, overlap switching loss, gate charge loss, and the break-even frequency between devices); no governing standard for the calculation. Data sheet test conditions, device ratings and selection, thermal design and EMC are not applied, and this is a scope screen, not a clause review |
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

- Each device is run at the same voltage, on-state current, duty cycle, frequency and gate voltage. The conduction loss uses the on-state current as an RMS value, as in the MOSFET Loss Formulas guide, with the on-resistance you enter (use the hot value)
- The switching loss is the usual hard-switched estimate ½ V I (tr + tf) fsw: the voltage is held at V while the current ramps up over tr, and the current is held at I while the voltage ramps up over tf, so each edge costs ½ V I times its time. It leaves out the output capacitance (Coss) loss, the reverse recovery of the diode, ringing and the effect of the Miller plateau on the real transition time, so it is an estimate of the order of the loss. Use the rise and fall times at your own gate drive and load, not the data sheet test conditions, if you can
- The gate drive loss Qg Vgs fsw is dissipated mostly in the gate driver and the gate resistor, not in the MOSFET. It is in the total for the efficiency of the stage; the loss inside the device (conduction plus switching) is the one that heats the MOSFET
- The model is for MOSFETs, whose conduction loss is resistive (I² Rds), including silicon carbide and gallium nitride MOSFETs entered by their Rds(on). An IGBT has a fixed saturation voltage and a turn-off tail current, so its conduction loss and switching loss follow different equations and it is not covered
- On-resistance, switching times and gate charge are taken as constants; temperature, gate voltage and current dependence of the data sheet values are not modelled. Rds(on) and the switching times are entered as the values you choose to compare
- The break-even frequency assumes the other conditions stay fixed while the frequency changes. If the device is also changed in the circuit (a different gate resistor, for example) the times change too and the comparison has to be run again

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Switched (off-state) voltage | V | 48 | > 0, no maximum |
| I | On-state current | A | 10 | > 0, no maximum |
| D | Duty cycle D (fraction of the period the switch is on) | (none) | 0.5 | > 0, < 1 |
| fsw | Switching frequency | kHz | 100 | > 0, no maximum |
| Vg | Gate drive voltage | V | 10 | > 0, no maximum |
| RdsA | Device A: on-resistance Rds(on) | mΩ | 10 | > 0, no maximum |
| trA | Device A: rise time tr (ns) | (none) | 20 | > 0, no maximum |
| tfA | Device A: fall time tf (ns) | (none) | 20 | > 0, no maximum |
| QgA | Device A: total gate charge Qg | nC | 50 | > 0, no maximum |
| RdsB | Device B: on-resistance Rds(on) | mΩ | 4 | > 0, no maximum |
| trB | Device B: rise time tr (ns) | (none) | 35 | > 0, no maximum |
| tfB | Device B: fall time tf (ns) | (none) | 30 | > 0, no maximum |
| QgB | Device B: total gate charge Qg | nC | 140 | > 0, no maximum |
| RdsC | Device C (optional): on-resistance Rds(on) | mΩ |  | > 0, no maximum; optional |
| trC | Device C (optional): rise time tr (ns) | (none) |  | > 0, no maximum; optional |
| tfC | Device C (optional): fall time tf (ns) | (none) |  | > 0, no maximum; optional |
| QgC | Device C (optional): total gate charge Qg | nC |  | > 0, no maximum; optional |

## Output units

- PcA: Device A: conduction loss (W)
- PswA: Device A: switching loss (W)
- PgA: Device A: gate drive loss (W)
- PtA: Device A: total loss (W)
- PdA: Device A: loss inside the device (conduction plus switching) (W)
- PcB: Device B: conduction loss (W)
- PswB: Device B: switching loss (W)
- PgB: Device B: gate drive loss (W)
- PtB: Device B: total loss (W)
- PdB: Device B: loss inside the device (conduction plus switching) (W)
- PcC: Device C: conduction loss (W)
- PswC: Device C: switching loss (W)
- PgC: Device C: gate drive loss (W)
- PtC: Device C: total loss (W)
- PdC: Device C: loss inside the device (conduction plus switching) (W)
- best: Device with the lowest total loss (1 = A, 2 = B, 3 = C)
- dP: Total loss of the worst device minus the best (W)
- dpct: Saving of the best device over the worst (% of the worst)
- shA: Device A: switching and gate loss, % of its total
- shB: Device B: switching and gate loss, % of its total
- shC: Device C: switching and gate loss, % of its total
- fcA: Device A: frequency where switching plus gate loss equals conduction loss (kHz)
- fcB: Device B: frequency where switching plus gate loss equals conduction loss (kHz)
- fcC: Device C: frequency where switching plus gate loss equals conduction loss (kHz)
- fxAB: Break-even frequency, A and B (equal total loss) (kHz)
- fxAC: Break-even frequency, A and C (kHz)
- fxBC: Break-even frequency, B and C (kHz)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 48 of 48 passed (10 reference, 8 unit, 30 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 55 of 55 passed |
| ETAF boundary, invalid and extreme tests | 53 of 53 passed (1 boundary, 17 extreme, 34 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 55)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":400,"I":11.3,"D":0.38,"fsw":500,"Vg":5,"RdsA":68.2,"trA":5.3,"tfA":18.6,"QgA":111.7,"RdsB":35,"trB":49.6,"tfB":34.5,"QgB":106.5}` | `{"PcA":"3.30921404","PswA":"27.007","PgA":"0.27925","PtA":"30.59546404","PdA":"30.31621404","shA":"89.18397173","fcA":"60.6388573","PcB":"1.698277","PswB":"95.033","PgB":"0.26625","PtB":"96.997527","PdB":"96.731277","shB":"98.24915433","fcB":"8.910232767","best":"1","dP":"66.40206296","dpct":"68.45748032","fxAB":"11.84286122"}` | `{"PcA":"3.30921404","PswA":"27.007","PgA":"0.27925","PtA":"30.59546404","PdA":"30.31621404","shA":"89.18397173","fcA":"60.6388573","PcB":"1.698277","PswB":"95.033","PgB":"0.26625","PtB":"96.997527","PdB":"96.731277","shB":"98.24915433","fcB":"8.910232767","best":"1","dP":"66.40206296","dpct":"68.45748032","fxAB":"11.84286122"}` |
| `{"V":400,"I":28.1,"D":0.67,"fsw":50,"Vg":10,"RdsA":2.5,"trA":29.8,"tfA":14.9,"QgA":204.4,"RdsB":17.6,"trB":9.5,"tfB":52.4,"QgB":18.6}` | `{"PcA":"1.32259675","PswA":"12.5607","PgA":"0.1022","PtA":"13.98549675","PdA":"13.88329675","shA":"90.5430835","fcA":"5.222329601","PcB":"9.31108112","PswB":"17.3939","PgB":"0.0093","PtB":"26.71428112","PdB":"26.70498112","shB":"65.14567965","fcB":"26.75106049","best":"1","dP":"12.72878437","dpct":"47.64786412"}` | `{"PcA":"1.32259675","PswA":"12.5607","PgA":"0.1022","PtA":"13.98549675","PdA":"13.88329675","shA":"90.5430835","fcA":"5.222329601","PcB":"9.31108112","PswB":"17.3939","PgB":"0.0093","PtB":"26.71428112","PdB":"26.70498112","shB":"65.14567965","fcB":"26.75106049","best":"1","dP":"12.72878437","dpct":"47.64786412"}` |
| `{"V":400,"I":20,"D":0.4,"fsw":50,"Vg":12,"RdsA":60,"trA":30,"tfA":25,"QgA":40,"RdsB":25,"trB":55,"tfB":45,"QgB":120}` | `{"PcA":"9.6","PswA":"11","PgA":"0.024","PtA":"20.624","PdA":"20.6","shA":"53.4522886","fcA":"43.5413643","PcB":"4","PswB":"20","PgB":"0.072","PtB":"24.072","PdB":"24","shB":"83.38318378","fcB":"9.964129135","best":"1","dP":"3.448","dpct":"14.32369558","fxAB":"30.94606543"}` | `{"PcA":"9.6","PswA":"11","PgA":"0.024","PtA":"20.624","PdA":"20.6","shA":"53.4522886","fcA":"43.5413643","PcB":"4","PswB":"20","PgB":"0.072","PtB":"24.072","PdB":"24","shB":"83.38318378","fcB":"9.964129135","best":"1","dP":"3.448","dpct":"14.32369558","fxAB":"30.94606543"}` |

## Limitations: what is not checked

- Output capacitance (Coss) loss, diode reverse recovery, ringing, the Miller plateau and the dependence of the real transition time on the gate resistor, load current and bus voltage; the switching loss is the overlap estimate only.
- Temperature, gate voltage and current dependence of Rds(on), gate charge and edge times, and the data sheet test conditions behind the numbers entered.
- IGBTs and other devices with a saturation voltage and tail current (the model is resistive conduction, so an IGBT against a MOSFET comparison is outside it).
- Device ratings and selection (voltage and current margin, avalanche, safe operating area), thermal design from the loss to a junction temperature, and a hard-switched against soft-switched stage.

## Open evidence gaps

- None recorded.
