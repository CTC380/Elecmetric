# ECVR: DC-DC Converter Calculator (Buck, Boost and Buck-Boost Design with Switch, Diode and Inductor Losses)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | dc-dc-converter |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/dc-dc-converter/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | eba52e56fd9f0162 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Buck: D = (Vo + Vf + IL DCR) / (Vin − IL Rds + Vf), IL = Io.  Boost: (Vo + Vf) x² − (Vin + Io Rds) x + Io (Rds + DCR) = 0 with x = 1 − D, IL = Io / x.  Buck-boost: (Vin + Vo + Vf) x² − (Vin + Io Rds) x + Io (Rds + DCR) = 0\nΔIL = Von D / (L fsw), Von = Vin − IL (Rds + DCR) − Vo (buck) or Vin − IL (Rds + DCR) (boost, buck-boost);  Lcrit = Von D / (2 fsw IL);  ILrms = √(IL² + ΔIL² / 12)\nOutput ripple: buck ΔIL / (8 fsw C) + ΔIL ESR;  boost and buck-boost Io D / (fsw C) + (IL + ΔIL / 2) ESR\nLosses: switch D (IL² + ΔIL²/12) Rds, diode Vf (1 − D) IL, inductor ILrms² DCR;  η = Po / (Po + losses) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Inductor volt-second balance gives the duty ratio per topology; conduction losses modify the balance as stated. |
| Reference | Buck: D = (Vo + Vf + IL DCR) / (Vin − IL Rds + Vf), IL = Io. Boost: (Vo + Vf) x² − (Vin + Io Rds) x + Io (Rds + DCR) = 0 with x = 1 − D, IL = Io / x. Buck-boost: (Vin + Vo + Vf) x² − (Vin + Io Rds) x + Io (Rds + DCR) = 0\nΔIL = Von D / (L fsw), Von = Vin − IL (Rds + DCR) − Vo (buck) or Vin − IL (Rds + DCR) (boost, buck-boost); Lcrit = Von D / (2 fsw IL); ILrms = √(IL² + ΔIL² / 12)\nOutput ripple: buck ΔIL / (8 fsw C) + ΔIL ESR; boost and buck-boost Io D / (fsw C) + (IL + ΔIL / 2) ESR\nLosses: switch D (IL² + ΔIL²/12) Rds, diode Vf (1 − D) IL, inductor ILrms² DCR; η = Po / (Po + losses) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook switching-converter relations (continuous-conduction duty cycle with conduction losses, inductor and capacitor ripple, critical inductance); no governing standard for the calculation. EMC limits, converter product standards, switching and core loss and component ratings are not applied here, and this is a scope screen, not a clause review |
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

- Continuous conduction only: the inductor current stays above zero all the time. An inductor below the critical value, or a ripple above 200%, is rejected. Discontinuous operation has a different gain and is not modelled
- The duty cycle is found from the average voltages with the average inductor current; the ripple is then taken from that duty cycle and the output voltage. Switching losses (overlap, gate charge, diode recovery), core loss, capacitor loss and the control loop are not included, so the efficiency is the conduction-loss efficiency and is higher than the efficiency of a real converter
- The switch, diode and inductor resistance are constants; the diode drop is constant while it conducts. Dead time, a synchronous rectifier and the input capacitor ripple are not modelled
- The output ripple adds the capacitance part and the ESR part, which is a slight overestimate of the true peak-to-peak value because the two peaks do not coincide; the output inductance of the capacitor and the load transient are not included
- The buck-boost is the inverting type; the output polarity is opposite to the input and the output voltage entered is its magnitude. Isolated converters (flyback, forward) are not covered

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| tp | Converter type | choice | 0 | one of 0, 1, 2 |
| Vin | Input voltage | V | 48 | > 0, no maximum |
| Vout | Output voltage, magnitude | V | 12 | > 0, no maximum |
| Iout | Output (load) current | A | 5 | > 0, no maximum |
| fsw | Switching frequency | kHz | 100 | > 0, no maximum |
| rl | Inductor ripple current, % of its average current | (none) | 30 | > 0, <= 200; optional |
| L | Inductor you have, optional | µH |  | > 0, no maximum; optional |
| dV | Output voltage ripple target, % of output | (none) | 1 | > 0, <= 100; optional |
| C | Output capacitor you have, optional | µF |  | > 0, no maximum; optional |
| ESR | Output capacitor ESR | mΩ | 0 | >= 0, no maximum; optional |
| Rds | Switch on-resistance | mΩ | 0 | >= 0, no maximum; optional |
| Vf | Diode forward drop (V) | V | 0 | >= 0, no maximum; optional |
| DCR | Inductor winding resistance | mΩ | 0 | >= 0, no maximum; optional |

## Output units

- D: Duty cycle D
- IL: Average inductor current (A)
- dI: Inductor ripple current (peak to peak) (A)
- Ipk: Peak inductor and switch current (A)
- ILrms: RMS inductor current (A)
- L: Inductance used (µH)
- Lcrit: Critical inductance (current just reaches zero) (µH)
- Cm: Output capacitance needed for the ripple target (ESR not included) (µF)
- Vrip: Output ripple, peak to peak (capacitance plus ESR) (V)
- Isw: Average switch current (A)
- Iswr: RMS switch current (A)
- Id: Average diode current (A)
- Vst: Voltage across the switch and diode when off (V)
- Psw: Switch conduction loss (W)
- Pd: Diode conduction loss (W)
- PL: Inductor winding loss (W)
- Pl: Total of these three losses (W)
- Iin: Average input current (A)
- eta: Efficiency from these losses (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 36 of 36 passed (12 reference, 8 unit, 16 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 33 of 33 passed |
| ETAF boundary, invalid and extreme tests | 45 of 45 passed (8 boundary, 12 extreme, 24 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 33)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"tp":0,"Vin":5,"Vout":3.25,"Iout":6.11,"fsw":100,"rl":30,"dV":1,"ESR":8.5,"Rds":76.9,"Vf":0.37,"DCR":9.3}` | `{"D":"0.7503504491","IL":"6.11","dI":"1.833","Ipk":"7.0265","ILrms":"6.132869699","L":"5.007731646","Lcrit":"0.7511597469","Cm":"70.5","Vrip":"0.0480805","Isw":"4.584641244","Iswr":"5.312461688","Id":"1.525358756","Vst":"5","Psw":"2.170290962","Pd":"0.5643827397","PL":"0.349792444","Pl":"3.084466146","Iin":"4.588393229","eta":"86.55535395"}` | `{"D":"0.7503504491","IL":"6.11","dI":"1.833","Ipk":"7.0265","ILrms":"6.132869699","L":"5.007731646","Lcrit":"0.7511597469","Cm":"70.5","Vrip":"0.0480805","Isw":"4.584641244","Iswr":"5.312461688","Id":"1.525358756","Vst":"5","Psw":"2.170290962","Pd":"0.5643827397","PL":"0.349792444","Pl":"3.084466146","Iin":"4.588393229","eta":"86.55535395"}` |
| `{"tp":1,"Vin":12,"Vout":32.34,"Iout":7.47,"fsw":100,"rl":60,"dV":1,"ESR":34.5,"Rds":76.1,"Vf":0.34,"DCR":36.7,"L":277.3,"C":51.5}` | `{"D":"0.7019027131","IL":"25.05893321","dI":"0.2321962096","Ipk":"25.17503131","ILrms":"25.05902285","L":"277.3","Lcrit":"1.284731644","Cm":"162.1278067","Vrip":"1.886638244","Isw":"17.58893321","Iswr":"20.99435772","Id":"7.47","Vst":"32.34","Psw":"33.54206856","Pd":"2.5398","PL":"23.04593479","Pl":"59.12780334","Iin":"25.05896695","eta":"80.33711064"}` | `{"D":"0.7019027131","IL":"25.05893321","dI":"0.2321962096","Ipk":"25.17503131","ILrms":"25.05902285","L":"277.3","Lcrit":"1.284731644","Cm":"162.1278067","Vrip":"1.886638244","Isw":"17.58893321","Iswr":"20.99435772","Id":"7.47","Vst":"32.34","Psw":"33.54206856","Pd":"2.5398","PL":"23.04593479","Pl":"59.12780334","Iin":"25.05896695","eta":"80.33711064"}` |
| `{"tp":2,"Vin":24,"Vout":36,"Iout":1.5,"fsw":250,"rl":30,"dV":1,"ESR":40,"Rds":40,"Vf":0.5,"DCR":30,"C":100}` | `{"D":"0.6067271104","IL":"3.814145444","dI":"1.144243633","Ipk":"4.386267261","ILrms":"3.828421771","L":"50.3370438","Lcrit":"7.550556569","Cm":"10.11211851","Vrip":"0.2118543171","Isw":"2.314145444","Iswr":"2.98206069","Id":"1.5","Vst":"60","Psw":"0.3557074383","Pd":"0.75","PL":"0.4397043978","Pl":"1.545411836","Iin":"2.31439216","eta":"97.21775069"}` | `{"D":"0.6067271104","IL":"3.814145444","dI":"1.144243633","Ipk":"4.386267261","ILrms":"3.828421771","L":"50.3370438","Lcrit":"7.550556569","Cm":"10.11211851","Vrip":"0.211854317","Isw":"2.314145444","Iswr":"2.98206069","Id":"1.5","Vst":"60","Psw":"0.3557074383","Pd":"0.75","PL":"0.4397043978","Pl":"1.545411836","Iin":"2.31439216","eta":"97.21775069"}` |

## Limitations: what is not checked

- Discontinuous conduction, a synchronous rectifier and dead time, and isolated converters (flyback, forward).
- Switching loss (overlap, gate charge, diode recovery), core loss, capacitor loss, the control loop, input filter and transient response; the efficiency is conduction loss only.
- Component ratings and selection (inductor saturation, capacitor ripple current and life, MOSFET and diode voltage margin and temperature).

## Open evidence gaps

- None recorded.
