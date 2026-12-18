# ECVR: Motor Starting Voltage Dip

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | motor-start-dip |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/motor-start-dip/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | ffcc5c6238d3ddca (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Sst = √3 × V × k × In     dip = Sst / (Ssc + Sst)     torque ∝ (1 − dip)² |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Dip = Sst/(Ssc+Sst) from a source-impedance divider; torque scales with voltage squared. |
| Reference | Sst = √3 × V × k × In dip = Sst / (Ssc + Sst) torque ∝ (1 − dip)² |
| Method basis | simplified: Arithmetic impedance addition, starting power factor ignored |
| Standard and edition | IEC 60034-12; IEC 60909-0, IEC 60034-12:2024 Ed 4.0; IEC 60909-0:2026 Ed 3.0 (public scope screened; licensed clause review pending) |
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

- Source and motor impedances add arithmetically
- Starting power factor ignored (slightly conservative)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| In | Motor full-load current | A | 140 | > 0, no maximum |
| k | Starting current (× full-load) | (none) | 6.5 | >= 1, <= 12 |
| V | Line voltage (L-L) | V | 415 | > 0, no maximum |
| Ssc | Fault level at the motor bus | MVA | 10 | > 0, no maximum |

## Output units

- dip: Voltage dip (%)
- Sst: Starting apparent power (MVA)
- Tq: Torque available vs full voltage (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (2 reference, 3 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 16 of 16 passed (3 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"In":537.51,"k":7.338,"V":690,"Ssc":48.291}` | `{"Sst":"4.713830628","dip":"8.893209491","Tq":"83.00447277"}` | `{"Sst":"4.713830628","dip":"8.893209491","Tq":"83.00447277"}` |
| `{"In":501.368,"k":7.559,"V":400,"Ssc":24.303}` | `{"Sst":"2.625678666","dip":"9.750492027","Tq":"81.44973689"}` | `{"Sst":"2.625678666","dip":"9.750492027","Tq":"81.44973689"}` |
| `{"In":460.534,"k":5.948,"V":415,"Ssc":25.485}` | `{"Sst":"1.968980352","dip":"7.171930361","Tq":"86.17050513"}` | `{"Sst":"1.968980352","dip":"7.171930361","Tq":"86.17050513"}` |

## Limitations: what is not checked

- Starting power factor and the true impedance angles.
- The effect on other loads on the bus.

## Open evidence gaps

- None recorded.
