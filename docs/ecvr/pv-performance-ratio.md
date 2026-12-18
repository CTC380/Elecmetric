# ECVR: PV Performance Ratio Calculator (PR, Loss Waterfall and Degradation)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pv-performance-ratio |
| Calculator version | 1.0.0 |
| Division | 25 Solar PV |
| Public page | /calculators/pv-performance-ratio/ |
| Risk category | B (Engineering): Photovoltaic sizing and yield. [rule: division 25] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 6900b02fd3bfa638 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Yf = E / P0     Yr = H / G_STC with G_STC = 1 kW/m²     PR = Yf / Yr = E / (P0 × H); Ideal energy Eid = P0 × H     Temperature-corrected PR = PR / (1 + γ (Tm − 25)); Waterfall (each step is taken on the energy left by the one before): degradation (1 − d)^years, temperature 1 + γ (Tm − 25), soiling, DC wiring and mismatch, availability, other, inverter efficiency; Expected PR = product of the factors     Gap = expected energy − measured energy     Shortfall = target PR × Eid − E |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Final yield Yf=E/P0; reference yield Yr=H/GSTC; PR=Yf/Yr. |
| Reference | Yf = E / P0 Yr = H / G_STC with G_STC = 1 kW/m² PR = Yf / Yr = E / (P0 × H) Ideal energy Eid = P0 × H Temperature-corrected PR = PR / (1 + γ (Tm − 25)) Waterfall (each step is taken on the energy left by the one before): degradation (1 − d)^years, temperature 1 + γ (Tm − 25), soiling, DC wiring and mismatch, availability, other, inverter efficiency Expected PR = product of the factors Gap = expected energy − measured energy Shortfall = target PR × Eid − E |
| Method basis | textbook |
| Standard and edition | IEC 61724-1, 2021 Ed 2.0 (public scope screened; licensed clause review pending) |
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

- The performance ratio is the plain IEC 61724-1 energy ratio PR = (E / P0) / (H / 1 kW/m²) over the period you give: the energy is the AC energy at the metering point, P0 is the nameplate DC power at standard test conditions, and H is the plane-of-array irradiation over the same hours; PR is not an efficiency and has no unit
- The irradiation is measured in the plane of the modules, the energy and irradiation cover exactly the same period, and the sensor is accurate (a pyranometer is usually within 2 to 5 %); a PR of a single day or a week is noisy and one over a whole year is the figure usually used for acceptance
- The temperature step uses one average module temperature and a linear power coefficient from 25 °C; it is not the interval-by-interval temperature-weighted correction of IEC 61724-1, so the corrected PR is an estimate
- The waterfall is a design estimate in which every loss is a percentage you enter, applied one after another to the energy left by the step before; the kWh given to each step depends on that order, although the expected PR does not
- Degradation is compounded each year, (1 − d)^years, from the nameplate power; light-induced degradation in the first year, if the data sheet gives it, is part of the annual figure you enter
- No inverter clipping, tracker, bifacial gain, snow, grid availability data, sensor drift or soiling model is included: a clipped, bifacial or tracked plant should enter those effects in the other losses (a gain can be entered as a negative figure only by reducing the other losses)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E | AC energy delivered at the meter over the period, kWh | (none) | 15000 | > 0, no maximum |
| P0 | Array nameplate DC power, kWp | (none) | 100 | > 0, no maximum |
| H | Plane-of-array irradiation over the same period, kWh/m² | (none) | 190 | > 0, no maximum |
| days | Days in the period | (none) | 30 | > 0, no maximum |
| Tm | Average module temperature while generating, °C | (none) | 42 | >= -40, <= 120 |
| gam | Power temperature coefficient γ, % per °C (negative) | (none) | -0.35 | >= -1.5, no maximum |
| soil | Soiling loss, % | (none) | 3 | >= 0, <= 99 |
| dcl | DC wiring and mismatch loss, % | (none) | 3 | >= 0, <= 99 |
| avail | Availability and curtailment loss, % | (none) | 1 | >= 0, <= 99 |
| oth | Other losses (shading, reflection, low light, AC), % | (none) | 2 | >= 0, <= 99 |
| inv | Inverter efficiency (weighted), % | (none) | 97.5 | >= 50, <= 100 |
| age | Years in service | (none) | 3 | >= 0, <= 50 |
| deg | Annual degradation, % per year | (none) | 0.5 | >= 0, <= 10 |
| tgt | Target performance ratio, % (0 to skip) | (none) | 80 | >= 0, <= 100 |

## Output units

- Yf: Final yield Yf = E / P0 (kWh per kWp over the period)
- Yfd: Final yield per day (kWh per kWp per day)
- Yr: Reference yield Yr = H / 1 kW/m² (peak-sun hours over the period)
- PR: Performance ratio PR = Yf / Yr (%)
- Eid: Ideal energy P0 × Yr (kWh)
- Eloss: Energy lost against the ideal (kWh)
- PRt: Temperature-corrected PR, to 25 °C module temperature (%)
- Ld: Waterfall: degradation loss (kWh)
- Lt: Waterfall: module temperature loss (kWh)
- Ls: Waterfall: soiling loss (kWh)
- Lw: Waterfall: DC wiring and mismatch loss (kWh)
- La: Waterfall: availability and curtailment loss (kWh)
- Lo: Waterfall: other losses (kWh)
- Li: Waterfall: inverter loss (kWh)
- Ex: Expected energy from the waterfall (kWh)
- PRx: Expected PR from the waterfall (%)
- PRn: Expected PR of the same plant when new (%)
- gap: Expected minus measured energy (kWh, positive = measured is short)
- gapp: Measured energy below the expected (%, negative = above)
- Etg: Energy at the target PR (kWh)
- sh: Shortfall against the target (kWh, negative = surplus)
- mg: PR minus target (percentage points)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 36 of 36 passed (8 reference, 0 unit, 28 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 42 of 42 passed |
| ETAF boundary, invalid and extreme tests | 69 of 69 passed (28 boundary, 14 extreme, 26 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 42)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"E":1628391.8,"P0":5878.64,"H":447.24,"days":90,"Tm":38.6,"gam":-0.4,"soil":4.67,"dcl":1.15,"avail":0,"oth":3.44,"inv":97.8,"age":0,"deg":0.6,"tgt":75}` | `{"Yf":"277.0014493","Yfd":"3.077793881","Yr":"447.24","PR":"61.93575023","Eid":"2629162.954","Eloss":"1000771.154","PRt":"65.49888983","Lt":"143026.4647","Ls":"116102.574","Lw":"27255.39002","Lo":"80591.58126","Li":"49768.11276","Ex":"2212418.831","PRx":"84.14917104","PRn":"84.14917104","gap":"584027.0309","gapp":"26.3976704","Etg":"1971872.215","sh":"343480.4152","mg":"-13.06424977"}` | `{"Yf":"277.0014493","Yfd":"3.077793881","Yr":"447.24","PR":"61.93575023","Eid":"2629162.954","Eloss":"1000771.154","PRt":"65.49888983","Lt":"143026.4647","Ls":"116102.574","Lw":"27255.39002","Lo":"80591.58126","Li":"49768.11276","Ex":"2212418.831","PRx":"84.14917104","PRn":"84.14917104","gap":"584027.0309","gapp":"26.3976704","Etg":"1971872.215","sh":"343480.4152","mg":"-13.06424977"}` |
| `{"E":4777846.6,"P0":3463.52,"H":1767.41,"days":365,"Tm":18.3,"gam":-0.35,"soil":2.02,"dcl":3.8,"avail":0.99,"oth":1.55,"inv":96,"age":2,"deg":1,"tgt":85}` | `{"Yf":"1379.477122","Yfd":"3.779389374","Yr":"1767.41","PR":"78.05077042","Eid":"6121459.883","Eloss":"1343613.283","PRt":"76.26241675","Ld":"121817.0517","Lt":"-140691.6244","Ls":"124034.756","Lw":"228619.3886","La":"57298.03508","Lo":"88820.92528","Li":"225662.454","Ex":"5415898.897","PRx":"88.47397517","PRn":"90.27035524","gap":"638052.2969","gapp":"11.7810969","Etg":"5203240.901","sh":"425394.3007","mg":"-6.949229577"}` | `{"Yf":"1379.477122","Yfd":"3.779389374","Yr":"1767.41","PR":"78.05077042","Eid":"6121459.883","Eloss":"1343613.283","PRt":"76.26241675","Ld":"121817.0517","Lt":"-140691.6244","Ls":"124034.756","Lw":"228619.3886","La":"57298.03508","Lo":"88820.92528","Li":"225662.454","Ex":"5415898.897","PRx":"88.47397517","PRn":"90.27035524","gap":"638052.2969","gapp":"11.7810969","Etg":"5203240.901","sh":"425394.3007","mg":"-6.949229577"}` |
| `{"E":3400000,"P0":5000,"H":1100,"days":365,"Tm":38,"gam":-0.28,"soil":2,"dcl":2,"avail":0.5,"oth":2,"inv":98.7,"age":1,"deg":0.4,"tgt":83}` | `{"Yf":"680","Yfd":"1.863013699","Yr":"1100","PR":"61.81818182","Eid":"5500000","Eloss":"2100000","PRt":"64.15336428","Ld":"22000","Lt":"199399.2","Ls":"105572.016","Lw":"103460.5757","La":"25347.84104","Lo":"100884.4073","Li":"64263.36748","Ex":"4879072.592","PRx":"88.71041077","PRn":"89.06667748","gap":"1479072.592","gapp":"30.31462567","Etg":"4565000","sh":"1165000","mg":"-21.18181818"}` | `{"Yf":"680","Yfd":"1.863013699","Yr":"1100","PR":"61.81818182","Eid":"5500000","Eloss":"2100000","PRt":"64.15336428","Ld":"22000","Lt":"199399.2","Ls":"105572.016","Lw":"103460.5757","La":"25347.84104","Lo":"100884.4073","Li":"64263.36748","Ex":"4879072.592","PRx":"88.71041077","PRn":"89.06667748","gap":"1479072.592","gapp":"30.31462567","Etg":"4565000","sh":"1165000","mg":"-21.18181818"}` |

## Limitations: what is not checked

- Any clause of IEC 61724-1, IEC 61724-2 or IEC 62446-3, or a contract acceptance protocol: the PR is the plain energy ratio on the entered figures, and no licensed text was reviewed. The monitoring class, sensor calibration and uncertainty, data filtering, measurement interval and test period are not checked.
- The interval-by-interval temperature-weighted correction of IEC 61724-1 (one average module temperature is used), the temperature of the cell as distinct from the module back, and any irradiance-dependent efficiency.
- Inverter clipping, trackers, bifacial gain, snow, grid availability data, sensor drift, a soiling model and first-year light-induced degradation as a separate step: every loss, the inverter efficiency and the annual degradation are the user's figures, and the order of the waterfall affects the kWh given to each step.

## Open evidence gaps

- None recorded.
