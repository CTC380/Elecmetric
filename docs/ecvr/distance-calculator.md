# ECVR: Distance Calculator (Between Two Points, 2D or 3D)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | distance-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/distance-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | c035af8331864464 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | distance = √((x₂ − x₁)² + (y₂ − y₁)² + (z₂ − z₁)²)     horizontal = √(Δx² + Δy²)     midpoint = ((x₁ + x₂) / 2, (y₁ + y₂) / 2, (z₁ + z₂) / 2)     angle = atan(Δz / horizontal) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Distance is the Pythagorean norm of coordinate differences; midpoint is the coordinate mean. |
| Reference | distance = √((x₂ − x₁)² + (y₂ − y₁)² + (z₂ − z₁)²) horizontal = √(Δx² + Δy²) midpoint = ((x₁ + x₂) / 2, (y₁ + y₂) / 2, (z₁ + z₂) / 2) angle = atan(Δz / horizontal) |
| Method basis | textbook |
| Standard and edition | Not applicable: Pure mathematics or statistics; no electrical standard governs the method |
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

- The distance is the straight line between the two points, not the length of a cable route that goes around obstacles, so a real cable needs an allowance on top
- Every coordinate is in one consistent unit and the distance is in that same unit. Negative coordinates are allowed
- A blank z is taken as 0, so leaving every z blank gives the 2D distance. If only one point has a z value a note says the blank one was taken as 0
- The angle is measured up from the horizontal plane; it is negative when point 2 is lower than point 1, and is not defined when the two points are the same
- The tool works on plain numbers and does not track units

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| x1 | Point 1, x | (none) | 0 | >= -1000000000000, <= 1000000000000 |
| y1 | Point 1, y | (none) | 0 | >= -1000000000000, <= 1000000000000 |
| z1 | Point 1, z (optional) | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| x2 | Point 2, x | (none) | 3 | >= -1000000000000, <= 1000000000000 |
| y2 | Point 2, y | (none) | 4 | >= -1000000000000, <= 1000000000000 |
| z2 | Point 2, z (optional) | (none) |  | >= -1000000000000, <= 1000000000000; optional |

## Output units

- dist: Distance between the points
- horiz: Horizontal distance (x and y only)
- dx: Difference in x
- dy: Difference in y
- dz: Difference in z
- mx: Midpoint x
- my: Midpoint y
- mz: Midpoint z
- elev: Angle of the line above the horizontal (degrees)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (6 reference, 0 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 34 of 34 passed |
| ETAF boundary, invalid and extreme tests | 31 of 31 passed (18 boundary, 6 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 34)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"x1":297.607,"y1":-177.984,"z1":"","x2":200.483,"y2":-106.459,"z2":""}` | `{"dist":"120.6188087","horiz":"120.6188087","dx":"-97.124","dy":"71.525","mx":"249.045","my":"-142.2215"}` | `{"dist":"120.6188087","horiz":"120.6188087","dx":"-97.124","dy":"71.525","mx":"249.045","my":"-142.2215"}` |
| `{"x1":196.855,"y1":-235.486,"z1":117.878,"x2":150.282,"y2":-173.857,"z2":275.373}` | `{"dist":"175.4190782","horiz":"77.24751109","dx":"-46.573","dy":"61.629","dz":"157.495","mx":"173.5685","my":"-204.6715","mz":"196.6255","elev":"63.87315963"}` | `{"dist":"175.4190782","horiz":"77.24751109","dx":"-46.573","dy":"61.629","dz":"157.495","mx":"173.5685","my":"-204.6715","mz":"196.6255","elev":"63.87315963"}` |
| `{"x1":1000000,"y1":1000000,"z1":1000000,"x2":-1000000,"y2":-1000000,"z2":-1000000}` | `{"dist":"3464101.615","horiz":"2828427.125","dx":"-2000000","dy":"-2000000","dz":"-2000000","elev":"-35.26438968"}` | `{"dist":"3464101.615","horiz":"2828427.125","dx":"-2000000","dy":"-2000000","dz":"-2000000","elev":"-35.26438968"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
