# ECVR: Earth Fault Loop Impedance

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | fault-loop-impedance |
| Calculator version | 1.0.0 |
| Division | 30 Electrical Safety |
| Public page | /calculators/fault-loop-impedance/ |
| Risk category | C (Critical): Electrical-safety disconnection checks. [rule: division 30] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M4 Earthing and electrical safety |
| Regulatory-update process | Not applicable |
| Fingerprint | 91f7b58dafb66647 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Zs = Ze + (R1 + R2)     If = U0 / Zs     Zs(max) = U0 / Ia |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Zs=Ze+(R1+R2); fault current U0/Zs; maximum Zs for disconnection U0/Ia. |
| Reference | Zs = Ze + (R1 + R2) If = U0 / Zs Zs(max) = U0 / Ia |
| Method basis | simplified: Arithmetic addition, bolted fault, device operating current supplied by the user |
| Standard and edition | IEC 60364-4-41; IEC 60364-5-54, IEC 60364-4-41:2017; IEC 60364-5-54:2011 + A1:2021 Ed 3.1 (public scope screened; licensed clause review pending) |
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

- Impedances add arithmetically: this lowers the fault current, which is conservative for the disconnection (tripping) check but not for a breaking-capacity check
- Conductor resistances are at operating temperature
- Fault is bolted, with no arc impedance

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| U0 | Nominal voltage to earth | V | 230 | > 0, no maximum |
| Ze | External loop impedance Ze | Ω | 0.35 | > 0, no maximum |
| Zi | Circuit R1 + R2 | Ω | 0.55 | > 0, no maximum |
| Ia | Protective device operating current | A | 160 | > 0, no maximum |

## Output units

- Zs: Loop impedance Zs (Ω)
- If: Earth fault current (A)
- Zmax: Maximum Zs for this device (Ω)
- ratio: Margin (If / Ia)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (2 reference, 4 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"U0":230,"Ze":0.065,"Zi":1.51,"Ia":449.328}` | `{"Zs":"1.575","If":"146.031746","Zmax":"0.5118755119","ratio":"0.325000325"}` | `{"Zs":"1.575","If":"146.031746","Zmax":"0.5118755119","ratio":"0.325000325"}` |
| `{"U0":230,"Ze":0.483,"Zi":1.521,"Ia":130.447}` | `{"Zs":"2.004","If":"114.7704591","Zmax":"1.763168183","ratio":"0.8798244427"}` | `{"Zs":"2.004","If":"114.7704591","Zmax":"1.763168183","ratio":"0.8798244427"}` |
| `{"U0":230,"Ze":0.973,"Zi":1.589,"Ia":130.205}` | `{"Zs":"2.562","If":"89.77361436","Zmax":"1.766445221","ratio":"0.689479009"}` | `{"Zs":"2.562","If":"89.77361436","Zmax":"1.766445221","ratio":"0.689479009"}` |

## Limitations: what is not checked

- The disconnection time and the permitted Zs from your wiring rules.
- The device trip characteristic, conductor temperature and reactance.
- Ze is yours to obtain from the supply authority or by measurement.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
