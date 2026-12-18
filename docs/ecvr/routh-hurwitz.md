# ECVR: Routh-Hurwitz Stability Calculator (Routh Array, Roots in the Right Half Plane)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | routh-hurwitz |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/routh-hurwitz/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 1947ce98ec8dd83c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Row 1: a_n, a_(n−2), a_(n−4), ...     Row 2: a_(n−1), a_(n−3), a_(n−5), ...\nEach later row: b = (first of the row above × next entry of the row two above − first of the row two above × next entry of the row above) / first of the row above\nRight-half-plane roots = sign changes in the first column;  stable only if there are none and no root is on the imaginary axis\nZero row: auxiliary polynomial A(s) from the row above; the zero row is replaced by the coefficients of dA/ds; roots on the imaginary axis = degree of A − 2 × (sign changes from the auxiliary row down)\nZero first entry (rest of the row not zero): the zero is replaced by a small positive ε and the signs are read as ε → 0+ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Routh array rows from polynomial coefficients; sign changes in first column count right-half-plane roots. |
| Reference | Row 1: a_n, a_(n−2), a_(n−4), ... Row 2: a_(n−1), a_(n−3), a_(n−5), ...\nEach later row: b = (first of the row above × next entry of the row two above − first of the row two above × next entry of the row above) / first of the row above\nRight-half-plane roots = sign changes in the first column; stable only if there are none and no root is on the imaginary axis\nZero row: auxiliary polynomial A(s) from the row above; the zero row is replaced by the coefficients of dA/ds; roots on the imaginary axis = degree of A − 2 × (sign changes from the auxiliary row down)\nZero first entry (rest of the row not zero): the zero is replaced by a small positive ε and the signs are read as ε → 0+ |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook control theory (Routh-Hurwitz criterion on the characteristic polynomial: the Routh array, sign changes in the first column, the auxiliary polynomial for a zero row); no governing standard for the calculation |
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

- A linear time-invariant system with a polynomial characteristic equation with real coefficients. The roots of the characteristic equation are the poles of the closed loop; the system is stable only if all of them are in the left half plane
- The array is built in exact arithmetic (coefficients are read as decimal fractions), so a zero in the table is a true zero and not a rounding result; the counts are those of the polynomial entered
- A zero in the first column with the rest of its row not zero is replaced by ε, a small positive number (the exact value 10^-80 is used in exact arithmetic, so the signs are those of ε → 0+); the rows from that one on depend on ε, so their first-column values are not shown and only their signs are used
- A zero row is handled by the auxiliary polynomial; its roots on the imaginary axis are counted, and a second zero row (repeated roots on the imaginary axis) is outside what this tool counts and is flagged, but a system with repeated imaginary roots is unstable
- The criterion gives the number of unstable roots, not their values, and it needs the characteristic equation: this tool does not form it from a block diagram, and it does not find a gain range

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| deg | Degree of the polynomial n | choice | 4 | one of 2, 3, 4, 5, 6 |
| a6 | Coefficient a6 of s⁶ (used for degree 6) | (none) | 1 | no minimum, no maximum |
| a5 | Coefficient a5 of s⁵ (degree 5 and 6) | (none) | 1 | no minimum, no maximum |
| a4 | Coefficient a4 of s⁴ (degree 4 to 6) | (none) | 1 | no minimum, no maximum |
| a3 | Coefficient a3 of s³ (degree 3 to 6) | (none) | 2 | no minimum, no maximum |
| a2 | Coefficient a2 of s² | (none) | 3 | no minimum, no maximum |
| a1 | Coefficient a1 of s | (none) | 4 | no minimum, no maximum |
| a0 | Constant term a0 | (none) | 5 | no minimum, no maximum |

## Output units

- nR: Roots in the right half plane (sign changes in the first column)
- nI: Roots on the imaginary axis
- nL: Roots in the left half plane
- stab: Stability: 1 stable, 0 marginally stable, −1 unstable
- pa: Degree of the auxiliary polynomial (zero row only)
- c0: First column, row 1 (s^n)
- c1: First column, row 2
- c2: First column, row 3
- c3: First column, row 4
- c4: First column, row 5
- c5: First column, row 6
- c6: First column, row 7
- c7: First column, row 8 (degree 6 with a zero row only)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 21 of 21 passed (14 reference, 0 unit, 7 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 51 of 51 passed |
| ETAF boundary, invalid and extreme tests | 15 of 15 passed (7 extreme, 7 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 51)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"deg":3,"a6":1,"a5":1,"a4":1,"a3":2,"a2":8,"a1":-4,"a0":-40}` | `{"nR":"1","nI":"0","nL":"2","stab":"-1","c0":"2","c1":"8","c2":"6","c3":"-40"}` | `{"nR":"1","nI":"0","nL":"2","stab":"-1","c0":"2","c1":"8","c2":"6","c3":"-40"}` |
| `{"deg":2,"a6":1,"a5":1,"a4":1,"a3":2,"a2":-1,"a1":-5,"a0":0}` | `{"nR":"0","nI":"1","nL":"1","stab":"0"}` | `{"nR":"0","nI":"1","nL":"1","stab":"0"}` |
| `{"deg":4,"a6":1,"a5":1,"a4":1,"a3":0,"a2":5,"a1":0,"a0":4}` | `{"nR":"0","nI":"4","nL":"0","stab":"0"}` | `{"nR":"0","nI":"4","nL":"0","stab":"0"}` |

## Limitations: what is not checked

- The characteristic equation itself: it is not formed from a block diagram or a transfer function here, and a wrong equation gives a wrong verdict.
- A second all-zero row (repeated roots on the imaginary axis), which is flagged and not counted, and polynomials above degree 6 or with complex coefficients.
- The range of a gain K for stability, the root values, gain and phase margins and the transient response; the criterion counts unstable roots only.

## Open evidence gaps

- None recorded.
