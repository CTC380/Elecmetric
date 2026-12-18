# ECVR: kVA to Amps

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | kva-to-amps |
| Calculator version | 1.0.0 |
| Division | 06 Three Phase |
| Public page | /pages/kva-to-amps.html |
| Risk category | B (Engineering): Three-phase current and power used to size equipment. [rule: division 06] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 0857cf6e3bb16b47 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | I = S / (√3 × V)     (three-phase L-N: S / (3 × V); single-phase and DC: S / V) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): I=S/(√3V) three-phase line-to-line; S/V single-phase. |
| Reference | I = S / (√3 × V) (three-phase L-N: S / (3 × V); single-phase and DC: S / V) |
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
- For DC, kVA is the same as kW

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| S | Apparent power | kVA | 500 | > 0, no maximum |
| V | Voltage | V | 415 | > 0, no maximum |
| phase | Current type | choice | 3 | one of 3, 1, 0 |
| vt | Voltage type (three-phase only) | choice | 0 | one of 0, 1 |

## Output units

- I: Line current (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (5 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 26 of 26 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 26)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"S":1223.009,"V":690,"phase":1}` | `{"I":"1772.476812"}` | `{"I":"1772.476812"}` |
| `{"S":19.776600000000002,"V":24,"phase":3,"vt":1}` | `{"I":"274.675"}` | `{"I":"274.675"}` |
| `{"S":166.27846499999998,"V":415,"phase":3,"vt":1}` | `{"I":"133.557"}` | `{"I":"133.557"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
