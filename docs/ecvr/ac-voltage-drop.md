# ECVR: AC Voltage Drop from Conductor Size

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ac-voltage-drop |
| Calculator version | 1.0.0 |
| Division | 09 Voltage Drop |
| Public page | /calculators/ac-voltage-drop/ |
| Risk category | B (Engineering): Voltage drop is a design check on cable length and size. [rule: division 09] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 22047ec0066f527d (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Vd = k × I × (R cos φ ± X sin φ)  (+ lagging, − leading)     R = ρT × L / A     ρT = ρ20 × (1 + α(T − 20))     k = √3 (three-phase) or 2 (single-phase) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Per-conductor drop is I(R cosφ ± X sinφ); three-phase line-to-line uses factor √3 and single-phase out-and-return uses 2. R=ρT·L/A with ρT=ρ20(1+α(T−20)) is the linear resistivity-temperature relation. |
| Reference | Vd = k × I × (R cos φ ± X sin φ) (+ lagging, − leading) R = ρT × L / A ρT = ρ20 × (1 + α(T − 20)) k = √3 (three-phase) or 2 (single-phase) |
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

- Balanced load, sinusoidal currents; choose leading only for a capacitive load, where the reactive term reduces the drop
- Resistance from material, size and temperature; skin and proximity effect are not included (they matter above about 150 mm²)
- Reactance is the per-conductor value you enter from the data sheet
- Single-phase uses the out-and-return path
- Parallel conductors (1 to 9 per phase) are identical, the same length and share the current equally; resistance and reactance are divided by the number in parallel, and mutual effects are ignored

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
| T | Conductor temperature (°C) | (none) | 70 | >= -50, <= 250 |
| X | Cable reactance | Ω/km | 0.08 | >= 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| V | System voltage (line-to-line for three-phase) | V | 400 | > 0, no maximum |
| phase | Circuit | choice | 3 | one of 1, 3 |
| lead | Load power factor | choice | 0 | one of 0, 1 |
| n | Conductors per phase in parallel | choice | 1 | one of 1, 2, 3, 4, 5, 6, 7, 8, 9 |

## Output units

- Vd: Voltage drop (V)
- pct: Drop as % of system voltage
- R: Conductor resistance (one way, at temperature) (Ω)
- Au: Cross-section used (mm²)
- rho: Resistivity used (at conductor temperature) (Ω·m)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 37 of 37 passed (8 reference, 7 unit, 22 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 22 of 22 passed |
| ETAF boundary, invalid and extreme tests | 44 of 44 passed (12 boundary, 11 extreme, 20 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 22)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":177.06,"L":6.896,"A":95,"mat":2,"T":70,"X":0.07,"pf":0.925,"V":230,"phase":1,"lead":1}` | `{"Vd":"0.7425122406","pct":"0.322831409","R":"0.002465080164"}` | `{"Vd":"0.7425122406","pct":"0.322831409","R":"0.002465080164"}` |
| `{"I":239.526,"L":236.45,"A":25,"mat":1,"T":70,"X":0.09,"pf":0.605,"V":415,"phase":3,"lead":0}` | `{"Vd":"56.00107785","pct":"13.49423563","R":"0.1951077248"}` | `{"Vd":"56.00107785","pct":"13.49423563","R":"0.1951077248"}` |
| `{"I":687.161,"L":454.438,"A":120,"mat":1,"T":20,"X":0.08,"pf":0.804,"V":230,"phase":1,"lead":0,"n":7}` | `{"Vd":"14.55054408","pct":"6.326323512","R":"0.00932733995"}` | `{"Vd":"14.55054408","pct":"6.326323512","R":"0.00932733995"}` |

## Limitations: what is not checked

- Skin and proximity effect (they matter above about 150 mm²).
- Ampacity, installation method and grouping.
- Manufacturer AC resistance and reactance for the real cable.
- The permitted drop for your circuit type.

## Open evidence gaps

- None recorded.
