# ECVR: Trigonometry (Sin, Cos, Tan)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | trig-functions |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/trig-functions/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 9ad3a0171dc5c854 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | sin θ = opposite / hypotenuse     cos θ = adjacent / hypotenuse     tan θ = sin θ / cos θ     csc = 1 / sin     sec = 1 / cos     cot = cos / sin     radians = degrees × π / 180 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Right-triangle definitions and reciprocal identities. |
| Reference | sin θ = opposite / hypotenuse cos θ = adjacent / hypotenuse tan θ = sin θ / cos θ csc = 1 / sin sec = 1 / cos cot = cos / sin radians = degrees × π / 180 |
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

- The angle is measured counter-clockwise from the positive x axis, so a negative angle turns clockwise
- Choose the unit that matches your angle: 30 means 30° in degrees mode and 30 rad in radians mode
- An angle within 1e-9° of a multiple of 90° is treated as exactly that multiple, so cos 90° is 0 and not 6e-17
- Where a function is not defined (tan and sec at 90° and 270°, cot and csc at 0° and 180°) the result is a dash
- Angles beyond ±1,000,000,000° are rejected because the angle itself is no longer held with enough precision

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| x | Angle | (none) | 30 | no minimum, no maximum |
| u | Angle unit | choice | 1 | one of 1, 2 |

## Output units

- sin: sin θ
- cos: cos θ
- tan: tan θ
- csc: csc θ (1 / sin θ)
- sec: sec θ (1 / cos θ)
- cot: cot θ (1 / tan θ)
- deg: Angle in degrees
- rad: Angle in radians
- red: Equivalent angle from 0° to 360°

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (10 reference, 0 unit, 1 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 50 of 50 passed |
| ETAF boundary, invalid and extreme tests | 3 of 3 passed (1 extreme, 1 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 50)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"x":284.767,"u":1}` | `{"sin":"-0.9669703544","cos":"0.2548888653","tan":"-3.793693982","csc":"-1.034157868","sec":"3.92327848","cot":"-0.2635953255","deg":"284.767","rad":"4.970121751","red":"284.767"}` | `{"sin":"-0.9669703544","cos":"0.2548888653","tan":"-3.793693982","csc":"-1.034157868","sec":"3.92327848","cot":"-0.2635953255","deg":"284.767","rad":"4.970121751","red":"284.767"}` |
| `{"x":-57.1643,"u":2}` | `{"sin":"-0.5774748","cos":"0.8164085101","tan":"-0.7073355959","deg":"-3275.273129","rad":"-57.1643"}` | `{"sin":"-0.5774748","cos":"0.8164085101","tan":"-0.7073355959","deg":"-3275.273129","rad":"-57.1643"}` |
| `{"x":720,"u":1}` | `{"sin":"0","cos":"1","red":"0","deg":"720"}` | `{"sin":"0","cos":"1","red":"0","deg":"720"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
