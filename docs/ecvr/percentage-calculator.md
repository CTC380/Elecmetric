# ECVR: Percentage Calculator

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | percentage-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/percentage-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | d22b2528f376275f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | A% of B = A × B / 100     A as a percentage of B = A / B × 100     Change from A to B = (B − A) / \|A\| × 100     B increased by A% = B × (1 + A / 100)     B decreased by A% = B × (1 − A / 100) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Standard percentage definitions. |
| Reference | A% of B = A × B / 100 A as a percentage of B = A / B × 100 Change from A to B = (B − A) / \|A\| × 100 B increased by A% = B × (1 + A / 100) B decreased by A% = B × (1 − A / 100) |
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

- All five results are shown at once; read the one that answers your question
- Percentage change is relative to the starting value A, so going from 80 to 100 is +25% but going from 100 to 80 is −20%
- A percentage change from zero is not defined, and A as a percentage of zero is not defined; each is shown as a dash
- Values are plain numbers, so use the same unit for A and B

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| A | Number A | (none) | 15 | no minimum, no maximum |
| B | Number B | (none) | 200 | no minimum, no maximum |

## Output units

- pof: A% of B
- whatpct: A as a percentage of B (A / B × 100)
- chg: Percentage change from A to B
- inc: B increased by A%
- dec: B decreased by A%

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (8 reference, 0 unit, 2 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 23 of 23 passed |
| ETAF boundary, invalid and extreme tests | 5 of 5 passed (2 extreme, 2 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 23)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"A":-289.296,"B":21.128}` | `{"pof":"-61.12245888","whatpct":"-1369.25407","chg":"107.3032465","inc":"-39.99445888","dec":"82.25045888"}` | `{"pof":"-61.12245888","whatpct":"-1369.25407","chg":"107.3032465","inc":"-39.99445888","dec":"82.25045888"}` |
| `{"A":440.536,"B":-1934.171}` | `{"pof":"-8520.719557","whatpct":"-22.77647633","chg":"-539.0494761","inc":"-10454.89056","dec":"6586.548557"}` | `{"pof":"-8520.719557","whatpct":"-22.77647633","chg":"-539.0494761","inc":"-10454.89056","dec":"6586.548557"}` |
| `{"A":0.1,"B":1000000}` | `{"pof":"1000","whatpct":"0.00001","chg":"999999900","inc":"1001000","dec":"999000"}` | `{"pof":"1000","whatpct":"0.00001","chg":"999999900","inc":"1001000","dec":"999000"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
