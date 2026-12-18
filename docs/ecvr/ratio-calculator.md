# ECVR: Ratio Calculator

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ratio-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/ratio-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 6822396922fbb55a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | A : B simplified = (A / g) : (B / g), where g is the greatest common divisor     Share of A = A / (A + B) × 100     A : B = C : X gives X = B × C / A |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Divide both terms by their greatest common divisor. |
| Reference | A : B simplified = (A / g) : (B / g), where g is the greatest common divisor Share of A = A / (A + B) × 100 A : B = C : X gives X = B × C / A |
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

- The simplified ratio is found only when A and B are whole numbers; for decimals multiply both by a power of ten first, such as 1.5 : 2.5 becomes 15 : 25
- A and B must be greater than zero
- The proportion assumes a direct (linear) relation; for an inverse proportion, where one quantity falls as the other rises, use X = A × B / C
- Whole numbers above 9,007,199,254,740,991 are not held exactly and are not simplified

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| a | A | (none) | 12 | > 0, no maximum |
| b | B | (none) | 18 | > 0, no maximum |
| c | C (optional) | (none) | 5 | > 0, no maximum; optional |

## Output units

- sa: Simplified ratio, first part
- sb: Simplified ratio, second part
- rab: A / B (ratio as a decimal)
- pa: A as a share of A + B (%)
- pb: B as a share of A + B (%)
- x: X in A : B = C : X (X = B × C / A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (8 reference, 0 unit, 5 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 24 of 24 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 24)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"a":2280,"b":1401,"c":387.718}` | `{"sa":"760","sb":"467","rab":"1.627408994","pa":"61.9396903","pb":"38.0603097","x":"238.2425079"}` | `{"sa":"760","sb":"467","rab":"1.627408994","pa":"61.9396903","pb":"38.0603097","x":"238.2425079"}` |
| `{"a":1173,"b":824,"c":70.059}` | `{"sa":"1173","sb":"824","rab":"1.423543689","pa":"58.73810716","pb":"41.26189284","x":"49.21450639"}` | `{"sa":"1173","sb":"824","rab":"1.423543689","pa":"58.73810716","pb":"41.26189284","x":"49.21450639"}` |
| `{"a":1000,"b":250,"c":""}` | `{"sa":"4","sb":"1","rab":"4"}` | `{"sa":"4","sb":"1","rab":"4"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
