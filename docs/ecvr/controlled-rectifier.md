# ECVR: Controlled Rectifier Calculator (Thyristor Output Voltage, Firing Angle, Overlap and Input Power Factor)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | controlled-rectifier |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/controlled-rectifier/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | d9a712163f50ffeb (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Vm = √2 Vs    Average output: 1-phase half-wave R: Vm (1 + cos α) / 2π;  1-phase bridge R: Vm (1 + cos α) / π;  1-phase bridge R-L: 2 Vm cos α / π;  1-phase half-controlled: Vm (1 + cos α) / π;  3-pulse R-L (Vm per phase): 3√3 Vm cos α / 2π;  3-phase bridge R-L (Vm line-to-line): 3 Vm cos α / π\nRMS output (resistive): half-wave (Vm / 2) √((π − α + ½ sin 2α) / π);  bridge Vm √((π − α + ½ sin 2α) / 2π)\nR-L-E circuits: Id = (Vd0 cos α − E) / (R + Rc), Rc = 2ωLs / π (1-phase bridge), 3ωLs / 2π (3-pulse), 3ωLs / π (3-phase bridge);  cos α − cos(α + μ) = 2 ω Ls Id / Vc;  Vdc = Vd0 cos α − Rc Id\nInput current (steady load current Id): 1-phase bridge I = Id, I1 = 2√2 Id / π, φ1 = α;  half-controlled I = Id √((π − α) / π), I1 = 2√2 Id cos(α/2) / π, φ1 = α/2;  3-pulse I = Id / √3, I1 = √3 Id / (π √2);  3-phase bridge I = Id √(2/3), I1 = √6 Id / π, φ1 = α\nPF = P / S = (I1 / I) cos φ1,  P = Vdc Id (R-L-E) or Vrms² / R (resistive) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Average output is the mean of the conducting portion of the sine from firing angle α, giving the cosα expressions per topology. |
| Reference | Vm = √2 Vs Average output: 1-phase half-wave R: Vm (1 + cos α) / 2π; 1-phase bridge R: Vm (1 + cos α) / π; 1-phase bridge R-L: 2 Vm cos α / π; 1-phase half-controlled: Vm (1 + cos α) / π; 3-pulse R-L (Vm per phase): 3√3 Vm cos α / 2π; 3-phase bridge R-L (Vm line-to-line): 3 Vm cos α / π\nRMS output (resistive): half-wave (Vm / 2) √((π − α + ½ sin 2α) / π); bridge Vm √((π − α + ½ sin 2α) / 2π)\nR-L-E circuits: Id = (Vd0 cos α − E) / (R + Rc), Rc = 2ωLs / π (1-phase bridge), 3ωLs / 2π (3-pulse), 3ωLs / π (3-phase bridge); cos α − cos(α + μ) = 2 ω Ls Id / Vc; Vdc = Vd0 cos α − Rc Id\nInput current (steady load current Id): 1-phase bridge I = Id, I1 = 2√2 Id / π, φ1 = α; half-controlled I = Id √((π − α) / π), I1 = 2√2 Id cos(α/2) / π, φ1 = α/2; 3-pulse I = Id / √3, I1 = √3 Id / (π √2); 3-phase bridge I = Id √(2/3), I1 = √6 Id / π, φ1 = α\nPF = P / S = (I1 / I) cos φ1, P = Vdc Id (R-L-E) or Vrms² / R (resistive) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook power-electronics relations for ideal phase-controlled thyristor rectifiers (average and RMS output against firing angle, continuous-conduction R-L-E loads, overlap from source inductance, input displacement and power factor); no governing standard for the calculation. Converter and drive product standards (for example the IEC 61800 series), input harmonic limits and thyristor ratings are not applied here, and this is a scope screen, not a clause review |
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

- An ideal sinusoidal source and ideal thyristors: no forward drop, no turn-off time and no firing pulse limits. The firing angle is the same for every thyristor and is measured from the natural firing point
- Resistive circuits: the current follows the voltage, so the current is zero while a thyristor waits and stops at the voltage zero crossing. Source inductance is ignored in these two circuits
- R-L-E circuits: the load inductance is large enough to keep the load current steady and unbroken (continuous conduction, no ripple). The calculator does not check this, and a load with too little inductance or a high counter-EMF at a large firing angle makes the current discontinuous, where these formulas do not apply
- Source inductance (circuits 2, 4 and 5 only) gives the overlap angle and the voltage drop Rc Id. The supply current, distortion and reactive power are then those of the instant-commutation current, so they are close but not exact; the power factor is P / S with the reduced output, which gives the usual displacement factor ½ [cos α + cos(α + μ)]
- Three-phase half-wave: each secondary phase carries a one-way current with a DC component, which a delta-star transformer is normally used to handle; the figures are those of the converter terminals, and the distortion figure includes the DC component
- Reactive power is the fundamental reactive power only, not the distortion power. The supply is a stiff, balanced source of the voltage entered, and the thyristor ratings given are the steady-state average current and the peak reverse voltage, before any safety margin, snubber or transient allowance

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| ct | Circuit and load | choice | 2 | one of 0, 1, 2, 3, 4, 5 |
| Vs | Supply voltage, RMS | V | 230 | > 0, no maximum |
| f | Supply frequency | Hz | 50 | > 0, no maximum |
| alpha | Firing angle α (degrees) | (none) | 30 | >= 0, <= 180 |
| R | Load resistance | Ω | 10 | > 0, no maximum |
| E | Load counter-EMF, R-L-E circuits (V) | V | 0 | no minimum, no maximum; optional |
| Ls | Source inductance per phase, optional | mH |  | >= 0, no maximum; optional |

## Output units

- Vd0: Maximum average output (α = 0, no overlap) (V)
- Vdc: Average output voltage (V)
- rat: Average output as a percentage of the maximum
- Vro: RMS output voltage (ideal, no overlap) (V)
- fr: Output ripple frequency (Hz)
- Id: Average load current (A)
- Pw: Real power at the converter (negative when returned to the supply) (kW)
- S: Apparent power at the AC side (kVA)
- Q1: Fundamental reactive power (always lagging for a firing delay) (kVAR)
- PF: Power factor P / S (negative when power returns to the supply)
- DPF: Displacement power factor cos φ1
- Isrc: RMS supply current per line (or phase) (A)
- I1: Fundamental RMS supply current (A)
- THD: Supply current distortion, total including any DC component (%)
- mu: Overlap angle μ (degrees)
- gamma: Extinction angle γ = 180° − α − μ in inverter operation (degrees)
- dV: Average voltage lost to overlap (V)
- IavT: Average current per thyristor (A)
- PIV: Peak reverse voltage per thyristor (V)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 36 of 36 passed (23 reference, 4 unit, 9 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 61 of 61 passed |
| ETAF boundary, invalid and extreme tests | 22 of 22 passed (4 boundary, 6 extreme, 11 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 61)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"ct":0,"Vs":400,"f":50,"alpha":45.4,"R":29.33,"E":0}` | `{"Vdc":"153.2476166","Vro":"269.3573399","Id":"5.22494431","Isrc":"9.183680188","I1":"6.281371033","Pw":"2.473691666","S":"3.673472075","PF":"0.6733933498","DPF":"0.9845349261","Q1":"0.4401693641","THD":"106.6579102","IavT":"5.22494431","PIV":"565.6854249","fr":"50","Vd0":"180.0632632","rat":"85.10765265"}` | `{"Vdc":"153.2476166","Vro":"269.3573399","Id":"5.22494431","Isrc":"9.183680188","I1":"6.281371033","Pw":"2.473691666","S":"3.673472075","PF":"0.6733933498","DPF":"0.9845349261","Q1":"0.4401693641","THD":"106.6579102","IavT":"5.22494431","PIV":"565.6854249","fr":"50","Vd0":"180.0632632","rat":"85.10765265"}` |
| `{"ct":5,"Vs":400,"f":50,"alpha":84.8,"R":29.83,"E":14.2}` | `{"Vdc":"48.95879444","Id":"1.165229448","Pw":"0.05704822902","S":"0.6591533155","PF":"0.08654773886","DPF":"0.0906325802","Isrc":"0.9514058604","I1":"0.9085256734","Q1":"0.6268545056","Vro":"172.7856203","THD":"31.08419393","PIV":"565.6854249","fr":"300","IavT":"0.388409816","Vd0":"540.1897897","rat":"9.06325802"}` | `{"Vdc":"48.95879444","Id":"1.165229448","Pw":"0.05704822902","S":"0.6591533155","PF":"0.08654773886","DPF":"0.0906325802","Isrc":"0.9514058604","I1":"0.9085256734","Q1":"0.6268545056","Vro":"172.7856203","THD":"31.08419393","PIV":"565.6854249","fr":"300","IavT":"0.388409816","Vd0":"540.1897897","rat":"9.06325802"}` |
| `{"ct":5,"Vs":415,"f":50,"alpha":120,"R":5,"E":-400,"Ls":0.3}` | `{"Vdc":"-282.3413098","Id":"23.53173803","Pw":"-6.643981739","S":"13.81074478","PF":"-0.481073385","DPF":"-0.5037788708","Isrc":"19.21358365","I1":"18.34762087","Q1":"11.39247534","Vro":"317.821547","THD":"31.08419393","PIV":"586.8986284","fr":"300","IavT":"7.843912678","mu":"0.5012886238","dV":"2.117856423","gamma":"59.49871138","Vd0":"560.4469068","rat":"-50.37788708"}` | `{"Vdc":"-282.3413098","Id":"23.53173803","Pw":"-6.643981739","S":"13.81074478","PF":"-0.481073385","DPF":"-0.5037788708","Isrc":"19.21358365","I1":"18.34762087","Q1":"11.39247534","Vro":"317.821547","THD":"31.08419393","PIV":"586.8986284","fr":"300","IavT":"7.843912678","mu":"0.5012886238","dV":"2.117856423","gamma":"59.49871138","Vd0":"560.4469068","rat":"-50.37788707"}` |

## Limitations: what is not checked

- Discontinuous conduction: the R-L-E circuits assume enough load inductance to keep the current steady and unbroken, and the calculator does not check it; the current ripple, the inductance needed and a load of low inductance are outside it.
- Source inductance in the resistive and half-controlled circuits, unbalanced or distorted supplies, a freewheeling diode on the fully controlled circuits, and the effect of overlap on the supply current waveform (the distortion and reactive power use the instant-commutation current).
- Thyristor ratings and selection beyond the average current and peak reverse voltage (RMS and surge current, di/dt, dv/dt, turn-off time, snubbers and gate drive), harmonic limits and the transformer needed for the 3-pulse circuit's DC component.

## Open evidence gaps

- None recorded.
