# ECVR: Parallel Cable Sets

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | parallel-cable-sets |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /calculators/parallel-cable-sets/ |
| Risk category | C (Critical): Current sharing in parallel cables; an error can overload one core. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 9dd72f41d1fc0112 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | n = ceil(Ib / (Iz × k)) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Number of sets n=⌈Ib/(Iz·k)⌉ with grouping factor k. |
| Reference | n = ceil(Ib / (Iz × k)) |
| Method basis | simplified: Assumes equal sharing between identical cables |
| Standard and edition | IEC 60364-5-52, 2009 + A1:2024, consolidated Ed 3.1 (public scope screened; licensed clause review pending) |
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
| Standards Referenced | Yes |

## Assumptions

- Equal cables of the same length and type
- Current shares equally

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Ib | Design current | A | 1200 | > 0, no maximum |
| Iz | Rated current of one cable | A | 400 | > 0, no maximum |
| kg | Grouping and other derating factor | (none) | 0.8 | >= 0.1, <= 1 |

## Output units

- n: Cables per phase
- Iu: Derated current of one cable (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (2 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 52 of 52 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (3 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 52)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Ib":3184.2,"Iz":249.4,"kg":0.63}` | `{"n":"21","Iu":"157.122"}` | `{"n":"21","Iu":"157.122"}` |
| `{"Ib":2000,"Iz":400,"kg":1}` | `{"n":"5","Iu":"400"}` | `{"n":"5","Iu":"400"}` |
| `{"Ib":400.5,"Iz":320,"kg":0.25}` | `{"n":"6","Iu":"80"}` | `{"n":"6","Iu":"80"}` |

## Limitations: what is not checked

- Whether the sets really share current equally (length, route, spacing, termination).
- Voltage drop, grouping and short-circuit withstand of the sets.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
