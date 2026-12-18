# ECVR: Motor Efficiency, Losses and Load Assessment Calculator (Efficiency Curve, Load from Input Power or Slip, Annual Loss Cost)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | motor-efficiency-loss |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/motor-efficiency-loss/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 8852da60d3e19bfa (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Full-load loss Ploss,r = Pr (1 / ηr − 1)     Fixed loss Pf = share × Ploss,r (or the no-load input)     Load-dependent loss Pv = Ploss,r − Pf; At load fraction x:  Pout = x Pr     Ploss = Pf + Pv x²     Pin = Pout + Ploss     η = Pout / Pin; Peak efficiency at x = √(Pf / Pv)     Load from input power: Pv x² + Pr x + Pf − Pin = 0     Load from slip: x = (Ns − N) / (Ns − Nr); Saving = Pout (1 / η − 1 / η2) × hours × tariff |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): η=Pout/Pin with fixed and load-dependent losses; load from input power or slip. |
| Reference | Full-load loss Ploss,r = Pr (1 / ηr − 1) Fixed loss Pf = share × Ploss,r (or the no-load input) Load-dependent loss Pv = Ploss,r − Pf At load fraction x: Pout = x Pr Ploss = Pf + Pv x² Pin = Pout + Ploss η = Pout / Pin Peak efficiency at x = √(Pf / Pv) Load from input power: Pv x² + Pr x + Pf − Pin = 0 Load from slip: x = (Ns − N) / (Ns − Nr) Saving = Pout (1 / η − 1 / η2) × hours × tariff |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook loss model (fixed and load-dependent losses, efficiency from input and output power, slip ratio for load); IEC 60034-2-1 and IEC 60034-30-1 efficiency test methods and IE classes are not applied. Efficiencies and the loss split are user data |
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

- Fixed loss (core, friction and windage) does not change with load, and the other loss (winding I²R and stray load loss) rises with the square of the load. This is the usual two-part loss model; real stray load loss and the slip of the rotor are not separated
- The full-load efficiency and the fixed share are your data. Without a no-load test the fixed share is an estimate, and the efficiency at light load depends on it
- Loading from the input power uses the same loss model, so it is only as good as the fixed share and the rated efficiency. Measure the input power at about rated voltage
- The slip method assumes rated voltage and a motor at working temperature: slip rises as the square of a low supply voltage, and the method is poor below about 20% load
- A balanced three-phase induction motor at constant rated voltage and frequency. A motor on a variable-speed drive has drive losses and a different loss split, which are not included
- The replacement is compared at the same shaft load and the same hours; its price and payback, and any speed difference between motors, are not included

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | Find the load | choice | 1 | one of 1, 2, 3 |
| Pr | Rated shaft output | kW | 55 | > 0, no maximum |
| etar | Efficiency at full load (%) | (none) | 93 | > 0, < 100 |
| fs | Fixed losses as a share of the full-load loss (%) | (none) | 35 | > 0, < 100 |
| Pnl | No-load input power (optional) | kW |  | > 0, no maximum; optional |
| x | Shaft load (% of rated) (first case) | (none) | 75 | > 0, <= 150 |
| Pim | Measured input power (second case) | kW | 44 | > 0, no maximum |
| Ns | Synchronous speed (third case) | rpm | 1500 | > 0, no maximum |
| Nr | Rated (nameplate) speed (third case) | rpm | 1475 | > 0, no maximum |
| Nm | Measured speed (third case) | rpm | 1481 | > 0, no maximum |
| hrs | Operating hours per year | (none) | 6000 | > 0, <= 8784 |
| tar | Energy tariff (per kWh) | (none) | 8 | >= 0, no maximum |
| eta2 | Efficiency of a replacement motor at the same load (%) (optional) | (none) | 95 | > 0, < 100; optional |

## Output units

- Pout: Shaft output at this load (kW)
- Pin: Electrical input (kW)
- loss: Total loss (kW)
- eta: Efficiency at this load (%)
- ld: Load as a percentage of rated (%)
- Pfx: Fixed loss (core, friction and windage) (kW)
- Pvr: Load-dependent loss at this load (winding and stray) (kW)
- e100: Efficiency at 100% load (%)
- e75: Efficiency at 75% load (%)
- e50: Efficiency at 50% load (%)
- e25: Efficiency at 25% load (%)
- xp: Load at peak efficiency, √(fixed / load-dependent loss) (% of rated)
- etap: Peak efficiency (%)
- Ein: Energy drawn per year at this load (kWh)
- El: Energy lost in the motor per year (kWh)
- cl: Cost of the losses per year
- dP: Input power saved by the replacement (kW)
- dE: Energy saved per year (kWh)
- ds: Money saved per year

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 39 of 39 passed (15 reference, 2 unit, 22 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 45 of 45 passed |
| ETAF boundary, invalid and extreme tests | 45 of 45 passed (8 boundary, 12 extreme, 24 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 45)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":1,"Pr":247.243,"etar":89.85,"fs":58.8,"Pnl":"","hrs":4380,"tar":9.77,"eta2":85.45,"x":60.1}` | `{"Pout":"148.593043","Pin":"169.1723295","loss":"20.57928649","eta":"87.83531175","ld":"60.1","Pfx":"16.42287894","Pvr":"4.156407554","e100":"89.85","e75":"89.00979207","e50":"86.49627975","e25":"78.28820253","xp":"119.464826","etap":"89.99258408","Ein":"740974.8032","El":"90137.27484","cl":"880641.1751","dP":"-4.722396078","dE":"-20684.09482","ds":"-202083.6064"}` | `{"Pout":"148.593043","Pin":"169.1723295","loss":"20.57928649","eta":"87.83531175","ld":"60.1","Pfx":"16.42287894","Pvr":"4.156407554","e100":"89.85","e75":"89.00979207","e50":"86.49627975","e25":"78.28820253","xp":"119.464826","etap":"89.99258408","Ein":"740974.8032","El":"90137.27484","cl":"880641.1751","dP":"-4.722396078","dE":"-20684.09482","ds":"-202083.6064"}` |
| `{"mode":2,"Pr":14.078,"etar":91.28,"fs":47.5,"Pnl":0.289,"hrs":800,"tar":11.78,"eta2":88.54,"Pim":7.358}` | `{"Pout":"6.821119818","Pin":"7.358","loss":"0.5368801823","eta":"92.70344955","ld":"48.45233568","Pfx":"0.289","Pvr":"0.2478801823","e100":"91.28","e75":"92.28304905","e50":"92.7163995","e25":"90.83771107","xp":"52.31698831","etap":"92.72332251","Ein":"5886.4","El":"429.5041458","cl":"5059.558838","dP":"-0.345997987","dE":"-276.7983896","ds":"-3260.68503"}` | `{"Pout":"6.821119818","Pin":"7.358","loss":"0.5368801823","eta":"92.70344955","ld":"48.45233568","Pfx":"0.289","Pvr":"0.2478801823","e100":"91.28","e75":"92.28304905","e50":"92.7163995","e25":"90.83771107","xp":"52.31698831","etap":"92.72332251","Ein":"5886.4","El":"429.5041458","cl":"5059.558838","dP":"-0.345997987","dE":"-276.7983896","ds":"-3260.68503"}` |
| `{"mode":3,"Pr":0.725,"etar":79.74,"fs":46,"Pnl":"","hrs":8760,"tar":3.69,"eta2":85.48,"Ns":1000,"Nr":961,"Nm":998}` | `{"Pout":"0.03717948718","Pin":"0.1221753413","loss":"0.08499585413","eta":"30.43125297","ld":"5.128205128","Pfx":"0.08473426135","Pvr":"0.0002615927801","e100":"79.74","e75":"79.4449151","e50":"76.78426645","e25":"66.58678034","xp":"92.2958207","etap":"79.79181366","Ein":"1070.25599","El":"744.5636822","cl":"2747.439987","dP":"0.07868038672","dE":"689.2401877","ds":"2543.296293"}` | `{"Pout":"0.03717948718","Pin":"0.1221753413","loss":"0.08499585413","eta":"30.43125297","ld":"5.128205128","Pfx":"0.08473426135","Pvr":"0.0002615927801","e100":"79.74","e75":"79.4449151","e50":"76.78426645","e25":"66.58678034","xp":"92.2958207","etap":"79.79181366","Ein":"1070.25599","El":"744.5636822","cl":"2747.439987","dP":"0.07868038672","dE":"689.2401877","ds":"2543.296293"}` |

## Limitations: what is not checked

- Efficiency by a test method (direct input-output, or loss segregation to IEC 60034-2-1 or IEEE 112): the fixed share and rated efficiency are the user's data and the stray load loss is not separated.
- Motors on a variable-speed drive, unbalanced or off-rated voltage, and the effect of temperature on winding loss.
- The accuracy of the slip method in the field (it depends on voltage and temperature) and the price and payback of a replacement motor.

## Open evidence gaps

- None recorded.
