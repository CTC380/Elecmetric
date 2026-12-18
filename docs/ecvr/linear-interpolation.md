# ECVR: Linear Interpolation Calculator

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | linear-interpolation |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/linear-interpolation/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | d2cd7dea5913794b (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | y = y₁ + (x − x₁) × (y₂ − y₁) / (x₂ − x₁)     x = x₁ + (y − y₁) × (x₂ − x₁) / (y₂ − y₁)     slope m = (y₂ − y₁) / (x₂ − x₁)     fraction t = (x − x₁) / (x₂ − x₁) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): y=y1+(x−x1)(y2−y1)/(x2−x1) from similar triangles. |
| Reference | y = y₁ + (x − x₁) × (y₂ − y₁) / (x₂ − x₁) x = x₁ + (y − y₁) × (x₂ − x₁) / (y₂ − y₁) slope m = (y₂ − y₁) / (x₂ − x₁) fraction t = (x − x₁) / (x₂ − x₁) |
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

- Between the two points the quantity is assumed to change in a straight line, which is only an approximation for a curve such as a thermistor or a lamp characteristic; use points close together for a curve
- x₂ must differ from x₁, and y₂ must differ from y₁ to find an x from a y
- A chosen x or y outside the two points is extrapolation, and is less reliable: the line is assumed to continue
- The fraction is 0 at the first point and 1 at the second; below 0 or above 1 means the value is outside the points
- The points can be in any order and the line can slope up or down

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| x1 | First point, x₁ | (none) | 0 | >= -1000000000000, <= 1000000000000 |
| y1 | First point, y₁ | (none) | 4 | >= -1000000000000, <= 1000000000000 |
| x2 | Second point, x₂ | (none) | 100 | >= -1000000000000, <= 1000000000000 |
| y2 | Second point, y₂ | (none) | 20 | >= -1000000000000, <= 1000000000000 |
| x | x to look up | (none) | 25 | >= -1000000000000, <= 1000000000000 |
| yt | y to look up (optional) | (none) |  | >= -1000000000000, <= 1000000000000; optional |

## Output units

- y: y at the chosen x
- m: Slope m = (y₂ − y₁) / (x₂ − x₁)
- t: Fraction of the way from x₁ to x₂
- b: Value of y at x = 0
- xt: x at the chosen y

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 19 of 19 passed (8 reference, 0 unit, 11 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 29 of 29 passed |
| ETAF boundary, invalid and extreme tests | 31 of 31 passed (18 boundary, 6 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 29)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"x1":-49.19,"y1":-16.78,"x2":120.71,"y2":38.432,"x":-18.505,"yt":""}` | `{"y":"-6.808368334","m":"0.324967628","t":"0.180606239","b":"-0.7948423779"}` | `{"y":"-6.808368334","m":"0.324967628","t":"0.180606239","b":"-0.7948423779"}` |
| `{"x1":-26.79,"y1":22.646,"x2":-190.78,"y2":-32.511,"x":-185.982,"yt":114.589}` | `{"y":"-30.89722303","m":"0.3363436795","t":"0.9707421184","b":"31.65664717","xt":"246.5702729"}` | `{"y":"-30.89722303","m":"0.3363436795","t":"0.9707421184","b":"31.65664717","xt":"246.5702729"}` |
| `{"x1":0,"y1":0,"x2":1,"y2":1,"x":0.5,"yt":0.25}` | `{"y":"0.5","m":"1","t":"0.5","xt":"0.25"}` | `{"y":"0.5","m":"1","t":"0.5","xt":"0.25"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
