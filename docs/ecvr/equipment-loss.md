# ECVR: Equipment Loss Calculator (Transformer, Motor and Cable Energy Loss and Cost)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | equipment-loss |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/equipment-loss/ |
| Risk category | B (Engineering): Energy and demand figures that drive load, billing and sizing decisions. [rule: division 07] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 7e158063bc002cce (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Transformer: Pt = Pfe + x² Pcu     η = x S pf / (x S pf + Pt)     Et = Pfe Hte + x² Pcu Htl\nMotor: Ploss,r = Pr (1/ηr − 1)     Pf = share × Ploss,r     Pv = Ploss,r − Pf     at load y:  Pm = Pf + Pv y²     η = y Pr / (y Pr + Pm)     Em = Pm Hm\nCable: Pc = 3 I² R L (three-phase)  or  2 I² R L (single-phase)     Ec = Pc Hc\nTotal: Etot = Et + Em + Ec     Cost = Etot × tariff |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Transformer loss Pfe+x²Pcu; motor fixed/variable loss split; cable I²R. |
| Reference | Transformer: Pt = Pfe + x² Pcu η = x S pf / (x S pf + Pt) Et = Pfe Hte + x² Pcu Htl\nMotor: Ploss,r = Pr (1/ηr − 1) Pf = share × Ploss,r Pv = Ploss,r − Pf at load y: Pm = Pf + Pv y² η = y Pr / (y Pr + Pm) Em = Pm Hm\nCable: Pc = 3 I² R L (three-phase) or 2 I² R L (single-phase) Ec = Pc Hc\nTotal: Etot = Et + Em + Ec Cost = Etot × tariff |
| Method basis | textbook |
| Standard and edition | Not applicable: Transformer, motor and cable loss accounting from user data (no-load and load losses, full-load efficiency and fixed-loss share, conductor resistance and current, hours and tariff); no standard sets the method. Test and limit standards such as IEC 60076-1 and IEC 60076-7 (transformers), IEC 60034-2-1 and IEC 60034-30-1 (motor efficiency determination and classes) and IEC 60287 (cable current rating) define how the data-sheet figures are measured or classed, not this arithmetic; a scope screen to confirm, not a clause review |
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

- The transformer is loaded at one average fraction of its rating for the loaded hours and carries only its iron loss for the rest of the energised hours; copper loss is taken to vary with the square of the load
- The motor uses the usual two-part loss model: a fixed part (core, friction and windage) and a part that rises with the square of the load. The fixed share is an estimate unless you have a no-load test
- The cable carries one steady current for its carrying hours; its resistance is the AC value at operating temperature, the load is balanced and neutral current is ignored
- The three items are independent: the motor and cable do not share the transformer's load, and the loss in each is not added to the load of another. The total in kW is what the three lose when all run at their stated loads at once
- Constant voltage and frequency; no harmonic losses, no stray or eddy losses in the transformer beyond the data-sheet figures, no loss in switchgear, busbars, capacitors or other equipment

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| S | Transformer rating | kVA | 1000 | > 0, no maximum |
| Pfe | Transformer no-load (iron) loss | kW | 1.7 | > 0, no maximum |
| Pcu | Transformer full-load (copper) loss | kW | 10.5 | > 0, no maximum |
| x | Transformer average loading (fraction of rating) | (none) | 0.6 | > 0, <= 1.5 |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| Hte | Transformer energised hours per year | (none) | 8760 | > 0, <= 8784 |
| Htl | Transformer hours per year at this loading | (none) | 6000 | > 0, <= 8784 |
| Pr | Motor rated shaft output | kW | 55 | > 0, no maximum |
| etar | Motor efficiency at full load (%) | (none) | 93 | > 0, < 100 |
| fs | Motor fixed losses as a share of the full-load loss (%) | (none) | 35 | > 0, < 100 |
| y | Motor shaft load (% of rated) | (none) | 75 | > 0, <= 150 |
| Hm | Motor running hours per year | (none) | 6000 | > 0, <= 8784 |
| I | Cable load current | A | 100 | > 0, no maximum |
| L | Cable route length | m | 200 | > 0, no maximum |
| R | Cable conductor resistance | Ω/km | 0.2 | > 0, no maximum |
| V | Cable system voltage (L-L) | V | 400 | > 0, no maximum |
| phase | Phase | choice | 3 | one of 3, 1 |
| Hc | Cable carrying hours per year | (none) | 6000 | > 0, <= 8784 |
| tar | Energy tariff (per kWh) | (none) | 8 | >= 0, no maximum |

## Output units

- Ptfe: Transformer iron loss (kW)
- Ptcu: Transformer copper loss at this loading (kW)
- Pt: Transformer total loss at this loading (kW)
- ett: Transformer efficiency at this loading (%)
- Pmf: Motor fixed loss (kW)
- Pmv: Motor load-dependent loss at this load (kW)
- Pm: Motor total loss at this load (kW)
- etm: Motor efficiency at this load (%)
- Pc: Cable loss (kW)
- pcl: Cable loss as a share of the power it carries (%)
- Ptot: Total loss of the three at these loads (all running together) (kW)
- Et: Transformer energy lost per year (kWh)
- Em: Motor energy lost per year (kWh)
- Ec: Cable energy lost per year (kWh)
- Etot: Total energy lost per year (kWh)
- sT: Transformer share of the yearly loss (%)
- sM: Motor share of the yearly loss (%)
- sC: Cable share of the yearly loss (%)
- fx: Share of the yearly loss that is fixed (transformer iron, motor core and friction) (%)
- cost: Cost of the yearly loss

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 55 of 55 passed (11 reference, 8 unit, 36 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 38 of 38 passed |
| ETAF boundary, invalid and extreme tests | 72 of 72 passed (17 boundary, 18 extreme, 36 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 38)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"S":1150,"Pfe":2.11,"Pcu":6.48,"x":0.71,"pf":0.86,"Hte":3350,"Htl":3310,"Pr":10,"etar":88.6,"fs":37,"y":25,"Hm":4410,"I":210,"L":410,"R":0.159,"V":230,"phase":3,"Hc":4170,"tar":6.67}` | `{"Ptfe":"2.11","Ptcu":"3.266568","Pt":"5.376568","ett":"99.24013256","Pmf":"0.4760722348","Pmv":"0.05066309255","Pm":"0.5267353273","etm":"82.5972452","Pc":"8.624637","pcl":"11.9876655","Ptot":"14.52794033","Et":"17880.84008","Em":"2322.902793","Ec":"35964.73629","Etot":"56168.47916","sT":"31.83429629","sM":"4.135598521","sC":"64.03010519","fx":"16.32228376","cost":"374643.756"}` | `{"Ptfe":"2.11","Ptcu":"3.266568","Pt":"5.376568","ett":"99.24013256","Pmf":"0.4760722348","Pmv":"0.05066309255","Pm":"0.5267353273","etm":"82.5972452","Pc":"8.624637","pcl":"11.9876655","Ptot":"14.52794033","Et":"17880.84008","Em":"2322.902793","Ec":"35964.73629","Etot":"56168.47916","sT":"31.83429629","sM":"4.135598521","sC":"64.03010519","fx":"16.32228376","cost":"374643.756"}` |
| `{"S":1100,"Pfe":1.97,"Pcu":9.98,"x":0.42,"pf":0.77,"Hte":4430,"Htl":1280,"Pr":140,"etar":96,"fs":27,"y":95,"Hm":6360,"I":530,"L":170,"R":0.922,"V":3300,"phase":3,"Hc":6960,"tar":8.02}` | `{"Ptfe":"1.97","Ptcu":"1.760472","Pt":"3.730472","ett":"98.96223131","Pmf":"1.575","Pmv":"3.843145833","Pm":"5.418145833","etm":"96.08566796","Pc":"132.084798","pcl":"5.662545104","Ptot":"141.2334158","Et":"10980.50416","Em":"34459.4075","Ec":"919310.1941","Etot":"964750.1057","sT":"1.138170817","sM":"3.571848015","sC":"95.28998117","fx":"1.942896911","cost":"7737295.848"}` | `{"Ptfe":"1.97","Ptcu":"1.760472","Pt":"3.730472","ett":"98.96223131","Pmf":"1.575","Pmv":"3.843145833","Pm":"5.418145833","etm":"96.08566796","Pc":"132.084798","pcl":"5.662545104","Ptot":"141.2334158","Et":"10980.50416","Em":"34459.4075","Ec":"919310.1941","Etot":"964750.1057","sT":"1.138170817","sM":"3.571848015","sC":"95.28998117","fx":"1.942896911","cost":"7737295.848"}` |
| `{"S":1000,"Pfe":1.7,"Pcu":10.5,"x":0.6,"pf":0.9,"Hte":8760,"Htl":6000,"Pr":55,"etar":93,"fs":35,"y":75,"Hm":6000,"I":300,"L":1000,"R":0.3,"V":400,"phase":3,"Hc":6000,"tar":8}` | `{"Ptfe":"1.7","Ptcu":"3.78","Pt":"5.48","ett":"98.99538022","Pmf":"1.448924731","Pmv":"1.513608871","Pm":"2.962533602","etm":"93.29933537","Pc":"81","pcl":"43.30127019","Ptot":"89.4425336","Et":"37572","Em":"17775.20161","Ec":"486000","Etot":"541347.2016","sT":"6.940462588","sM":"3.283512238","sC":"89.77602517","fx":"4.356824662","cost":"4330777.613"}` | `{"Ptfe":"1.7","Ptcu":"3.78","Pt":"5.48","ett":"98.99538022","Pmf":"1.448924731","Pmv":"1.513608871","Pm":"2.962533602","etm":"93.29933537","Pc":"81","pcl":"43.30127019","Ptot":"89.4425336","Et":"37572","Em":"17775.20161","Ec":"486000","Etot":"541347.2016","sT":"6.940462588","sM":"3.283512238","sC":"89.77602517","fx":"4.356824662","cost":"4330777.613"}` |

## Limitations: what is not checked

- A varying load profile: each item has one average loading for its hours, and copper and cable losses use the root-mean-square value only if the user enters it. No load duration curve, no seasonal change and no losses at start-up.
- Harmonic, stray, eddy and temperature effects on the losses, the reference temperature of the data-sheet losses, the efficiency of the motor at other voltages, switchgear, busbar, capacitor and other equipment losses, and the interaction between the three items (the loads are entered independently).
- That the data-sheet losses, efficiency, fixed-loss share, resistance, hours and tariff are right for the equipment; they are the user's data. No Ecodesign, IEC 60076, IEC 60034 or IEC 60287 limit or class is checked.

## Open evidence gaps

- None recorded.
