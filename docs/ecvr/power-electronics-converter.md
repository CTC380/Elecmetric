# ECVR: Power Converter Calculator (Rectifier, Inverter and DC-DC Converter)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | power-electronics-converter |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/power-electronics-converter/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 2823e95fc060d429 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Rectifier, ideal diodes, resistive load, Vm = √2 Vs:  half-wave Vdc = Vm / π, Vrms = Vm / 2;  full-wave bridge Vdc = 2 Vm / π, Vrms = Vm / √2;  3-phase half-wave Vdc = 3√3 Vm / 2π, Vrms = Vm √(1/2 + 3√3 / 8π) (Vm per phase);  3-phase bridge Vdc = 3 Vm / π, Vrms = Vm √(1/2 + 3√3 / 4π) (Vm line-to-line);  FF = Vrms / Vdc, RF = √(FF² − 1), fr = p f.  With capacitor: Vfl = Vm / (1 + 1 / (2 fr C RL)), Vrpp = Vfl / (fr C RL).  Inverter: 1-phase square V1 = 4 Vd / (π√2), Vo = Vd;  1-phase PWM V1 = ma Vd / √2;  3-phase six-step VLL1 = √6 Vd / π, Vo = √(2/3) Vd;  3-phase PWM VLL1 = √3 ma Vd / (2√2).  DC-DC (CCM): buck D = Vo / Vin, L = Vo (1 − D) / (fsw ΔIL), C = ΔIL / (8 fsw ΔV);  boost D = 1 − Vin / Vo, L = Vin D / (fsw ΔIL), C = Io D / (fsw ΔV);  buck-boost D = Vo / (Vin + Vo), L = Vin D / (fsw ΔIL), C = Io D / (fsw ΔV). |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ideal averaged output voltages for rectifier, inverter and DC-DC topologies. |
| Reference | Rectifier, ideal diodes, resistive load, Vm = √2 Vs: half-wave Vdc = Vm / π, Vrms = Vm / 2; full-wave bridge Vdc = 2 Vm / π, Vrms = Vm / √2; 3-phase half-wave Vdc = 3√3 Vm / 2π, Vrms = Vm √(1/2 + 3√3 / 8π) (Vm per phase); 3-phase bridge Vdc = 3 Vm / π, Vrms = Vm √(1/2 + 3√3 / 4π) (Vm line-to-line); FF = Vrms / Vdc, RF = √(FF² − 1), fr = p f. With capacitor: Vfl = Vm / (1 + 1 / (2 fr C RL)), Vrpp = Vfl / (fr C RL). Inverter: 1-phase square V1 = 4 Vd / (π√2), Vo = Vd; 1-phase PWM V1 = ma Vd / √2; 3-phase six-step VLL1 = √6 Vd / π, Vo = √(2/3) Vd; 3-phase PWM VLL1 = √3 ma Vd / (2√2). DC-DC (CCM): buck D = Vo / Vin, L = Vo (1 − D) / (fsw ΔIL), C = ΔIL / (8 fsw ΔV); boost D = 1 − Vin / Vo, L = Vin D / (fsw ΔIL), C = Io D / (fsw ΔV); buck-boost D = Vo / (Vin + Vo), L = Vin D / (fsw ΔIL), C = Io D / (fsw ΔV). |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook power-electronics relations (ideal-diode rectifier averages and RMS, inverter fundamental and six-step content, buck, boost and buck-boost continuous-conduction design equations); no governing standard for the calculation. Input harmonic limits (for example IEC 61000-3-2), drive and converter product standards and component ratings are not applied here, and this is a scope screen, not a clause review |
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

- Rectifier: ideal diodes with no forward drop and no source impedance, a purely resistive load and a sinusoidal supply. The diode currents shown are for that load without the capacitor; with a capacitor the diodes carry short pulses whose peak is several times the average, so the diode ratings must be checked separately. The capacitor formula treats the output as a falling straight line between peaks and is accurate only for small ripple
- Rectifier supply voltage is RMS: single-phase circuits use the voltage applied to the rectifier, the three-phase half-wave circuit uses the phase voltage and the three-phase bridge uses the line-to-line voltage. The peak inverse voltage is for the circuit named, not for a centre-tapped full-wave rectifier (which needs twice the peak)
- Inverter: the DC bus is steady and the switches are ideal with no dead time. PWM figures are for the fundamental in the linear range only: overmodulation is not covered, and the carrier-frequency harmonics are not summed, so the total RMS and the distortion are shown only for the square-wave and six-step cases, where they are exact. Three-phase voltages are line-to-line unless marked as phase voltages
- DC-DC converter: continuous conduction only, with ideal switch, diode, inductor and capacitor, so the duty cycle is the lossless value and the efficiency is used only for the input current and the loss. The inductor ripple is a percentage of the average inductor current (for a buck this is the load current, for a boost or buck-boost it is the load current ÷ (1 − D)). The output ripple is from the capacitance alone: the ESR of a real capacitor, which often dominates, is not included. The buck-boost output is of opposite polarity and its magnitude is entered

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | What to calculate | choice | 0 | one of 0, 1, 2 |
| rt | Rectifier circuit | choice | 1 | one of 0, 1, 2, 3 |
| Vs | AC supply voltage, RMS (rectifier) | V | 230 | > 0, no maximum; optional |
| f | Supply frequency (rectifier) | Hz | 50 | > 0, no maximum; optional |
| RL | Load resistance (rectifier) | Ω | 10 | > 0, no maximum; optional |
| Cf | Smoothing capacitor (rectifier, optional) | µF |  | > 0, no maximum; optional |
| it | Inverter circuit and control | choice | 3 | one of 0, 1, 2, 3, 4 |
| Vd | DC bus voltage (inverter) | V | 600 | > 0, no maximum; optional |
| ma | Modulation index ma (PWM inverter) | (none) | 0.9 | > 0, no maximum; optional |
| fo | Output frequency (inverter) | Hz | 50 | > 0, no maximum; optional |
| tp | DC-DC converter type | choice | 0 | one of 0, 1, 2 |
| Vin | Input voltage (DC-DC) | V | 48 | > 0, no maximum; optional |
| Vout | Output voltage, magnitude (DC-DC) | V | 12 | > 0, no maximum; optional |
| Iout | Output (load) current (DC-DC) | A | 5 | > 0, no maximum; optional |
| fsw | Switching frequency (DC-DC) | kHz | 100 | > 0, no maximum; optional |
| rl | Inductor ripple current, % of its average current (DC-DC) | (none) | 30 | > 0, <= 200; optional |
| rv | Output voltage ripple, % of output (DC-DC) | (none) | 1 | > 0, <= 100; optional |
| eta | Converter efficiency (DC-DC) | (none) | 95 | > 0, <= 100; optional |

## Output units

- Vm: Peak voltage of the conducting source (V)
- Vdc: Average (DC) output voltage (V)
- Vro: RMS output voltage (V)
- Idc: DC load current (A)
- Pdc: DC output power (W)
- er: Rectification efficiency Pdc ÷ Pac (%)
- FF: Form factor Vrms ÷ Vdc
- RF: Ripple factor (%)
- fr: Ripple frequency (Hz)
- PIV: Peak inverse voltage across each diode (V)
- Ida: Average current per diode (resistive load, no capacitor) (A)
- Idr: RMS current per diode (resistive load, no capacitor) (A)
- Vfl: Output voltage with the smoothing capacitor (average) (V)
- Ifl: Load current with the smoothing capacitor (A)
- Vrpp: Output ripple with the capacitor (peak to peak) (V)
- V1: Fundamental output voltage, RMS (three-phase: line-to-line) (V)
- V1p: Fundamental phase voltage, RMS (three-phase) (V)
- Vot: Total RMS output voltage including harmonics (V)
- THD: Total harmonic distortion of the output voltage (%)
- ut: DC bus utilisation V1 ÷ Vd
- vf: Volts per hertz of the fundamental
- D: Duty cycle D (ideal)
- IL: Average inductor current (A)
- dIL: Inductor ripple current (peak to peak) (A)
- Ipk: Peak inductor and switch current (A)
- Lm: Inductance needed (µH)
- Cm: Output capacitance needed (ideal capacitor) (µF)
- Vst: Voltage across the switch and diode when off (V)
- Iin: Average input current (A)
- Pl: Converter loss (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 45 of 45 passed (22 reference, 9 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 89 of 89 passed |
| ETAF boundary, invalid and extreme tests | 49 of 49 passed (6 boundary, 14 extreme, 28 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 89)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":0,"rt":0,"Vs":230,"f":50,"RL":367.55}` | `{"Vm":"325.2691193","Vdc":"103.5363764","Vro":"162.6345597","Idc":"0.2816933107","Pdc":"29.16550464","er":"40.52847346","FF":"1.570796327","RF":"121.1363323","fr":"50","PIV":"325.2691193","Ida":"0.2816933107","Idr":"0.4424828178"}` | `{"Vm":"325.2691193","Vdc":"103.5363764","Vro":"162.6345597","Idc":"0.2816933107","Pdc":"29.16550464","er":"40.52847346","FF":"1.570796327","RF":"121.1363323","fr":"50","PIV":"325.2691193","Ida":"0.2816933107","Idr":"0.4424828178"}` |
| `{"mode":1,"it":2,"Vd":24,"fo":50}` | `{"V1":"18.71272323","V1p":"10.80379579","Vot":"19.59591794","THD":"31.08419393","ut":"0.7796968012","vf":"0.3742544646"}` | `{"V1":"18.71272323","V1p":"10.80379579","Vot":"19.59591794","THD":"31.08419393","ut":"0.7796968012","vf":"0.3742544646"}` |
| `{"mode":2,"tp":0,"Vin":12,"Vout":5,"Iout":2,"fsw":500,"rl":20,"rv":1,"eta":100}` | `{"D":"0.4166666667","IL":"2","dIL":"0.4","Ipk":"2.2","Lm":"14.58333333","Cm":"2","Vst":"12","Iin":"0.8333333333"}` | `{"D":"0.4166666667","IL":"2","dIL":"0.4","Ipk":"2.2","Lm":"14.58333333","Cm":"2","Vst":"12","Iin":"0.8333333333"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
