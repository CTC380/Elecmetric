# ECVR: AGL Series Cable Loop Resistance and Loss

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-cable-loop-loss |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-cable-loop-loss/ |
| Risk category | C (Critical): Series-circuit cable loss on an aviation lighting circuit. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | f63b9473dd13c3bf (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R = ρ20 × [1 + α (T − 20)] × L / A     Vd = I × R     Ploss = I² × R |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Series-loop resistance is R=ρT·L/A, drop I·R and loss I²R; ρT from the linear temperature relation. |
| Reference | R = ρ20 × [1 + α (T − 20)] × L / A Vd = I × R Ploss = I² × R |
| Method basis | textbook |
| Standard and edition | IEC 61820-1-2; IEC 60228, IEC 61820-1-2:2024; IEC 60228:2023 Ed 4.0 (public scope screened; licensed clause review pending) |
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

- Copper 1.7241e-8 Ω·m and aluminium 2.8264e-8 Ω·m at 20 °C, with 0.00393 and 0.00403 per °C
- DC resistance of the full loop, no skin or proximity effect
- The same current flows through the whole loop

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Circuit current | A | 6.6 | > 0, no maximum |
| L | Series cable loop length | m | 4000 | > 0, no maximum |
| A | Cable cross-section | mm² | 6 | > 0, no maximum |
| mat | Conductor material | choice | 1 | one of 1, 2 |
| T | Conductor temperature (°C) | (none) | 20 | >= -50, <= 150 |

## Output units

- Rl: Loop resistance (Ω)
- Rk: Per unit length (Ω/km)
- Vd: Voltage drop in the cable (V)
- Pc: Cable loss (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (3 reference, 3 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 25 of 25 passed |
| ETAF boundary, invalid and extreme tests | 15 of 15 passed (3 boundary, 4 extreme, 7 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 25)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":3.69,"L":14510,"A":15.4,"mat":1,"T":1.5}` | `{"Rl":"15.06354057","Rk":"1.038148902","Vd":"55.58446471","Pc":"205.1066748"}` | `{"Rl":"15.06354057","Rk":"1.038148902","Vd":"55.58446471","Pc":"205.1066748"}` |
| `{"I":12.79,"L":1223,"A":72.1,"mat":2,"T":49}` | `{"Rl":"0.5354605039","Rk":"0.4378254325","Vd":"6.848539845","Pc":"87.59282461"}` | `{"Rl":"0.5354605039","Rk":"0.4378254325","Vd":"6.848539845","Pc":"87.59282461"}` |
| `{"I":13.76,"L":7499,"A":77.6,"mat":1,"T":74.4}` | `{"Rl":"2.022312913","Rk":"0.2696776788","Vd":"27.82702568","Pc":"382.8998734"}` | `{"Rl":"2.022312913","Rk":"0.2696776788","Vd":"27.82702568","Pc":"382.8998734"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
