# ECVR: Power Factor

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | power-factor |
| Calculator version | 1.0.0 |
| Division | 08 Power Factor |
| Public page | /pages/power-factor.html |
| Risk category | B (Engineering): Power factor figures used for billing and reactive compensation. [rule: division 08] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 9a166645335f0ee6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | pf = P / S     φ = arccos(pf) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): pf=P/S; φ=arccos(pf). |
| Reference | pf = P / S φ = arccos(pf) |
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

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Real power | kW | 80 | > 0, no maximum |
| S | Apparent power | kVA | 100 | > 0, no maximum |

## Output units

- pf: Power factor
- phi: Phase angle (degrees)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (3 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":24.343,"S":164.599}` | `{"pf":"0.1478927576","phi":"81.49517154"}` | `{"pf":"0.1478927576","phi":"81.49517154"}` |
| `{"P":57.851,"S":189.877}` | `{"pf":"0.3046761851","phi":"72.26131651"}` | `{"pf":"0.3046761851","phi":"72.26131651"}` |
| `{"P":37.107,"S":159.41}` | `{"pf":"0.2327771156","phi":"76.53937251"}` | `{"pf":"0.2327771156","phi":"76.53937251"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
