# ECVR: Fault Level (kA to MVA)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | fault-mva |
| Calculator version | 1.0.0 |
| Division | 17 Short Circuit |
| Public page | /calculators/fault-mva/ |
| Risk category | C (Critical): Fault levels decide breaking-capacity and equipment-withstand choices. [rule: division 17] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 4d64a5d098357285 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | S = √3 × V × I |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): S=√3·V·I. |
| Reference | S = √3 × V × I |
| Method basis | textbook |
| Standard and edition | IEC 60909-0, 2026 Ed 3.0 (public scope screened; licensed clause review pending) |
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

- Symmetrical three-phase fault
- Voltage is the pre-fault line-to-line value

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Line voltage (L-L) | V | 415 | > 0, no maximum |
| I | Fault current | kA | 25 | > 0, no maximum |

## Output units

- S: Fault level (MVA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 8 of 8 passed (2 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":415,"I":33.657}` | `{"S":"24.19268812"}` | `{"S":"24.19268812"}` |
| `{"V":415,"I":57.34}` | `{"S":"41.21605422"}` | `{"S":"41.21605422"}` |
| `{"V":415,"I":14.732}` | `{"S":"10.58937759"}` | `{"S":"10.58937759"}` |

## Limitations: what is not checked

- Where the fault level comes from: the source data and the maximum or minimum case are yours to confirm.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
