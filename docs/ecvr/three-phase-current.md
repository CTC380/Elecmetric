# ECVR: Current from Power (kW to Amps)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | three-phase-current |
| Calculator version | 1.0.0 |
| Division | 06 Three Phase |
| Public page | /pages/kw-to-amps.html |
| Risk category | B (Engineering): Three-phase current and power used to size equipment. [rule: division 06] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | dc4e995bd4328ee9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | I = P / (η × √3 × V × pf)     (three-phase L-N: 3 × V; single-phase: V; DC: pf = 1) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): I=P/(η√3 V pf). |
| Reference | I = P / (η × √3 × V × pf) (three-phase L-N: 3 × V; single-phase: V; DC: pf = 1) |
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

- Balanced load
- V is line-to-line RMS for three-phase unless line-to-neutral is chosen
- Sinusoidal waveforms
- DC takes the power factor as 1

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Power | kW | 100 | > 0, no maximum |
| V | Voltage | V | 400 | > 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| phase | Current type | choice | 3 | one of 3, 1, 0 |
| vt | Voltage type (three-phase only) | choice | 0 | one of 0, 1 |
| eff | Efficiency | (none) | 1 | > 0, <= 1 |

## Output units

- I: Full-load current (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 24 of 24 passed (14 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 26 of 26 passed |
| ETAF boundary, invalid and extreme tests | 17 of 17 passed (4 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 26)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":508.578,"V":690,"pf":0.721,"phase":1,"eff":0.745}` | `{"I":"1372.198504"}` | `{"I":"1372.198504"}` |
| `{"P":17.601174000000004,"V":24,"pf":0.89,"phase":3,"vt":1,"eff":1}` | `{"I":"274.675"}` | `{"I":"274.675"}` |
| `{"P":108.74611611,"V":415,"pf":0.654,"phase":3,"vt":1,"eff":1}` | `{"I":"133.557"}` | `{"I":"133.557"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
