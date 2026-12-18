# ECVR: Signage Load Calculator (Airfield Guidance Signs on a Series Circuit: Sign and Transformer Load, Cable Loss, CCR Size and Spare Capacity)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | signage-load |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/signage-load/ |
| Risk category | B (Engineering): Airport lighting design and energy quantities. [rule: division 35] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | 72a8c35dc4e9e916 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Group load = n × Plamp / ηT     Pin = sum of the group loads     Pcable = I² × R × L     Ptotal = Pin + Pother + Pcable     Vout = Ptotal / I; Transformer loading = Plamp / Trating     Pdesign = Pin × (1 + spare) + Pother + Pcable     CCR ≥ Pdesign / maximum loading; Room = loading × CCR − Ptotal     More signs = ⌊room / (Pin / signs)⌋ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Series circuit load = sign transformer loads + cable I²RL; CCR sized for load plus spare. |
| Reference | Group load = n × Plamp / ηT Pin = sum of the group loads Pcable = I² × R × L Ptotal = Pin + Pother + Pcable Vout = Ptotal / I Transformer loading = Plamp / Trating Pdesign = Pin × (1 + spare) + Pother + Pcable CCR ≥ Pdesign / maximum loading Room = loading × CCR − Ptotal More signs = ⌊room / (Pin / signs)⌋ |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook series-circuit arithmetic (lamp power times the number of signs, divided by an isolating transformer efficiency, plus I squared R cable loss, divided by the circuit current for the CCR voltage, and a search of the standard CCR sizes for the first that holds the design load at the chosen loading); every lamp load, transformer rating, efficiency, spare allowance and loading limit is entered by the user and is not looked up. ICAO Annex 14 Volume I (visual aids, including guidance signs), FAA AC 150/5345-44 (guidance signs), FAA AC 150/5345-10 (constant current regulators) and FAA AC 150/5345-47 (isolation transformers) set the equipment requirements and are not applied; a scope screen to confirm, not a clause review |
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

- Resistive series circuit at the stated current, power factor near unity; every lamp load is the figure at that current
- One transformer efficiency for every sign; each sign has its own isolating transformer and the lamp load is the only load on it
- Cable resistance applies to the whole loop length; the spare capacity grows the sign load only, not the cable loss
- The transformer rating is a nameplate figure compared with the lamp load; no thermal, open-circuit or lamp-failure behaviour is modelled
- Standard CCR sizes (FAA AC 150/5345-10H, clause 1.2.4): 1, 2, 4, 7.5, 10, 15, 20, 25, 30 kW. Confirm against the current edition and the manufacturer range before use
- Sign lamp loads, transformer ratings and efficiency are your data; no sign size, class or standard is looked up

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n1 | Group 1: number of signs | (none) | 10 | >= 0, <= 500 |
| P1 | Group 1: lamp load per sign | W | 100 | >= 0, no maximum |
| T1 | Group 1: isolating transformer rating per sign | W | 150 | >= 0, no maximum |
| n2 | Group 2: number of signs | (none) | 6 | >= 0, <= 500 |
| P2 | Group 2: lamp load per sign | W | 200 | >= 0, no maximum |
| T2 | Group 2: isolating transformer rating per sign | W | 300 | >= 0, no maximum |
| n3 | Group 3: number of signs | (none) | 4 | >= 0, <= 500 |
| P3 | Group 3: lamp load per sign | W | 250 | >= 0, no maximum |
| T3 | Group 3: isolating transformer rating per sign | W | 300 | >= 0, no maximum |
| n4 | Group 4: number of signs | (none) | 2 | >= 0, <= 500 |
| P4 | Group 4: lamp load per sign | W | 60 | >= 0, no maximum |
| T4 | Group 4: isolating transformer rating per sign | W | 100 | >= 0, no maximum |
| et | Isolating transformer efficiency | (none) | 0.85 | > 0.5, <= 1 |
| I | Circuit current | A | 6.6 | > 0, no maximum |
| L | Series cable loop length | m | 3500 | > 0, no maximum |
| R | Series cable resistance | Ω/km | 3.08 | > 0, no maximum |
| Po | Other load on the same circuit | W | 0 | >= 0, no maximum |
| sp | Spare capacity for future signs (% of the sign load) | (none) | 20 | >= 0, <= 200 |
| ld | Maximum CCR loading | (none) | 0.8 | >= 0.3, <= 1 |

## Output units

- ns: Signs on the circuit
- Plamp: Lamp load of all the signs (kW)
- Pin: Load of all the signs at the transformer inputs (kW)
- g1: Group 1 load at the transformer inputs (kW)
- g2: Group 2 load at the transformer inputs (kW)
- g3: Group 3 load at the transformer inputs (kW)
- g4: Group 4 load at the transformer inputs (kW)
- Pc: Cable loss (W)
- Pt: Total circuit load now (kW)
- Vo: CCR output voltage now (V)
- tmax: Highest lamp load as a share of its transformer rating (%)
- tg: Group with the highest transformer loading
- Pd: Design load with the spare capacity (kW)
- ccr: Smallest standard CCR (kW)
- pct: Loading of that CCR now (%)
- pctd: Loading of that CCR at the design load (%)
- room: Room left at the maximum loading (kW)
- extra: More signs of the average size that fit

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 63 of 63 passed (13 reference, 12 unit, 38 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 39 of 39 passed |
| ETAF boundary, invalid and extreme tests | 87 of 87 passed (29 boundary, 19 extreme, 38 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 39)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n1":3,"P1":100,"T1":100,"n2":12,"P2":100,"T2":100,"n3":35,"P3":100,"T3":150,"n4":1,"P4":45,"T4":100,"et":0.85,"I":4.1,"L":6000,"R":1.2,"Po":150,"sp":100,"ld":0.5}` | `{"ns":"51","Plamp":"5.045","Pin":"5.935294118","Pc":"121.032","Pt":"6.206326118","Vo":"1513.738077","Pd":"12.14162024","g1":"0.3529411765","g2":"1.411764706","g3":"4.117647059","g4":"0.05294117647","tmax":"100","tg":"1","ccr":"25","pct":"24.82530447","pctd":"48.56648094","room":"6.293673882","extra":"54"}` | `{"ns":"51","Plamp":"5.045","Pin":"5.935294118","Pc":"121.032","Pt":"6.206326118","Vo":"1513.738077","Pd":"12.14162024","g1":"0.3529411765","g2":"1.411764706","g3":"4.117647059","g4":"0.05294117647","tmax":"100","tg":"1","ccr":"25","pct":"24.82530447","pctd":"48.56648094","room":"6.293673882","extra":"54"}` |
| `{"n1":1,"P1":45,"T1":100,"n2":2,"P2":60,"T2":150,"n3":35,"P3":30,"T3":100,"n4":8,"P4":90,"T4":150,"et":0.9,"I":6.6,"L":1500,"R":3.08,"Po":2500,"sp":10,"ld":0.9}` | `{"ns":"46","Plamp":"1.935","Pin":"2.15","Pc":"201.2472","Pt":"4.8512472","Vo":"735.0374545","Pd":"5.0662472","g1":"0.05","g2":"0.1333333333","g3":"1.166666667","g4":"0.8","tmax":"60","tg":"4","ccr":"7.5","pct":"64.683296","pctd":"67.54996267","room":"1.8987528","extra":"40"}` | `{"ns":"46","Plamp":"1.935","Pin":"2.15","Pc":"201.2472","Pt":"4.8512472","Vo":"735.0374545","Pd":"5.0662472","g1":"0.05","g2":"0.1333333333","g3":"1.166666667","g4":"0.8","tmax":"60","tg":"4","ccr":"7.5","pct":"64.683296","pctd":"67.54996267","room":"1.8987528","extra":"40"}` |
| `{"n1":400,"P1":100,"T1":150,"n2":100,"P2":100,"T2":150,"n3":0,"P3":100,"T3":150,"n4":0,"P4":100,"T4":150,"et":0.85,"I":6.6,"L":4000,"R":3.08,"Po":0,"sp":20,"ld":0.8}` | `{"ns":"500","Plamp":"50","Pin":"58.82352941","Pc":"536.6592","Pt":"59.36018861","Vo":"8993.967971","Pd":"71.12489449","g1":"47.05882353","g2":"11.76470588","tmax":"66.66666667","tg":"1"}` | `{"ns":"500","Plamp":"50","Pin":"58.82352941","Pc":"536.6592","Pt":"59.36018861","Vo":"8993.967971","Pd":"71.12489449","g1":"47.05882353","g2":"11.76470588","tmax":"66.66666667","tg":"1"}` |

## Limitations: what is not checked

- Which sign type, size, class or message is used, how many modules or lamps a sign has, the lamp load at each brightness step and the heater or sign-face lighting: every lamp load, transformer rating and efficiency is the user's figure and none is looked up, and the lamp load must be at the circuit current entered.
- The thermal rating and open-circuit behaviour of the isolating transformers, the effect of a failed lamp or an open secondary on the series circuit, the efficiency change with load, the power factor and harmonics of the CCR, and the CCR output curves: the transformer check compares the lamp load with the rating only.
- The siting, spacing and layout of the signs and of the circuit, the choice of circuit for each sign, cable size, insulation level and voltage drop in a particular cable, and any requirement of ICAO Annex 14, FAA AC 150/5345-44 or AC 150/5345-10: no standard is applied, and the CCR sizes shown are the list the calculator uses and must be confirmed against the current edition and the manufacturer range.

## Open evidence gaps

- None recorded.
