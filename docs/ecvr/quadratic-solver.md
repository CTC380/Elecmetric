# ECVR: Quadratic Equation Solver

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | quadratic-solver |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/quadratic-solver/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | ad5f8e9e49077fa6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | x = (−b ± √D) / 2a     D = b² − 4ac     D > 0: two real roots     D = 0: one repeated root     D < 0: two complex roots, −b / 2a ± j√(−D) / 2a     x₁ + x₂ = −b / a     x₁ × x₂ = c / a |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Completing the square yields x=(−b±√D)/2a. |
| Reference | x = (−b ± √D) / 2a D = b² − 4ac D > 0: two real roots D = 0: one repeated root D < 0: two complex roots, −b / 2a ± j√(−D) / 2a x₁ + x₂ = −b / a x₁ × x₂ = c / a |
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

- The coefficients are plain real numbers
- x₁ is the root taken with +√D and x₂ with −√D, so for a negative a the larger root is x₂
- For real roots the smaller-magnitude root is found from x₁ × x₂ = c / a, which avoids losing digits to cancellation
- A negative discriminant gives a complex-conjugate pair; the imaginary parts are shown with their signs
- The vertex is the turning point of y = ax² + bx + c

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| a | Coefficient a (of x²) | (none) | 1 | no minimum, no maximum |
| b | Coefficient b (of x) | (none) | -5 | no minimum, no maximum |
| c | Constant c | (none) | 6 | no minimum, no maximum |

## Output units

- x1: Root x₁, real part (with +√D)
- x1i: Root x₁, imaginary part
- x2: Root x₂, real part (with −√D)
- x2i: Root x₂, imaginary part
- disc: Discriminant D = b² − 4ac
- xv: Vertex x (−b / 2a)
- yv: Vertex y (value at the vertex)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (8 reference, 0 unit, 3 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 25 of 25 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (3 extreme, 3 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 25)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"a":0.5,"b":-3.03,"c":-71.30075}` | `{"x1":"15.35","x2":"-9.29","disc":"151.7824","xv":"3.03","yv":"-75.8912"}` | `{"x1":"15.35","x2":"-9.29","disc":"151.7824","xv":"3.03","yv":"-75.8912"}` |
| `{"a":2,"b":-6.671,"c":22.977}` | `{"x1":"1.66775","x1i":"2.950781242","x2":"1.66775","x2i":"-2.950781242","disc":"-139.313759"}` | `{"x1":"1.66775","x1i":"2.950781242","x2":"1.66775","x2i":"-2.950781242","disc":"-139.313759"}` |
| `{"a":1,"b":0,"c":1}` | `{"x1i":"1","x2i":"-1","disc":"-4","yv":"1"}` | `{"x1i":"1","x2i":"-1","disc":"-4","yv":"1"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
