# ECVR: Three-Phase Power

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | three-phase-power |
| Calculator version | 1.0.0 |
| Division | 06 Three Phase |
| Public page | /calculators/three-phase-power/ |
| Risk category | B (Engineering): Three-phase current and power used to size equipment. [rule: division 06] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 0cfff57d3483a34f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | S = √3 × V × I     P = S × pf     Q = S × sin φ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): S=√3VI; P=S·pf; Q=S sinφ. |
| Reference | S = √3 × V × I P = S × pf Q = S × sin φ |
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

- Balanced three-phase load
- V is line-to-line RMS

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Line voltage (L-L) | V | 400 | > 0, no maximum |
| I | Line current | A | 100 | > 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |

## Output units

- P: Real power (kW)
- S: Apparent power (kVA)
- Q: Reactive power (kVAR)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (2 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 12 of 12 passed (2 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":400,"I":523.05,"pf":0.576}` | `{"P":"208.7306899","S":"362.37967","Q":"296.2271498"}` | `{"P":"208.7306899","S":"362.37967","Q":"296.2271498"}` |
| `{"V":690,"I":228.812,"pf":0.903}` | `{"P":"246.9313698","S":"273.4566665","Q":"117.4880719"}` | `{"P":"246.9313698","S":"273.4566665","Q":"117.4880719"}` |
| `{"V":690,"I":344.999,"pf":0.717}` | `{"P":"295.6287792","S":"412.3134996","Q":"287.4126769"}` | `{"P":"295.6287792","S":"412.3134996","Q":"287.4126769"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
