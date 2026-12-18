# ECVR: Binomial Distribution Calculator (Exactly k, At Most, At Least)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | binomial-distribution |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/binomial-distribution/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | e0f6cc8f31d4f6d3 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | P(X = k) = nCk pᵏ (1 − p)ⁿ⁻ᵏ     P(X ≤ k) = sum of P(X = j) for j = 0 to k     mean = n p     variance = n p (1 − p) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Binomial mass function nCk p^k(1−p)^(n−k) for n independent Bernoulli trials; cumulative probabilities are sums; mean np, variance np(1−p). |
| Reference | P(X = k) = nCk pᵏ (1 − p)ⁿ⁻ᵏ P(X ≤ k) = sum of P(X = j) for j = 0 to k mean = n p variance = n p (1 − p) |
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

- Each of the n trials is independent, has only two outcomes, and has the same probability p of success
- Units that share a power supply, a cable or a cause of failure are not independent, so the result is optimistic for them
- The tail figures are added up term by term, not found as 1 minus the other side, so a very small tail keeps its precision
- Terms are calculated from sums of logarithms, accurate to about 12 significant figures for n up to 1000
- k must be a whole number from 0 to n
- The model has no wear-out, repair or ageing: p is the same for every trial

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Number of independent trials (n) | (none) | 20 | >= 1, <= 1000 |
| p | Probability of success in one trial (p) | (none) | 0.05 | >= 0, <= 1 |
| k | Number of successes (k) | (none) | 2 | >= 0, <= 1000 |

## Output units

- pk: P(X = k), exactly k
- plt: P(X < k), fewer than k
- ple: P(X ≤ k), at most k
- pgt: P(X > k), more than k
- pge: P(X ≥ k), at least k
- mean: Mean number of successes (n p)
- var: Variance (n p (1 − p))
- sd: Standard deviation

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (8 reference, 0 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 34 of 34 passed |
| ETAF boundary, invalid and extreme tests | 19 of 19 passed (9 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 34)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":33,"p":0.312,"k":31}` | `{"pk":"5.207187471e-14","plt":"1","ple":"1","pgt":"1.496155927e-15","pge":"5.356803064e-14","mean":"10.296","var":"7.083648","sd":"2.661512352"}` | `{"pk":"5.207187471e-14","plt":"1","ple":"1","pgt":"1.496155927e-15","pge":"5.356803064e-14","mean":"10.296","var":"7.083648","sd":"2.661512352"}` |
| `{"n":190,"p":0.613,"k":103}` | `{"pk":"0.008046178061","plt":"0.0194337084","ple":"0.02747988646","pgt":"0.9725201135","pge":"0.9805662916","mean":"116.47","var":"45.07389","sd":"6.713709109"}` | `{"pk":"0.008046178061","plt":"0.0194337084","ple":"0.02747988646","pgt":"0.9725201135","pge":"0.9805662916","mean":"116.47","var":"45.07389","sd":"6.713709109"}` |
| `{"n":100,"p":0.05,"k":0}` | `{"pk":"0.00592052922","ple":"0.00592052922","pgt":"0.9940794708","pge":"1","mean":"5","var":"4.75","sd":"2.179449472"}` | `{"pk":"0.00592052922","ple":"0.00592052922","pgt":"0.9940794708","pge":"1","mean":"5","var":"4.75","sd":"2.179449472"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
