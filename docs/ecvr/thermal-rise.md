# ECVR: Thermal Rise Estimator (Enclosure Temperature Rise, Cooling Airflow and Warm-Up Time)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | thermal-rise |
| Calculator version | 1.0.0 |
| Division | 29 Industrial Electrical |
| Public page | /calculators/thermal-rise/ |
| Risk category | B (Engineering): Industrial load and thermal design. [rule: division 29] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 56c1640141ab3e5d (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Surface: free-standing A = 2HW + 2HD + WD     wall-mounted A = HW + 2HD + WD     G = h × A; Steady state: ΔT = P / G     Ti = Ta + ΔT     Pmax = G × (Tmax − Ta)     Pex = P − Pmax (if positive); Airflow: V̇ = Pex / (ρ × cp,air × (Tmax − Ta))     cp,air = 1005 J/(kg·K); Warm-up: τ = m cp / G     T(t) = Ta + ΔT × (1 − e^(−t/τ))     time to the limit = −τ × ln(1 − (Tmax − Ta) / ΔT) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Rise from dissipated power over effective surface and heat-transfer coefficient. |
| Reference | Surface: free-standing A = 2HW + 2HD + WD wall-mounted A = HW + 2HD + WD G = h × A Steady state: ΔT = P / G Ti = Ta + ΔT Pmax = G × (Tmax − Ta) Pex = P − Pmax (if positive) Airflow: V̇ = Pex / (ρ × cp,air × (Tmax − Ta)) cp,air = 1005 J/(kg·K) Warm-up: τ = m cp / G T(t) = Ta + ΔT × (1 − e^(−t/τ)) time to the limit = −τ × ln(1 − (Tmax − Ta) / ΔT) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook heat transfer (steady-state loss through an exposed surface with one overall coefficient, lumped thermal mass, air heat capacity for the ventilation flow); the formal temperature-rise verification of switchgear and controlgear assemblies (IEC 61439-1 and IEC TR 60890) has its own area and installation factors and is not applied here; the coefficients are typical enclosure figures, not standard values; a scope screen to confirm, not a clause review |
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

- One lumped average internal air temperature: the air at the top is hotter than the average and parts next to a heat source are hotter than the air
- A sealed enclosure losing heat only through its outer surface by convection and radiation, with a single overall heat transfer coefficient h for all faces
- The coefficients for the listed materials are typical figures used for sheet-metal and plastic enclosures in cooling guides, not values set by a standard; use the enclosure maker's figure when you have it
- The exposed area is a plain geometric area of the faces that lose heat; no allowance is made for ribs, doors held open, enclosures side by side or partitions inside
- No heat from the sun or from other equipment nearby, all of the dissipated power is treated as heat, and the ambient does not change
- The warm-up uses one lumped thermal mass at the same temperature as the air, so it is an estimate of the order of the time, not a prediction; the heat in the air itself is ignored
- The ventilation airflow removes only the heat in excess of what the surface can lose, with outside air entering at the ambient temperature and leaving at the limit

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Heat dissipated inside the enclosure (W) | (none) | 300 | > 0, no maximum |
| mt | Mounting (which faces lose heat) | choice | 1 | one of 1, 2, 0 |
| W | Enclosure width | m | 0.8 | > 0, no maximum |
| H | Enclosure height | m | 1.8 | > 0, no maximum |
| D | Enclosure depth | m | 0.4 | > 0, no maximum |
| Ac | Exposed surface area (m², used only if you enter it) | (none) | 2 | > 0, no maximum |
| sf | Surface material | choice | 1 | one of 1, 2, 3, 4, 0 |
| hc | Overall heat transfer coefficient (W/m²K, used only if you enter it) | (none) | 5.5 | > 0, no maximum |
| Ta | Ambient air temperature outside (°C) | (none) | 35 | >= -50, <= 80 |
| Tmax | Highest allowed internal air temperature (°C) | (none) | 45 | >= -50, <= 150 |
| m | Thermal mass: weight of enclosure and equipment (kg, 0 to skip) | (none) | 150 | >= 0, no maximum |
| cp | Average specific heat of that mass (J/kg·K) | (none) | 500 | >= 1, no maximum |
| t | Time since the heat started | h | 2 | >= 0, no maximum |
| rho | Air density for the ventilation airflow (kg/m³) | (none) | 1.2 | >= 0.3, <= 1.5 |

## Output units

- A: Exposed surface area (m²)
- h: Heat transfer coefficient used (W/m²K)
- G: Thermal conductance to outside air (W/K)
- dT: Steady-state temperature rise of the internal air above ambient (K)
- Ti: Steady-state internal air temperature (°C)
- Pmax: Heat the enclosure can lose with the internal air at the limit (W)
- Pex: Heat that must be removed (extra) to stay at the limit (W)
- Q: Ventilation airflow that removes it, with the air leaving at the limit (m³/h)
- tau: Thermal time constant (min)
- Tt: Internal air temperature after the time given (°C)
- tl: Time to reach the limit (min)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 37 of 37 passed (9 reference, 4 unit, 24 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 34 of 34 passed |
| ETAF boundary, invalid and extreme tests | 47 of 47 passed (12 boundary, 12 extreme, 22 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 34)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":417.6,"mt":2,"W":1.3,"H":1.99,"D":0.64,"Ac":6.88,"sf":1,"hc":10,"Ta":20,"Tmax":40,"m":0,"cp":900,"t":5.38,"rho":0.9}` | `{"A":"5.9662","h":"5.5","G":"32.8141","dT":"12.72623659","Ti":"32.72623659","Pmax":"656.282"}` | `{"A":"5.9662","h":"5.5","G":"32.8141","dT":"12.72623659","Ti":"32.72623659","Pmax":"656.282"}` |
| `{"P":1588.6,"mt":1,"W":1.9,"H":2.21,"D":0.59,"Ac":7.18,"sf":4,"hc":4.9,"Ta":30,"Tmax":40,"m":400,"cp":450,"t":1.58,"rho":1.2}` | `{"A":"12.1268","h":"3.5","G":"42.4438","dT":"37.42831697","Ti":"67.42831697","Pmax":"424.438","Pex":"1164.162","Q":"347.5110448","tau":"70.68170145","Tt":"57.63986348","tl":"21.97152072"}` | `{"A":"12.1268","h":"3.5","G":"42.4438","dT":"37.42831697","Ti":"67.42831697","Pmax":"424.438","Pex":"1164.162","Q":"347.5110448","tau":"70.68170145","Tt":"57.63986348","tl":"21.97152072"}` |
| `{"P":240,"mt":0,"W":0.8,"H":1.8,"D":0.4,"Ac":3,"sf":0,"hc":8,"Ta":35,"Tmax":45,"m":150,"cp":500,"t":2,"rho":1.2}` | `{"A":"3","h":"8","G":"24","dT":"10","Ti":"45","Pmax":"240","tau":"52.08333333","Tt":"44.00141391"}` | `{"A":"3","h":"8","G":"24","dT":"10","Ti":"45","Pmax":"240","tau":"52.08333333","Tt":"44.00141391"}` |

## Limitations: what is not checked

- The temperature-rise verification method of a switchgear and controlgear assembly standard (IEC 61439-1, IEC TR 60890): no area factors for installation type, no vertical temperature distribution, no partitions, ventilation openings or enclosures side by side.
- Heat from the sun or nearby equipment, a changing ambient, hot spots next to heat sources, the heat capacity of the air inside, the heat actually dissipated by the equipment (taken as entered), and the pressure drop, filter state or fan curve of a real ventilation system.
- That the enclosure coefficient suits the real surface and installation; the figures for the listed materials are typical values, so use the enclosure maker's data when you have it.

## Open evidence gaps

- None recorded.
