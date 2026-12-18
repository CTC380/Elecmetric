# ECVR: Transformer Voltage Regulation

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-regulation |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-regulation/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 603f4f3818baece0 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | X = √(Z² − R²)     reg = x(R cosφ + X sinφ) + [x(X cosφ − R sinφ)]² / 200 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Regulation=x(R cosφ+X sinφ)+[x(X cosφ−R sinφ)]²/200 (per cent, per-unit loading x). |
| Reference | X = √(Z² − R²) reg = x(R cosφ + X sinφ) + [x(X cosφ − R sinφ)]² / 200 |
| Method basis | textbook |
| Standard and edition | IEC 60076-1, 2011 Ed 3.0 (public scope screened; licensed clause review pending) |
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

- Lagging power factor
- Primary voltage held at rating
- Load balanced

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Z | Impedance (%) | (none) | 5 | > 0, <= 100 |
| R | Resistance (%) | (none) | 1 | >= 0, <= 100 |
| x | Load (fraction of rating) | (none) | 1 | > 0, <= 1.5 |
| pf | Power factor | (none) | 0.8 | > 0, <= 1 |
| V | No-load secondary voltage | V | 415 | > 0, no maximum |

## Output units

- reg: Regulation (%)
- Vl: Secondary voltage on load (V)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (3 reference, 1 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 25 of 25 passed (9 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Z":4.548,"R":0.797,"x":0.7,"pf":0.756,"V":433}` | `{"reg":"2.493506726"}` | `{"reg":"2.493506726"}` |
| `{"Z":6.595,"R":0.614,"x":0.541,"pf":0.894,"V":415}` | `{"reg":"1.934489843"}` | `{"reg":"1.934489843"}` |
| `{"Z":7.292,"R":0.735,"x":0.807,"pf":0.741,"V":433}` | `{"reg":"4.448582378"}` | `{"reg":"4.448582378"}` |

## Limitations: what is not checked

- The impedance and loss figures: take them from the test certificate or data sheet.

## Open evidence gaps

- None recorded.
