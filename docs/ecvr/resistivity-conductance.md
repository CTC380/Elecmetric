# ECVR: Resistance, Conductance and Resistivity Calculator (Solve Resistance, Resistivity, Length or Cross-Section, with Conductivity, % IACS and Temperature)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | resistivity-conductance |
| Calculator version | 1.0.0 |
| Division | 02 Ohm's Law |
| Public page | /calculators/resistivity-conductance/ |
| Risk category | A (Standard): Definition of resistivity and conductance. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 9f5c78b120ae3f17 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R = ρT × L / A     G = 1 / R = σ A / L     σ = 1 / ρ     ρT = ρ20 × (1 + α (T − 20))     round wire: A = π d² / 4     % IACS = 1.7241e-8 / ρ20 × 100 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): R=ρL/A; G=1/R; σ=1/ρ. |
| Reference | R = ρT × L / A G = 1 / R = σ A / L σ = 1 / ρ ρT = ρ20 × (1 + α (T − 20)) round wire: A = π d² / 4 % IACS = 1.7241e-8 / ρ20 × 100 |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook resistance, resistivity and conductance relations (R = ρ L / A, G = 1 / R, σ = 1 / ρ, a linear temperature coefficient, A = π d² / 4 for a round conductor, % IACS against 1.7241e-8 ohm metres); the material resistivities and coefficients are textbook figures at 20 degrees and a custom material is the user's data. No standard sets the calculation. Standards such as IEC 60228 (conductors of insulated cables, maximum DC resistance at 20 degrees) and IEC 60468 / ASTM B193 (resistivity measurement of conductor materials) govern cable conductors and the test method, not this arithmetic, so this is a scope screen to confirm, not a clause review |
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

- A uniform conductor of one material with the current spread evenly over the section: the DC resistance, with no skin or proximity effect and no stranding or contact allowance
- The resistivity at 20 °C of the presets (Ω·m): copper 1.7241e-8 (the IACS value of annealed copper), aluminium 2.8264e-8, silver 1.59e-8, gold 2.44e-8, nickel 6.99e-8, nichrome 1.10e-6; the temperature coefficients (per °C) are 0.00393, 0.00403, 0.0038, 0.0034, 0.006 and 0.0004. These are the same figures the other conductor calculators here use
- The resistivity changes linearly with temperature, ρT = ρ20 (1 + α (T − 20)), which is a good fit for the metals near room temperature and is warned about more than 100 °C from 20 °C
- In the resistivity solve the measured resistance is taken as the value at the conductor temperature, and the result is referred back to 20 °C with the coefficient of the material chosen (for a material you have not listed, choose Custom and enter its coefficient). The "nearest listed material" comparison uses the 20 °C value and the six presets only
- A custom resistivity is taken as the value at 20 °C; a custom coefficient of 0 means no change with temperature
- Conductivity σ = 1 / ρ is in siemens per metre (shown in MS/m); 100% IACS is the conductivity of annealed copper at 20 °C, 1 / 1.7241e-8 = 58.0 MS/m

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| solve | Solve for | choice | 0 | one of 0, 1, 2, 3 |
| mat | Conductor material | choice | 1 | one of 1, 2, 3, 4, 5, 6, 7 |
| rhoC | Custom resistivity at 20 °C (used when material is Custom) | Ω·m | 1.7241e-8 | > 0, no maximum |
| aC | Custom temperature coefficient (per °C) | (none) | 0 | >= 0, <= 0.01 |
| T | Conductor temperature (°C) | (none) | 20 | >= -50, <= 250 |
| sh | Cross-section given as | choice | 0 | one of 0, 1 |
| L | Length of the conductor (used unless solving for length) | m | 100 | > 0, no maximum |
| A | Cross-section area (used with Area, unless solving for it) | mm² | 16 | > 0, no maximum |
| d | Conductor diameter (used with Diameter, unless solving for the cross-section) | mm | 4.5 | > 0, no maximum |
| Rm | Resistance (used when solving for resistivity, length or cross-section) | Ω | 0.1 | > 0, no maximum |

## Output units

- R: Resistance at the conductor temperature (Ω)
- G: Conductance (S, reciprocal of the resistance)
- R20: Resistance of the same conductor at 20 °C (Ω)
- Rk: Resistance per unit length at the conductor temperature (Ω/km)
- rhoT: Resistivity at the conductor temperature (Ω·m)
- rho20: Resistivity at 20 °C (Ω·m)
- rhoMm: Resistivity at 20 °C (Ω·mm²/m)
- sg: Conductivity at the conductor temperature (MS/m)
- iacs: Conductivity at 20 °C as a percentage of annealed copper (% IACS)
- Lx: Length (m)
- Ax: Cross-section area (mm²)
- dx: Diameter of the round conductor of that area (mm)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 33 of 33 passed (14 reference, 5 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 27 of 27 passed (6 boundary, 7 extreme, 13 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"solve":1,"mat":1,"rhoC":5e-8,"aC":0.00002,"T":20,"sh":0,"L":50,"A":1.5,"d":4.5,"Rm":880}` | `{"R":"880","G":"0.001136363636","R20":"880","Rk":"17600","rhoT":"0.0000264","rho20":"0.0000264","rhoMm":"26.4","sg":"0.03787878788","iacs":"0.06530681818","Lx":"50","Ax":"1.5","dx":"1.381976598"}` | `{"R":"880","G":"0.001136363636","R20":"880","Rk":"17600","rhoT":"0.0000264","rho20":"0.0000264","rhoMm":"26.4","sg":"0.03787878788","iacs":"0.06530681818","Lx":"50","Ax":"1.5","dx":"1.381976598"}` |
| `{"solve":0,"mat":7,"rhoC":0.0000015,"aC":0.0039,"T":-40,"sh":0,"L":2,"A":240,"d":0.2,"Rm":52}` | `{"R":"0.009575","G":"104.4386423","R20":"0.0125","Rk":"4.7875","rhoT":"0.000001149","rho20":"0.0000015","rhoMm":"1.5","sg":"0.8703220191","iacs":"1.1494","Lx":"2","Ax":"240","dx":"17.48077489"}` | `{"R":"0.009575","G":"104.4386423","R20":"0.0125","Rk":"4.7875","rhoT":"0.000001149","rho20":"0.0000015","rhoMm":"1.5","sg":"0.8703220191","iacs":"1.1494","Lx":"2","Ax":"240","dx":"17.48077489"}` |
| `{"solve":3,"mat":1,"rhoC":1.7241e-8,"aC":0,"T":20,"sh":0,"L":200,"A":16,"d":4.5,"Rm":0.2}` | `{"R":"0.2","G":"5","R20":"0.2","Rk":"1","rhoT":"1.7241e-8","rho20":"1.7241e-8","rhoMm":"0.017241","sg":"58.00127603","iacs":"100","Lx":"200","Ax":"17.241","dx":"4.68528793"}` | `{"R":"0.2","G":"5","R20":"0.2","Rk":"1","rhoT":"1.7241e-8","rho20":"1.7241e-8","rhoMm":"0.017241","sg":"58.00127603","iacs":"100","Lx":"200","Ax":"17.241","dx":"4.68528793"}` |

## Limitations: what is not checked

- Skin and proximity effect, stranding, compaction and the lay of the wires, joint, lug and contact resistance, and the resistance of a cable from a data sheet: this is the DC resistance of a solid uniform conductor, so a stranded cable has a little more resistance than the figure given, and an AC cable at power frequency or higher more again.
- Material data: the six presets are textbook values at 20 degrees (copper is the IACS figure, aluminium a commercial grade), and real conductors vary with purity, temper, alloy and drawing; the linear temperature coefficient is a fit near room temperature, not a physical law, and no alloy-specific or low-temperature behaviour is modelled.
- Whether the resistance was measured with a method that excludes lead and contact resistance (a four-wire measurement), the accuracy of the measured length, section and resistance, and the heating of the sample by the measuring current: a resistivity found from a measurement carries all of those errors.

## Open evidence gaps

- None recorded.
