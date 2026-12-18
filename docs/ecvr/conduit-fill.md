# ECVR: Conduit Fill

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | conduit-fill |
| Calculator version | 1.0.0 |
| Division | 11 Conduit and Raceway |
| Public page | /calculators/conduit-fill/ |
| Risk category | B (Engineering): Raceway fill is a code-compliance check. [rule: division 11] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 2b13d9f0c79b4d53 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | fill = n × (d / D)² × 100     limit: 53% for 1 cable, 31% for 2, 40% for 3 or more |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Fill % = n·(d/D)²×100 compares total cable cross-section to conduit area; allowed 53/31/40% for 1/2/3+ conductors. |
| Reference | fill = n × (d / D)² × 100 limit: 53% for 1 cable, 31% for 2, 40% for 3 or more |
| Method basis | simplified: NEC-style fill convention, not a universal rule |
| Standard and edition | NFPA 70, 2026 edition, Chapter 9 Table 1 (public scope screened; licensed clause review pending) |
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

- Round, equal cables
- Limits are the widely used general rule; your code may differ

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| D | Conduit inside diameter | mm | 50 | > 0, no maximum |
| d | Cable outside diameter | mm | 12 | > 0, no maximum |
| n | Number of cables | (none) | 6 | >= 1, <= 500 |

## Output units

- fill: Fill (%)
- lim: Common fill limit (%)
- nmax: Most cables at the limit

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (4 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (3 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"D":40.198,"d":7.273,"n":11}` | `{"fill":"36.00899235"}` | `{"fill":"36.00899235"}` |
| `{"D":63.759,"d":10.333,"n":3}` | `{"fill":"7.879363197"}` | `{"fill":"7.879363197"}` |
| `{"D":75.276,"d":12.24,"n":20}` | `{"fill":"52.87857757"}` | `{"fill":"52.87857757"}` |

## Limitations: what is not checked

- Whether that rule applies in your code (it is not a universal IEC or IS rule).
- Pulling tension, bends, run length and cable derating inside the conduit.

## Open evidence gaps

- None recorded.
