# ECVR: Per-Unit Base Values

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | per-unit-base |
| Calculator version | 1.0.0 |
| Division | 19 Power Systems |
| Public page | /calculators/per-unit-base/ |
| Risk category | B (Engineering): Power-system studies that feed protection and design decisions. [rule: division 19] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 1c9aa6caa138cdac (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ibase = Sbase / (√3 × Vbase)     Zbase = Vbase² / Sbase |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ibase=Sbase/(√3Vbase); Zbase=Vbase²/Sbase. |
| Reference | Ibase = Sbase / (√3 × Vbase) Zbase = Vbase² / Sbase |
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

- Three-phase system
- Voltage is line-to-line

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| S | Base power | MVA | 100 | > 0, no maximum |
| V | Base voltage (L-L) | kV | 132 | > 0, no maximum |

## Output units

- Ib: Base current (A)
- Zb: Base impedance (Ω)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 8 of 8 passed (2 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"S":208.722,"V":156.893}` | `{"Ib":"768.0757133","Zb":"117.9339669"}` | `{"Ib":"768.0757133","Zb":"117.9339669"}` |
| `{"S":451.426,"V":395.077}` | `{"Ib":"659.6965215","Zb":"345.7617327"}` | `{"Ib":"659.6965215","Zb":"345.7617327"}` |
| `{"S":155.187,"V":157.682}` | `{"Ib":"568.2148643","Zb":"160.2171131"}` | `{"Ib":"568.2148643","Zb":"160.2171131"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
