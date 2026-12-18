# ECVR: Area Calculator (Rectangle, Trapezoid, Ellipse, Sector, Ring, Polygon)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | area-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/area-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 15521351cae49a31 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | rectangle = l w     triangle = b h / 2     trapezoid = (a + b) h / 2     parallelogram = b h     ellipse = π a b     sector = r² θ / 2     ring = π (R² − r²)     regular polygon = n s² / (4 tan(π / n)) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Closed-form areas of the listed shapes; regular polygon area n s²/(4 tan(π/n)) comes from n isosceles triangles. |
| Reference | rectangle = l w triangle = b h / 2 trapezoid = (a + b) h / 2 parallelogram = b h ellipse = π a b sector = r² θ / 2 ring = π (R² − r²) regular polygon = n s² / (4 tan(π / n)) |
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

- Every dimension is in one consistent unit, and the area is in that unit squared: metres give square metres, millimetres give square millimetres
- The perimeter is shown for the rectangle, ellipse, sector, ring and regular polygon, where the dimensions fix it. The triangle, trapezoid and parallelogram need their slanted sides, which are not entered, so the perimeter shows a dash; for a triangle with three known sides use the triangle calculator
- The ellipse perimeter has no simple closed form; it is found with the arithmetic-geometric mean method and is accurate to many digits. The ring perimeter is both circles added together. The sector perimeter is the two radii plus the arc
- Dimensions the chosen shape does not use are ignored and a note says so
- The tool works on plain numbers and does not track units

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| s | Shape | choice | 1 | one of 1, 2, 3, 4, 5, 6, 7, 8 |
| x | First dimension | (none) | 6 | >= 0, <= 1000000000000 |
| y | Second dimension | (none) | 4 | >= 0, <= 1000000000000; optional |
| z | Third dimension | (none) |  | >= 0, <= 1000000000000; optional |

## Output units

- area: Area
- perim: Perimeter (shown where the dimensions fix it)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 21 of 21 passed (17 reference, 0 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 48 of 48 passed |
| ETAF boundary, invalid and extreme tests | 19 of 19 passed (9 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 48)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"s":1,"x":247.186,"y":202.628,"z":""}` | `{"area":"50086.80481","perim":"899.628"}` | `{"area":"50086.80481","perim":"899.628"}` |
| `{"s":7,"x":253.415,"y":158.969,"z":""}` | `{"area":"122358.8112","perim":"2591.08509"}` | `{"area":"122358.8112","perim":"2591.08509"}` |
| `{"s":1,"x":1000000,"y":0.001,"z":""}` | `{"area":"1000","perim":"2000000.002"}` | `{"area":"1000","perim":"2000000.002"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
