# ECVR: Battery Charge Time

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | battery-charge-time |
| Calculator version | 1.0.0 |
| Division | 15 Batteries and UPS |
| Public page | /calculators/battery-charge-time/ |
| Risk category | B (Engineering): Battery and UPS sizing and runtime. [rule: division 15] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | f5db6423d971880f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | t = Cap × fraction / (Icharge × η) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Time = capacity to be restored / (charge current × charge efficiency). |
| Reference | t = Cap × fraction / (Icharge × η) |
| Method basis | simplified: Constant-current charging estimate |
| Standard and edition | Not applicable: A simple capacity/current calculation is not a universal charging model. Charge profile, chemistry, temperature, absorption stage and charger control are manufacturer-specific. |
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

- Constant charger current for the whole time
- No allowance for the slower absorption stage near full

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Cap | Battery capacity | Ah | 100 | > 0, no maximum |
| fr | Fraction of capacity to restore | (none) | 0.5 | > 0, <= 1 |
| Ic | Charger current | A | 20 | > 0, no maximum |
| eta | Charge efficiency | (none) | 0.85 | > 0, <= 1 |

## Output units

- t: Charge time (h)
- Qc: Charge delivered by the charger (Ah)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (2 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 17 of 17 passed (4 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Cap":322.263,"fr":0.598,"Ic":25.759,"eta":0.813}` | `{"Qc":"237.0396974","t":"9.202208836"}` | `{"Qc":"237.0396974","t":"9.202208836"}` |
| `{"Cap":317.685,"fr":0.868,"Ic":56.473,"eta":0.906}` | `{"Qc":"304.3604636","t":"5.389486367"}` | `{"Qc":"304.3604636","t":"5.389486367"}` |
| `{"Cap":306.634,"fr":0.418,"Ic":4.955,"eta":0.869}` | `{"Qc":"147.4948354","t":"29.76686891"}` | `{"Qc":"147.4948354","t":"29.76686891"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
