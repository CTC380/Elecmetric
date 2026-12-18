# ECVR: Triangle Calculator (Three Sides)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | triangle-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/triangle-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | d92e02a70553ae3d (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | s = (a + b + c) / 2     area = √(s (s − a)(s − b)(s − c))     cos A = (b² + c² − a²) / 2bc     A + B + C = 180°     inscribed radius = area / s     circumscribed radius = abc / (4 area) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Heron's formula and the law of cosines. |
| Reference | s = (a + b + c) / 2 area = √(s (s − a)(s − b)(s − c)) cos A = (b² + c² − a²) / 2bc A + B + C = 180° inscribed radius = area / s circumscribed radius = abc / (4 area) |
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

- The three sides must satisfy the triangle rule: each side is shorter than the sum of the other two. If the longest side equals the sum of the other two the triangle is flat and is rejected
- Angles come from the law of cosines and always add up to 180°
- The area is found with Heron's formula in a form that stays accurate for thin triangles
- The tool works on plain numbers and does not track units: enter all three sides in the same unit; the area is in that unit squared
- A warning is shown when the triangle is right-angled, as the Pythagorean theorem calculator then also applies

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| a | Side a | (none) | 7 | >= 0, <= 1000000000000 |
| b | Side b | (none) | 8 | >= 0, <= 1000000000000 |
| c | Side c | (none) | 9 | >= 0, <= 1000000000000 |

## Output units

- angA: Angle A, opposite side a (degrees)
- angB: Angle B, opposite side b (degrees)
- angC: Angle C, opposite side c (degrees)
- area: Area (Heron's formula)
- perim: Perimeter
- inr: Inscribed circle radius (area / s)
- cir: Circumscribed circle radius (abc / 4 area)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (7 reference, 0 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 35 of 35 passed |
| ETAF boundary, invalid and extreme tests | 19 of 19 passed (9 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 35)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"a":71.95,"b":34.61,"c":63.93}` | `{"angA":"88.60030591","angB":"28.74321629","angC":"62.65647779","area":"1105.97855","perim":"170.49","inr":"12.97411637","cir":"35.98573742"}` | `{"angA":"88.60030591","angB":"28.74321629","angC":"62.65647779","area":"1105.97855","perim":"170.49","inr":"12.97411637","cir":"35.98573742"}` |
| `{"a":55.75,"b":54.97,"c":16.67}` | `{"angA":"84.00132008","angB":"78.69860359","angC":"17.30007633","area":"455.666123","perim":"127.39","inr":"7.153875861","cir":"28.02847543"}` | `{"angA":"84.00132008","angB":"78.69860359","angC":"17.30007633","area":"455.666123","perim":"127.39","inr":"7.153875861","cir":"28.02847543"}` |
| `{"a":13,"b":14,"c":15}` | `{"angA":"53.13010235","angB":"59.48976259","angC":"67.38013505","area":"84","perim":"42","inr":"4","cir":"8.125"}` | `{"angA":"53.13010235","angB":"59.48976259","angC":"67.38013505","area":"84","perim":"42","inr":"4","cir":"8.125"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
