# ECVR: AGL Series Circuit Load and CCR Size

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-ccr-loading |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-ccr-loading/ |
| Risk category | C (Critical): Constant-current regulator loading on an aviation lighting series circuit. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | d159ada823f1d9b8 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Pt = n × Plamp / ηT + I² × R × L     Vout = Pt / I     CCR ≥ Pt / max loading |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Series circuit load is lamp power through isolating-transformer efficiency plus cable I²RL; output voltage is load over current; CCR rating must cover the load at its permitted loading limit. |
| Reference | Pt = n × Plamp / ηT + I² × R × L Vout = Pt / I CCR ≥ Pt / max loading |
| Method basis | textbook |
| Standard and edition | IEC 61820-1; IEC 61820-1-2; IEC 61820-3-2; FAA AC 150/5345-10H, IEC 61820-1:2019; IEC 61820-1-2:2024; IEC 61820-3-2:2023; FAA AC 150/5345-10H (public scope screened; licensed clause review pending) |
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

- Resistive series circuit, power factor near unity
- Cable resistance given for the full loop length
- Standard CCR sizes (FAA AC 150/5345-10H, clause 1.2.4): 1, 2, 4, 7.5, 10, 15, 20, 25, 30 kW. 50 and 70 kW are replacement equipment only and are not offered for new designs. FAA AC 150/5345-10H clause 1.2.2 defines Class 1 (6.6 A) and Class 2 (20.0 A) output current; Style 1 gives three brightness steps and Style 2 gives five. Some manufacturers may offer additional ratings, such as 5 kW, subject to equipment specifications and project requirements; confirm against the current edition of AC 150/5345-10 and the manufacturer range before use

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Fittings on the circuit | (none) | 60 | >= 1, <= 500 |
| Pl | Lamp power per fitting | W | 45 | > 0, no maximum |
| et | Isolating transformer efficiency | (none) | 0.85 | > 0.5, <= 1 |
| I | Circuit current | A | 6.6 | > 0, no maximum |
| L | Series cable loop length | m | 4000 | > 0, no maximum |
| R | Series cable resistance | Ω/km | 3.08 | > 0, no maximum |
| ld | Maximum CCR loading | (none) | 0.8 | >= 0.3, <= 1 |

## Output units

- Pt: Total circuit load (kW)
- Vo: CCR output voltage (V)
- Pc: Cable loss (W)
- ccr: Smallest standard CCR (kW)
- pct: Loading of that CCR (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 22 of 22 passed (4 reference, 4 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 43 of 43 passed |
| ETAF boundary, invalid and extreme tests | 30 of 30 passed (8 boundary, 7 extreme, 14 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 43)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":82,"Pl":73.2,"et":0.921,"I":6.6,"L":1601,"R":0.94,"ld":0.747}` | `{"Pt":"6.58281903","Vo":"997.3968227","Pc":"65.5551864","ccr":"10","pct":"65.8281903"}` | `{"Pt":"6.58281903","Vo":"997.3968227","Pc":"65.5551864","ccr":"10","pct":"65.8281903"}` |
| `{"n":106,"Pl":182.3,"et":0.724,"I":4,"L":3246,"R":4.06,"ld":0.964}` | `{"Pt":"26.90119165","Vo":"6725.297913","Pc":"210.86016","ccr":"30","pct":"89.67063884"}` | `{"Pt":"26.90119165","Vo":"6725.297913","Pc":"210.86016","ccr":"30","pct":"89.67063884"}` |
| `{"n":1,"Pl":2009,"et":1,"I":1,"L":1000,"R":1,"ld":1}` | `{"Pt":"2.01","Vo":"2010","Pc":"1","ccr":"4","pct":"50.25"}` | `{"Pt":"2.01","Vo":"2010","Pc":"1","ccr":"4","pct":"50.25"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
