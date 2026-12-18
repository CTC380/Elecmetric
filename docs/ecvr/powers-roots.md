# ECVR: Exponent and Root Calculator

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | powers-roots |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/powers-roots/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 9fdb13dbe48d775a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | xⁿ = x × x × … (n times) for a whole n     x⁻ⁿ = 1 / xⁿ     x^(1/k) = k-th root of x     x^(m/k) = (k-th root of x)^m     xᵃ × xᵇ = xᵃ⁺ᵇ     (xᵃ)ᵇ = xᵃᵇ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Integer, negative and fractional exponent definitions. |
| Reference | xⁿ = x × x × … (n times) for a whole n x⁻ⁿ = 1 / xⁿ x^(1/k) = k-th root of x x^(m/k) = (k-th root of x)^m xᵃ × xᵇ = xᵃ⁺ᵇ (xᵃ)ᵇ = xᵃᵇ |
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

- Real numbers only: no complex result is returned
- A negative base is allowed only with a whole-number exponent, and zero cannot be raised to a negative power
- An odd root of a negative number is negative (the cube root of −8 is −2); an even root of a negative number is rejected
- Zero to the power zero is taken as 1
- The reciprocal is not defined for x = 0 and is shown as a dash

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| x | Number x | (none) | 8 | no minimum, no maximum |
| n | Exponent n | (none) | 2 | no minimum, no maximum |
| k | Root degree k | (none) | 3 | >= 1, <= 1000 |

## Output units

- pow: x to the power n (xⁿ)
- root: k-th root of x
- sq: x squared
- cube: x cubed
- rec: Reciprocal 1 / x

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (11 reference, 0 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 31 of 31 passed |
| ETAF boundary, invalid and extreme tests | 11 of 11 passed (3 boundary, 3 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 31)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"x":213.753,"n":-3.396,"k":2}` | `{"pow":"1.223539812e-8","root":"14.62029411","sq":"45690.34501","cube":"9766448.317","rec":"0.004678296913"}` | `{"pow":"1.223539812e-8","root":"14.62029411","sq":"45690.34501","cube":"9766448.317","rec":"0.004678296913"}` |
| `{"x":351.078,"n":-2.683,"k":8}` | `{"pow":"1.481433289e-7","root":"2.08053704","sq":"123255.7621","cube":"43272386.44","rec":"0.002848369878"}` | `{"pow":"1.481433289e-7","root":"2.08053704","sq":"123255.7621","cube":"43272386.44","rec":"0.002848369878"}` |
| `{"x":1,"n":5,"k":6}` | `{"pow":"1","root":"1","sq":"1","cube":"1","rec":"1"}` | `{"pow":"1","root":"1","sq":"1","cube":"1","rec":"1"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
