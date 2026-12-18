# ECVR: Rounding and Significant Figures

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | rounding-sig-figs |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/rounding-sig-figs/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 77f01ba15b3b2fd5 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Round to d places: look at the next digit; 5 or more rounds away from zero     Significant figures: the first non-zero digit is the first significant figure     Rounded up = ceiling, rounded down = floor, truncated = drop the digits     Rounding error = \|rounded − original\| |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Rounding at the specified place or significant digit. |
| Reference | Round to d places: look at the next digit; 5 or more rounds away from zero Significant figures: the first non-zero digit is the first significant figure Rounded up = ceiling, rounded down = floor, truncated = drop the digits Rounding error = \|rounded − original\| |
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

- Halves round away from zero (2.5 gives 3 and −2.5 gives −3), the usual school and engineering rule, not the round-half-to-even rule some software uses
- The number is rounded as written, so 1.005 to two places is 1.01 even though the nearest binary number is slightly below 1.005
- Decimal places and significant figures are rounded separately from the original number, not one after the other
- Rounded up and rounded down follow the number line, so −2.3 rounded up to a whole number is −2 and rounded down is −3
- Rounding to significant figures can give a value with trailing zeros that are not shown, so 1,234.5678 to three figures is 1,230

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| x | Number | (none) | 1234.5678 | >= -1000000000000000, <= 1000000000000000 |
| d | Decimal places | (none) | 2 | >= -6, <= 15 |
| s | Significant figures | (none) | 3 | >= 1, <= 15 |

## Output units

- rd: Rounded to the nearest (decimal places)
- up: Rounded up (toward +∞) to those places
- dn: Rounded down (toward −∞) to those places
- tr: Truncated (toward zero) to those places
- rs: Rounded to significant figures

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (9 reference, 0 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 37 of 37 passed |
| ETAF boundary, invalid and extreme tests | 17 of 17 passed (9 boundary, 3 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 37)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"x":5990.141,"d":-2,"s":2}` | `{"rd":"6000","up":"6000","dn":"5900","tr":"5900","rs":"6000"}` | `{"rd":"6000","up":"6000","dn":"5900","tr":"5900","rs":"6000"}` |
| `{"x":-13666.154186,"d":5,"s":1}` | `{"rd":"-13666.15419","up":"-13666.15418","dn":"-13666.15419","tr":"-13666.15418","rs":"-10000"}` | `{"rd":"-13666.15419","up":"-13666.15418","dn":"-13666.15419","tr":"-13666.15418","rs":"-10000"}` |
| `{"x":123456789,"d":-3,"s":5}` | `{"rd":"123457000","up":"123457000","dn":"123456000","tr":"123456000","rs":"123460000"}` | `{"rd":"123457000","up":"123457000","dn":"123456000","tr":"123456000","rs":"123460000"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
