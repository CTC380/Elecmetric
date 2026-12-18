# ECVR: Power Factor Correction

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pf-correction-kvar |
| Calculator version | 1.0.0 |
| Division | 21 Capacitors and Reactive Power |
| Public page | /calculators/pf-correction-kvar/ |
| Risk category | B (Engineering): Reactive compensation sizing. [rule: division 21] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 5655869dfb85b06a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Qc = P × (tan φ1 − tan φ2),   φ = arccos(pf) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Qc=P(tanφ1−tanφ2). |
| Reference | Qc = P × (tan φ1 − tan φ2), φ = arccos(pf) |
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
- Harmonics not considered (check detuning for harmonic-rich loads)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Real power | kW | 100 | > 0, no maximum |
| pf1 | Present power factor | (none) | 0.8 | > 0, <= 1 |
| pf2 | Target power factor | (none) | 0.95 | > 0, <= 1 |

## Output units

- Qc: Capacitor rating (kVAR)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (3 reference, 1 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 14 of 14 passed (4 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":508.578,"pf1":0.623,"pf2":0.87}` | `{"Qc":"350.3322532"}` | `{"Qc":"350.3322532"}` |
| `{"P":39.89,"pf1":0.738,"pf2":0.958}` | `{"Qc":"24.5332917"}` | `{"Qc":"24.5332917"}` |
| `{"P":272.703,"pf1":0.642,"pf2":0.754}` | `{"Qc":"88.09881834"}` | `{"Qc":"88.09881834"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
