# ECVR: Voltage Drop from Conductor Size

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | dc-voltage-drop |
| Calculator version | 1.0.0 |
| Division | 09 Voltage Drop |
| Public page | /pages/voltage-drop.html |
| Risk category | B (Engineering): Voltage drop is a design check on cable length and size. [rule: division 09] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 01fdc6ce53f4da57 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Vd = k × I × L × ρT / A     ρT = ρ20 × (1 + α(T − 20))     k = 2 (two-wire) or √3 (three-phase)     AWG: d = 0.127 mm × 92^((36 − n) / 39), A = π d² / 4 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Out-and-return Vd=2ILρT/A, three-phase √3; AWG diameter follows the geometric AWG definition d=0.127mm·92^((36−n)/39). |
| Reference | Vd = k × I × L × ρT / A ρT = ρ20 × (1 + α(T − 20)) k = 2 (two-wire) or √3 (three-phase) AWG: d = 0.127 mm × 92^((36 − n) / 39), A = π d² / 4 |
| Method basis | textbook |
| Standard and edition | IEC 60364-5-52; IEC 60228, IEC 60364-5-52:2009 + A1:2024 Ed 3.1; IEC 60228:2023 Ed 4.0 (public scope screened; licensed clause review pending) |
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

- Resistive load, reactance ignored
- ρ20 (Ω·m): copper 1.7241e-8, aluminium 2.8264e-8, silver 1.59e-8, gold 2.44e-8, nickel 6.99e-8, nichrome 1.10e-6
- α (per °C): copper 0.00393, aluminium 0.00403, silver 0.0038, gold 0.0034, nickel 0.006, nichrome 0.0004
- Round solid conductor when size is given as AWG or diameter
- A custom resistivity is taken as the value at 20 °C

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Load current | A | 50 | > 0, no maximum |
| L | One-way length | m | 50 | > 0, no maximum |
| mat | Conductor material | choice | 1 | one of 1, 2, 3, 4, 5, 6, 7 |
| sz | Conductor size given as | choice | 0 | one of 0, 1, 2 |
| A | Conductor cross-section (used when size is given as area) | mm² | 10 | > 0, no maximum |
| awg | AWG number (used when size is given as AWG; −1 = 00, −2 = 000, −3 = 0000) | (none) | 8 | >= -3, <= 40 |
| D | Wire diameter (used when size is given as diameter) | mm | 3.264 | > 0, no maximum |
| rhoC | Custom resistivity at 20 °C (used when material is Custom) | Ω·m | 1.7241e-8 | > 0, no maximum |
| aC | Custom temperature coefficient (per °C) | (none) | 0 | >= 0, <= 0.01 |
| T | Conductor temperature (°C) | (none) | 20 | >= -50, <= 250 |
| V | System voltage | V | 230 | > 0, no maximum |
| phase | Circuit | choice | 1 | one of 1, 3 |

## Output units

- Vd: Voltage drop (V)
- pct: Drop as % of system voltage
- R: Conductor resistance (one way, at temperature) (Ω)
- Au: Cross-section used (mm²)
- rho: Resistivity used (at conductor temperature) (Ω·m)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 36 of 36 passed (12 reference, 6 unit, 18 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 55 of 55 passed |
| ETAF boundary, invalid and extreme tests | 35 of 35 passed (9 boundary, 9 extreme, 16 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 55)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":59.196,"L":86.146,"A":2.5,"mat":1,"T":20,"V":230,"phase":1}` | `{"Vd":"70.33636451","pct":"30.58102805"}` | `{"Vd":"70.33636451","pct":"30.58102805"}` |
| `{"I":7.589,"L":53.051,"mat":2,"sz":2,"D":4.396,"T":75,"V":120,"phase":1}` | `{"Vd":"1.831822116","Au":"15.17767499"}` | `{"Vd":"1.831822116","Au":"15.17767499"}` |
| `{"I":16.84,"L":82.069,"LUnit":"ft","A":6.275,"mat":7,"rhoC":5.6e-8,"aC":0,"T":20,"V":48,"phase":1}` | `{"Vd":"7.518660656"}` | `{"Vd":"7.518660656"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
