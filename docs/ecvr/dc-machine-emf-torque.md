# ECVR: DC Machine EMF and Torque Calculator (Motor or Generator)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | dc-machine-emf-torque |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/dc-machine-emf-torque/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | d10d097cb1db6dc8 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ea = Φ Z N P / (60 A)     Motor: Ea = V − Ia Ra − Vb, so N = 60 A Ea / (Φ Z P)     Generator: V = Ea − Ia Ra − Vb     ω = 2π N / 60     Te = Ea Ia / ω = (P Z / (2π A)) Φ Ia     A = P (lap), A = 2 (wave) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ea=ΦZNP/(60A) from flux cutting; electromagnetic torque Te=EaIa/ω; armature voltage equation closes motor and generator cases. |
| Reference | Ea = Φ Z N P / (60 A) Motor: Ea = V − Ia Ra − Vb, so N = 60 A Ea / (Φ Z P) Generator: V = Ea − Ia Ra − Vb ω = 2π N / 60 Te = Ea Ia / ω = (P Z / (2π A)) Φ Ia A = P (lap), A = 2 (wave) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook machine relations (EMF and torque equations of a DC machine, armature voltage balance); no governing standard for the calculation |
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

- The EMF equation is for the generated voltage between the brushes with the flux per pole Φ taken as steady. Z is the total number of armature conductors and A the number of parallel paths: A = P for a simplex lap winding and A = 2 for a simplex wave winding. Duplex and other multiple windings are not covered
- Ea is the voltage induced in the armature. For a motor it is the back EMF, found from the terminal voltage less the armature resistance drop and the brush drop; for a generator the terminal voltage is the EMF less the same drops
- The torque is the electromagnetic (air-gap) torque Ea × Ia / ω. The shaft torque is a little less, because friction, windage and iron losses take some of it. The terminal power is the electrical power into the armature of a motor or out of the armature of a generator
- The efficiency shown is that of the armature circuit only (copper and brush loss). It leaves out field-circuit loss, core loss, friction and windage, so the machine efficiency is lower
- Armature reaction and saturation change the flux with load. Enter the flux per pole that applies at the working load and field current, from a magnetisation curve or a test; this calculator does not predict it
- A motor speed is found from Ea and Φ, so a weak or lost field gives a very high speed. The speed result is only as good as the flux value entered

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| op | Operation | choice | 1 | one of 1, 0 |
| P | Number of poles P | (none) | 4 | >= 2, <= 48 |
| Z | Total armature conductors Z | (none) | 720 | >= 2, <= 1000000 |
| wind | Armature winding | choice | 0 | one of 0, 1 |
| phi | Flux per pole Φ (mWb) | (none) | 12 | > 0, <= 100000 |
| V | Terminal voltage V (used for a motor) | V | 230 | > 0, no maximum; optional |
| N | Speed N (used for a generator) | rpm |  | > 0, no maximum; optional |
| Ia | Armature current Ia | A | 40 | >= 0, no maximum |
| Ra | Armature circuit resistance Ra | Ω | 0.25 | >= 0, no maximum |
| Vb | Total brush contact drop | V | 2 | >= 0, no maximum |

## Output units

- A: Parallel paths A
- Ea: Generated EMF Ea (back EMF for a motor) (V)
- Nr: Speed N (rpm)
- w: Angular speed ω (rad/s)
- Vt: Terminal voltage V (V)
- Te: Electromagnetic torque Te (N·m)
- Pd: Developed power Ea × Ia (kW)
- Pcu: Armature copper loss Ia² Ra (kW)
- Pbr: Brush contact loss Vb × Ia (kW)
- Pt: Terminal power V × Ia (kW)
- eff: Armature-circuit efficiency (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 26 of 26 passed (8 reference, 4 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 45 of 45 passed |
| ETAF boundary, invalid and extreme tests | 36 of 36 passed (11 boundary, 8 extreme, 16 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 45)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"op":1,"P":4,"Z":120,"wind":0,"phi":54.4,"Ia":72.49,"Ra":0.591,"Vb":2.5,"V":600}` | `{"A":"4","Ea":"554.65841","Nr":"5097.963327","w":"533.8574712","Vt":"600","Te":"75.31446183","Pd":"40.20718814","Pcu":"3.105586859","Pbr":"0.181225","Pt":"43.494","eff":"92.44306833"}` | `{"A":"4","Ea":"554.65841","Nr":"5097.963327","w":"533.8574712","Vt":"600","Te":"75.31446183","Pd":"40.20718814","Pcu":"3.105586859","Pbr":"0.181225","Pt":"43.494","eff":"92.44306833"}` |
| `{"op":0,"P":6,"Z":720,"wind":0,"phi":24.2,"Ia":122.99,"Ra":0.361,"Vb":2.5,"N":1500}` | `{"A":"6","Ea":"435.6","Nr":"1500","w":"157.0796327","Vt":"388.70061","Te":"341.0655034","Pd":"53.574444","Pcu":"5.460680976","Pbr":"0.307475","Pt":"47.80628802","eff":"89.23338154"}` | `{"A":"6","Ea":"435.6","Nr":"1500","w":"157.0796327","Vt":"388.70061","Te":"341.0655034","Pd":"53.574444","Pcu":"5.460680976","Pbr":"0.307475","Pt":"47.80628802","eff":"89.23338154"}` |
| `{"op":1,"P":2,"Z":200,"wind":0,"phi":40,"Ia":15,"Ra":0.8,"Vb":2,"V":110}` | `{"A":"2","Ea":"96","Nr":"720","w":"75.39822369","Vt":"110","Te":"19.09859317","Pd":"1.44","Pcu":"0.18","Pbr":"0.03","Pt":"1.65","eff":"87.27272727"}` | `{"A":"2","Ea":"96","Nr":"720","w":"75.39822369","Vt":"110","Te":"19.09859317","Pd":"1.44","Pcu":"0.18","Pbr":"0.03","Pt":"1.65","eff":"87.27272727"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
