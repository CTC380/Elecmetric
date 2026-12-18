# ECVR: AC/DC Equivalent Value Converter (Peak, RMS and Mean Value of a Waveform)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ac-dc-equivalent |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/ac-dc-equivalent/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 25e7ad3d20bcc676 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Vrms = kr × Vpeak     Vavg = ka × Vpeak     form factor = Vrms / Vavg     crest factor = Vpeak / Vrms     P = Vrms² / R     meter = (π / (2√2)) × Vavg     [sine: kr 1/√2, ka 2/π; square: 1, 1; triangle: 1/√3, 1/2; full-wave rectified sine: 1/√2, 2/π; half-wave rectified sine: 1/2, 1/π] |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): For v(t)=Vpeak sin ωt, Vrms=√(mean of v²)=Vpeak/√2 and the rectified average is (2/π)Vpeak; the form and crest factors are the stated ratios. Square and triangle constants follow from the same integrals over one period. |
| Reference | Vrms = kr × Vpeak Vavg = ka × Vpeak form factor = Vrms / Vavg crest factor = Vpeak / Vrms P = Vrms² / R meter = (π / (2√2)) × Vavg [sine: kr 1/√2, ka 2/π; square: 1, 1; triangle: 1/√3, 1/2; full-wave rectified sine: 1/√2, 2/π; half-wave rectified sine: 1/2, 1/π] |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook circuit identity (RMS, average, form factor and crest factor of ideal waveforms; power in a resistor); no governing standard |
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

- The waveform is ideal, with no distortion and no other DC offset: a symmetrical sine, square or triangle has zero mean, so the average here is the mean of the absolute value (the rectified average); a rectified waveform has that same value as its DC component
- The RMS value is the DC value that gives the same average heat in a resistor, which is why it is called the equivalent value; it holds for a purely resistive load and for the heating effect only
- The load is a resistor, so the current has the same shape as the voltage; with a reactive load the current waveform changes and the power also depends on the phase
- A rectified waveform carries a DC component equal to its average, and its RMS value includes the AC ripple on top: the DC average alone understates the heat
- The meter line models an average-responding meter that is scaled to read the RMS value of a sine wave (reading = 1.1107 × average); a true-RMS meter reads the RMS value of any shape, within its crest-factor limit

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| wave | Waveform | choice | 1 | one of 1, 2, 3, 4, 5 |
| given | Value you know | choice | 1 | one of 1, 2, 3 |
| X | Voltage (or current) value | V | 325 | > 0, no maximum |
| R | Load resistance | Ω | 10 | > 0, no maximum |

## Output units

- Vp: Peak value (V)
- Vrms: RMS value (the equivalent DC value) (V)
- Vavg: Average value (mean of the absolute value) (V)
- ff: Form factor (RMS / average)
- cf: Crest factor (peak / RMS)
- Irms: RMS load current, Vrms / R (A)
- P: Power in the load, Vrms² / R (W)
- Ppk: Power if the peak were taken as DC, Vp² / R (W)
- pr: That power divided by the true power (= crest factor squared)
- Vm: Reading of an average-responding meter set for sine waves (V)
- me: Error of that meter against the true RMS (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (6 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 46 of 46 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 46)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"wave":1,"given":2,"X":144.18,"R":275.92}` | `{"Vp":"203.9013114","Vrms":"144.18","Vavg":"129.8076065","ff":"1.110720735","cf":"1.414213562","Irms":"0.522542766","P":"75.340216","Ppk":"150.680432","pr":"2","Vm":"144.18","me":"0"}` | `{"Vp":"203.9013114","Vrms":"144.18","Vavg":"129.8076065","ff":"1.110720735","cf":"1.414213562","Irms":"0.522542766","P":"75.340216","Ppk":"150.680432","pr":"2","Vm":"144.18","me":"0"}` |
| `{"wave":4,"given":1,"X":20.37,"R":293.33}` | `{"Vp":"20.37","Vrms":"14.40376513","Vavg":"12.96794476","ff":"1.110720735","cf":"1.414213562","Irms":"0.04910430277","P":"0.7072868442","Ppk":"1.414573688","pr":"2","Vm":"14.40376513","me":"0"}` | `{"Vp":"20.37","Vrms":"14.40376513","Vavg":"12.96794476","ff":"1.110720735","cf":"1.414213562","Irms":"0.04910430277","P":"0.7072868442","Ppk":"1.414573688","pr":"2","Vm":"14.40376513","me":"0"}` |
| `{"wave":4,"given":1,"X":100,"R":10}` | `{"Vp":"100","Vrms":"70.71067812","Vavg":"63.66197724","ff":"1.110720735","cf":"1.414213562","Irms":"7.071067812","P":"500","Ppk":"1000","pr":"2","Vm":"70.71067812","me":"0"}` | `{"Vp":"100","Vrms":"70.71067812","Vavg":"63.66197724","ff":"1.110720735","cf":"1.414213562","Irms":"7.071067812","P":"500","Ppk":"1000","pr":"2","Vm":"70.71067812","me":"0"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
