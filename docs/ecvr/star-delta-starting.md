# ECVR: Star-Delta Starting

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | star-delta-starting |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/star-delta-starting/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | ff856135bc502b19 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | IDOL = k × In     Istar = IDOL / 3     Tstar = TDOL / 3 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Star connection applies V/√3 per winding: current and torque are one third of DOL. |
| Reference | IDOL = k × In Istar = IDOL / 3 Tstar = TDOL / 3 |
| Method basis | textbook |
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

- Motor is delta-connected at its rated line voltage
- Supply voltage stays constant
- Switching transient peak is not included

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| In | Motor rated current | A | 100 | > 0, no maximum |
| k | Locked-rotor current ratio (ILR / In) | (none) | 6 | >= 1, no maximum |
| Tn | Motor rated torque | N·m | 500 | > 0, no maximum |
| kt | Locked-rotor torque ratio (TLR / Tn) | (none) | 1.5 | > 0, no maximum |
| Tl | Load torque at start | N·m | 150 | >= 0, no maximum |

## Output units

- Id: DOL starting current (A)
- Iy: Star starting line current (A)
- Td: DOL starting torque (N·m)
- Ty: Star starting torque (N·m)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (2 reference, 3 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 18 of 18 passed (2 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"In":31.621,"k":5.78,"Tn":777.671,"kt":1.28,"Tl":27.681}` | `{"Id":"182.76938","Iy":"60.92312667","Td":"995.41888","Ty":"331.8062933"}` | `{"Id":"182.76938","Iy":"60.92312667","Td":"995.41888","Ty":"331.8062933"}` |
| `{"In":81.73,"k":6.116,"Tn":541.077,"kt":1.983,"Tl":98.016}` | `{"Id":"499.86068","Iy":"166.6202267","Td":"1072.955691","Ty":"357.651897"}` | `{"Id":"499.86068","Iy":"166.6202267","Td":"1072.955691","Ty":"357.651897"}` |
| `{"In":13.583,"k":7.387,"Tn":444.083,"kt":1.985,"Tl":11.521}` | `{"Id":"100.337621","Iy":"33.44587367","Td":"881.504755","Ty":"293.8349183"}` | `{"Id":"100.337621","Iy":"33.44587367","Td":"881.504755","Ty":"293.8349183"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
