# ECVR: EV Range Estimator (Pack Voltage, Capacity, Usable Energy and Driving Range)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ev-range |
| Calculator version | 1.0.0 |
| Division | 27 EV Charging |
| Public page | /calculators/ev-range/ |
| Risk category | A (Standard): Low-consequence estimate. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 11379e8ef67e12f8 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Vpack = Ns × Vcell     Qpack = Np × Qcell     Enom = Vpack × Qpack\nEavailable = Enom × (SoH / 100) × (temperature factor / 100)     Eusable = Eavailable × (SoC start − reserve) / 100\nWh/km total = Wh/km driving + Paux / v     Range = Eusable / (Wh/km total) × 1000\nCharge for a trip = distance × Wh/km total / Eavailable × 100     Arrival charge = start − charge for the trip |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Pack energy from cell data, derated for health, temperature and reserve, divided by consumption. |
| Reference | Vpack = Ns × Vcell Qpack = Np × Qcell Enom = Vpack × Qpack\nEavailable = Enom × (SoH / 100) × (temperature factor / 100) Eusable = Eavailable × (SoC start − reserve) / 100\nWh/km total = Wh/km driving + Paux / v Range = Eusable / (Wh/km total) × 1000\nCharge for a trip = distance × Wh/km total / Eavailable × 100 Arrival charge = start − charge for the trip |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook battery-pack arithmetic (cells in series and parallel, nominal energy as voltage times capacity, health and temperature scaling) and energy-over-consumption range; the label test-cycle ranges (WLTP, EPA) and battery standards are not applied, no standard sets the calculation, so this is a scope screen to confirm. |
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

- Capacity is taken as constant between the start and the reserve: the voltage curve of the cell, its change with charge and the rate of discharge are not modelled, and the energy is the nominal voltage times the capacity
- The state of health and the temperature factor are single numbers you enter; they scale the whole pack and are not looked up
- The driving consumption is one average figure at the battery for the speed and conditions of the trip; the auxiliary load is a constant power spread over the distance at the average speed
- No regeneration, grade, wind or speed profile is modelled beyond what is in the consumption figure, and no buffer or hidden reserve held back by the battery management system is added

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| ns | Cells in series | (none) | 96 | >= 1, <= 1000 |
| np | Cells in parallel (per series group) | (none) | 2 | >= 1, <= 1000 |
| Vc | Cell nominal voltage (V) | (none) | 3.7 | > 0, no maximum |
| Qc | Cell capacity | Ah | 100 | > 0, no maximum |
| soh | State of health (% of rated capacity) | (none) | 95 | > 0, <= 100 |
| tf | Temperature capacity factor (% of the 20 °C capacity) | (none) | 90 | > 0, <= 120 |
| s0 | Starting state of charge (%) | (none) | 95 | > 0, <= 100 |
| s1 | Reserve to keep at the end (%) | (none) | 10 | >= 0, <= 100 |
| E | Driving consumption at the battery (Wh/km) | (none) | 160 | > 0, no maximum |
| Pa | Auxiliary load (heating, cooling, electronics) | kW | 1 | >= 0, no maximum |
| v | Average speed | km/h | 80 | > 0, no maximum |
| D | Trip distance | km | 250 | > 0, no maximum |

## Output units

- Vp: Pack nominal voltage (V)
- Qp: Pack capacity (Ah)
- Ncell: Cells in the pack
- Enom: Pack nominal energy (new, at the reference temperature) (kWh)
- Eav: Energy available at this health and temperature (100% to 0%) (kWh)
- Euse: Usable energy between the start and the reserve (kWh)
- Eaux: Auxiliary energy per km (Wh/km)
- Etot: Total consumption at the battery (Wh/km)
- R: Range to the reserve (km)
- Rmi: Range to the reserve (miles)
- Rfull: Range from 100% to 0% at this health and temperature (km)
- Rnom: Range of the new pack with no auxiliary load, 100% to 0% (km)
- Rloss: Range lost to ageing, cold, reserve, start charge and auxiliaries (%)
- kmpct: Distance per 1% of charge (km)
- Tr: Driving time to the reserve (h)
- Pb: Average battery power at this speed (kW)
- Crate: Average discharge rate (C, per hour)
- Etr: Energy for the trip at the battery (kWh)
- Sneed: Charge needed for the trip (% of the available energy)
- Sarr: Charge on arrival (%)
- Mk: Distance margin over the trip (negative: short by) (km)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 37 of 37 passed (9 reference, 4 unit, 24 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 38 of 38 passed |
| ETAF boundary, invalid and extreme tests | 53 of 53 passed (16 boundary, 12 extreme, 24 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 38)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"ns":112,"np":4,"Vc":3.85,"Qc":150,"soh":70,"tf":100,"s0":95,"s1":15,"E":320,"Pa":1.5,"v":35,"D":80}` | `{"Vp":"431.2","Qp":"600","Ncell":"448","Enom":"258.72","Eav":"181.104","Euse":"144.8832","Etot":"362.8571429","R":"399.2844094","Rmi":"248.1038295","Rfull":"499.1055118","Rnom":"808.5","Rloss":"50.61417323","kmpct":"4.991055118","Tr":"11.40812598","Pb":"12.7","Crate":"0.07012545278","Etr":"29.02857143","Sneed":"16.02867492","Sarr":"78.97132508","Mk":"319.2844094","Eaux":"42.85714286"}` | `{"Vp":"431.2","Qp":"600","Ncell":"448","Enom":"258.72","Eav":"181.104","Euse":"144.8832","Etot":"362.8571429","R":"399.2844094","Rmi":"248.1038295","Rfull":"499.1055118","Rnom":"808.5","Rloss":"50.61417323","kmpct":"4.991055118","Tr":"11.40812598","Pb":"12.7","Crate":"0.07012545278","Etr":"29.02857143","Sneed":"16.02867492","Sarr":"78.97132508","Mk":"319.2844094","Eaux":"42.85714286"}` |
| `{"ns":96,"np":5,"Vc":3.2,"Qc":50,"soh":100,"tf":90,"s0":85,"s1":5,"E":320,"Pa":2.2,"v":20,"D":250}` | `{"Vp":"307.2","Qp":"250","Ncell":"480","Enom":"76.8","Eav":"69.12","Euse":"55.296","Etot":"430","R":"128.5953488","Rmi":"79.90544522","Rfull":"160.744186","Rnom":"240","Rloss":"46.41860465","kmpct":"1.60744186","Tr":"6.429767442","Pb":"8.6","Crate":"0.1244212963","Etr":"107.5","Sneed":"155.5266204","Sarr":"-70.52662037","Mk":"-121.4046512","Eaux":"110"}` | `{"Vp":"307.2","Qp":"250","Ncell":"480","Enom":"76.8","Eav":"69.12","Euse":"55.296","Etot":"430","R":"128.5953488","Rmi":"79.90544522","Rfull":"160.744186","Rnom":"240","Rloss":"46.41860465","kmpct":"1.60744186","Tr":"6.429767442","Pb":"8.6","Crate":"0.1244212963","Etr":"107.5","Sneed":"155.5266204","Sarr":"-70.52662037","Mk":"-121.4046512","Eaux":"110"}` |
| `{"ns":192,"np":4,"Vc":3.65,"Qc":60,"soh":80,"tf":90,"s0":100,"s1":5,"E":260,"Pa":3.5,"v":120,"D":600}` | `{"Vp":"700.8","Qp":"240","Ncell":"768","Enom":"168.192","Eav":"121.09824","Euse":"115.043328","Etot":"289.1666667","R":"397.844362","Rmi":"247.2090255","Rfull":"418.7835389","Rnom":"646.8923077","Rloss":"38.49913545","kmpct":"4.187835389","Tr":"3.315369683","Pb":"34.7","Crate":"0.286544214","Etr":"173.5","Sneed":"143.272107","Sarr":"-43.27210701","Mk":"-202.155638","Eaux":"29.16666667"}` | `{"Vp":"700.8","Qp":"240","Ncell":"768","Enom":"168.192","Eav":"121.09824","Euse":"115.043328","Etot":"289.1666667","R":"397.844362","Rmi":"247.2090255","Rfull":"418.7835389","Rnom":"646.8923077","Rloss":"38.49913545","kmpct":"4.187835389","Tr":"3.315369683","Pb":"34.7","Crate":"0.286544214","Etr":"173.5","Sneed":"143.272107","Sarr":"-43.27210701","Mk":"-202.155638","Eaux":"29.16666667"}` |

## Limitations: what is not checked

- The cell voltage curve, internal resistance, the change of capacity with discharge rate, and the energy actually delivered between two charge levels: energy is the nominal voltage times the capacity.
- Any hidden buffer or charge limit the battery management system applies, battery temperature during the trip, preconditioning, regeneration, grade, wind and the speed profile beyond the single consumption figure you enter.
- A label range (WLTP, EPA or other test cycle), the effect of fast charging on the next trip and the ageing of the pack over time: state of health and the temperature factor are your own figures and are not looked up.

## Open evidence gaps

- None recorded.
