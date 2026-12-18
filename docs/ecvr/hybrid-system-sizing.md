# ECVR: Hybrid System Sizing Calculator (Solar PV, Battery, Inverter and Generator from a Daily Load)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | hybrid-system-sizing |
| Calculator version | 1.0.0 |
| Division | 25 Solar PV |
| Public page | /calculators/hybrid-system-sizing/ |
| Risk category | B (Engineering): Photovoltaic sizing and yield. [rule: division 25] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | c360f4c321129021 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Es = (1 − fg) E     En = fn Es     Edc = (Es − En) / ηi + En / (ηi × rt)     Reserve = max(0, Da Es / ηi − En / ηi)\nEdr = Edc + Reserve / (rt × Dr)     Array = Edr / (sun hours × PR)     Battery usable = max(En / ηi, Da Es / ηi)     Nominal = usable / DoD\nInverter = peak × margin     C = (peak / ηi) / nominal     Generator hours = fg E / (loading × rating)     Fuel = fg E × litres per kWh |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Daily load is split between generator and renewable share; PV, battery and inverter sizes follow from energy ÷ (sun hours × performance ratio), autonomy × load ÷ (DoD × efficiency) and peak load. |
| Reference | Es = (1 − fg) E En = fn Es Edc = (Es − En) / ηi + En / (ηi × rt) Reserve = max(0, Da Es / ηi − En / ηi)\nEdr = Edc + Reserve / (rt × Dr) Array = Edr / (sun hours × PR) Battery usable = max(En / ηi, Da Es / ηi) Nominal = usable / DoD\nInverter = peak × margin C = (peak / ηi) / nominal Generator hours = fg E / (loading × rating) Fuel = fg E × litres per kWh |
| Method basis | textbook |
| Standard and edition | Not applicable: Daily energy-balance sizing from user data (sun hours, performance ratio, efficiencies, depth of discharge, days of autonomy, generator loading and fuel use); no standard sets the method. Standards such as IEC 62548-1 and the battery and generator standards govern the installed system, not this first estimate |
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

- One day of average load, no seasonal change: size for the worst month you will operate in
- The array output is its STC rating × sun hours × performance ratio; the performance ratio already holds temperature and charge-controller losses
- The energy taken after dark passes PV to battery to loads once; one round-trip efficiency covers the battery, one average efficiency covers the inverter
- The autonomy reserve is the battery energy beyond the nightly cycle; refilling it is added to the array in the chosen number of days
- The generator carries its share of the energy at an assumed loading and fuel use, both user data; it does not charge the battery in this model
- The margin of 1.25 and the 0.6 to 0.8 generator loading are common practice, not requirements of a standard
- Not checked: hourly dispatch or yearly simulation, battery cycle life, temperature and ageing derating, charge-controller and DC bus voltage and current, cable and protection sizing, motor starting and surge power, grid-code limits

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E | Daily energy use | kWh | 20 | > 0, no maximum |
| Ppk | Peak load | kW | 5 | > 0, no maximum |
| fn | Share of the solar-served energy used after dark or without sun | (none) | 0.6 | >= 0, <= 1 |
| fg | Share of the daily energy supplied by the generator | (none) | 0.1 | >= 0, <= 0.95 |
| psh | Peak sun hours per day | (none) | 5 | > 0, <= 12 |
| PR | Performance ratio of the array to the DC bus | (none) | 0.75 | > 0, <= 1 |
| etai | Inverter efficiency | (none) | 0.95 | > 0, <= 1 |
| rt | Battery round-trip efficiency | (none) | 0.9 | > 0, <= 1 |
| DoD | Usable depth of discharge | (none) | 0.8 | > 0, <= 1 |
| Da | Days of autonomy | (none) | 1 | >= 0, <= 10 |
| Dr | Days allowed to recharge the autonomy reserve | (none) | 3 | >= 1, <= 30 |
| Vb | Battery bank voltage | V | 48 | > 0, no maximum |
| Pm | Module rated power (STC) | W | 550 | > 0, no maximum |
| ms | Sizing margin on the peak load | (none) | 1.25 | >= 1, <= 3 |
| Cm | Battery maximum discharge rate (C) | (none) | 0.5 | > 0, <= 5 |
| lg | Generator average loading while running (fraction of its rating) | (none) | 0.7 | > 0, <= 1 |
| sfc | Generator fuel use (litres per kWh) | (none) | 0.35 | >= 0, <= 2 |

## Output units

- Es: Energy served by solar and battery per day (kWh)
- En: Part of it passing through the battery (kWh)
- Eg: Energy supplied by the generator per day (kWh)
- Edc: Daily DC energy the array must supply (before the reserve recharge) (kWh)
- Edr: Daily DC energy including the reserve recharge (kWh)
- Ppv: Array rating required (kW)
- nmod: Modules (whole number)
- Parr: Array rating installed (kW)
- Yd: Daily DC energy from the installed array (kWh)
- Bu: Battery usable energy required (kWh)
- Bn: Battery nominal capacity required (kWh)
- Ah: Battery nominal capacity at the bank voltage (Ah)
- cyc: Daily battery cycle depth (% of nominal capacity)
- Cn: Battery discharge rate at the peak load (C)
- drr: Days to recharge the reserve with the installed array
- Pinv: Inverter rating (peak load × margin) (kW)
- Pgen: Generator rating (peak load × margin) (kW)
- hg: Generator running hours per day
- fuel: Generator fuel per day (litres)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 47 of 47 passed (9 reference, 4 unit, 34 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 38 of 38 passed |
| ETAF boundary, invalid and extreme tests | 84 of 84 passed (32 boundary, 17 extreme, 34 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 38)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"E":9.6,"Ppk":0.65,"fn":0.16,"fg":0,"psh":4.28,"PR":0.78,"etai":0.966,"rt":0.83,"DoD":0.51,"Da":1.5,"Dr":3,"Vb":12,"Pm":500,"ms":1.23,"Cm":0.61,"lg":0.79,"sfc":0.36}` | `{"Es":"9.6","En":"1.536","Eg":"0","Edc":"10.26356357","Edr":"15.61166405","Ppv":"4.6763911","nmod":"10","Parr":"5","Yd":"16.692","Bu":"14.9068323","Bn":"29.22908294","Ah":"2435.756911","cyc":"5.44","Cn":"0.02302083333","drr":"2.495832635","Pinv":"0.7995","Pgen":"0","hg":"0","fuel":"0"}` | `{"Es":"9.6","En":"1.536","Eg":"0","Edc":"10.26356357","Edr":"15.61166405","Ppv":"4.6763911","nmod":"10","Parr":"5","Yd":"16.692","Bu":"14.9068323","Bn":"29.22908294","Ah":"2435.756911","cyc":"5.44","Cn":"0.02302083333","drr":"2.495832635","Pinv":"0.7995","Pgen":"0","hg":"0","fuel":"0"}` |
| `{"E":92,"Ppk":6.02,"fn":0.27,"fg":0,"psh":3.79,"PR":0.68,"etai":0.975,"rt":0.85,"DoD":0.57,"Da":1.5,"Dr":6,"Vb":48,"Pm":665,"ms":1.38,"Cm":0.67,"lg":0.59,"sfc":0.211}` | `{"Es":"92","En":"24.84","Eg":"0","Edc":"98.85490196","Edr":"121.6120664","Ppv":"47.18767126","nmod":"71","Parr":"47.215","Yd":"121.682498","Bu":"141.5384615","Bn":"248.3130904","Ah":"5173.189384","cyc":"10.26","Cn":"0.02486521739","drr":"5.981487766","Pinv":"8.3076","Pgen":"0","hg":"0","fuel":"0"}` | `{"Es":"92","En":"24.84","Eg":"0","Edc":"98.85490196","Edr":"121.6120664","Ppv":"47.18767126","nmod":"71","Parr":"47.215","Yd":"121.682498","Bu":"141.5384615","Bn":"248.3130904","Ah":"5173.189384","cyc":"10.26","Cn":"0.02486521739","drr":"5.981487766","Pinv":"8.3076","Pgen":"0","hg":"0","fuel":"0"}` |
| `{"E":100,"Ppk":5,"fn":0.6,"fg":0.95,"psh":5,"PR":0.75,"etai":0.95,"rt":0.9,"DoD":0.8,"Da":1,"Dr":3,"Vb":48,"Pm":550,"ms":1.25,"Cm":0.5,"lg":0.5,"sfc":0.35}` | `{"Es":"5","En":"3","Eg":"95","Edc":"5.614035088","Edr":"6.393762183","Ppv":"1.705003249","nmod":"4","Parr":"2.2","Yd":"8.25","Bu":"5.263157895","Bn":"6.578947368","Ah":"137.0614035","cyc":"48","Cn":"0.8","drr":"0.8874098724","Pinv":"6.25","Pgen":"6.25","hg":"30.4","fuel":"33.25"}` | `{"Es":"5","En":"3","Eg":"95","Edc":"5.614035088","Edr":"6.393762183","Ppv":"1.705003249","nmod":"4","Parr":"2.2","Yd":"8.25","Bu":"5.263157895","Bn":"6.578947368","Ah":"137.0614035","cyc":"48","Cn":"0.8","drr":"0.8874098724","Pinv":"6.25","Pgen":"6.25","hg":"30.4","fuel":"33.25"}` |

## Limitations: what is not checked

- Hourly dispatch or a yearly simulation: the calculator works on one typical day and has no load profile, seasonal irradiance, shading or battery state-of-charge model.
- Battery cycle life, temperature and ageing derating, the charge controller and DC bus voltage and current, cable and protection sizing, and the generator charging the battery.
- Motor starting and surge power, power factor and reactive loads, grid-code limits and export limits; the data sheets and the code are the user's data.

## Open evidence gaps

- None recorded.
