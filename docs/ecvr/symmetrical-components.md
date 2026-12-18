# ECVR: Symmetrical Components Calculator (Phase, Sequence and Fault Currents)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | symmetrical-components |
| Calculator version | 1.0.0 |
| Division | 19 Power Systems |
| Public page | /calculators/symmetrical-components/ |
| Risk category | B (Engineering): Power-system studies that feed protection and design decisions. [rule: division 19] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | baae234935403602 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | V0 = (Va + Vb + Vc) / 3     V1 = (Va + a Vb + a² Vc) / 3     V2 = (Va + a² Vb + a Vc) / 3     a = 1∠120°     Va = V0 + V1 + V2     Vb = V0 + a² V1 + a V2     Vc = V0 + a V1 + a² V2     Faults (phase a reference, E = VLL / √3):  3-phase I = E / Z1     line-ground I = 3E / (Z0 + Z1 + Z2)     line-line I = √3 E / \|Z1 + Z2\|     double line-ground Ia1 = E / (Z1 + Z2‖Z0) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): V0=(Va+Vb+Vc)/3; V1=(Va+aVb+a²Vc)/3; V2=(Va+a²Vb+aVc)/3. |
| Reference | V0 = (Va + Vb + Vc) / 3 V1 = (Va + a Vb + a² Vc) / 3 V2 = (Va + a² Vb + a Vc) / 3 a = 1∠120° Va = V0 + V1 + V2 Vb = V0 + a² V1 + a V2 Vc = V0 + a V1 + a² V2 Faults (phase a reference, E = VLL / √3): 3-phase I = E / Z1 line-ground I = 3E / (Z0 + Z1 + Z2) line-line I = √3 E / \|Z1 + Z2\| double line-ground Ia1 = E / (Z1 + Z2‖Z0) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook power-system analysis (Fortescue symmetrical components and the sequence-network connections for bolted faults); no governing standard for the calculation. Short-circuit current calculation to IEC 60909 or ANSI/IEEE C37 uses voltage factors, impedance corrections and motor contributions that are not applied here, and unbalance limits come from the supply or equipment standard in use |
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

- The three phasors are one balanced-system quantity (all voltages or all currents) with phase a as the angle reference, and a normal phase order a-b-c, so that b lags a by 120°. The sequence components are those of phase a. Zero-sequence has equal phasors in all three phases, positive-sequence is the normal a-b-c rotation and negative-sequence is the opposite rotation
- The unbalance factors |V2| ÷ |V1| and |V0| ÷ |V1| are the simple ratios of the component magnitudes. They are not the same as the NEMA line-voltage definition (maximum deviation from the average ÷ the average), so compare with a limit only if that limit is defined the same way. The 2% warning level is a common screening value, not a requirement of any one standard
- Fault mode: a bolted (zero fault impedance) fault at one point of a balanced three-phase system, with the prefault voltage E = VLL / √3 and no load current or prefault phase shift. Z1, Z2 and Z0 are the Thévenin sequence impedances seen from the fault point, in ohms at that voltage. The single line-to-ground fault is on phase a, and the line-to-line and double line-to-ground faults are on phases b and c. Mutual coupling between sequences, arc resistance and the contribution of motors are not modelled
- Z0 depends on the transformer winding connections and the earthing of the system, so it must come from the equipment data or a system study: a delta winding or an ungrounded source blocks the zero-sequence path

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | What to calculate | choice | 0 | one of 0, 1, 2 |
| Ma | Phase a magnitude /Va/ (phase-to-sequence) | (none) | 230 | >= 0, no maximum; optional |
| Fa | Phase a angle (degrees) | (none) | 0 | no minimum, no maximum; optional |
| Mb | Phase b magnitude /Vb/ | (none) | 226 | >= 0, no maximum; optional |
| Fb | Phase b angle (degrees) | (none) | -119.5 | no minimum, no maximum; optional |
| Mc | Phase c magnitude /Vc/ | (none) | 234 | >= 0, no maximum; optional |
| Fc | Phase c angle (degrees) | (none) | 120.5 | no minimum, no maximum; optional |
| S0 | Zero-sequence magnitude /V0/ (sequence-to-phase) | (none) | 8 | >= 0, no maximum; optional |
| G0 | Zero-sequence angle (degrees) | (none) | 20 | no minimum, no maximum; optional |
| S1 | Positive-sequence magnitude /V1/ | (none) | 230 | >= 0, no maximum; optional |
| G1 | Positive-sequence angle (degrees) | (none) | 0 | no minimum, no maximum; optional |
| S2 | Negative-sequence magnitude /V2/ | (none) | 12 | >= 0, no maximum; optional |
| G2 | Negative-sequence angle (degrees) | (none) | -40 | no minimum, no maximum; optional |
| Vll | System line-to-line voltage at the fault (fault currents) | V | 400 | > 0, no maximum; optional |
| R1 | Positive-sequence resistance R1 | Ω | 0.02 | >= 0, no maximum; optional |
| X1 | Positive-sequence reactance X1 | Ω | 0.08 | >= 0, no maximum; optional |
| R2 | Negative-sequence resistance R2 | Ω | 0.02 | >= 0, no maximum; optional |
| X2 | Negative-sequence reactance X2 | Ω | 0.08 | >= 0, no maximum; optional |
| R0 | Zero-sequence resistance R0 | Ω | 0.06 | >= 0, no maximum; optional |
| X0 | Zero-sequence reactance X0 | Ω | 0.2 | >= 0, no maximum; optional |

## Output units

- M0: Zero-sequence |V0|
- A0: Zero-sequence angle (degrees)
- M1: Positive-sequence |V1|
- A1: Positive-sequence angle (degrees)
- M2: Negative-sequence |V2|
- A2: Negative-sequence angle (degrees)
- u2: Negative-sequence unbalance |V2| ÷ |V1| (%)
- u0: Zero-sequence unbalance |V0| ÷ |V1| (%)
- Pma: Phase a magnitude (rebuilt)
- Paa: Phase a angle (degrees)
- Pmb: Phase b magnitude (rebuilt)
- Pab: Phase b angle (degrees)
- Pmc: Phase c magnitude (rebuilt)
- Pac: Phase c angle (degrees)
- err: Round-trip check: largest phasor difference after rebuilding
- If3: Three-phase fault current (kA)
- Islg: Single line-to-ground fault current (phase a) (kA)
- Ill: Line-to-line fault current (phases b-c) (kA)
- Illgb: Double line-to-ground fault, phase b current (kA)
- Illgc: Double line-to-ground fault, phase c current (kA)
- Illgn: Double line-to-ground fault, earth return current 3 I0 (kA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 35 of 35 passed (15 reference, 7 unit, 13 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 44 of 44 passed |
| ETAF boundary, invalid and extreme tests | 64 of 64 passed (12 boundary, 19 extreme, 32 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 44)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Ma":231.13360984205937,"Fa":-109.27241611158479,"Mb":245.7513865153278,"Fb":123.61416248795341,"Mc":209.50326720405252,"Fc":6.074535154735645,"mode":0}` | `{"M0":"3.177","A0":"114.87","M1":"228.483","A1":"-113.24","M2":"18.836","A2":"-36.18","u2":"8.243939374","u0":"1.39047544"}` | `{"M0":"3.177","A0":"114.87","M1":"228.483","A1":"-113.24","M2":"18.836","A2":"-36.18","u2":"8.243939374","u0":"1.39047544"}` |
| `{"mode":1,"S0":43.517,"G0":5.7,"S1":223.564,"G1":-23.55,"S2":26.113,"G2":-107.44}` | `{"Pma":"264.3536223","Paa":"-24.56901631","Pmb":"165.5758504","Pab":"-132.1154196","Pmc":"245.7055974","Pac":"89.87741649","M0":"43.517","M1":"223.564","M2":"26.113"}` | `{"Pma":"264.3536223","Paa":"-24.56901631","Pmb":"165.5758504","Pab":"-132.1154196","Pmc":"245.7055974","Pac":"89.87741649","M0":"43.517","M1":"223.564","M2":"26.113"}` |
| `{"mode":2,"Vll":400,"R1":0.02,"X1":0.08,"R2":0.02,"X2":0.08,"R0":0,"X0":0.0001}` | `{"If3":"2.800560168","Islg":"4.198370577","Ill":"2.42535625","Illgb":"4.840942327","Illgc":"4.843406158","Illgn":"8.381956806"}` | `{"If3":"2.800560168","Islg":"4.198370577","Ill":"2.42535625","Illgb":"4.840942327","Illgc":"4.843406158","Illgn":"8.381956806"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
