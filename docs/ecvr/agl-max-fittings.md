# ECVR: AGL Maximum Fittings on a CCR

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-max-fittings |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-max-fittings/ |
| Risk category | C (Critical): Number of fittings a series circuit can carry. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | e6d13c98f6183257 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Usable = loading × CCR rating     Pcable = I² × R × L     nmax = ⌊(Usable − Pcable) / (Plamp / ηT)⌋ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Usable CCR load is rating × loading limit; subtracting cable loss and dividing by per-fitting load (with transformer efficiency) and rounding down gives the maximum fittings. |
| Reference | Usable = loading × CCR rating Pcable = I² × R × L nmax = ⌊(Usable − Pcable) / (Plamp / ηT)⌋ |
| Method basis | simplified: Circuit-loading estimate; manufacturer limits govern |
| Standard and edition | IEC 61820-1; IEC 61820-1-2; IEC 61820-3-2; FAA AC 150/5345-10H, IEC 61820-1:2019; IEC 61820-1-2:2024; IEC 61820-3-2:2023; FAA AC 150/5345-10H (public scope screened; licensed clause review pending) |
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

- Resistive series circuit, power factor near unity
- Cable resistance given for the full loop length
- Every fitting has the same lamp power and the same transformer efficiency

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Pr | CCR rating | kW | 10 | > 0, no maximum |
| Pl | Lamp power per fitting | W | 45 | > 0, no maximum |
| et | Isolating transformer efficiency | (none) | 0.85 | > 0.5, <= 1 |
| I | Circuit current | A | 6.6 | > 0, no maximum |
| L | Series cable loop length | m | 4000 | > 0, no maximum |
| R | Series cable resistance | Ω/km | 3.08 | > 0, no maximum |
| ld | Maximum CCR loading | (none) | 0.8 | >= 0.3, <= 1 |

## Output units

- nmax: Maximum fittings
- Pt: Circuit load at that number (kW)
- Pc: Cable loss (W)
- pct: CCR loading at that number (%)
- Vo: CCR output voltage (V)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 22 of 22 passed (3 reference, 5 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 25 of 25 passed |
| ETAF boundary, invalid and extreme tests | 27 of 27 passed (5 boundary, 7 extreme, 14 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 25)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Pr":15,"Pl":124,"et":0.774,"I":4.1,"L":8451,"R":4.52,"ld":0.527}` | `{"nmax":"45","Pt":"7.851419447","Pc":"642.1171212","pct":"52.34279631","Vo":"1914.980353"}` | `{"nmax":"45","Pt":"7.851419447","Pc":"642.1171212","pct":"52.34279631","Vo":"1914.980353"}` |
| `{"Pr":7.5,"Pl":167.8,"et":0.847,"I":6.6,"L":8781,"R":2.47,"ld":0.596}` | `{"nmax":"17","Pt":"4.312662548","Pc":"944.7758892","pct":"57.50216731","Vo":"653.4337194"}` | `{"nmax":"17","Pt":"4.312662548","Pc":"944.7758892","pct":"57.50216731","Vo":"653.4337194"}` |
| `{"Pr":30,"Pl":23.8,"et":0.705,"I":5.2,"L":8008,"R":3.74,"ld":0.808}` | `{"nmax":"694","Pt":"24.23849832","Pc":"809.8458368","pct":"80.7949944","Vo":"4661.249677"}` | `{"nmax":"694","Pt":"24.23849832","Pc":"809.8458368","pct":"80.7949944","Vo":"4661.249677"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
