# ECVR: Motor Starting Current

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | motor-starting |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/motor-starting/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 9d38a06c640431b3 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | DOL: Ist = k × In     Star-delta: Ist ÷ 3, torque ÷ 3     Auto-transformer: Ist × tap², torque × tap² |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): DOL Ist=k·In; star-delta divides current and torque by 3; autotransformer by tap². |
| Reference | DOL: Ist = k × In Star-delta: Ist ÷ 3, torque ÷ 3 Auto-transformer: Ist × tap², torque × tap² |
| Method basis | simplified: Torque and current ratios assume no voltage sag |
| Standard and edition | IEC 60034-12, 2024 Ed 4.0 (public scope screened; licensed clause review pending) |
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

- Motor torque varies with voltage squared
- Supply voltage does not sag during the start

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| In | Full-load current | A | 140 | > 0, no maximum |
| k | Locked-rotor current (× full-load) | (none) | 6.5 | >= 1, <= 12 |
| meth | Starting method | choice | 1 | one of 1, 2, 3 |
| tap | Auto-transformer tap | (none) | 0.65 | >= 0.4, <= 0.85 |

## Output units

- Ist: Line starting current (A)
- Tq: Starting torque (% of direct-on-line)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (4 reference, 1 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 16 of 16 passed (6 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"In":427.9,"k":6.21,"meth":1,"tap":0.45}` | `{"Ist":"2657.259","Tq":"100"}` | `{"Ist":"2657.259","Tq":"100"}` |
| `{"In":401.8,"k":8.92,"meth":1,"tap":0.57}` | `{"Ist":"3584.056","Tq":"100"}` | `{"Ist":"3584.056","Tq":"100"}` |
| `{"In":184.5,"k":6.56,"meth":3,"tap":0.56}` | `{"Ist":"379.556352","Tq":"31.36"}` | `{"Ist":"379.556352","Tq":"31.36"}` |

## Limitations: what is not checked

- Supply voltage sag during the start.
- The motor's real locked-rotor current and torque curve.

## Open evidence gaps

- None recorded.
