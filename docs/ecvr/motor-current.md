# ECVR: Motor Full-Load Current

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | motor-current |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/motor-current/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 4637343e6a26f1d1 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | I = P / (η × √3 × V × pf) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): I=P/(η√3 V pf) from output power, efficiency and three-phase power. |
| Reference | I = P / (η × √3 × V × pf) |
| Method basis | textbook |
| Standard and edition | IEC 60034-1, 2026 Ed 15 (public scope screened; licensed clause review pending) |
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

- Rated load
- Nameplate current takes precedence over this value
- Starting current is 5–8× and not included

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Shaft power | kW | 250 | > 0, no maximum |
| V | Line voltage (L-L) | V | 415 | > 0, no maximum |
| pf | Power factor | (none) | 0.88 | > 0, <= 1 |
| eff | Efficiency | (none) | 0.95 | > 0, <= 1 |
| phase | Phase | choice | 3 | one of 3, 1 |

## Output units

- I: Full-load current (A)
- Pin: Electrical input power (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (3 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 17 of 17 passed (4 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":48.909,"V":690,"pf":0.796,"eff":0.865,"phase":3}` | `{"I":"59.43604324","Pin":"56.54219653"}` | `{"I":"59.43604324","Pin":"56.54219653"}` |
| `{"P":417.011,"V":400,"pf":0.792,"eff":0.905,"phase":3}` | `{"I":"839.756031","Pin":"460.7856354"}` | `{"I":"839.756031","Pin":"460.7856354"}` |
| `{"P":217.365,"V":415,"pf":0.672,"eff":0.929,"phase":3}` | `{"I":"484.3908205","Pin":"233.977395"}` | `{"I":"484.3908205","Pin":"233.977395"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
