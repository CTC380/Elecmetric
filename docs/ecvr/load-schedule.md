# ECVR: Load Schedule Calculator (Connected Load to Maximum Demand)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | load-schedule |
| Calculator version | 1.0.0 |
| Division | 29 Industrial Electrical |
| Public page | /calculators/load-schedule/ |
| Risk category | B (Engineering): Industrial load and thermal design. [rule: division 29] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | f03eab60c8407ec6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Row: Pc = n × P     Pd = Pc × demand factor     Qd = Pd × tan(acos pf); Totals: P = ΣPd / diversity     Q = ΣQd / diversity     S = √(P² + Q²)     pf = P / S; Design: Sdes = S × (1 + margin)     I = Sdes / (√3 V) (three-phase) or Sdes / V (single-phase) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Connected load × demand factor gives demand; Q=P·tan(acos pf). |
| Reference | Row: Pc = n × P Pd = Pc × demand factor Qd = Pd × tan(acos pf) Totals: P = ΣPd / diversity Q = ΣQd / diversity S = √(P² + Q²) pf = P / S Design: Sdes = S × (1 + margin) I = Sdes / (√3 V) (three-phase) or Sdes / V (single-phase) |
| Method basis | textbook |
| Standard and edition | Not applicable: Demand factors, diversity and spare margins depend on the adopted wiring code, occupancy and utility rules. The calculator sums user-entered load groups with their own demand and power factors (complex power) and does not implement a specific standard method. |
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

- Each row is one group of identical loads at one demand factor and power factor; group similar loads into one row
- Active and reactive demands are added separately, so the overall power factor follows from the mix of rows rather than being averaged
- The diversity factor divides the active and reactive totals alike, so the overall power factor does not change with it
- Demand factors, diversity and the spare margin are entered by the user from the project specification or the standard in use; none are built in
- Loads are balanced across the phases; harmonics, motor starting current and the largest-motor-start allowance are not included
- The kVAR of each row comes from its power factor, assumed lagging

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Supply voltage (line-to-line for three-phase) | V | 415 | > 0, no maximum |
| phase | Phase | choice | 3 | one of 3, 1 |
| dv | Group diversity factor | (none) | 1 | >= 1, <= 5 |
| mg | Spare margin for future growth (%) | (none) | 20 | >= 0, <= 200 |
| P1 | Load 1: rated power of each unit (0 leaves the row out) | kW | 12 | >= 0, no maximum |
| n1 | Load 1: number of units | (none) | 2 | >= 1, <= 1000 |
| d1 | Load 1: demand factor | (none) | 0.9 | >= 0, <= 1 |
| f1 | Load 1: power factor | (none) | 0.9 | >= 0.1, <= 1 |
| P2 | Load 2: rated power of each unit (0 leaves the row out) | kW | 45 | >= 0, no maximum |
| n2 | Load 2: number of units | (none) | 1 | >= 1, <= 1000 |
| d2 | Load 2: demand factor | (none) | 0.75 | >= 0, <= 1 |
| f2 | Load 2: power factor | (none) | 0.85 | >= 0.1, <= 1 |
| P3 | Load 3: rated power of each unit (0 leaves the row out) | kW | 7.5 | >= 0, no maximum |
| n3 | Load 3: number of units | (none) | 4 | >= 1, <= 1000 |
| d3 | Load 3: demand factor | (none) | 0.7 | >= 0, <= 1 |
| f3 | Load 3: power factor | (none) | 0.85 | >= 0.1, <= 1 |
| P4 | Load 4: rated power of each unit (0 leaves the row out) | kW | 20 | >= 0, no maximum |
| n4 | Load 4: number of units | (none) | 1 | >= 1, <= 1000 |
| d4 | Load 4: demand factor | (none) | 0.4 | >= 0, <= 1 |
| f4 | Load 4: power factor | (none) | 0.9 | >= 0.1, <= 1 |
| P5 | Load 5: rated power of each unit (0 leaves the row out) | kW | 11 | >= 0, no maximum |
| n5 | Load 5: number of units | (none) | 2 | >= 1, <= 1000 |
| d5 | Load 5: demand factor | (none) | 0.5 | >= 0, <= 1 |
| f5 | Load 5: power factor | (none) | 0.8 | >= 0.1, <= 1 |
| P6 | Load 6: rated power of each unit (0 leaves the row out) | kW | 15 | >= 0, no maximum |
| n6 | Load 6: number of units | (none) | 1 | >= 1, <= 1000 |
| d6 | Load 6: demand factor | (none) | 0.8 | >= 0, <= 1 |
| f6 | Load 6: power factor | (none) | 0.95 | >= 0.1, <= 1 |
| P7 | Load 7: rated power of each unit (0 leaves the row out) | kW | 9 | >= 0, no maximum |
| n7 | Load 7: number of units | (none) | 1 | >= 1, <= 1000 |
| d7 | Load 7: demand factor | (none) | 0.6 | >= 0, <= 1 |
| f7 | Load 7: power factor | (none) | 1 | >= 0.1, <= 1 |
| P8 | Load 8: rated power of each unit (0 leaves the row out) | kW | 7.4 | >= 0, no maximum |
| n8 | Load 8: number of units | (none) | 2 | >= 1, <= 1000 |
| d8 | Load 8: demand factor | (none) | 0.5 | >= 0, <= 1 |
| f8 | Load 8: power factor | (none) | 0.95 | >= 0.1, <= 1 |

## Output units

- Pc: Connected load (kW)
- Sc: Connected load (kVA)
- D1: Load 1 demand (kW)
- D2: Load 2 demand (kW)
- D3: Load 3 demand (kW)
- D4: Load 4 demand (kW)
- D5: Load 5 demand (kW)
- D6: Load 6 demand (kW)
- D7: Load 7 demand (kW)
- D8: Load 8 demand (kW)
- Pd: Maximum demand (kW)
- Qd: Maximum demand (kVAR)
- Sd: Maximum demand (kVA)
- pf: Overall power factor at maximum demand
- ovf: Overall demand factor (demand ÷ connected load)
- Sdes: Design load including the spare margin (kVA)
- Id: Design current (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 83 of 83 passed (4 reference, 9 unit, 70 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 192 of 192 passed (86 boundary, 35 extreme, 70 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":230,"phase":3,"dv":1.1,"mg":0,"P1":12.89,"n1":8,"d1":0.22,"f1":0.78,"P2":50.8,"n2":14,"d2":0.25,"f2":0.96,"P3":48.28,"n3":6,"d3":0.15,"f3":0.73,"P4":20.57,"n4":20,"d4":0.49,"f4":0.65,"P5":44.22,"n5":16,"d5":0.35,"f5":0.61,"P6":4.77,"n6":13,"d6":0.25,"f6":0.69,"P7":59.53,"n7":2,"d7":0.35,"f7":0.54,"P8":0,"n8":1,"d8":1,"f8":0.9}` | `{"D1":"22.6864","D2":"177.8","D3":"43.452","D4":"201.586","D5":"247.632","D6":"15.5025","D7":"41.671","Pc":"2403.99","Sc":"3373.003355","Pd":"682.1180909","Qd":"681.1919394","Sd":"964.0059897","pf":"0.7075869841","ovf":"0.2837441466","Sdes":"964.0059897","Id":"2419.865729"}` | `{"D1":"22.6864","D2":"177.8","D3":"43.452","D4":"201.586","D5":"247.632","D6":"15.5025","D7":"41.671","Pc":"2403.99","Sc":"3373.003355","Pd":"682.1180909","Qd":"681.1919393","Sd":"964.0059897","pf":"0.7075869841","ovf":"0.2837441466","Sdes":"964.0059897","Id":"2419.865729"}` |
| `{"V":690,"phase":1,"dv":1.5,"mg":0,"P1":61.93,"n1":7,"d1":0.9,"f1":0.79,"P2":17.81,"n2":18,"d2":0.74,"f2":0.86,"P3":55.29,"n3":9,"d3":0.58,"f3":0.6,"P4":5.67,"n4":13,"d4":0.13,"f4":0.58,"P5":83.11,"n5":2,"d5":0.33,"f5":0.8,"P6":21.92,"n6":9,"d6":0.64,"f6":0.89,"P7":26.56,"n7":2,"d7":0.65,"f7":0.48,"P8":39.19,"n8":11,"d8":0.6,"f8":0.58}` | `{"D1":"390.159","D2":"237.2292","D3":"288.6138","D4":"9.5823","D5":"54.8526","D6":"126.2592","D7":"34.528","D8":"258.654","Pc":"2173.12","Sc":"3161.313693","Pd":"933.2520667","Qd":"916.0320116","Sd":"1307.698003","pf":"0.7136602371","ovf":"0.429452615","Sdes":"1307.698003","Id":"1895.214497"}` | `{"D1":"390.159","D2":"237.2292","D3":"288.6138","D4":"9.5823","D5":"54.8526","D6":"126.2592","D7":"34.528","D8":"258.654","Pc":"2173.12","Sc":"3161.313693","Pd":"933.2520667","Qd":"916.0320116","Sd":"1307.698003","pf":"0.7136602371","ovf":"0.429452615","Sdes":"1307.698003","Id":"1895.214497"}` |
| `{"V":415,"phase":3,"dv":1.2,"mg":15,"P1":55,"n1":1,"d1":1,"f1":0.88,"P2":22,"n2":2,"d2":0.8,"f2":0.85,"P3":0,"n3":1,"d3":1,"f3":0.9,"P4":0,"n4":1,"d4":1,"f4":0.9,"P5":0,"n5":1,"d5":1,"f5":0.9,"P6":0,"n6":1,"d6":1,"f6":0.9,"P7":0,"n7":1,"d7":1,"f7":0.9,"P8":0,"n8":1,"d8":1,"f8":0.9}` | `{"D1":"55","D2":"35.2","Pc":"99","Sc":"114.2647059","Pd":"75.16666667","Qd":"42.91737994","Sd":"86.55593151","pf":"0.8684172807","ovf":"0.7592592593","Sdes":"99.53932123","Id":"138.479648"}` | `{"D1":"55","D2":"35.2","Pc":"99","Sc":"114.2647059","Pd":"75.16666667","Qd":"42.91737994","Sd":"86.55593151","pf":"0.8684172807","ovf":"0.7592592593","Sdes":"99.53932123","Id":"138.479648"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
