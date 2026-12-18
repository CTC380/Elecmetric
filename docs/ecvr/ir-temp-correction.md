# ECVR: Insulation Resistance Temperature Correction

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ir-temp-correction |
| Calculator version | 1.0.0 |
| Division | 32 Testing and Measurement |
| Public page | /calculators/ir-temp-correction/ |
| Risk category | B (Engineering): Test and measurement interpretation. [rule: division 32] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | 6e6e54bac821a659 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R40 = Rm × 0.5 ^ ((40 − T) / 10) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Insulation resistance halves for each 10 °C rise: R40=Rm·0.5^((40−T)/10). |
| Reference | R40 = Rm × 0.5 ^ ((40 − T) / 10) |
| Method basis | simplified: Empirical halving-per-10-degree style correction |
| Standard and edition | Not applicable: The half-per-10-degree rule is a rule of thumb, not a universal insulation-resistance correction standard. Use the applicable test standard or manufacturer correction curve; do not treat this estimator as standards compliant. |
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

- Insulation resistance halves for each 10 °C rise
- Rule of thumb; use the curve in your test standard where one applies

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Rm | Measured insulation resistance | MΩ | 1000 | > 0, no maximum |
| T | Winding or cable temperature (°C) | (none) | 20 | >= -20, <= 120 |

## Output units

- R40: Corrected to 40 °C (MΩ)
- kt: Correction factor

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 8 of 8 passed (3 reference, 1 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 9 of 9 passed (3 boundary, 2 extreme, 3 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Rm":736.994,"T":47.25}` | `{"kt":"1.652900636","R40":"1218.177852"}` | `{"kt":"1.652900636","R40":"1218.177852"}` |
| `{"Rm":1095.728,"T":16.617}` | `{"kt":"0.1977432015","R40":"216.6727627"}` | `{"kt":"0.1977432015","R40":"216.6727627"}` |
| `{"Rm":426.889,"T":26.875}` | `{"kt":"0.402622583","R40":"171.8751518"}` | `{"kt":"0.402622583","R40":"171.8751518"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
