# ECVR: Slope Calculator (Gradient, Grade and Angle from Two Points)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | slope-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/slope-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | e31e0876c5f2c4aa (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | m = (y₂ − y₁) / (x₂ − x₁)     grade = 100 m     angle = atan(m)     1 in N: N = run / rise     length = √(run² + rise²)     y = m x + b,  b = y₁ − m x₁ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): m=Δy/Δx; grade=100m; angle=atan m. |
| Reference | m = (y₂ − y₁) / (x₂ − x₁) grade = 100 m angle = atan(m) 1 in N: N = run / rise length = √(run² + rise²) y = m x + b, b = y₁ − m x₁ |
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

- The two points are joined by a straight line and the slope is the same everywhere along it
- Slope is rise divided by run. A positive slope rises from point 1 to point 2, a negative slope falls, and the order of the points does not change the slope
- Grade is the slope as a percentage, so a grade of 5% rises 5 units for every 100 units of run. "1 in N" is the same gradient written as the run needed for one unit of rise
- A vertical line (the two x values equal) has no defined slope, grade, 1-in-N or y-intercept; its angle is 90° and its length is still found. A level line has slope zero and no 1-in-N figure
- The tool works on plain numbers and does not track units: enter all four values in the same unit; the slope, grade and angle do not depend on which unit that is
- Identical points do not define a line and are rejected

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| x1 | Point 1, x | (none) | 0 | >= -1000000000000, <= 1000000000000 |
| y1 | Point 1, y | (none) | 0 | >= -1000000000000, <= 1000000000000 |
| x2 | Point 2, x | (none) | 20 | >= -1000000000000, <= 1000000000000 |
| y2 | Point 2, y | (none) | 1 | >= -1000000000000, <= 1000000000000 |

## Output units

- m: Slope m (rise / run)
- grade: Grade (percent)
- ang: Angle from the horizontal (degrees)
- ratio: Run per unit rise (the N in 1 in N)
- rise: Rise (y2 − y1)
- run: Run (x2 − x1)
- len: Length along the line
- b: y-intercept b (y at x = 0)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (7 reference, 0 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 34 of 34 passed |
| ETAF boundary, invalid and extreme tests | 21 of 21 passed (12 boundary, 4 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 34)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"x1":137.836,"y1":-196.196,"x2":306.283,"y2":-63.629}` | `{"rise":"132.567","run":"168.447","len":"214.355782","m":"0.786995316","grade":"78.6995316","ang":"38.20257985","b":"-304.6722864","ratio":"1.270655593"}` | `{"rise":"132.567","run":"168.447","len":"214.355782","m":"0.786995316","grade":"78.6995316","ang":"38.20257985","b":"-304.6722864","ratio":"1.270655593"}` |
| `{"x1":-104.238,"y1":-123.474,"x2":65.207,"y2":-90.786}` | `{"rise":"32.688","run":"169.445","len":"172.5691553","m":"0.1929121544","grade":"19.29121544","ang":"10.9189213","b":"-103.3652229","ratio":"5.183706559"}` | `{"rise":"32.688","run":"169.445","len":"172.5691553","m":"0.1929121544","grade":"19.29121544","ang":"10.9189213","b":"-103.3652229","ratio":"5.183706559"}` |
| `{"x1":-3.5,"y1":12.25,"x2":8.75,"y2":-6.5}` | `{"rise":"-18.75","run":"12.25","len":"22.3969864","m":"-1.530612245","grade":"-153.0612245","ang":"-56.84207612","b":"6.892857143","ratio":"0.6533333333"}` | `{"rise":"-18.75","run":"12.25","len":"22.3969864","m":"-1.530612245","grade":"-153.0612245","ang":"-56.84207612","b":"6.892857143","ratio":"0.6533333333"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
