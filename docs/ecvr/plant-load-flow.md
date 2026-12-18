# ECVR: Plant Load Flow Planner (Utility to Loads)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | plant-load-flow |
| Calculator version | 1.0.0 |
| Division | 29 Industrial Electrical |
| Public page | /calculators/plant-load-flow/ |
| Risk category | B (Engineering): Industrial load and thermal design. [rule: division 29] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 59f98309e6f5261c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Pk = connected × demand factor     Qk = Pk tan φk     Pd = kc ΣPk     Qd = kc ΣQk     Qn = Qd − Qc     Sn = √(Pd² + Qn²)     x = Sn / St; Losses: Pl = P0 + x² Pcu     Ql = Q0 + x² Qz     Q0 = √((i0 St)² − P0²)     Qz = √((uk St)² − Pcu²)     Utility: Pu = Pd + Pl     Qu = Qn + Ql     Qx = Qu − Pu tan(acos pft) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Demand per load, coincident factor kc and Q=P tanφ roll up to utility demand. |
| Reference | Pk = connected × demand factor Qk = Pk tan φk Pd = kc ΣPk Qd = kc ΣQk Qn = Qd − Qc Sn = √(Pd² + Qn²) x = Sn / St Losses: Pl = P0 + x² Pcu Ql = Q0 + x² Qz Q0 = √((i0 St)² − P0²) Qz = √((uk St)² − Pcu²) Utility: Pu = Pd + Pl Qu = Qn + Ql Qx = Qu − Pu tan(acos pft) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook plant load estimation (group demand and diversity, complex power summation, transformer equivalent-circuit losses, capacitor correction); no governing standard for the calculation. Demand and coincidence factors, utility power-factor limits and transformer loading limits come from the project specification, the supply agreement or the applicable code and are not applied here |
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

- Balanced three-phase plant at one voltage level, one main transformer and one capacitor bank
- Each group has one demand factor and one power factor; the groups add as complex power, so their power factors combine correctly
- The coincidence factor scales both the kW and the kvar of the sum of the groups, so the plant power factor is that of the sum
- Transformer copper loss goes with the square of the load, the iron loss and magnetising current stay constant, and the reactive loss follows from the impedance and no-load current
- The capacitor bank is fully in service at the maximum demand and the supply voltage is nominal, so a capacitor delivers its rated kvar
- The extra capacitor figure is worked at the present loading; a larger bank trims the transformer reactive loss slightly, so it errs on the high side
- Cable and busbar losses, voltage drop, harmonics and motor starting are not modelled

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Vs | Plant bus voltage (L-L) | V | 415 | > 0, no maximum |
| Vh | Utility supply voltage (L-L) | kV | 11 | > 0, no maximum |
| St | Main transformer rating | kVA | 1000 | > 0, no maximum |
| uk | Transformer impedance (%) | (none) | 5 | > 0, <= 100 |
| Pcu | Transformer full-load copper loss | kW | 10.5 | >= 0, no maximum |
| P0 | Transformer no-load (iron) loss | kW | 1.7 | >= 0, no maximum |
| i0 | Transformer no-load current (%) | (none) | 1 | > 0, <= 100 |
| Pc1 | Group 1 connected load (for example process motors) | kW | 400 | >= 0, no maximum |
| df1 | Group 1 demand factor | (none) | 0.75 | >= 0, <= 1 |
| pf1 | Group 1 power factor | (none) | 0.85 | >= 0.05, <= 1 |
| Pc2 | Group 2 connected load (for example HVAC and compressors) | kW | 150 | >= 0, no maximum |
| df2 | Group 2 demand factor | (none) | 0.6 | >= 0, <= 1 |
| pf2 | Group 2 power factor | (none) | 0.8 | >= 0.05, <= 1 |
| Pc3 | Group 3 connected load (for example heating) | kW | 100 | >= 0, no maximum |
| df3 | Group 3 demand factor | (none) | 0.9 | >= 0, <= 1 |
| pf3 | Group 3 power factor | (none) | 1 | >= 0.05, <= 1 |
| Pc4 | Group 4 connected load (for example lighting and small power) | kW | 60 | >= 0, no maximum |
| df4 | Group 4 demand factor | (none) | 0.8 | >= 0, <= 1 |
| pf4 | Group 4 power factor | (none) | 0.9 | >= 0.05, <= 1 |
| kc | Coincidence factor between groups | (none) | 0.9 | >= 0.1, <= 1 |
| Qc | Capacitor bank on the plant bus | kVAR | 100 | >= 0, no maximum |
| pft | Target power factor at the utility | (none) | 0.95 | >= 0.5, <= 1 |

## Output units

- P1: Group 1 demand (kW)
- S1: Group 1 apparent demand (kVA)
- P2: Group 2 demand (kW)
- S2: Group 2 apparent demand (kVA)
- P3: Group 3 demand (kW)
- S3: Group 3 apparent demand (kVA)
- P4: Group 4 demand (kW)
- S4: Group 4 apparent demand (kVA)
- Pd: Plant demand (after coincidence) (kW)
- Qd: Plant reactive demand (before capacitors) (kVAR)
- pfd: Plant power factor before capacitors
- Qn: Net reactive power at the plant bus (kVAR)
- Sn: Plant bus apparent power (kVA)
- pfn: Power factor at the plant bus
- In: Plant bus line current (A)
- x: Transformer loading (% of rating)
- Sp: Spare transformer capacity (kVA)
- Pl: Transformer real power loss (kW)
- Ql: Transformer reactive power loss (kVAR)
- Pu: Real power from the utility (kW)
- Qu: Reactive power from the utility (kVAR)
- Su: Apparent power from the utility (kVA)
- pfu: Power factor at the utility
- Iu: Utility incoming line current (A)
- Qx: Extra capacitor needed for the target power factor (kVAR)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 59 of 59 passed (5 reference, 10 unit, 44 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 42 of 42 passed |
| ETAF boundary, invalid and extreme tests | 108 of 108 passed (41 boundary, 22 extreme, 44 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 42)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Vs":690,"Vh":22,"St":250,"uk":4.5,"Pcu":3.246,"P0":0.267,"i0":0.96,"Pc1":99,"df1":0.41,"pf1":0.85,"Pc2":21.3,"df2":0.4,"pf2":0.7,"Pc3":72.1,"df3":0.36,"pf3":0.96,"Pc4":124,"df4":0.73,"pf4":0.85,"kc":0.85,"pft":0.9,"Qc":100.1}` | `{"P1":"40.59","S1":"47.75294118","P2":"8.52","S2":"12.17142857","P3":"25.956","S3":"27.0375","P4":"90.52","S4":"106.4941176","Pd":"140.7481","Qd":"82.88972099","pfd":"0.8616753286","Qn":"-17.21027901","Sn":"141.7964081","pfn":"0.9926069487","In":"118.6466586","x":"56.71856325","Sp":"108.2035919","Pl":"1.311236712","Ql":"5.850300023","Pu":"142.0593367","Qu":"-11.35997899","Su":"142.5128214","pfu":"0.9968179375","Iu":"3.739991628"}` | `{"P1":"40.59","S1":"47.75294118","P2":"8.52","S2":"12.17142857","P3":"25.956","S3":"27.0375","P4":"90.52","S4":"106.4941176","Pd":"140.7481","Qd":"82.88972099","pfd":"0.8616753286","Qn":"-17.21027901","Sn":"141.7964081","pfn":"0.9926069487","In":"118.6466586","x":"56.71856325","Sp":"108.2035919","Pl":"1.311236712","Ql":"5.850300023","Pu":"142.0593367","Qu":"-11.35997899","Su":"142.5128214","pfu":"0.9968179375","Iu":"3.739991628"}` |
| `{"Vs":690,"Vh":11,"St":400,"uk":7,"Pcu":3.213,"P0":0.89,"i0":1.31,"Pc1":45.4,"df1":0.64,"pf1":0.72,"Pc2":37.9,"df2":0.68,"pf2":0.79,"Pc3":124,"df3":0.85,"pf3":0.63,"Pc4":100.2,"df4":0.5,"pf4":0.99,"kc":0.85,"pft":1,"Qc":144.9}` | `{"P1":"29.056","S1":"40.35555556","P2":"25.772","S2":"32.62278481","P3":"105.4","S3":"167.3015873","P4":"50.1","S4":"50.60606061","Pd":"178.7788","Qd":"157.3107097","pfd":"0.7507439936","Qn":"12.41070969","Sn":"179.209054","pfn":"0.9975991502","In":"149.9512979","x":"44.80226351","Sp":"220.790946","Pl":"1.534927117","Ql":"10.7470194","Pu":"180.3137271","Qu":"23.1577291","Su":"181.7947211","pfu":"0.9918534822","Iu":"9.541748285","Qx":"23.1577291"}` | `{"P1":"29.056","S1":"40.35555556","P2":"25.772","S2":"32.62278481","P3":"105.4","S3":"167.3015873","P4":"50.1","S4":"50.60606061","Pd":"178.7788","Qd":"157.3107097","pfd":"0.7507439936","Qn":"12.41070969","Sn":"179.209054","pfn":"0.9975991502","In":"149.9512979","x":"44.80226351","Sp":"220.790946","Pl":"1.534927117","Ql":"10.7470194","Pu":"180.3137271","Qu":"23.1577291","Su":"181.7947211","pfu":"0.9918534822","Iu":"9.541748285","Qx":"23.1577291"}` |
| `{"Vs":400,"Vh":22,"St":2000,"uk":4.5,"Pcu":27.458,"P0":3.297,"i0":1.21,"Pc1":522.5,"df1":0.55,"pf1":0.95,"Pc2":0,"df2":0.43,"pf2":0.91,"Pc3":0,"df3":0.43,"pf3":0.91,"Pc4":0,"df4":0.59,"pf4":0.77,"kc":0.88,"pft":0.95,"Qc":41.6}` | `{"P1":"287.375","S1":"302.5","Pd":"252.89","Qd":"83.12092336","pfd":"0.95","Qn":"41.52092336","Sn":"256.2759044","pfn":"0.9867880501","In":"369.902406","x":"12.81379522","Sp":"1743.724096","Pl":"3.747842095","Ql":"25.38164416","Pu":"256.6378421","Qu":"66.90256752","Su":"265.2148856","pfu":"0.9676600223","Iu":"6.960085708"}` | `{"P1":"287.375","S1":"302.5","Pd":"252.89","Qd":"83.12092336","pfd":"0.95","Qn":"41.52092336","Sn":"256.2759044","pfn":"0.9867880501","In":"369.902406","x":"12.81379522","Sp":"1743.724096","Pl":"3.747842095","Ql":"25.38164416","Pu":"256.6378421","Qu":"66.90256752","Su":"265.2148856","pfu":"0.9676600223","Iu":"6.960085708"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
