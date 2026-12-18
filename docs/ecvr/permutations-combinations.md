# ECVR: Permutations and Combinations Calculator (nPr, nCr)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | permutations-combinations |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/permutations-combinations/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | c0a5121ede02d878 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | n! = n × (n − 1) × … × 1     nPr = n! / (n − r)!     nCr = n! / (r! (n − r)!)     with repetition: permutations = nʳ, combinations = (n + r − 1)! / (r! (n − 1)!) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): nPr=n!/(n−r)!; nCr=nPr/r!. |
| Reference | n! = n × (n − 1) × … × 1 nPr = n! / (n − r)! nCr = n! / (r! (n − r)!) with repetition: permutations = nʳ, combinations = (n + r − 1)! / (r! (n − 1)!) |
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

- n and r are whole numbers; n is from 1 to 100 so that every result fits in a number (100! is about 9.3e157)
- Permutations count different orders as different (ABC and CBA are two); combinations count them as one
- Without repetition each item can be used once, so r above n gives 0 permutations and 0 combinations
- With repetition an item may be chosen again; r may then be larger than n
- Results are counted exactly with whole-number arithmetic and shown to 10 significant figures; the steps show every digit up to 40 digits
- 0! is 1, and choosing 0 items can be done in exactly one way

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Number of items to choose from (n) | (none) | 10 | >= 1, <= 100 |
| r | Number chosen (r) | (none) | 3 | >= 0, <= 100 |

## Output units

- nfact: n! (n factorial)
- perm: Permutations nPr, order matters, no repeats
- comb: Combinations nCr, order does not matter, no repeats
- permrep: Permutations with repetition (nʳ)
- combrep: Combinations with repetition, C(n + r − 1, r)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (8 reference, 0 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 32 of 32 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (6 boundary, 2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 32)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":57,"r":56}` | `{"nfact":"4.05269195e+76","perm":"4.05269195e+76","comb":"57","permrep":"2.133005217e+98","combrep":"3.905900449e+32"}` | `{"nfact":"4.05269195e+76","perm":"4.05269195e+76","comb":"57","permrep":"2.133005217e+98","combrep":"3.905900449e+32"}` |
| `{"n":82,"r":40}` | `{"nfact":"4.753643337e+122","perm":"3.383361309e+71","comb":"4.146706623e+23","permrep":"3.569062024e+76","combrep":"1.711281313e+32"}` | `{"nfact":"4.753643337e+122","perm":"3.383361308e+71","comb":"4.146706623e+23","permrep":"3.569062024e+76","combrep":"1.711281313e+32"}` |
| `{"n":20,"r":10}` | `{"nfact":"2432902008000000000","perm":"670442572800","comb":"184756","permrep":"10240000000000","combrep":"20030010"}` | `{"nfact":"2432902008000000000","perm":"670442572800","comb":"184756","permrep":"10240000000000","combrep":"20030010"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
