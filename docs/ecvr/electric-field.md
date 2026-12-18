# ECVR: Electric Field Calculator (Point Charges, Field Vector at a Point and Force on a Test Charge)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | electric-field |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/electric-field/ |
| Risk category | B (Engineering): Circuit analysis feeding design work. [rule: division 04] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 54495491deecbbcc (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | k = 1 / (4π ε0 εr)     ε0 = 8.8541878128×10⁻¹² F/m     ri = √((px − xi)² + (py − yi)²)     Ei = k \|qi\| / ri²     pointing away from a positive charge and towards a negative one; Ex = Σ k qi (px − xi) / ri³     Ey = Σ k qi (py − yi) / ri³     E = √(Ex² + Ey²)     direction = atan2(Ey, Ex)     F = q0 E (the force reverses for a negative q0) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Point-charge field E=kq/r² with vector superposition. |
| Reference | k = 1 / (4π ε0 εr) ε0 = 8.8541878128×10⁻¹² F/m ri = √((px − xi)² + (py − yi)²) Ei = k \|qi\| / ri² pointing away from a positive charge and towards a negative one Ex = Σ k qi (px − xi) / ri³ Ey = Σ k qi (py − yi) / ri³ E = √(Ex² + Ey²) direction = atan2(Ey, Ex) F = q0 E (the force reverses for a negative q0) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook electrostatics (Coulomb field k q / r², vector superposition of point-charge fields, force F = q E); no governing standard, so this is a scope screen to confirm. |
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

- Point charges in a uniform, linear medium of relative permittivity εr
- The field is a vector: the contributions are added by components, so their directions matter (unlike potential, which adds as signed numbers)
- The charges and the field point lie in one plane; the field is then also in that plane
- ε0 = 8.8541878128×10⁻¹² F/m (CODATA 2018), so k = 8.98755×10⁹ N·m²/C² in vacuum
- The test charge is small enough not to disturb the other charges
- No conductors, boundaries or moving charges: charges induced on nearby conductors or dielectric interfaces are not modelled, and the field of a line, sheet or volume of charge is not covered

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Number of point charges | choice | 3 | one of 1, 2, 3 |
| er | Relative permittivity εr of the medium | (none) | 1 | >= 1, no maximum |
| q1 | Charge 1 | µC | 4 | no minimum, no maximum |
| x1 | Charge 1 position x | m | 0 | no minimum, no maximum |
| y1 | Charge 1 position y | m | 0 | no minimum, no maximum |
| q2 | Charge 2 | µC | -2 | no minimum, no maximum |
| x2 | Charge 2 position x | m | 0.4 | no minimum, no maximum |
| y2 | Charge 2 position y | m | 0 | no minimum, no maximum |
| q3 | Charge 3 | µC | 3 | no minimum, no maximum |
| x3 | Charge 3 position x | m | 0 | no minimum, no maximum |
| y3 | Charge 3 position y | m | 0.3 | no minimum, no maximum |
| px | Field point position x | m | 0.2 | no minimum, no maximum |
| py | Field point position y | m | 0.15 | no minimum, no maximum |
| q0 | Test charge q0 (for the force) | µC | 1 | no minimum, no maximum |

## Output units

- r1: Distance from charge 1 (m)
- r2: Distance from charge 2 (m)
- r3: Distance from charge 3 (m)
- E1: Field strength from charge 1 (V/m)
- E2: Field strength from charge 2 (V/m)
- E3: Field strength from charge 3 (V/m)
- Ex: Net field, x component (V/m)
- Ey: Net field, y component (V/m)
- E: Net field magnitude (V/m)
- ang: Direction of the net field (degrees from the +x axis)
- F: Force on the test charge (N)
- Fang: Direction of the force on the test charge (degrees from the +x axis)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 35 of 35 passed (9 reference, 12 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 39 of 39 passed |
| ETAF boundary, invalid and extreme tests | 29 of 29 passed (1 boundary, 13 extreme, 14 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 39)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":1,"er":80,"px":0.832,"py":-0.637,"q0":-1,"q1":25.444,"x1":0.926,"y1":-1.587,"q2":-42.298,"x2":-1.53,"y2":1.895,"q3":-31.694,"x3":0.603,"y3":0.053}` | `{"r1":"0.9546391989","E1":"3136.5938","Ex":"-308.8494769","Ey":"3121.351097","E":"3136.5938","ang":"95.65087273","F":"0.0031365938","Fang":"-84.34912727"}` | `{"r1":"0.9546391989","E1":"3136.5938","Ex":"-308.8494769","Ey":"3121.351097","E":"3136.5938","ang":"95.65087273","F":"0.0031365938","Fang":"-84.34912727"}` |
| `{"n":3,"er":2.5,"px":-0.192,"py":-0.646,"q0":0.01,"q1":-42.466,"x1":0.911,"y1":1.641,"q2":40.142,"x2":-1.35,"y2":-0.459,"q3":8.167,"x3":-0.757,"y3":1.093}` | `{"r1":"2.539089994","E1":"23680.26535","r2":"1.173001705","E2":"104882.5209","r3":"1.828481884","E3":"8781.781543","Ex":"116541.6152","Ey":"-3743.194668","E":"116601.7134","ang":"-1.839648017","F":"0.001166017134","Fang":"-1.839648017"}` | `{"r1":"2.539089994","E1":"23680.26535","r2":"1.173001705","E2":"104882.5209","r3":"1.828481884","E3":"8781.781543","Ex":"116541.6152","Ey":"-3743.194668","E":"116601.7134","ang":"-1.839648017","F":"0.001166017134","Fang":"-1.839648017"}` |
| `{"n":3,"er":1,"px":0,"py":0.3,"q0":2,"q1":-5,"x1":1,"y1":1,"q2":-5,"x2":-1,"y2":1,"q3":5,"x3":0,"y3":-2}` | `{"r1":"1.220655562","E1":"30159.56977","r2":"1.220655562","E2":"30159.56977","r3":"2.3","E3":"8494.850465","Ex":"0","Ey":"43085.60564","E":"43085.60564","ang":"90","F":"0.08617121128","Fang":"90"}` | `{"r1":"1.220655562","E1":"30159.56977","r2":"1.220655562","E2":"30159.56977","r3":"2.3","E3":"8494.850465","Ex":"0","Ey":"43085.60564","E":"43085.60564","ang":"90","F":"0.08617121128","Fang":"90"}` |

## Limitations: what is not checked

- Conductors, dielectric interfaces, induced charge, moving charges, and the field of a line, sheet or volume of charge; only point charges are modelled.
- Breakdown, corona, insulation or creepage limits: no field strength is compared with the strength of air or any insulation.
- Field in three dimensions: the charges and the field point are taken to lie in one plane.

## Open evidence gaps

- None recorded.
