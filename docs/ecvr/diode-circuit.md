# ECVR: Diode Circuit Calculator (Forward Drop, Rectifier and Clamp)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | diode-circuit |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/diode-circuit/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 1b105b5b33429a71 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | DC circuit, constant drop: I = (Vs − Vf) / R when Vs > Vf, otherwise I = 0     Vd = Vf     VR = I R; DC circuit, Shockley: I = Is (e^(Vd / nVt) − 1)     Vs = Vd + I R     Is = Iref / (e^(Vf / nVt) − 1)     Vt = kT / q     rd = nVt / (I + Is); Rectifier (Vt = Vf for one diode, 2 Vf for a bridge): Vpk = √2 Vs     θ1 = asin(Vt / Vpk)     conducts from θ1 to π − θ1     vo = Vpk sin θ − Vt; Average Vdc = (2 Vpk cos θ1 − Vt (π − 2θ1)) / (2π) half-wave, or / π for a bridge     RMS and ripple factor RF = √((Vrms / Vdc)² − 1); PIV = Vpk (half-wave) or Vpk − Vf (bridge)     diode loss = Vt × Idc     efficiency = Pload / (Pload + diode loss); Clamp: capacitor voltage = Vpk − Vf     highest output = 2 Vpk − Vf     lowest output = −Vf     PIV = 2 Vpk − Vf |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Constant-drop model I=(Vs−Vf)/R when conducting; Shockley model I=Is(e^(Vd/nVt)−1) with KVL Vs=Vd+IR. |
| Reference | DC circuit, constant drop: I = (Vs − Vf) / R when Vs > Vf, otherwise I = 0 Vd = Vf VR = I R DC circuit, Shockley: I = Is (e^(Vd / nVt) − 1) Vs = Vd + I R Is = Iref / (e^(Vf / nVt) − 1) Vt = kT / q rd = nVt / (I + Is) Rectifier (Vt = Vf for one diode, 2 Vf for a bridge): Vpk = √2 Vs θ1 = asin(Vt / Vpk) conducts from θ1 to π − θ1 vo = Vpk sin θ − Vt Average Vdc = (2 Vpk cos θ1 − Vt (π − 2θ1)) / (2π) half-wave, or / π for a bridge RMS and ripple factor RF = √((Vrms / Vdc)² − 1) PIV = Vpk (half-wave) or Vpk − Vf (bridge) diode loss = Vt × Idc efficiency = Pload / (Pload + diode loss) Clamp: capacitor voltage = Vpk − Vf highest output = 2 Vpk − Vf lowest output = −Vf PIV = 2 Vpk − Vf |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook diode relations (constant forward drop, the Shockley equation, the conduction angle and average and RMS output of a rectifier with a constant drop, and the diode clamp level); no governing standard for the calculation. Diode ratings, forward-drop and leakage limits and safe operating area are data-sheet specific and are not checked, and the repetitive peak reverse voltage margin is left to the designer. |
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

- The diode is described by one forward drop (constant-drop model) or by the Shockley equation with an ideality factor and the drop at one reference current; the series resistance of a real diode, reverse leakage, junction capacitance and reverse breakdown are not modelled
- In the DC circuit a source at or below the forward drop gives no current; a negative source reverse-biases the diode and the full source voltage appears across it
- The rectifiers have an ideal sine supply with no source impedance, a resistive load and no smoothing capacitor, and the diode drop is constant while it conducts; the output is the supply minus the drop from the point where the supply first exceeds it
- The ripple factor, form factor and efficiency are those of the unfiltered output; the smoothing capacitor and the supply impedance are not included (the Power Converter Calculator covers an ideal rectifier with a capacitor)
- The bridge peak inverse voltage is Vpk − Vf for each off diode while the other pair conducts; add a margin when choosing the rating, because supply spikes and transformer regulation are not included
- The clamp has an ideal capacitor that has charged to the peak, a diode that is ideal apart from the constant drop, and no load, so the output keeps the input swing of 2 Vpk shifted up; a load resistor lets the DC level sag between peaks

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | Circuit | choice | 1 | one of 1, 2, 3, 4 |
| model | Diode model (DC series circuit only) | choice | 1 | one of 1, 2 |
| Vs | Source voltage (DC volts for the DC circuit; RMS volts for the three AC circuits) | V | 5 | no minimum, no maximum |
| R | Resistor or load resistance | Ω | 330 | > 0, no maximum |
| Vf | Forward voltage drop | V | 0.7 | >= 0, no maximum |
| Iref | Current at which that drop applies (Shockley model) | mA | 10 | > 0, no maximum |
| n | Ideality factor n (Shockley model) | (none) | 1 | >= 1, <= 2 |
| T | Junction temperature in °C (Shockley model) | (none) | 25 | >= -55, <= 200 |

## Output units

- I: Diode current (DC circuit) or average load current (rectifier) (mA)
- Vd: Voltage across the diode (DC circuit) (V)
- VR: Voltage across the resistor (DC circuit) (V)
- rd: Dynamic resistance of the diode at this current (Shockley model) (Ω)
- Pd: Power in the diode (DC circuit) or total diode loss (rectifier) (W)
- PR: Power in the resistor or load (W)
- eta: Efficiency: load power ÷ (load power + diode loss) (%)
- Vpk: Peak of the AC supply (V)
- Vopk: Peak output voltage (V)
- Vomin: Lowest output voltage (clamp) (V)
- Vdc: Average (DC) output voltage (V)
- Vro: RMS output voltage (rectifier) (V)
- RF: Ripple factor, no filter (%)
- Ipk: Peak load current (rectifier) (mA)
- Ida: Average current per diode (rectifier) (mA)
- PIV: Peak inverse voltage across a diode (V)
- theta: Conduction angle in each pulse (rectifier)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 33 of 33 passed (18 reference, 4 unit, 11 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 70 of 70 passed |
| ETAF boundary, invalid and extreme tests | 24 of 24 passed (7 boundary, 6 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 70)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":1,"model":1,"Vs":21.06,"R":100,"Vf":0.45,"Iref":10,"n":1,"T":25}` | `{"I":"206.1","Vd":"0.45","VR":"20.61","Pd":"0.092745","PR":"4.247721","eta":"97.86324786"}` | `{"I":"206.1","Vd":"0.45","VR":"20.61","Pd":"0.092745","PR":"4.247721","eta":"97.86324786"}` |
| `{"mode":1,"model":2,"Vs":3,"R":100,"Vf":0.65,"Iref":5,"n":1.8,"T":100}` | `{"I":"22.62620779","Vd":"0.7373792207","VR":"2.262620779","rd":"2.558089855","Pd":"0.01668409547","PR":"0.05119452791","eta":"75.42069264"}` | `{"I":"22.62620779","Vd":"0.7373792207","VR":"2.262620779","rd":"2.558089855","Pd":"0.01668409547","PR":"0.05119452791","eta":"75.42069264"}` |
| `{"mode":4,"model":1,"Vs":5,"R":330,"Vf":0.7,"Iref":10,"n":1,"T":25}` | `{"Vpk":"7.071067812","Vdc":"6.371067812","Vopk":"13.44213562","Vomin":"-0.7","PIV":"13.44213562"}` | `{"Vpk":"7.071067812","Vdc":"6.371067812","Vopk":"13.44213562","Vomin":"-0.7","PIV":"13.44213562"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
