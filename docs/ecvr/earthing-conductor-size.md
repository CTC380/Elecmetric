# ECVR: Earthing Conductor Sizing (Protective Conductor Cross-Section)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | earthing-conductor-size |
| Calculator version | 1.0.0 |
| Division | 18 Earthing |
| Public page | /calculators/earthing-conductor-size/ |
| Risk category | C (Critical): Earthing results decide touch and step voltage safety. [rule: division 18] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M4 Earthing and electrical safety |
| Regulatory-update process | Not applicable |
| Fingerprint | 68af05943cf825b6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | S = √(I² t) / k     S must also be at least the mechanical minimum     I²t = I² t; k = √[ Qc (B + 20) / ρ20 × ln(1 + (θf − θi) / (B + θi)) ]  (the published k values are this, rounded); Table rule: S = Sph for Sph ≤ 16 mm²;  16 mm² for 16 < Sph ≤ 35 mm²;  Sph / 2 above 35 mm² |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): S=√(I²t)/k; k derives from the adiabatic heating integral between initial and final temperatures. |
| Reference | S = √(I² t) / k S must also be at least the mechanical minimum I²t = I² t k = √[ Qc (B + 20) / ρ20 × ln(1 + (θf − θi) / (B + θi)) ] (the published k values are this, rounded) Table rule: S = Sph for Sph ≤ 16 mm²; 16 mm² for 16 < Sph ≤ 35 mm²; Sph / 2 above 35 mm² |
| Method basis | textbook |
| Standard and edition | IEC 60364-5-54; IEC 60364-4-43, IEC 60364-5-54:2011 + A1:2021 Ed 3.1; IEC 60364-4-43:2023 Ed 4.0 (public scope screened; licensed clause review pending) |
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

- Adiabatic heating: all the fault energy heats the conductor and none leaves it, which holds for disconnection times up to 5 s
- k is the published value for the conductor material, its insulation and its starting and final temperatures (IEC 60364-5-54 and IEC 60364-4-43 type values; the physical formula reproduces each within 0.6%). Separate conductors start at 30 °C, conductors in a cable or bundle at the cable operating temperature (70 °C PVC, 90 °C XLPE / EPR). PVC in a cable above 300 mm² uses the lower final temperature of 140 °C (k 103 copper, 68 aluminium), applied here when the required area is above 300 mm²
- Bare conductors use the 500 °C (copper, steel) or 300 °C (aluminium) final temperature, which is only acceptable where that heat cannot damage anything nearby, such as visible runs and restricted areas
- The mechanical minimums are those usually stated for separate protective conductors; they are applied only to copper and aluminium. The table rule assumes the phase conductor is the same material, and the standard accepts it in place of the calculation; it is shown here for comparison
- Sizes are the IEC 60228 preferred cross-sections from 1.5 to 630 mm². Corrosion, joints, the earth-fault loop impedance needed to trip the device, and the electrode or soil heating of a buried conductor are not assessed

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Ief | Earth fault current (rms) | kA | 10 | > 0, no maximum |
| t | Disconnection time | s | 0.5 | > 0, <= 5 |
| mat | Conductor material, insulation and installation | choice | 1 | one of 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| mech | Mechanical minimum size | choice | 3 | one of 1, 2, 3 |
| Sph | Phase conductor cross-section (0 to skip the table comparison) | mm² | 150 | >= 0, no maximum |

## Output units

- Sf: Minimum cross-section for the fault (mm²)
- Sm: Mechanical minimum size (mm²)
- Sstd: Standard size to use (mm²)
- k: Material constant k
- J: Fault current density at the standard size (A/mm²)
- I2t: Fault let-through energy I²t (MA²s)
- St: Size by the phase-conductor table rule (mm²)
- Sts: Standard size by the table rule (mm²)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 20 of 20 passed (11 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 60 of 60 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (3 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 60)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Ief":11.385,"t":0.4,"mat":1,"mech":2,"Sph":10}` | `{"Sf":"50.35319043","k":"143","I2t":"51.84729","Sm":"2.5","Sstd":"70","J":"162.6428571","St":"10","Sts":"10"}` | `{"Sf":"50.35319044","k":"143","I2t":"51.84729","Sm":"2.5","Sstd":"70","J":"162.6428571","St":"10","Sts":"10"}` |
| `{"Ief":9.206,"t":0.1,"mat":10,"mech":2,"Sph":240}` | `{"Sf":"23.28954251","k":"125","I2t":"8.4750436","Sm":"16","Sstd":"25","J":"368.24","St":"120","Sts":"120"}` | `{"Sf":"23.28954251","k":"125","I2t":"8.4750436","Sm":"16","Sstd":"25","J":"368.24","St":"120","Sts":"120"}` |
| `{"Ief":10,"t":0.5,"mat":10,"mech":2,"Sph":35}` | `{"Sf":"56.56854249","k":"125","I2t":"50","Sm":"16","Sstd":"70","J":"142.8571429","St":"16","Sts":"16"}` | `{"Sf":"56.56854249","k":"125","I2t":"50","Sm":"16","Sstd":"70","J":"142.8571429","St":"16","Sts":"16"}` |

## Limitations: what is not checked

- The k values, temperatures, mechanical minimums and table rule against the current edition of the standard.
- The real disconnection time at the earth fault current: take it from the protective-device curve.
- Earth-fault loop impedance, corrosion, joints and heating of a buried conductor.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
