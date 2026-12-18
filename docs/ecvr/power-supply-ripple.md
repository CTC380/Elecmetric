# ECVR: Power Supply Ripple Calculator (Capacitor-Filtered Rectifier: Ripple Voltage, Capacitor Size and Regulator Headroom)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | power-supply-ripple |
| Calculator version | 1.0.0 |
| Division | 23 Electronics |
| Public page | /calculators/power-supply-ripple/ |
| Risk category | B (Engineering): Electronic circuit design values. [rule: division 23] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 9c040f6adbd48af7 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Vpk = Vs × √2     Vp = Vpk − n × Vd (n = 1 half-wave and centre-tap, 2 bridge)     fr = f (half-wave) or 2f (full-wave); ΔV = I / (fr × C)     Vmin = Vp − ΔV     Vdc = Vp − ΔV / 2     Vr = ΔV / (2√3)     ripple factor = Vr / Vdc; C needed = I / (fr × ΔV wanted)     headroom = Vmin − (Vo + dropout)     output ripple = Vr / 10^(rejection / 20) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ripple ΔV≈Iload/(f_r C) from the capacitor discharge between charging peaks; peak from transformer secondary less diode drops. |
| Reference | Vpk = Vs × √2 Vp = Vpk − n × Vd (n = 1 half-wave and centre-tap, 2 bridge) fr = f (half-wave) or 2f (full-wave) ΔV = I / (fr × C) Vmin = Vp − ΔV Vdc = Vp − ΔV / 2 Vr = ΔV / (2√3) ripple factor = Vr / Vdc C needed = I / (fr × ΔV wanted) headroom = Vmin − (Vo + dropout) output ripple = Vr / 10^(rejection / 20) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook rectifier and capacitor-filter relations (peak after the diodes, ripple = I / (fr C), RMS ripple = ripple / 2√3, ripple factor, capacitor for a target, regulator headroom and rejection in decibels); the diode drop, the regulator dropout and the rejection are the user's data-sheet figures and no standard sets the calculation, so this is a scope screen to confirm, not a clause review. |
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

- A constant DC load current: the capacitor discharges linearly and is recharged in a short pulse at each peak, which gives a sawtooth with RMS ripple ΔV / (2√3); a resistive load decays exponentially and the ripple is a little smaller
- The whole ripple period is taken as the discharge time, so the result is a little pessimistic for a large capacitor and it is a screening estimate once the ripple passes about 20% of the peak (a warning is given)
- Transformer and diode series resistance, the mains tolerance (typically −10%) and the capacitor tolerance are not included; allow for them in the voltage and the capacitance you enter
- The diode drop is one fixed figure at the peak current; the regulator dropout and ripple rejection are your data-sheet figures and the rejection is applied as a constant at the ripple frequency
- The capacitor ripple current (several times the DC load current), the diode surge current at switch-on and the transformer heating are not calculated

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| tp | Rectifier | choice | 2 | one of 0, 1, 2 |
| Vs | Transformer secondary RMS voltage | V | 12 | > 0, no maximum |
| f | Mains frequency | Hz | 50 | > 0, no maximum |
| Vd | Voltage drop of one diode | V | 0.7 | >= 0, no maximum |
| I | DC load current | A | 0.5 | > 0, no maximum |
| C | Filter capacitor | µF | 4700 | > 0, no maximum |
| dVt | Peak-to-peak ripple wanted | V | 0.5 | > 0, no maximum |
| Vo | Linear regulator output voltage (0 to leave the regulator out) | V | 12 | >= 0, no maximum |
| Vdo | Regulator dropout voltage | V | 2 | >= 0, no maximum |
| rr | Regulator ripple rejection (dB) | (none) | 60 | >= 0, <= 120 |

## Output units

- Vpk: Peak voltage from the secondary (V)
- Vp: Peak voltage on the capacitor, after the diodes (V)
- fr: Ripple frequency (Hz)
- dV: Peak-to-peak ripple (V)
- Vmin: Lowest voltage on the capacitor (V)
- Vdc: Average DC voltage (V)
- Vr: RMS ripple voltage (triangle shape) (V)
- rf: Ripple factor, RMS ripple / average DC (%)
- Cq: Capacitor needed for the ripple wanted (µF)
- head: Headroom: lowest input minus output and dropout (0 or more passes) (V)
- Vro: RMS ripple at the regulator output (mV)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 37 of 37 passed (11 reference, 8 unit, 18 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 34 of 34 passed (6 boundary, 9 extreme, 18 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"tp":2,"Vs":9,"f":50,"Vd":0.9,"I":0.1,"C":10000,"dVt":1,"Vo":3.3,"Vdo":0.3,"rr":80}` | `{"Vpk":"12.72792206","Vp":"10.92792206","fr":"100","dV":"0.1","Vmin":"10.82792206","Vdc":"10.87792206","Vr":"0.02886751346","rf":"0.2653770941","Cq":"1000","head":"7.227922061","Vro":"0.002886751346"}` | `{"Vpk":"12.72792206","Vp":"10.92792206","fr":"100","dV":"0.1","Vmin":"10.82792206","Vdc":"10.87792206","Vr":"0.02886751346","rf":"0.265377094","Cq":"1000","head":"7.227922061","Vro":"0.002886751346"}` |
| `{"tp":1,"Vs":9,"f":50,"Vd":1.1,"I":0.5,"C":1000,"dVt":0.5,"Vo":24,"Vdo":2.5,"rr":40}` | `{"Vpk":"12.72792206","Vp":"11.62792206","fr":"100","dV":"5","Vmin":"6.627922061","Vdc":"9.127922061","Vr":"1.443375673","rf":"15.81275194","Cq":"10000","head":"-19.87207794","Vro":"14.43375673"}` | `{"Vpk":"12.72792206","Vp":"11.62792206","fr":"100","dV":"5","Vmin":"6.627922061","Vdc":"9.127922061","Vr":"1.443375673","rf":"15.81275194","Cq":"10000","head":"-19.87207794","Vro":"14.43375673"}` |
| `{"tp":2,"Vs":12,"f":50,"Vd":0.7,"I":0.5,"C":2200,"dVt":0.5,"Vo":12,"Vdo":2,"rr":60}` | `{"Vpk":"16.97056275","Vp":"15.57056275","fr":"100","dV":"2.272727273","Vmin":"13.29783548","Vdc":"14.43419911","Vr":"0.6560798514","rf":"4.545315235","Cq":"10000","head":"-0.7021645243","Vro":"0.6560798514"}` | `{"Vpk":"16.97056275","Vp":"15.57056275","fr":"100","dV":"2.272727273","Vmin":"13.29783548","Vdc":"14.43419911","Vr":"0.6560798514","rf":"4.545315235","Cq":"10000","head":"-0.7021645242","Vro":"0.6560798514"}` |

## Limitations: what is not checked

- Transformer and diode series resistance, the conduction angle and the peak charging current, the mains tolerance and the capacitor tolerance and ageing: the voltage, drop and capacitance entered are used as given, and the whole ripple period is taken as the discharge time, which is slightly pessimistic.
- The ripple current rating and ESR of the capacitor, the diode surge current at switch-on, the transformer regulation and heating, and the regulator's rejection changing with frequency, input voltage or load: dropout and rejection are the user's data-sheet figures.
- A resistive or switching load (the calculator assumes a constant DC current), an LC or π filter, a capacitor-input filter with a bleeder, and any switching or three-phase rectifier.

## Open evidence gaps

- None recorded.
