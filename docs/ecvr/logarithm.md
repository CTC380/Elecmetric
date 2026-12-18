# ECVR: Logarithm Calculator

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | logarithm |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/logarithm/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 9430d73129a2a1f9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | log_b x = y means b^y = x     log_b x = ln x / ln b     log(xy) = log x + log y     log(x / y) = log x − log y     log(xⁿ) = n log x |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Change of base logb x=ln x/ln b and product/quotient/power rules. |
| Reference | log_b x = y means b^y = x log_b x = ln x / ln b log(xy) = log x + log y log(x / y) = log x − log y log(xⁿ) = n log x |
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

- x must be greater than zero and the base greater than zero and not equal to 1
- The base for the first result is whatever you enter; the other three results are always base 10, base e and base 2
- A base of exactly 10 or 2 uses the exact logarithm, so log₁₀ 1000 is 3 and not 2.9999999999999996
- Decibels are 10 log₁₀ of a power ratio and 20 log₁₀ of a voltage or current ratio

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| x | Number x | (none) | 1000 | > 0, no maximum |
| b | Base b | (none) | 10 | > 0, no maximum |

## Output units

- lb: log base b of x
- l10: Common logarithm log₁₀ x
- ln: Natural logarithm ln x
- l2: Binary logarithm log₂ x

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (10 reference, 0 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 24 of 24 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 24)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"x":3555.0137,"b":16}` | `{"lb":"2.948909851","l10":"3.550841279","ln":"8.176114196","l2":"11.7956394"}` | `{"lb":"2.948909851","l10":"3.550841279","ln":"8.176114196","l2":"11.7956394"}` |
| `{"x":888.6291,"b":1.5}` | `{"lb":"16.74541114","l10":"2.948720531","ln":"6.789679938","l2":"9.795437576"}` | `{"lb":"16.74541114","l10":"2.948720531","ln":"6.789679938","l2":"9.795437576"}` |
| `{"x":100,"b":10}` | `{"lb":"2","l10":"2","ln":"4.605170186","l2":"6.64385619"}` | `{"lb":"2","l10":"2","ln":"4.605170186","l2":"6.64385619"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
