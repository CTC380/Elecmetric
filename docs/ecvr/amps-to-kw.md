# ECVR: Amps to kW

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | amps-to-kw |
| Calculator version | 1.0.0 |
| Division | 06 Three Phase |
| Public page | /pages/amps-to-kw.html |
| Risk category | B (Engineering): Three-phase current and power used to size equipment. [rule: division 06] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 9be6a64c9799ee4a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | P = √3 × V × I × pf     (three-phase L-N: 3 × V × I × pf; single-phase: V × I × pf; DC: V × I)     Output = η × P |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Real power P=√3·VL·IL·pf for three-phase line-to-line, V·I·pf single-phase; output is efficiency × input. |
| Reference | P = √3 × V × I × pf (three-phase L-N: 3 × V × I × pf; single-phase: V × I × pf; DC: V × I) Output = η × P |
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
- DC takes the power factor as 1
- Efficiency 1 means output power equals input power

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Line current | A | 100 | > 0, no maximum |
| V | Voltage | V | 400 | > 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| phase | Current type | choice | 3 | one of 3, 1, 0 |
| vt | Voltage type (three-phase only) | choice | 0 | one of 0, 1 |
| eff | Efficiency | (none) | 1 | > 0, <= 1 |

## Output units

- P: Real power (kW)
- Pout: Output power (P × η) (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (6 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 31 of 31 passed |
| ETAF boundary, invalid and extreme tests | 17 of 17 passed (4 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 31)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":1216.437,"V":690,"pf":0.721,"phase":1}` | `{"P":"605.1652431"}` | `{"P":"605.1652431"}` |
| `{"I":263.061,"V":120,"pf":0.929,"phase":3,"vt":1}` | `{"P":"87.97812084"}` | `{"P":"87.97812084"}` |
| `{"I":10,"V":24,"pf":0.5,"phase":0,"eff":0.6}` | `{"P":"0.24","Pout":"0.144"}` | `{"P":"0.24","Pout":"0.144"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
