# ECVR: kW to kVA and kVAR

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | kw-to-kva |
| Calculator version | 1.0.0 |
| Division | 08 Power Factor |
| Public page | /pages/watts-to-kva.html |
| Risk category | B (Engineering): Power factor figures used for billing and reactive compensation. [rule: division 08] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 3ce9f04143d99a03 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | S = P / pf     Q = √(S² − P²) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): S=P/pf; Q=√(S²−P²). |
| Reference | S = P / pf Q = √(S² − P²) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook power and energy identity (single-phase, three-phase, power factor, per-unit); no governing standard |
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

- Sinusoidal waveforms
- Lagging or leading is not distinguished (Q is magnitude)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Real power | kW | 100 | > 0, no maximum |
| pf | Power factor | (none) | 0.8 | > 0, <= 1 |

## Output units

- S: Apparent power (kVA)
- Q: Reactive power (kVAR)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 8 of 8 passed (3 reference, 1 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 9 of 9 passed (2 boundary, 2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":508.578,"pf":0.721}` | `{"S":"705.3786408","Q":"488.7815921"}` | `{"S":"705.3786408","Q":"488.7815921"}` |
| `{"P":39.89,"pf":0.952}` | `{"S":"41.9012605","Q":"12.82589302"}` | `{"S":"41.9012605","Q":"12.82589302"}` |
| `{"P":272.703,"pf":0.696}` | `{"S":"391.8146552","Q":"281.339293"}` | `{"S":"391.8146552","Q":"281.339293"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
