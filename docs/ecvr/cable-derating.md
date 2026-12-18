# ECVR: Cable Derating and Ampacity

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | cable-derating |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /calculators/cable-derating/ |
| Risk category | C (Critical): Derating decides whether a cable can carry its load without overheating. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 6a57fc020dd03d96 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | kt = √((θmax − Ta) / (θmax − Tref))     Iz = Itab × kt × kg × ko     Itab,req = In / (kt × kg × ko) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Installed capacity Iz=Itab·kt·kg·ko; the temperature factor kt=√((θmax−Ta)/(θmax−Tref)) comes from I²R heating proportional to the allowed temperature rise. |
| Reference | kt = √((θmax − Ta) / (θmax − Tref)) Iz = Itab × kt × kg × ko Itab,req = In / (kt × kg × ko) |
| Method basis | simplified: Temperature factor is a heat-balance approximation, not the tabulated standard factor |
| Standard and edition | IEC 60364-5-52, 2009 + A1:2024, consolidated Ed 3.1 (public scope screened; licensed clause review pending) |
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

- Approximate temperature factor from a steady-state conductor heat-balance model; it is not a standard-table correction factor
- Tabulated ampacity and grouping factor supplied by the user
- Rule checked: cf × Ib ≤ In ≤ Iz, with cf set by the chosen basis (1.0 General, 1.25 NEC-style continuous). Only the rating against the capacity (In ≤ Iz) is tested: the conventional-operation condition (I2 ≤ 1.45 Iz) is not, and matters for fuses and some adjustable devices

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Ib | Design current | A | 160.4 | > 0, no maximum |
| In | Protective device rating | A | 200 | > 0, no maximum |
| Itab | Tabulated ampacity (data sheet, reference conditions) | A | 300 | > 0, no maximum |
| basis | Calculation basis | choice | 1 | one of 1, 4, 5, 6, 2, 3 |
| ins | Insulation | choice | 2 | one of 1, 2 |
| Ta | Ambient temperature (°C) | (none) | 40 | >= -50, <= 80 |
| tmu | User-defined conductor limit (°C) | (none) | 90 | >= 50, <= 250 |
| cf | User-defined factor on design current | (none) | 1 | >= 1, <= 2 |
| Tref | Reference ambient of the tabulated value (°C) | (none) | 30 | >= -50, <= 80 |
| kg | Grouping factor | (none) | 0.8 | >= 0.1, <= 1 |
| ko | Other correction factor | (none) | 1 | >= 0.1, <= 1.5 |

## Output units

- kt: Temperature factor (approx.)
- Iz: Derated current capacity (A)
- Ireq: Tabulated ampacity required (A)
- Idev: Minimum device rating for this basis (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 32 of 32 passed (11 reference, 3 unit, 18 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 44 of 44 passed (18 boundary, 9 extreme, 16 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"basis":1,"Ib":189.355,"In":218.581,"Itab":712.668,"ins":2,"Ta":34.211,"Tref":40,"kg":0.702,"ko":0.978}` | `{"kt":"1.05630488","Iz":"516.8357087","Ireq":"301.4027117","Idev":"189.355"}` | `{"kt":"1.05630488","Iz":"516.8357087","Ireq":"301.4027117","Idev":"189.355"}` |
| `{"basis":1,"Ib":42.913,"In":60.605,"Itab":384.76,"ins":1,"Ta":41.62,"Tref":40,"kg":0.664,"ko":0.908}` | `{"kt":"0.9726253133","Iz":"225.6261393","Ireq":"103.3496379","Idev":"42.913"}` | `{"kt":"0.9726253133","Iz":"225.6261393","Ireq":"103.3496379","Idev":"42.913"}` |
| `{"basis":2,"Ib":151.054,"In":202.474,"Itab":107.685,"ins":2,"Ta":33.86,"Tref":30,"kg":0.867,"ko":0.859}` | `{"kt":"0.967298644","Iz":"77.57611969","Ireq":"281.0583048","Idev":"188.8175"}` | `{"kt":"0.967298644","Iz":"77.57611969","Ireq":"281.0583048","Idev":"188.8175"}` |

## Limitations: what is not checked

- The temperature factor is a heat-balance approximation, not the factor tabulated in the wiring standard.
- The tabulated rating, grouping factor and installation method are yours to take from the data sheet or licensed standard.
- Harmonics, soil thermal resistivity, voltage drop and short-circuit withstand.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
