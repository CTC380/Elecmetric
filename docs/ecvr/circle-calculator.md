# ECVR: Circle Calculator (Radius, Diameter, Circumference, Area)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | circle-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/circle-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 4d4876025c7ba70a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | d = 2r     circumference = 2πr = πd     area = πr² = πd² / 4     r = circumference / 2π     r = √(area / π) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): d=2r, C=2πr, A=πr²; inverses by rearrangement. |
| Reference | d = 2r circumference = 2πr = πd area = πr² = πd² / 4 r = circumference / 2π r = √(area / π) |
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

- The shape is a perfect circle
- Only the one value chosen is used; the others are worked out from it
- The tool works on plain numbers and does not track units: area is in the unit of length squared, so a diameter in mm gives an area in mm²
- For a stranded conductor the area found here is that of a solid round conductor of the same diameter, which is more than the copper area
- π is taken to full double-precision accuracy

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| k | The value you know | choice | 1 | one of 1, 2, 3, 4 |
| v | Value | (none) | 5 | >= 0, <= 1000000000000 |

## Output units

- r: Radius
- d: Diameter
- circ: Circumference
- area: Area

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 8 of 8 passed (6 reference, 0 unit, 2 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 32 of 32 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (3 boundary, 1 extreme, 2 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 32)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"k":1,"v":282.115}` | `{"r":"282.115","d":"564.23","circ":"1772.580823","area":"250035.8194"}` | `{"r":"282.115","d":"564.23","circ":"1772.580823","area":"250035.8194"}` |
| `{"k":3,"v":286.684}` | `{"r":"45.62717571","d":"91.25435141","circ":"286.684","area":"6540.29062"}` | `{"r":"45.62717571","d":"91.25435141","circ":"286.684","area":"6540.29062"}` |
| `{"k":1,"v":1000000000}` | `{"r":"1000000000","d":"2000000000","circ":"6283185307","area":"3141592654000000000"}` | `{"r":"1000000000","d":"2000000000","circ":"6283185307","area":"3141592654000000000"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
