# ECVR: Transformer Parallel Operation Checker (Load Sharing, Circulating Current and Largest Load for Two Transformers)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-parallel |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-parallel/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 6a329d7ed869f47a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Yi = (Sn,i / zi) ∠ −atan(X/R)i    Ys = Y1 + Y2    IL = S ∠ −φ\\nE1 = 1 ∠ 0    E2 = (1 + ε) ∠ −Δ    Δ = (clock2 − clock1) × 30°    Ic = (E1 − E2) Y1 Y2 / Ys\\nI1 = IL Y1 / Ys + Ic    I2 = IL Y2 / Ys − Ic    Si = \|Ii\|    loading = Si / Sn,i\\nSimple share: S1 = S (Sn,1 / z1) / Σ(Sn / z)\\nLargest load: smallest S that gives \|S u + c\| = Sn,i, with u = ∠−φ Yi / Ys and c = ±Ic |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Load shared in proportion to Sn/Z; circulating current from voltage-ratio difference. |
| Reference | Yi = (Sn,i / zi) ∠ −atan(X/R)i Ys = Y1 + Y2 IL = S ∠ −φ\\nE1 = 1 ∠ 0 E2 = (1 + ε) ∠ −Δ Δ = (clock2 − clock1) × 30° Ic = (E1 − E2) Y1 Y2 / Ys\\nI1 = IL Y1 / Ys + Ic I2 = IL Y2 / Ys − Ic Si = \|Ii\| loading = Si / Sn,i\\nSimple share: S1 = S (Sn,1 / z1) / Σ(Sn / z)\\nLargest load: smallest S that gives \|S u + c\| = Sn,i, with u = ∠−φ Yi / Ys and c = ±Ic |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook parallel-operation theory (current division by series impedance, circulating current from a ratio or phase-angle difference, loading as current over rated current); no governing standard for the calculation (IEC 60076-1 impedance and ratio tolerances and utility paralleling rules are not applied, and the 0.5%, 10% and 3 to 1 checks are common practice guidelines) |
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

- Two three-phase transformers with their primaries on the same supply and their secondaries on one common busbar, carrying a balanced load at a fixed lagging power factor
- The percentage impedance of each unit is on its own rating and is taken at the tap position in use; each unit is a series impedance with an ideal transformer, with the magnetising branch ignored
- The loading of a unit is its current divided by its rated current, with the busbar voltage taken as rated, so the voltage drop under load is not fed back into the shares
- The ratio difference is the difference in no-load secondary voltage of the two units, and the vector groups differ only by their clock numbers (30° each). Groups that can be paralleled by reconnecting phases outside the transformer are not handled
- The checks at 0.5% ratio difference, 10% impedance difference and a 3 to 1 rating ratio are common practice guidelines and are not clauses of a standard; follow the manufacturer and the utility for the limits that apply
- The cable or busbar impedance between each transformer and the common busbar is not included; add it to the transformer impedance when it is not small

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| g1 | Vector group of unit 1 | choice | 0 | one of 0, 1, 2, 3, 4, 5, 6, 7, 8 |
| S1 | Unit 1 rating | kVA | 1000 | > 0, no maximum |
| z1 | Unit 1 impedance (% on its own rating) | (none) | 5 | > 0, <= 100 |
| xr1 | Unit 1 X/R ratio | (none) | 8 | > 0, no maximum |
| g2 | Vector group of unit 2 | choice | 0 | one of 0, 1, 2, 3, 4, 5, 6, 7, 8 |
| S2 | Unit 2 rating | kVA | 630 | > 0, no maximum |
| z2 | Unit 2 impedance (% on its own rating) | (none) | 4.5 | > 0, <= 100 |
| xr2 | Unit 2 X/R ratio | (none) | 8 | > 0, no maximum |
| eps | No-load secondary voltage of unit 2 above unit 1 (%) | (none) | 0 | >= -20, <= 20 |
| S | Total load to be supplied | kVA | 1400 | > 0, no maximum |
| pf | Load power factor (lagging) | (none) | 0.85 | > 0, <= 1 |

## Output units

- dang: Phase displacement difference between the units (°)
- dz: Impedance difference (% of the lower impedance)
- rr: Rating ratio (larger / smaller)
- Sa0: Unit 1 share by the simple rating over impedance rule (kVA)
- Sa: Unit 1 apparent power carried (kVA)
- Sb: Unit 2 apparent power carried (kVA)
- La: Unit 1 loading (% of its rating)
- Lb: Unit 2 loading (% of its rating)
- Pa: Unit 1 real power (kW)
- Pb: Unit 2 real power (kW)
- Qa: Unit 1 reactive power (positive delivered) (kVAR)
- Qb: Unit 2 reactive power (positive delivered) (kVAR)
- Ic: Circulating current (in kVA at rated voltage) (kVA)
- Ca: Circulating current as % of unit 1 rating
- Cb: Circulating current as % of unit 2 rating
- Smax: Largest total load before a unit reaches 100% (kVA)
- util: Largest load as % of the two ratings added
- lim: Unit that reaches 100% first (1 or 2)
- head: Largest load less the present load (negative if overloaded) (kVA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 37 of 37 passed (16 reference, 3 unit, 18 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 45 of 45 passed |
| ETAF boundary, invalid and extreme tests | 36 of 36 passed (9 boundary, 9 extreme, 17 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 45)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"g1":6,"S1":800,"z1":6.02,"xr1":7.79,"g2":5,"S2":800,"z2":4.05,"xr2":5.4,"eps":0.128,"S":1384.5,"pf":0.997}` | `{"dang":"180","dz":"48.64197531","rr":"1","Sa0":"556.8247269","Sa":"16057.36565","Sb":"15757.01671","La":"2007.170706","Lb":"1969.627088","Pa":"2929.893725","Pb":"-1549.547225","Qa":"15787.8027","Qb":"-15680.64026","Ic":"15904.82357","Ca":"1988.102946","Cb":"1988.102946","head":"-1384.5"}` | `{"dang":"180","dz":"48.64197531","rr":"1","Sa0":"556.8247269","Sa":"16057.36565","Sb":"15757.01671","La":"2007.170706","Lb":"1969.627088","Pa":"2929.893725","Pb":"-1549.547225","Qa":"15787.8027","Qb":"-15680.64026","Ic":"15904.82357","Ca":"1988.102946","Cb":"1988.102946","head":"-1384.5"}` |
| `{"g1":0,"S1":1250,"z1":5.84,"xr1":17.9,"g2":5,"S2":1600,"z2":6.54,"xr2":18.09,"eps":-0.279,"S":1159,"pf":0.994}` | `{"dang":"30","dz":"11.98630137","rr":"1.28","Sa0":"540.8313831","Sa":"6439.530974","Sb":"5286.676029","La":"515.162478","Lb":"330.4172518","Pa":"6307.419351","Pb":"-5155.373351","Qa":"1297.698077","Qb":"-1170.926574","Ic":"5901.284686","Ca":"472.1027748","Cb":"368.8302928","head":"-1159"}` | `{"dang":"30","dz":"11.98630137","rr":"1.28","Sa0":"540.8313831","Sa":"6439.530974","Sb":"5286.676029","La":"515.162478","Lb":"330.4172518","Pa":"6307.419351","Pb":"-5155.373351","Qa":"1297.698077","Qb":"-1170.926574","Ic":"5901.284686","Ca":"472.1027748","Cb":"368.8302928","head":"-1159"}` |
| `{"g1":5,"S1":2000,"z1":6.5,"xr1":14,"g2":7,"S2":2500,"z2":6.5,"xr2":14,"eps":0,"S":3000,"pf":0.8}` | `{"rr":"1.25","Sa0":"1333.333333","Sa":"1333.333333","Sb":"1666.666667","La":"66.66666667","Lb":"66.66666667","Pa":"1066.666667","Pb":"1333.333333","Qa":"800","Qb":"1000","Smax":"4500","util":"100","head":"1500"}` | `{"rr":"1.25","Sa0":"1333.333333","Sa":"1333.333333","Sb":"1666.666667","La":"66.66666667","Lb":"66.66666667","Pa":"1066.666667","Pb":"1333.333333","Qa":"800","Qb":"1000","Smax":"4500","util":"100","head":"1500"}` |

## Limitations: what is not checked

- Polarity and phase sequence of the connections, groups that can be paralleled only by reconnecting phases outside the transformer, three or more units, and the cable or busbar impedance between each unit and the common busbar.
- The magnetising branch, the voltage drop under load fed back into the shares, tap changer ranges and the effect of changing taps under load, the short-circuit rating of the busbar and the protection settings.
- The 0.5% ratio difference, 10% impedance difference and 3 to 1 rating ratio checks are common practice guidelines, not clauses of a standard; the limits a utility or manufacturer sets, and the tolerances of IEC 60076-1, are not applied.

## Open evidence gaps

- None recorded.
