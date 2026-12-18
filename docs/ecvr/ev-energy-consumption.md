# ECVR: EV Energy Consumption Calculator (Wh/km, kWh/100 km and Running Cost)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ev-energy-consumption |
| Calculator version | 1.0.0 |
| Division | 27 EV Charging |
| Public page | /calculators/ev-energy-consumption/ |
| Risk category | A (Standard): Low-consequence estimate. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 8ea5b9307f49ef8e (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | θ = atan(grade / 100)     Fr = Crr m g cos θ     Fa = ½ ρ Cd A v²     Fg = m g sin θ     Pw = (Fr + Fa + Fg) v\nBattery power = Pw / ηdrive + Paux (Pw ≥ 0)   or   Pw × ηregen + Paux (Pw < 0)\nWh/km = P(battery) / v × 1000 / 3600     From the grid = Wh/km / ηcharge     Cost = kWh × price |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Rolling, aerodynamic and grade forces sum to tractive power Pw=F·v; battery power divides by drivetrain efficiency (or multiplies by regeneration efficiency when negative). |
| Reference | θ = atan(grade / 100) Fr = Crr m g cos θ Fa = ½ ρ Cd A v² Fg = m g sin θ Pw = (Fr + Fa + Fg) v\nBattery power = Pw / ηdrive + Paux (Pw ≥ 0) or Pw × ηregen + Paux (Pw < 0)\nWh/km = P(battery) / v × 1000 / 3600 From the grid = Wh/km / ηcharge Cost = kWh × price |
| Method basis | textbook |
| Standard and edition | Not applicable: Steady-speed road-load estimate from user data (mass, drag, rolling resistance, grade, drivetrain, regeneration and charging efficiencies); no standard sets the method. Test-procedure standards such as ISO 8714, UN Regulation No. 101 (WLTP-based consumption) and SAE J1634 define how the label energy consumption and range of a vehicle are measured, not this estimate |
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

- Constant speed on a straight road of constant grade, with no wind; there is no acceleration, no stop and go and no speed change
- g = 9.80665 m/s². Air density, drag coefficient, frontal area and rolling resistance coefficient are constants you enter; the rolling coefficient does not change with speed, tyre pressure or temperature
- One average drivetrain efficiency applies to driving and one to regeneration; both are held constant and are not curves of speed or load
- The auxiliary load is constant and is drawn from the battery all the time
- Distance is road distance; the grade is rise over horizontal run, so the angle is atan(grade / 100)
- Charging efficiency is one average figure from the grid to the battery

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| m | Vehicle mass with driver and load (kg) | (none) | 1800 | > 0, no maximum |
| v | Constant speed | km/h | 90 | > 0, no maximum |
| Cd | Drag coefficient Cd | (none) | 0.28 | > 0, <= 2 |
| A | Frontal area | m² | 2.3 | > 0, no maximum |
| Crr | Rolling resistance coefficient Crr | (none) | 0.01 | > 0, <= 0.1 |
| rho | Air density (kg/m³) | (none) | 1.2 | > 0, <= 2 |
| gr | Road grade (%, uphill positive) | (none) | 0 | >= -30, <= 30 |
| etad | Drivetrain efficiency, battery to wheels | (none) | 0.88 | > 0, <= 1 |
| etar | Regeneration efficiency, wheels to battery | (none) | 0.6 | > 0, <= 1 |
| Pa | Auxiliary load (heating, cooling, electronics) | kW | 0.5 | >= 0, no maximum |
| etac | Charging efficiency, grid to battery | (none) | 0.9 | > 0, <= 1 |
| D | Trip distance | km | 100 | > 0, no maximum |
| Dyr | Distance per year | km | 15000 | > 0, no maximum |
| price | Electricity price per kWh (any currency) | (none) | 0.15 | >= 0, no maximum |

## Output units

- Fr: Rolling resistance force (N)
- Fa: Air drag force (N)
- Fg: Grade force (negative downhill) (N)
- Ft: Total force at the wheels (N)
- ash: Air drag as a share of rolling plus air resistance (%)
- Pw: Power at the wheels (kW)
- Pb: Battery power (drive plus auxiliary) (kW)
- Ekm: Energy per km at the battery (Wh/km)
- Egr: Energy per km from the grid (Wh/km)
- E100: Consumption at the battery (kWh/100 km)
- E100g: Consumption from the grid (kWh/100 km)
- kmkwh: Distance per kWh from the grid (km/kWh)
- mikwh: Distance per kWh from the grid (miles/kWh)
- Tt: Trip time (h)
- Etb: Trip energy at the battery (kWh)
- Etg: Trip energy from the grid (kWh)
- Eyr: Energy from the grid per year (kWh)
- Cyr: Running cost per year
- C100: Running cost per 100 km

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 45 of 45 passed (12 reference, 5 unit, 28 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 38 of 38 passed |
| ETAF boundary, invalid and extreme tests | 59 of 59 passed (17 boundary, 14 extreme, 27 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 38)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"m":1620,"v":160,"Cd":0.44,"A":2.01,"Crr":0.008,"rho":1.3,"gr":-5.1,"etad":0.94,"etar":0.41,"Pa":1,"etac":0.95,"D":530,"Dyr":32000,"price":0.51}` | `{"Fr":"126.9292197","Fa":"1135.525926","Fg":"-809.1737759","Ft":"453.2813698","ash":"89.94584321","Pw":"20.14583866","Pb":"22.43174325","Ekm":"140.1983953","Egr":"147.5772582","E100":"14.01983953","E100g":"14.75772582","kmkwh":"6.776111794","mikwh":"4.210480664","Tt":"3.3125","Etb":"74.30514952","Etg":"78.21594687","Eyr":"4722.472264","Cyr":"2408.460854","C100":"7.52644017"}` | `{"Fr":"126.9292197","Fa":"1135.525926","Fg":"-809.1737759","Ft":"453.2813698","ash":"89.94584321","Pw":"20.14583866","Pb":"22.43174325","Ekm":"140.1983953","Egr":"147.5772582","E100":"14.01983953","E100g":"14.75772582","kmkwh":"6.776111794","mikwh":"4.210480664","Tt":"3.3125","Etb":"74.30514952","Etg":"78.21594687","Eyr":"4722.472264","Cyr":"2408.460854","C100":"7.52644017"}` |
| `{"m":1800,"v":35,"Cd":0.25,"A":1.82,"Crr":0.009,"rho":1.21,"gr":5,"etad":0.93,"etar":0.71,"Pa":1.3,"etac":0.9,"D":290,"Dyr":35000,"price":0.17}` | `{"Fr":"158.6695169","Fa":"26.0194348","Fg":"881.4973162","Ft":"1066.186268","ash":"14.08824651","Pw":"10.36569983","Pb":"12.44591379","Ekm":"355.5975369","Egr":"395.1083743","E100":"35.55975369","E100g":"39.51083743","kmkwh":"2.530951164","mikwh":"1.572660142","Tt":"8.285714286","Etb":"103.1232857","Etg":"114.5814286","Eyr":"13828.7931","Cyr":"2350.894827","C100":"6.716842364"}` | `{"Fr":"158.6695169","Fa":"26.0194348","Fg":"881.4973162","Ft":"1066.186268","ash":"14.08824651","Pw":"10.36569983","Pb":"12.44591379","Ekm":"355.5975369","Egr":"395.1083743","E100":"35.55975369","E100g":"39.51083743","kmkwh":"2.530951164","mikwh":"1.572660142","Tt":"8.285714286","Etb":"103.1232857","Etg":"114.5814286","Eyr":"13828.7931","Cyr":"2350.894827","C100":"6.716842364"}` |
| `{"m":2600,"v":30,"Cd":0.28,"A":2.3,"Crr":0.01,"rho":1.2,"gr":0,"etad":0.88,"etar":0.6,"Pa":3,"etac":0.9,"D":100,"Dyr":15000,"price":0.15}` | `{"Fr":"254.9729","Fa":"26.83333333","Ft":"281.8062333","ash":"9.521909085","Pw":"2.348385278","Pb":"5.668619634","Ekm":"188.9539878","Egr":"209.9488753","E100":"18.89539878","E100g":"20.99488753","kmkwh":"4.763064334","mikwh":"2.959630964","Tt":"3.333333333","Etb":"18.89539878","Etg":"20.99488753","Eyr":"3149.23313","Cyr":"472.3849695","C100":"3.14923313"}` | `{"Fr":"254.9729","Fa":"26.83333333","Ft":"281.8062333","ash":"9.521909085","Pw":"2.348385278","Pb":"5.668619634","Ekm":"188.9539878","Egr":"209.9488753","E100":"18.89539878","E100g":"20.99488753","kmkwh":"4.763064334","mikwh":"2.959630964","Tt":"3.333333333","Etb":"18.89539878","Etg":"20.99488753","Eyr":"3149.23313","Cyr":"472.3849695","C100":"3.14923313"}` |

## Limitations: what is not checked

- Acceleration, braking and stop-and-go driving, speed changes, drive cycles such as WLTP or the EPA cycles, wind, and a rolling coefficient that changes with speed, tyre pressure or temperature.
- Efficiency maps of the motor and inverter, battery and cabin heating or cooling as a function of temperature, battery state of charge and ageing, and the charger efficiency at different powers.
- Range, battery capacity and charging time, tariffs with time-of-use rates or demand charges, and the test-cycle label figure of the vehicle; the vehicle data sheet and a logged drive are the user's data.

## Open evidence gaps

- None recorded.
