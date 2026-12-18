# ECVR: Determinant and Inverse Calculator (2×2 and 3×3)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | matrix-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/matrix-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 01849a67c5793b0c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | For a 2 × 2 matrix [a b; c d]: det = ad − bc and the inverse is [d −b; −c a] / det     For 3 × 3, det is the cofactor expansion along row 1 and the inverse is the adjugate divided by det     trace = sum of the diagonal     det = 0: no inverse |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): 2×2 and 3×3 determinant and adjugate/cofactor inverse. |
| Reference | For a 2 × 2 matrix [a b; c d]: det = ad − bc and the inverse is [d −b; −c a] / det For 3 × 3, det is the cofactor expansion along row 1 and the inverse is the adjugate divided by det trace = sum of the diagonal det = 0: no inverse |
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

- The matrix is square, 2 × 2 or 3 × 3, with real entries; for a 2 × 2 matrix the third row and column are ignored
- The determinant must not be zero. If it is, the rows are dependent and the matrix has no inverse
- The inverse is found by elimination with row swapping, which keeps its accuracy when an entry is small, and is checked by multiplying it back against the original
- When the determinant is very small compared with the size of the entries the matrix is close to singular, so a small change in an entry changes the inverse a lot; a warning is shown
- The inverse entries for a third row and column are a dash for a 2 × 2 matrix

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Matrix size | choice | 2 | one of 2, 3 |
| m11 | Row 1, column 1 | (none) | 4 | >= -1000000000000, <= 1000000000000 |
| m12 | Row 1, column 2 | (none) | 7 | >= -1000000000000, <= 1000000000000 |
| m13 | Row 1, column 3 | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| m21 | Row 2, column 1 | (none) | 2 | >= -1000000000000, <= 1000000000000 |
| m22 | Row 2, column 2 | (none) | 6 | >= -1000000000000, <= 1000000000000 |
| m23 | Row 2, column 3 | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| m31 | Row 3, column 1 | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| m32 | Row 3, column 2 | (none) |  | >= -1000000000000, <= 1000000000000; optional |
| m33 | Row 3, column 3 | (none) |  | >= -1000000000000, <= 1000000000000; optional |

## Output units

- det: Determinant
- tr: Trace (sum of the diagonal)
- i11: Inverse, row 1 column 1
- i12: Inverse, row 1 column 2
- i13: Inverse, row 1 column 3
- i21: Inverse, row 2 column 1
- i22: Inverse, row 2 column 2
- i23: Inverse, row 2 column 3
- i31: Inverse, row 3 column 1
- i32: Inverse, row 3 column 2
- i33: Inverse, row 3 column 3
- res: Largest error of A × A⁻¹ against the identity

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 20 of 20 passed (7 reference, 0 unit, 13 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 36 of 36 passed |
| ETAF boundary, invalid and extreme tests | 46 of 46 passed (27 boundary, 9 extreme, 9 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 36)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":2,"m11":7,"m12":-4,"m13":"","m21":-1,"m22":2,"m23":"","m31":"","m32":"","m33":""}` | `{"det":"10","tr":"9","i11":"0.2","i12":"0.4","i21":"0.1","i22":"0.7"}` | `{"det":"10","tr":"9","i11":"0.2","i12":"0.4","i21":"0.1","i22":"0.7"}` |
| `{"n":3,"m11":-7,"m12":3,"m13":0,"m21":-2,"m22":9,"m23":-1,"m31":-9,"m32":-8,"m33":-2}` | `{"det":"197","i11":"-0.1319796954","i12":"0.03045685279","i13":"-0.0152284264","i21":"0.02538071066","i22":"0.07106598985","i23":"-0.03553299492","i31":"0.4923857868","i32":"-0.421319797","i33":"-0.2893401015"}` | `{"det":"197","i11":"-0.1319796954","i12":"0.03045685279","i13":"-0.0152284264","i21":"0.02538071066","i22":"0.07106598985","i23":"-0.03553299492","i31":"0.4923857868","i32":"-0.421319797","i33":"-0.2893401015"}` |
| `{"n":2,"m11":0.001,"m12":0,"m13":"","m21":0,"m22":1000,"m23":"","m31":"","m32":"","m33":""}` | `{"det":"1","tr":"1000.001","i11":"1000","i22":"0.001"}` | `{"det":"1","tr":"1000.001","i11":"1000","i22":"0.001"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
