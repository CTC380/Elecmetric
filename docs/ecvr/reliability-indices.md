# ECVR: Reliability Indices Calculator (SAIFI, SAIDI, CAIDI, ASAI and Energy Not Supplied from Interruption Records)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | reliability-indices |
| Calculator version | 1.0.0 |
| Division | 19 Power Systems |
| Public page | /calculators/reliability-indices/ |
| Risk category | B (Engineering): Power-system studies that feed protection and design decisions. [rule: division 19] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 8cabed1a57417f46 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ci = customers interrupted in event i     ri = duration of event i     NT = customers served     T = reporting period\nSAIFI = Σ Ci / NT     SAIDI = Σ (Ci × ri) / NT     CAIDI = SAIDI / SAIFI = Σ (Ci × ri) / Σ Ci\nASAI = (NT × T − Σ Ci × ri) / (NT × T)     ASUI = 1 − ASAI     ENS = Σ Ci × ri × L     AENS = ENS / NT     (L = average load per interrupted customer) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): SAIFI=ΣCi/N, SAIDI=ΣCiDi/N, CAIDI=SAIDI/SAIFI, ASAI=1−SAIDI/hours. |
| Reference | Ci = customers interrupted in event i ri = duration of event i NT = customers served T = reporting period\nSAIFI = Σ Ci / NT SAIDI = Σ (Ci × ri) / NT CAIDI = SAIDI / SAIFI = Σ (Ci × ri) / Σ Ci\nASAI = (NT × T − Σ Ci × ri) / (NT × T) ASUI = 1 − ASAI ENS = Σ Ci × ri × L AENS = ENS / NT (L = average load per interrupted customer) |
| Method basis | textbook |
| Standard and edition | Not applicable: Outage-statistics definitions (SAIFI, SAIDI, CAIDI, ASAI, energy not supplied) as commonly reported for distribution systems, such as those in IEEE Std 1366; the calculator applies the definitions to the events entered, does not apply the standard's 5-minute momentary rule or major event day exclusion, and sets no regulator limits, so this is a scope screen to confirm, not a clause review. |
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

- The indices are customer-weighted: every customer counts equally and SAIFI and SAIDI are averages over all customers served, including those never interrupted
- Each event is one sustained interruption of a given number of customers for a given time; a customer interrupted twice is counted twice in SAIFI, which is the intended meaning
- Every event entered is counted. IEEE Std 1366 leaves interruptions shorter than 5 minutes out of SAIFI and SAIDI (they are momentary) and excludes major event days; this calculator does neither, so enter only the events your reporting rules count
- ASAI and ASUI use the reporting period you enter and treat every customer as supplied for the whole period apart from the events listed
- The energy not supplied uses one average load for every interrupted customer, taken as constant over the outage; it is an estimate, not a metered value
- The definitions are those of the usual distribution reliability indices; the targets are your own figures and no regulator's limits or standard's clauses are applied

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| NT | Total customers served | (none) | 20000 | >= 1, no maximum |
| T | Reporting period | h | 8760 | > 0, no maximum |
| n | Number of interruption events | choice | 5 | one of 1, 2, 3, 4, 5 |
| c1 | Event 1: customers interrupted | (none) | 1200 | >= 0, no maximum |
| d1 | Event 1: duration | min | 90 | >= 0, no maximum |
| c2 | Event 2: customers interrupted | (none) | 450 | >= 0, no maximum |
| d2 | Event 2: duration | min | 240 | >= 0, no maximum |
| c3 | Event 3: customers interrupted | (none) | 3000 | >= 0, no maximum |
| d3 | Event 3: duration | min | 45 | >= 0, no maximum |
| c4 | Event 4: customers interrupted | (none) | 800 | >= 0, no maximum |
| d4 | Event 4: duration | min | 120 | >= 0, no maximum |
| c5 | Event 5: customers interrupted | (none) | 150 | >= 0, no maximum |
| d5 | Event 5: duration | min | 360 | >= 0, no maximum |
| Lc | Average load of an interrupted customer | kW | 1.5 | >= 0, no maximum |
| tF | SAIFI target (interruptions per customer per period, 0 to skip) | (none) | 0.5 | >= 0, no maximum |
| tD | SAIDI target (0 to skip) | min | 30 | >= 0, no maximum |

## Output units

- CI: Customer interruptions (customers interrupted, summed over events)
- CMI: Customer minutes of interruption
- SAIFI: SAIFI (interruptions per customer per period)
- SAIDI: SAIDI (minutes without supply per customer per period) (min)
- CAIDI: CAIDI (average minutes per interruption) (min)
- ASAI: ASAI (fraction of the period supplied)
- ASAIp: ASAI as a percentage
- ASUI: ASUI (fraction of the period not supplied)
- ENS: Energy not supplied (kWh)
- AENS: Average energy not supplied per customer (kWh)
- top: Largest single event: share of SAIDI (%)
- topn: Event that contributes most to SAIDI

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 47 of 47 passed (9 reference, 8 unit, 30 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 35 of 35 passed |
| ETAF boundary, invalid and extreme tests | 60 of 60 passed (14 boundary, 15 extreme, 30 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 35)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"NT":500,"T":168,"n":4,"Lc":0,"tF":0,"tD":90,"c1":155,"d1":480.5,"c2":8,"d2":90.25,"c3":133,"d3":12,"c4":144,"d4":1,"c5":100,"d5":30}` | `{"CI":"440","CMI":"76939.5","SAIFI":"0.88","SAIDI":"153.879","CAIDI":"174.8625","ASAI":"0.9847342262","ASAIp":"98.47342262","ASUI":"0.01526577381","top":"96.80008318","topn":"1"}` | `{"CI":"440","CMI":"76939.5","SAIFI":"0.88","SAIDI":"153.879","CAIDI":"174.8625","ASAI":"0.9847342262","ASAIp":"98.47342262","ASUI":"0.01526577381","top":"96.80008318","topn":"1"}` |
| `{"NT":250000,"T":168,"n":2,"Lc":3.2,"tF":1.2,"tD":90,"c1":25890,"d1":5,"c2":49298,"d2":90.25,"c3":100,"d3":30,"c4":100,"d4":30,"c5":100,"d5":30}` | `{"CI":"75188","CMI":"4578594.5","SAIFI":"0.300752","SAIDI":"18.314378","CAIDI":"60.89528249","ASAI":"0.9981830974","ASAIp":"99.81830974","ASUI":"0.001816902579","ENS":"244191.7067","AENS":"0.9767668267","top":"97.17271315","topn":"2"}` | `{"CI":"75188","CMI":"4578594.5","SAIFI":"0.300752","SAIDI":"18.314378","CAIDI":"60.89528249","ASAI":"0.9981830974","ASAIp":"99.81830974","ASUI":"0.001816902579","ENS":"244191.7067","AENS":"0.9767668267","top":"97.17271315","topn":"2"}` |
| `{"NT":2000,"T":8760,"n":2,"Lc":0.8,"tF":0,"tD":0,"c1":2000,"d1":60,"c2":2000,"d2":60,"c3":100,"d3":30,"c4":100,"d4":30,"c5":100,"d5":30}` | `{"CI":"4000","CMI":"240000","SAIFI":"2","SAIDI":"120","CAIDI":"60","ASAI":"0.9997716895","ASAIp":"99.97716895","ASUI":"0.0002283105023","ENS":"3200","AENS":"1.6","top":"50","topn":"1"}` | `{"CI":"4000","CMI":"240000","SAIFI":"2","SAIDI":"120","CAIDI":"60","ASAI":"0.9997716895","ASAIp":"99.97716895","ASUI":"0.0002283105023","ENS":"3200","AENS":"1.6","top":"50","topn":"1"}` |

## Limitations: what is not checked

- IEEE Std 1366 or any regulator's rules: momentary interruptions (under 5 minutes) and major event days are not excluded, MAIFI and the load-based indices (ASIFI, ASIDI) are not calculated, and no regulatory target or incentive scheme is applied.
- The customer counts and durations: they are your records. Partial restoration in stages, planned versus unplanned outages and the cause of each outage are not separated, and the average load for the energy not supplied is one constant figure.
- Any prediction of future reliability: no failure rates, network model or restoration times are modelled; the indices describe the events entered.

## Open evidence gaps

- None recorded.
