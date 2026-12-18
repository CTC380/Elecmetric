# ECVR: Energy Audit Calculator (Load Survey Against Metered Energy)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | energy-audit |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/energy-audit/ |
| Risk category | B (Engineering): Energy and demand figures that drive load, billing and sizing decisions. [rule: division 07] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | b10096acedb7b8c9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Row: E = n × P × load factor × hours     Surveyed Es = ΣE     Unaccounted Eu = Emetered − Es     Unaccounted share = Eu / Emetered × 100; Cost = energy × tariff     Baseline change = Emetered − Ebaseline |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Surveyed energy = Σ n·P·load factor·hours; unaccounted is metered minus surveyed. |
| Reference | Row: E = n × P × load factor × hours Surveyed Es = ΣE Unaccounted Eu = Emetered − Es Unaccounted share = Eu / Emetered × 100 Cost = energy × tariff Baseline change = Emetered − Ebaseline |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook energy balance (energy = power x load factor x hours, metered less surveyed energy, cost at a flat tariff); the 10% unaccounted-energy warning is a screening rule of thumb, not a limit from a standard, and energy audit standards such as ISO 50002 are not applied or reviewed here, so this is a scope screen to confirm. |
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

- Each row is a group of identical loads with one average load factor and one set of operating hours; group similar loads into one row
- The rated power is the electrical input power (shaft power divided by efficiency for a motor) and the load factor is the average fraction of it actually drawn, from measurement or logger data where possible
- The unaccounted energy is a balance, not a measured loss: it holds distribution and transformer losses, loads that were not surveyed and every error in the load factors and hours
- Energy is taken as constant over the operating hours; seasonal and shift variation inside a row is not modelled
- The tariff is one flat rate per kWh; demand charges, time-of-use rates and power factor penalties are not included
- The baseline comparison is the plain difference between two metered years and is not normalised for production, weather or occupancy

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Em | Metered energy for the audit year (from bills or meter readings) | kWh | 1000000 | > 0, no maximum |
| tar | Energy tariff (per kWh) | (none) | 8 | >= 0, no maximum |
| Eb | Baseline: metered energy of the previous or reference year (0 to skip) | kWh | 1050000 | >= 0, no maximum |
| P1 | Load 1: rated input power of each unit (0 leaves the row out) | kW | 15 | >= 0, no maximum |
| n1 | Load 1: number of units | (none) | 6 | >= 1, <= 100000 |
| l1 | Load 1: average load factor (fraction of rated input power actually drawn) | (none) | 0.7 | >= 0, <= 1 |
| h1 | Load 1: operating hours per year | (none) | 6000 | >= 0, <= 8760 |
| P2 | Load 2: rated input power of each unit (0 leaves the row out) | kW | 0.15 | >= 0, no maximum |
| n2 | Load 2: number of units | (none) | 200 | >= 1, <= 100000 |
| l2 | Load 2: average load factor (fraction of rated input power actually drawn) | (none) | 1 | >= 0, <= 1 |
| h2 | Load 2: operating hours per year | (none) | 4000 | >= 0, <= 8760 |
| P3 | Load 3: rated input power of each unit (0 leaves the row out) | kW | 5.5 | >= 0, no maximum |
| n3 | Load 3: number of units | (none) | 10 | >= 1, <= 100000 |
| l3 | Load 3: average load factor (fraction of rated input power actually drawn) | (none) | 0.6 | >= 0, <= 1 |
| h3 | Load 3: operating hours per year | (none) | 3000 | >= 0, <= 8760 |
| P4 | Load 4: rated input power of each unit (0 leaves the row out) | kW | 37 | >= 0, no maximum |
| n4 | Load 4: number of units | (none) | 1 | >= 1, <= 100000 |
| l4 | Load 4: average load factor (fraction of rated input power actually drawn) | (none) | 0.65 | >= 0, <= 1 |
| h4 | Load 4: operating hours per year | (none) | 6500 | >= 0, <= 8760 |
| P5 | Load 5: rated input power of each unit (0 leaves the row out) | kW | 30 | >= 0, no maximum |
| n5 | Load 5: number of units | (none) | 2 | >= 1, <= 100000 |
| l5 | Load 5: average load factor (fraction of rated input power actually drawn) | (none) | 0.5 | >= 0, <= 1 |
| h5 | Load 5: operating hours per year | (none) | 2000 | >= 0, <= 8760 |
| P6 | Load 6: rated input power of each unit (0 leaves the row out) | kW | 0.3 | >= 0, no maximum |
| n6 | Load 6: number of units | (none) | 50 | >= 1, <= 100000 |
| l6 | Load 6: average load factor (fraction of rated input power actually drawn) | (none) | 0.8 | >= 0, <= 1 |
| h6 | Load 6: operating hours per year | (none) | 8760 | >= 0, <= 8760 |

## Output units

- Pc: Surveyed connected load (kW)
- E1: Load 1 energy per year (kWh)
- E2: Load 2 energy per year (kWh)
- E3: Load 3 energy per year (kWh)
- E4: Load 4 energy per year (kWh)
- E5: Load 5 energy per year (kWh)
- E6: Load 6 energy per year (kWh)
- Es: Surveyed (accounted) energy per year (kWh)
- Eu: Unaccounted energy (metered less surveyed) (kWh)
- pu: Unaccounted share of metered energy (%)
- Eavg: Average metered demand over the year (kW)
- top: Largest energy user (load number)
- topsh: Largest user share of surveyed energy (%)
- Cm: Cost of metered energy per year
- Cs: Cost of surveyed energy per year
- Cu: Cost of unaccounted energy per year
- dE: Change from baseline year (kWh)
- dpct: Change from baseline year (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 68 of 68 passed (6 reference, 8 unit, 54 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 42 of 42 passed |
| ETAF boundary, invalid and extreme tests | 144 of 144 passed (62 boundary, 27 extreme, 54 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 42)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Em":744985,"tar":4.5,"Eb":654138,"P1":15.24,"n1":24,"l1":0.22,"h1":8000,"P2":0,"n2":1,"l2":0.5,"h2":1000,"P3":0,"n3":1,"l3":0.5,"h3":1000,"P4":0,"n4":1,"l4":0.5,"h4":1000,"P5":0,"n5":1,"l5":0.5,"h5":1000,"P6":0,"n6":1,"l6":0.5,"h6":1000}` | `{"E1":"643737.6","Pc":"365.76","Es":"643737.6","Eu":"101247.4","pu":"13.59052867","Eavg":"85.04394977","top":"1","topsh":"100","Cm":"3352432.5","Cs":"2896819.2","Cu":"455613.3","dE":"90847","dpct":"13.88804809"}` | `{"E1":"643737.6","Pc":"365.76","Es":"643737.6","Eu":"101247.4","pu":"13.59052867","Eavg":"85.04394977","top":"1","topsh":"100","Cm":"3352432.5","Cs":"2896819.2","Cu":"455613.3","dE":"90847","dpct":"13.88804809"}` |
| `{"Em":280086130,"tar":12,"Eb":0,"P1":236.68,"n1":362,"l1":0.96,"h1":3000,"P2":0,"n2":1,"l2":0.5,"h2":1000,"P3":0,"n3":1,"l3":0.5,"h3":1000,"P4":0,"n4":1,"l4":0.5,"h4":1000,"P5":0,"n5":1,"l5":0.5,"h5":1000,"P6":0,"n6":1,"l6":0.5,"h6":1000}` | `{"E1":"246753100.8","Pc":"85678.16","Es":"246753100.8","Eu":"33333029.2","pu":"11.90099246","Eavg":"31973.30251","top":"1","topsh":"100","Cm":"3361033560","Cs":"2961037210","Cu":"399996350.4"}` | `{"E1":"246753100.8","Pc":"85678.16","Es":"246753100.8","Eu":"33333029.2","pu":"11.90099246","Eavg":"31973.30251","top":"1","topsh":"100","Cm":"3361033560","Cs":"2961037210","Cu":"399996350.4"}` |
| `{"Em":480000,"tar":9,"Eb":500000,"P1":75,"n1":1,"l1":0.9,"h1":6000,"P2":2.2,"n2":40,"l2":0.6,"h2":3000,"P3":0.5,"n3":100,"l3":1,"h3":8760,"P4":0,"n4":1,"l4":0.5,"h4":1000,"P5":0,"n5":1,"l5":0.5,"h5":1000,"P6":0,"n6":1,"l6":0.5,"h6":1000}` | `{"E1":"405000","E2":"158400","E3":"438000","Pc":"213","Es":"1001400","Eu":"-521400","pu":"-108.625","Eavg":"54.79452055","top":"3","topsh":"43.73876573","Cm":"4320000","Cs":"9012600","Cu":"-4692600","dE":"-20000","dpct":"-4"}` | `{"E1":"405000","E2":"158400","E3":"438000","Pc":"213","Es":"1001400","Eu":"-521400","pu":"-108.625","Eavg":"54.79452055","top":"3","topsh":"43.73876573","Cm":"4320000","Cs":"9012600","Cu":"-4692600","dE":"-20000","dpct":"-4"}` |

## Limitations: what is not checked

- The load factors and operating hours themselves, which are your measurements or estimates and decide the result.
- Which part of the unaccounted energy is distribution loss, which is unsurveyed load and which is survey error; the balance cannot separate them.
- Demand charges, time-of-use tariffs, power factor penalties, and any normalisation of the baseline for production, weather or occupancy.
- Savings measures and their payback; use the LED retrofit and other estimators for those.

## Open evidence gaps

- None recorded.
