# ECVR: Time-of-Use and Demand-Charge Bill (Peak, Shoulder, Off-Peak and Billed Demand)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | tou-demand-bill |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/tou-demand-bill/ |
| Risk category | B (Engineering): Tariff structure changes by regulator order. [rule: override] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Required (rates, slabs or tax rules change by order) |
| Fingerprint | 1d8ea140cde23886 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Energy charge = kWh peak × rate + kWh shoulder × rate + kWh off-peak × rate     Billed demand = larger of recorded demand and (minimum % × contract demand); Demand charge = billed demand × rate     Subtotal = energy + demand + fixed     Duty and tax = % of subtotal     Total = subtotal + duty + tax + other; Load factor = total kWh / (recorded demand × days × 24) × 100 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Energy per period × rate + demand charge on billed demand. |
| Reference | Energy charge = kWh peak × rate + kWh shoulder × rate + kWh off-peak × rate Billed demand = larger of recorded demand and (minimum % × contract demand) Demand charge = billed demand × rate Subtotal = energy + demand + fixed Duty and tax = % of subtotal Total = subtotal + duty + tax + other Load factor = total kWh / (recorded demand × days × 24) × 100 |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook time-of-use and demand-charge bill (energy = sum of kWh x rate by period, billed demand = larger of recorded and minimum percent of contract demand, demand charge = billed demand x rate, duty and tax as percent of subtotal); no standard sets the calculation and tariff rules come from the utility tariff order. Regulatory tariff orders, IEC 62053 meter classes and utility metering codes are not applied or reviewed here, so this is a scope screen to confirm. |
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

- Three energy periods, each at one flat rate for the whole billing period
- Billed demand is the larger of the recorded demand and a set percentage of the contract demand; the figures come from your tariff order
- Duty and tax are each a percent of the same subtotal (added, not compounded)
- One billing period of the days entered; the demand charge is per kW for that period
- No power factor penalty or rebate, no minimum charge, no subsidy, no arrears, no seasonal or slab rates

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| ep | Peak energy (kWh) | (none) | 3000 | >= 0, no maximum |
| es | Shoulder energy (kWh) | (none) | 5000 | >= 0, no maximum |
| eo | Off-peak energy (kWh) | (none) | 4000 | >= 0, no maximum |
| rp | Peak rate per kWh | (none) | 10 | >= 0, no maximum |
| rs | Shoulder rate per kWh | (none) | 7 | >= 0, no maximum |
| ro | Off-peak rate per kWh | (none) | 5 | >= 0, no maximum |
| Dr | Recorded maximum demand (kW) | (none) | 40 | >= 0, no maximum |
| Dc | Contract demand (kW) | (none) | 50 | >= 0, no maximum |
| mp | Minimum billed demand (% of contract demand) | (none) | 75 | >= 0, <= 100 |
| dd | Demand charge per kW per month | (none) | 300 | >= 0, no maximum |
| dys | Days in the billing period | (none) | 30 | >= 1, <= 31 |
| fm | Fixed monthly charge | (none) | 0 | >= 0, no maximum |
| du | Electricity duty (% of subtotal) | (none) | 5 | >= 0, no maximum |
| tx | Tax (% of subtotal) | (none) | 0 | >= 0, no maximum |
| ot | Other charges, total | (none) | 0 | >= 0, no maximum |
| cur | Currency symbol on the results | choice | 0 | one of 0, 1, 2, 3, 4 |

## Output units

- Et: Total energy (kWh)
- Kp: Peak energy charge
- Ks: Shoulder energy charge
- Ko: Off-peak energy charge
- En: Total energy charge
- Db: Billed demand (kW)
- Dch: Demand charge
- Sb: Subtotal before duty and tax
- Du: Electricity duty
- Tx: Tax
- Tot: Total bill
- avg: Average cost per kWh (total bill / energy)
- pk: Share of energy used at peak (%)
- lf: Load factor on recorded demand (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 40 of 40 passed (10 reference, 0 unit, 30 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 33 of 33 passed |
| ETAF boundary, invalid and extreme tests | 65 of 65 passed (19 boundary, 15 extreme, 30 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 33)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"ep":3000,"es":5000,"eo":4000,"rp":10,"rs":7,"ro":5,"Dr":40,"Dc":50,"mp":75,"dd":300,"dys":30,"fm":0,"du":5,"tx":0,"ot":0}` | `{"Et":"12000","Kp":"30000","Ks":"35000","Ko":"20000","En":"85000","Db":"40","Dch":"12000","Sb":"97000","Du":"4850","Tx":"0","Tot":"101850","avg":"8.4875","pk":"25","lf":"41.66666667"}` | `{"Et":"12000","Kp":"30000","Ks":"35000","Ko":"20000","En":"85000","Db":"40","Dch":"12000","Sb":"97000","Du":"4850","Tx":"0","Tot":"101850","avg":"8.4875","pk":"25","lf":"41.66666667"}` |
| `{"ep":0,"es":37923.5,"eo":500,"rp":6.58,"rs":5.43,"ro":5.08,"Dr":10,"Dc":0,"mp":0,"dd":61,"dys":31,"fm":250,"du":0,"tx":0,"ot":2500}` | `{"Et":"38423.5","Kp":"0","Ks":"205924.605","Ko":"2540","En":"208464.605","Db":"10","Dch":"610","Sb":"209324.605","Du":"0","Tx":"0","Tot":"211824.605","avg":"5.51289198","pk":"0","lf":"516.4448925"}` | `{"Et":"38423.5","Kp":"0","Ks":"205924.605","Ko":"2540","En":"208464.605","Db":"10","Dch":"610","Sb":"209324.605","Du":"0","Tx":"0","Tot":"211824.605","avg":"5.51289198","pk":"0","lf":"516.4448925"}` |
| `{"ep":100,"es":17603.8,"eo":0,"rp":8.37,"rs":8.56,"ro":4.48,"Dr":10,"Dc":250,"mp":50,"dd":405.4,"dys":28,"fm":1200,"du":5,"tx":18,"ot":2500}` | `{"Et":"17703.8","Kp":"837","Ks":"150688.528","Ko":"0","En":"151525.528","Db":"125","Dch":"50675","Sb":"203400.528","Du":"10170.0264","Tx":"36612.09504","Tot":"252682.6494","avg":"14.27279169","pk":"0.5648504841","lf":"263.4494048"}` | `{"Et":"17703.8","Kp":"837","Ks":"150688.528","Ko":"0","En":"151525.528","Db":"125","Dch":"50675","Sb":"203400.528","Du":"10170.0264","Tx":"36612.09504","Tot":"252682.6494","avg":"14.27279169","pk":"0.5648504841","lf":"263.4494048"}` |

## Limitations: what is not checked

- Any real tariff: the example rates are illustrative and the rates, contract demand, minimum percent and billing rules are yours to enter from the tariff order.
- How the utility measures demand (kW or kVA, averaging interval, ratchets over several months), excess-demand penalties, power factor penalties and rebates, minimum charges, seasonal and slab rates, subsidies and arrears.
- Which hours count as peak, shoulder and off-peak, and the energy split between them, which come from your meter or tariff order.

## Open evidence gaps

- None recorded.
