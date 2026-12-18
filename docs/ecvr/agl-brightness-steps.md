# ECVR: AGL Brightness Step Current and Circuit Load

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-brightness-steps |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-brightness-steps/ |
| Risk category | C (Critical): Brightness-step currents on an aviation lighting circuit. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | d5bbdec4c5dd00f8 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | I = step current     Plamp = n × Pfull × (I / Ifull)^k / ηT     Pcable = I² × R × L     Pt = Plamp + Pcable     Vout = Pt / I     (Ifull = 6.6 A, or 20.0 A on the 20 A circuit type) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Lamp power at a reduced step scales with (I/Ifull)^k (k an empirical lamp exponent). Cable loss is I²RL; total power over the step current gives the CCR output voltage. |
| Reference | I = step current Plamp = n × Pfull × (I / Ifull)^k / ηT Pcable = I² × R × L Pt = Plamp + Pcable Vout = Pt / I (Ifull = 6.6 A, or 20.0 A on the 20 A circuit type) |
| Method basis | textbook |
| Standard and edition | IEC 61820-1-2; IEC 61820-3-2; FAA AC 150/5345-10H, IEC 61820-1-2:2024; IEC 61820-3-2:2023; FAA AC 150/5345-10H (public scope screened; licensed clause review pending) |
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
| Standards Referenced | Yes |

## Assumptions

- Step currents are the usual values: 2.8, 3.4, 4.1, 5.2, 6.6 A (5-step, 6.6 A), 4.8, 5.5, 6.6 A (3-step, 6.6 A) and 8.5, 10.3, 12.4, 15.8, 20.0 A (5-step, 20 A, FAA AC 150/5345-10H Class 2)
- Lamp power scales as a power of the current, with the exponent you enter
- Transformer efficiency is constant at every step
- Resistive series circuit, power factor near unity

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| ct | Circuit type | choice | 1 | one of 1, 2, 3 |
| b | Brightness step | choice | 3 | one of 1, 2, 3, 4, 5 |
| n | Fittings on the circuit | (none) | 60 | >= 1, <= 500 |
| Pl | Lamp power per fitting at full circuit current | W | 45 | > 0, no maximum |
| et | Isolating transformer efficiency | (none) | 0.85 | > 0.5, <= 1 |
| L | Series cable loop length | m | 4000 | > 0, no maximum |
| R | Series cable resistance | Ω/km | 3.08 | > 0, no maximum |
| k | Lamp power exponent | (none) | 2 | >= 1, <= 6 |

## Output units

- I: Circuit current at this step (A)
- pI: Current as % of full current
- Pt: Total circuit load at this step (kW)
- Vo: CCR output voltage at this step (V)
- Pc: Cable loss at this step (W)
- pL: Load as % of the full-current load

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 21 of 21 passed (6 reference, 3 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 44 of 44 passed |
| ETAF boundary, invalid and extreme tests | 27 of 27 passed (8 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 44)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"ct":2,"b":3,"n":184,"Pl":174.1,"et":0.681,"L":8800,"R":1.731,"k":2.53}` | `{"I":"6.6","pI":"100","Pt":"47.70377572","Vo":"7227.844806","Pc":"663.540768","pL":"100"}` | `{"I":"6.6","pI":"100","Pt":"47.70377572","Vo":"7227.844806","Pc":"663.540768","pL":"100"}` |
| `{"ct":1,"b":4,"n":288,"Pl":78.7,"et":0.802,"L":9709,"R":3.518,"k":2.64}` | `{"I":"5.2","pI":"78.78787879","Pt":"15.98430376","Vo":"3073.904568","Pc":"923.5853245","pL":"53.73020887"}` | `{"I":"5.2","pI":"78.78787879","Pt":"15.98430376","Vo":"3073.904568","Pc":"923.5853245","pL":"53.73020887"}` |
| `{"ct":3,"b":5,"n":60,"Pl":45,"et":0.85,"L":4000,"R":3.08,"k":2}` | `{"I":"20","pI":"100","Pt":"8.104470588","Vo":"405.2235294","Pc":"4928","pL":"100"}` | `{"I":"20","pI":"100","Pt":"8.104470588","Vo":"405.2235294","Pc":"4928","pL":"100"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
