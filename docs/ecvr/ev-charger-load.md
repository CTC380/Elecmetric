# ECVR: EV Charger Load Calculator (Site Demand, Diversity and Supply Limit)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ev-charger-load |
| Calculator version | 1.0.0 |
| Division | 27 EV Charging |
| Public page | /calculators/ev-charger-load/ |
| Risk category | B (Engineering): EV charging energy and supply sizing. [rule: division 27] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | e72a43065075b037 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Group demand = (chargers in use) × (rated power × average power %) / efficiency     chargers in use = round up(number × share in use %); Connected load = Σ number × rated power / efficiency     Diversity factor = demand / connected load; Q = P × tan(arccos pf) for chargers and for the building     S = √((Pc + Pb)² + (Qc + Qb)²)     I = S / (√3 × V) (three-phase) or S / V (single-phase); Design S = S × (1 + spare %)     Transformer = smallest standard size ≥ design S; Power left for chargers: solve √((P + Pb)² + (P tan φc + Qb)²) = limit for P     Share = P / connected load |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Demand = chargers in use × rated power × average power % / efficiency; diversity applies the in-use share. |
| Reference | Group demand = (chargers in use) × (rated power × average power %) / efficiency chargers in use = round up(number × share in use %) Connected load = Σ number × rated power / efficiency Diversity factor = demand / connected load Q = P × tan(arccos pf) for chargers and for the building S = √((Pc + Pb)² + (Qc + Qb)²) I = S / (√3 × V) (three-phase) or S / V (single-phase) Design S = S × (1 + spare %) Transformer = smallest standard size ≥ design S Power left for chargers: solve √((P + Pb)² + (P tan φc + Qb)²) = limit for P Share = P / connected load |
| Method basis | textbook |
| Standard and edition | IEC 60364-7-722, 2018 Ed 2.0 (public scope screened; licensed clause review pending) |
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

- The two groups are all the chargers on the supply, every charger in a group is the same, and the share in use, the average power while charging and the efficiency are your inputs: the calculator applies a diversity you choose and does not take one from a standard or a code table
- Demand is taken at one busiest moment, with the chargers and the building load peaking together (the building maximum demand is added in full, which is conservative if they peak at different times)
- Efficiency is the rated output over the power drawn from the supply at full power; the same figure is used at part load, and a charger standing idle is taken as drawing nothing
- The power factor of each part is constant, and the chargers are balanced across the three phases; no harmonics, unbalance, inrush or voltage drop is included
- The supply limit is compared in kVA with the peak and design demand; the load-management figures are the kW and the share of rating that the limit leaves for the chargers after the building load, not a controller design

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Supply voltage (line-to-line for three-phase) | V | 400 | > 0, no maximum |
| phase | Phase | choice | 3 | one of 3, 1 |
| n1 | Group 1 (AC chargers): number of chargers | (none) | 12 | >= 0, <= 5000 |
| p1 | Group 1: rated power of one charger, kW | (none) | 7.4 | >= 0, no maximum |
| e1 | Group 1: efficiency from the supply to the rated output, % | (none) | 100 | >= 50, <= 100 |
| s1 | Group 1: share of chargers in use at the busiest time, % | (none) | 70 | >= 0, <= 100 |
| t1 | Group 1: average power while charging, % of rating | (none) | 85 | > 0, <= 100 |
| n2 | Group 2 (DC fast chargers): number of chargers | (none) | 4 | >= 0, <= 5000 |
| p2 | Group 2: rated power of one charger, kW | (none) | 60 | >= 0, no maximum |
| e2 | Group 2: efficiency from the supply to the rated output, % | (none) | 95 | >= 50, <= 100 |
| s2 | Group 2: share of chargers in use at the busiest time, % | (none) | 75 | >= 0, <= 100 |
| t2 | Group 2: average power while charging, % of rating | (none) | 70 | > 0, <= 100 |
| pfc | Charger power factor | (none) | 0.98 | >= 0.5, <= 1 |
| Pb | Other (building) load at its maximum demand, kW | (none) | 150 | >= 0, no maximum |
| pfb | Building load power factor | (none) | 0.9 | >= 0.1, <= 1 |
| sp | Spare capacity for growth, % | (none) | 20 | >= 0, <= 200 |
| Sl | Supply limit to check against, kVA (0 to skip) | (none) | 400 | >= 0, no maximum |

## Output units

- u1: Group 1: chargers in use at the peak
- u2: Group 2: chargers in use at the peak
- Pc: Connected load, every charger at full rating (kW at the supply)
- Pd: Charger demand at the peak (kW)
- DF: Diversity factor of the chargers (peak demand ÷ connected load)
- Sd: Charger demand at the peak (kVA)
- Pt: Site demand, chargers and building (kW)
- Qt: Site demand (kvar)
- St: Site demand (kVA)
- pft: Site power factor
- It: Site current at the peak (A)
- Sdes: Design demand with spare capacity (kVA)
- Ides: Design current with spare capacity (A)
- Tx: Next standard transformer at or above the design demand (kVA)
- Ld: Peak demand as a share of that transformer (%)
- room: Room under the supply limit at the peak (kVA, negative = over)
- roomD: Room under the supply limit at the design demand (kVA, negative = over)
- Pav: Power the supply limit leaves for the chargers (kW)
- sh: Share of its rating each charger gets if all are used at once (%, 100 = no cut)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 51 of 51 passed (18 reference, 1 unit, 32 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 42 of 42 passed |
| ETAF boundary, invalid and extreme tests | 84 of 84 passed (35 boundary, 16 extreme, 32 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 42)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":400,"phase":3,"n1":0,"p1":22,"e1":99,"s1":95.1,"t1":86.8,"n2":2,"p2":120,"e2":95.9,"s2":69.8,"t2":44.2,"pfc":0.969,"Pb":408,"pfb":0.76,"sp":10,"Sl":476.3}` | `{"u2":"2","Pc":"250.2606882","Pd":"110.6152242","DF":"0.442","Sd":"114.1539981","Pt":"518.6152242","Qt":"377.1090395","St":"641.2277119","pft":"0.8087847961","It":"925.5324802","Sdes":"705.3504831","Ides":"1018.085728","Tx":"800","Ld":"80.15346398","room":"-164.9277119","roomD":"-229.0504831"}` | `{"u2":"2","Pc":"250.2606882","Pd":"110.6152242","DF":"0.442","Sd":"114.1539981","Pt":"518.6152242","Qt":"377.1090395","St":"641.2277119","pft":"0.8087847961","It":"925.5324802","Sdes":"705.3504831","Ides":"1018.085728","Tx":"800","Ld":"80.15346398","room":"-164.9277119","roomD":"-229.0504831"}` |
| `{"V":240,"phase":1,"n1":60,"p1":11,"e1":100,"s1":83.8,"t1":49.1,"n2":0,"p2":150,"e2":95.1,"s2":50.4,"t2":65.6,"pfc":0.976,"Pb":127.5,"pfb":0.87,"sp":20,"Sl":909.2}` | `{"u1":"51","Pc":"660","Pd":"275.451","DF":"0.41735","Sd":"282.2243852","Pt":"402.951","Qt":"133.7177314","St":"424.5585238","pft":"0.9491059005","It":"1768.993849","Sdes":"509.4702285","Ides":"2122.792619","Tx":"630","Ld":"67.39024187","room":"484.6414762","roomD":"399.7297715","Pav":"749.5860305","sh":"100"}` | `{"u1":"51","Pc":"660","Pd":"275.451","DF":"0.41735","Sd":"282.2243852","Pt":"402.951","Qt":"133.7177314","St":"424.5585238","pft":"0.9491059005","It":"1768.993849","Sdes":"509.4702285","Ides":"2122.792619","Tx":"630","Ld":"67.39024187","room":"484.6414762","roomD":"399.7297715","Pav":"749.5860305","sh":"100"}` |
| `{"V":690,"phase":3,"n1":30,"p1":22,"e1":99,"s1":60,"t1":90,"n2":40,"p2":350,"e2":96,"s2":90,"t2":75,"pfc":0.99,"Pb":800,"pfb":0.9,"sp":20,"Sl":0}` | `{"u1":"18","u2":"36","Pc":"15250","Pd":"10203.75","DF":"0.6690983607","Sd":"10306.81818","Pt":"11003.75","Qt":"1841.413313","St":"11156.76105","pft":"0.9862853524","It":"9335.302889","Sdes":"13388.11326","Ides":"11202.36347"}` | `{"u1":"18","u2":"36","Pc":"15250","Pd":"10203.75","DF":"0.6690983607","Sd":"10306.81818","Pt":"11003.75","Qt":"1841.413313","St":"11156.76105","pft":"0.9862853524","It":"9335.302889","Sdes":"13388.11326","Ides":"11202.36347"}` |

## Limitations: what is not checked

- Any clause of IEC 60364-7-722, IEC 61851-1, IEC 61439-7, NEC Article 625 or a local rule on EV supply demand, diversity or load management: the share in use, the average power and the efficiency are the user's judgement and no code demand or diversity table is applied. No licensed clause text was reviewed.
- A utility connection rule, a maximum-demand tariff, a charge-session or arrival model, a load profile over the day, time-of-use control or an energy cost: demand is taken at one busiest moment and the building maximum demand is added in full.
- Load-management or smart-charging controller design, the per-vehicle taper, vehicles that take less than their share, vehicle-to-grid export, harmonics, phase unbalance, inrush, voltage drop and cable or protection sizing for each charger.

## Open evidence gaps

- None recorded.
