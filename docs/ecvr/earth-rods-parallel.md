# ECVR: Earth Rods in Parallel

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | earth-rods-parallel |
| Calculator version | 1.0.0 |
| Division | 18 Earthing |
| Public page | /calculators/earth-rods-parallel/ |
| Risk category | C (Critical): Earthing results decide touch and step voltage safety. [rule: division 18] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M4 Earthing and electrical safety |
| Regulatory-update process | Not applicable |
| Fingerprint | c5a7c23a01482a1e (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Rn = R1 / (n × u) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Parallel rods share current; Rn=R1/(n·u) where u<1 accounts for mutual interference. |
| Reference | Rn = R1 / (n × u) |
| Method basis | simplified: Simplified parallel-rod model |
| Standard and edition | IEEE 81; IEC 60364-5-54, IEEE 81-2025; IEC 60364-5-54:2011 + A1:2021 Ed 3.1 (public scope screened; licensed clause review pending) |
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

- Rods driven in the same soil
- Utilisation factor is user-supplied

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| R1 | Single rod resistance | Ω | 30 | > 0, no maximum |
| n | Number of rods | (none) | 4 | >= 1, <= 100 |
| u | Utilisation factor | (none) | 0.85 | >= 0.3, <= 1 |

## Output units

- Rt: Combined resistance (Ω)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (2 reference, 1 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 16 of 16 passed (6 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"R1":38.113,"n":10,"u":0.773}` | `{"Rt":"4.930530401"}` | `{"Rt":"4.930530401"}` |
| `{"R1":95.31,"n":8,"u":0.701}` | `{"Rt":"16.99536377"}` | `{"Rt":"16.99536377"}` |
| `{"R1":33.998,"n":4,"u":0.738}` | `{"Rt":"11.51693767"}` | `{"Rt":"11.51693767"}` |

## Limitations: what is not checked

- The utilisation factor is yours: it depends on rod spacing and soil, and is not calculated here.
- Measured soil resistivity and seasonal variation.
- Step and touch voltage.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
