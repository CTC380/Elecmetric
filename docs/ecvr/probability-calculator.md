# ECVR: Probability Calculator (Two Events, A and B, and Repeated Trials)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | probability-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/probability-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 0402da212b68ad08 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | independent: P(A and B) = P(A) P(B)     mutually exclusive: P(A and B) = 0     P(A or B) = P(A) + P(B) − P(A and B)     P(neither) = 1 − P(A or B)     P(A given B) = P(A and B) / P(B)     n trials: P(every time) = P(A)ⁿ, P(at least once) = 1 − (1 − P(A))ⁿ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Independent: P(A∩B)=P(A)P(B); exclusive: P(A∪B)=P(A)+P(B); repeated trials by binomial law. |
| Reference | independent: P(A and B) = P(A) P(B) mutually exclusive: P(A and B) = 0 P(A or B) = P(A) + P(B) − P(A and B) P(neither) = 1 − P(A or B) P(A given B) = P(A and B) / P(B) n trials: P(every time) = P(A)ⁿ, P(at least once) = 1 − (1 − P(A))ⁿ |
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

- Probabilities are numbers from 0 to 1 (multiply by 100 for a percentage); the events are well defined and their probabilities are known or estimated
- Independent events do not affect each other, so the chance of both is the product. Two components that fail for unrelated reasons are independent; two that share a power supply are not
- Mutually exclusive events cannot both happen, so the chance of either is the sum and the chance of both is zero; this needs P(A) + P(B) not above 1
- For overlapping events you enter P(A and B) yourself. It must lie between the larger of 0 and P(A) + P(B) − 1 and the smaller of P(A) and P(B)
- A conditional probability has no value when the event it is conditioned on has probability zero, and is shown as a dash with a note
- The repeated-trials figures assume each trial is independent and has the same probability of A. They do not model wear-out, repair or common-cause failures

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| pa | Probability of event A | (none) | 0.3 | >= 0, <= 1 |
| pb | Probability of event B | (none) | 0.5 | >= 0, <= 1 |
| rel | How A and B are related | choice | 1 | one of 1, 2, 3 |
| pab | Probability of A and B together (overlapping events only) | (none) |  | >= 0, <= 1; optional |
| n | Repeated independent trials of A | (none) | 5 | >= 1, <= 1000000 |

## Output units

- pand: P(A and B), both happen
- por: P(A or B), at least one happens
- pnone: P(neither A nor B)
- paonly: P(A but not B)
- pbonly: P(B but not A)
- pnota: P(not A)
- pnotb: P(not B)
- pagb: P(A given B)
- pbga: P(B given A)
- pall: P(A every time in n trials)
- pany: P(A at least once in n trials)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 18 of 18 passed (11 reference, 0 unit, 7 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 50 of 50 passed |
| ETAF boundary, invalid and extreme tests | 25 of 25 passed (12 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 50)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"pa":0.461,"pb":0.049,"rel":1,"pab":"","n":6}` | `{"pand":"0.022589","por":"0.487411","pnone":"0.512589","paonly":"0.438411","pbonly":"0.026411","pnota":"0.539","pnotb":"0.951","pall":"0.00959854825","pany":"0.9754793154","pagb":"0.461","pbga":"0.049"}` | `{"pand":"0.022589","por":"0.487411","pnone":"0.512589","paonly":"0.438411","pbonly":"0.026411","pnota":"0.539","pnotb":"0.951","pall":"0.00959854825","pany":"0.9754793154","pagb":"0.461","pbga":"0.049"}` |
| `{"pa":0.616,"pb":0.28,"rel":3,"pab":0.098,"n":18}` | `{"pand":"0.098","por":"0.798","pnone":"0.202","paonly":"0.518","pbonly":"0.182","pnota":"0.384","pnotb":"0.72","pall":"0.0001630995711","pany":"0.999999967","pagb":"0.35","pbga":"0.1590909091"}` | `{"pand":"0.098","por":"0.798","pnone":"0.202","paonly":"0.518","pbonly":"0.182","pnota":"0.384","pnotb":"0.72","pall":"0.0001630995711","pany":"0.999999967","pagb":"0.35","pbga":"0.1590909091"}` |
| `{"pa":0.05,"pb":0.9,"rel":3,"pab":0.05,"n":100}` | `{"pand":"0.05","por":"0.9","pnone":"0.1","pbonly":"0.85","pnota":"0.95","pnotb":"0.1","pall":"7.888609052e-131","pany":"0.9940794708","pagb":"0.05555555556","pbga":"1"}` | `{"pand":"0.05","por":"0.9","pnone":"0.1","pbonly":"0.85","pnota":"0.95","pnotb":"0.1","pall":"7.888609052e-131","pany":"0.9940794708","pagb":"0.05555555556","pbga":"1"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
