# ECVR: Electric Potential Calculator (Point Charges, Potential at a Point and Energy of the Group)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | electric-potential |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/electric-potential/ |
| Risk category | B (Engineering): Circuit analysis feeding design work. [rule: division 04] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 5de572fded901894 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | k = 1 / (4π ε0 εr)     ε0 = 8.8541878128×10⁻¹² F/m     ri = √((px − xi)² + (py − yi)²)     Vi = k × qi / ri     V = V1 + V2 + V3; W = q0 × V     U = k × Σ (qi × qj / rij) over each pair of charges |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): V=kq/r summed algebraically; energy W=q0V; group energy sums pairwise terms. |
| Reference | k = 1 / (4π ε0 εr) ε0 = 8.8541878128×10⁻¹² F/m ri = √((px − xi)² + (py − yi)²) Vi = k × qi / ri V = V1 + V2 + V3 W = q0 × V U = k × Σ (qi × qj / rij) over each pair of charges |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook electrostatics (Coulomb potential kq/r, superposition of scalar potentials, work q0 V and the pair energy of a charge group, with epsilon0 from CODATA 2018); no governing standard sets the calculation, and no field simulation, conductor or dielectric-boundary model is included; a scope screen to confirm, not a clause review |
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

- Point charges in a uniform, linear medium of relative permittivity εr, with potential taken as zero at infinity
- The potential is a scalar: the contributions are added as signed numbers, with no direction
- The charges and the field point lie in one plane; the distance is the straight-line distance
- ε0 = 8.8541878128×10⁻¹² F/m (CODATA 2018), so k = 8.98755×10⁹ N·m²/C² in vacuum
- The work is that of an outside agent bringing the test charge in slowly, without the test charge disturbing the other charges
- U counts each pair once; a single charge has no pair energy and the self-energy of a point charge is not included
- No conductors, boundaries or moving charges: charges induced on nearby conductors or dielectric interfaces are not modelled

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
| q0 | Test charge q0 (for the work) | µC | 1 | no minimum, no maximum |

## Output units

- r1: Distance from charge 1 (m)
- r2: Distance from charge 2 (m)
- r3: Distance from charge 3 (m)
- v1: Potential from charge 1 (V)
- v2: Potential from charge 2 (V)
- v3: Potential from charge 3 (V)
- V: Total potential at the field point (V)
- W: Work to bring the test charge from infinity (J)
- U: Electrostatic energy of the charges themselves (J)
- Qn: Net charge (µC)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 36 of 36 passed (10 reference, 12 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 34 of 34 passed |
| ETAF boundary, invalid and extreme tests | 29 of 29 passed (1 boundary, 13 extreme, 14 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 34)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":3,"er":1,"px":1.371,"py":0.196,"q0":0.01,"q1":-26.879,"x1":-0.059,"y1":0.052,"q2":-12.507,"x2":0.544,"y2":0.132,"q3":-32.785,"x3":1.689,"y3":1.029}` | `{"r1":"1.437232062","v1":"-168084.4806","r2":"0.8294727241","v2":"-135516.5842","r3":"0.891635015","v3":"-330468.0509","V":"-634069.1157","W":"-0.006340691157","Qn":"-72.171","U":"11.45583497"}` | `{"r1":"1.437232062","v1":"-168084.4806","r2":"0.8294727241","v2":"-135516.5842","r3":"0.891635015","v3":"-330468.0509","V":"-634069.1157","W":"-0.006340691157","Qn":"-72.171","U":"11.45583497"}` |
| `{"n":2,"er":2.5,"px":-1.534,"py":1.106,"q0":0,"q1":21.276,"x1":1.138,"y1":1.866,"q2":41.684,"x2":0.396,"y2":0.358,"q3":15.201,"x3":0.492,"y3":-1.005}` | `{"r1":"2.777982001","v1":"27533.5336","r2":"2.06988019","v2":"72397.83457","V":"99931.36817","W":"0","Qn":"62.96","U":"1.897055935"}` | `{"r1":"2.777982001","v1":"27533.5336","r2":"2.06988019","v2":"72397.83457","V":"99931.36817","W":"0","Qn":"62.96","U":"1.897055935"}` |
| `{"n":2,"er":1,"px":0.05,"py":0.2,"q0":1,"q1":3,"x1":0,"y1":0,"q2":-3,"x2":0.1,"y2":0,"q3":0,"x3":5,"y3":5}` | `{"r1":"0.2061552813","v1":"130788.0895","r2":"0.2061552813","v2":"-130788.0895","V":"0","W":"0","Qn":"0","U":"-0.8088796613"}` | `{"r1":"0.2061552813","v1":"130788.0895","r2":"0.2061552813","v2":"-130788.0895","V":"0","W":"0","Qn":"0","U":"-0.8088796613"}` |

## Limitations: what is not checked

- The electric field (its size or direction), the force on a charge, or any equipotential line or map: only the potential at one point is found.
- Conductors, grounded surfaces, dielectric interfaces or induced charge, a medium that changes with position, moving charges or time-varying fields, and charge distributions other than point charges (lines, surfaces or volumes).
- The self-energy of the charges, the three-dimensional case (the points are in one plane), and whether the medium and the point-charge model suit the real arrangement.

## Open evidence gaps

- None recorded.
