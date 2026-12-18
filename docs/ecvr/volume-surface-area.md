# ECVR: Volume and Surface Area Calculator (Box, Cylinder, Sphere, Cone, Pipe)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | volume-surface-area |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/volume-surface-area/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | a95bc18665c79812 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | box: V = l w h, S = 2 (lw + lh + wh)     cylinder: V = π r² h, S = 2π r (r + h)     sphere: V = 4π r³ / 3, S = 4π r²     cone: V = π r² h / 3, S = π r (r + √(r² + h²))     pipe: V = π (R² − r²) L |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Standard volume and surface-area formulas. |
| Reference | box: V = l w h, S = 2 (lw + lh + wh) cylinder: V = π r² h, S = 2π r (r + h) sphere: V = 4π r³ / 3, S = 4π r² cone: V = π r² h / 3, S = π r (r + √(r² + h²)) pipe: V = π (R² − r²) L |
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

- Every dimension is in one consistent unit; the volume is in that unit cubed and the surface area in that unit squared. Dimensions in metres give cubic metres, and one cubic metre is 1000 litres
- The box side area is the four vertical faces; the cylinder and cone curved areas leave out the flat ends; for a sphere the curved area is the whole surface
- The hollow cylinder (pipe) total surface counts the outer and inner curved surfaces and both ring-shaped ends; the volume is the material of the wall, not the bore
- Dimensions the chosen solid does not use are ignored and a note says so
- The tool works on plain numbers and does not track units; wall thickness is the outer radius minus the inner radius

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| s | Solid | choice | 2 | one of 1, 2, 3, 4, 5 |
| x | First dimension | (none) | 2 | >= 0, <= 1000000000000 |
| y | Second dimension | (none) | 5 | >= 0, <= 1000000000000; optional |
| z | Third dimension | (none) |  | >= 0, <= 1000000000000; optional |

## Output units

- vol: Volume
- sa: Total surface area
- lat: Curved or side surface area (without the ends)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (10 reference, 0 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 36 of 36 passed |
| ETAF boundary, invalid and extreme tests | 19 of 19 passed (9 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 36)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"s":1,"x":98.302,"y":111.453,"z":98.96}` | `{"vol":"1084210.986","sa":"63426.81521","lat":"41514.7096"}` | `{"vol":"1084210.986","sa":"63426.81521","lat":"41514.7096"}` |
| `{"s":3,"x":115.652,"y":"","z":""}` | `{"vol":"6479597.839","sa":"168080.0463","lat":"168080.0463"}` | `{"vol":"6479597.839","sa":"168080.0463","lat":"168080.0463"}` |
| `{"s":1,"x":20,"y":10,"z":3}` | `{"vol":"600","sa":"580","lat":"180"}` | `{"vol":"600","sa":"580","lat":"180"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
