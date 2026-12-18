# ECVR: AGL Series Cable Size for a Loss Limit

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-cable-size-loss |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-cable-size-loss/ |
| Risk category | C (Critical): Series-circuit cable sizing on an aviation lighting circuit. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | e972f56bb4a4efdd (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | A ≥ ρ(T) × L × I² / (limit × Plamp)     Ploss = I² × ρ(T) × L / A |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Setting Ploss=I²ρT L/A ≤ limit×Plamp and solving for A gives the minimum cross-section. |
| Reference | A ≥ ρ(T) × L × I² / (limit × Plamp) Ploss = I² × ρ(T) × L / A |
| Method basis | textbook |
| Standard and edition | IEC 61820-1-2; IEC 60228, IEC 61820-1-2:2024; IEC 60228:2023 Ed 4.0 (public scope screened; licensed clause review pending) |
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

- Resistivity as in the loop resistance calculator
- Standard sizes from the IEC 60228 preferred series, 1.5 to 630 mm²
- The loss limit is a project choice, not a value from a standard

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Circuit current | A | 6.6 | > 0, no maximum |
| L | Series cable loop length | m | 4000 | > 0, no maximum |
| P | Lamp load on the circuit | kW | 3.176 | > 0, no maximum |
| lim | Allowed cable loss (% of lamp load) | (none) | 15 | >= 0.1, <= 50 |
| mat | Conductor material | choice | 1 | one of 1, 2 |
| T | Conductor temperature (°C) | (none) | 20 | >= -50, <= 150 |

## Output units

- Amin: Minimum cross-section (mm²)
- Astd: Standard size (mm²)
- Pc: Cable loss at that size (W)
- pct: Loss as % of lamp load

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (2 reference, 3 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 33 of 33 passed |
| ETAF boundary, invalid and extreme tests | 21 of 21 passed (6 boundary, 5 extreme, 9 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 33)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":2.17,"L":9914,"P":20.096,"lim":27,"mat":2,"T":68.3}` | `{"Amin":"0.2905152565","Astd":"1.5","Pc":"1050.875027","pct":"5.229274616"}` | `{"Amin":"0.2905152565","Astd":"1.5","Pc":"1050.875027","pct":"5.229274616"}` |
| `{"I":8.32,"L":10002,"P":24.429,"lim":11,"mat":2,"T":84.6}` | `{"Amin":"9.178163358","Astd":"10","Pc":"2466.34688","pct":"10.09597969"}` | `{"Amin":"9.178163358","Astd":"10","Pc":"2466.34688","pct":"10.09597969"}` |
| `{"I":5,"L":1000,"P":0.045371052631578944,"lim":10,"mat":1,"T":20}` | `{"Amin":"95","Astd":"95","pct":"10"}` | `{"Amin":"95","Astd":"95","pct":"10"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
