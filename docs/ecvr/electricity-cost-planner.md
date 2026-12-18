# ECVR: Electricity Cost Planner (Appliances to Monthly Bill to Replacement Saving)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | electricity-cost-planner |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/energy-cost-analysis/ |
| Risk category | B (Engineering): Tariff structure changes by regulator order. [rule: override] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Required (rates, slabs or tax rules change by order) |
| Fingerprint | 28e4e0ca7c477866 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Step 1: monthly energy E = Σ n × P × share × hours × days  (Multiple Appliance Electricity Cost); Step 2: bill = slab energy charge + fixed charge, then duty and tax, plus other charges  (Electricity Bill from Meter Readings, units = E); or, for a time-of-use tariff, E split into peak, shoulder and off-peak at the shares entered, plus billed demand × demand rate  (Time-of-Use and Demand-Charge Bill); Step 3: replacement saves dE = n × (Pold × share × hours − Pnew × share × hours) × days; bill after = bill at (E − dE) units; saving = bill − bill after; Payback = investment / bill saving per month     Net = saving × 12 × life − investment |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Chains appliance energy E=ΣnP·share·hours·days through slab billing and savings comparison. |
| Reference | Step 1: monthly energy E = Σ n × P × share × hours × days (Multiple Appliance Electricity Cost) Step 2: bill = slab energy charge + fixed charge, then duty and tax, plus other charges (Electricity Bill from Meter Readings, units = E); or, for a time-of-use tariff, E split into peak, shoulder and off-peak at the shares entered, plus billed demand × demand rate (Time-of-Use and Demand-Charge Bill) Step 3: replacement saves dE = n × (Pold × share × hours − Pnew × share × hours) × days; bill after = bill at (E − dE) units; saving = bill − bill after Payback = investment / bill saving per month Net = saving × 12 × life − investment |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook energy of a list of appliances priced as a slab bill (units from the list, telescopic or non-telescopic slab energy charge, fixed charge, duty and tax as percentages, other charges) and the same bill again after one replacement; it combines the Multiple Appliance Electricity Cost, Electricity Bill from Meter Readings and Equipment Replacement Energy Savings calculators and no standard sets the calculation. A tariff order or utility billing rule is not applied (the slabs, rates and charges are your inputs; sanctioned-load, demand, time-of-use and surcharge items are outside it), and ISO 50002 and IS 14161 energy audit methods are not applied or reviewed here, so this is a scope screen to confirm. |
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

- Each appliance row is n identical units drawing the share of their rating entered, for the hours entered, every day of the billing month
- The units billed are exactly the energy of the list. A real meter also records appliances that are not in the list, so a printed bill is usually higher: enter the meter units in Electricity Bill from Meter Readings to compare
- The bill uses one set of slabs for the month, with a fixed monthly charge, duty and tax as percentages of energy and fixed charge, and other charges added at the end. No sanctioned-load charge, per-unit surcharge, subsidy or rebate. A time-of-use tariff splits the list energy by one set of peak and shoulder shares, or by a share for each appliance if you choose that, so a share is a fixed fraction of the energy of an appliance, not a schedule of hours; the recorded demand is an input from the meter, not worked out from the list. After a replacement the energy saved is taken off in the shares of the replaced appliance (or of the whole list)
- The saving is the difference between two bills, so it uses the slab the replaced energy was billed at. It is therefore not simply the saved kWh times the average rate
- Annual figures are twelve bills like this one, not a seasonal profile; for seasonal or monthly hours use Multiple Appliance Electricity Cost for the yearly energy
- Payback and net saving are simple and not discounted; they ignore tariff change, maintenance and any difference in the service the equipment gives

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| days | Days in the billing month | (none) | 30 | >= 1, <= 31 |
| cur | Currency symbol on the results | choice | 0 | one of 0, 1, 2, 3, 4 |
| P1 | Appliance 1: power of one unit (0 leaves the row out) | W | 1500 | >= 0, no maximum |
| n1 | Appliance 1: number of units | (none) | 1 | >= 1, <= 1000 |
| h1 | Appliance 1: hours of use per day | (none) | 8 | >= 0, <= 24 |
| d1 | Appliance 1: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P2 | Appliance 2: power of one unit (0 leaves the row out) | W | 75 | >= 0, no maximum |
| n2 | Appliance 2: number of units | (none) | 1 | >= 1, <= 1000 |
| h2 | Appliance 2: hours of use per day | (none) | 10 | >= 0, <= 24 |
| d2 | Appliance 2: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P3 | Appliance 3: power of one unit (0 leaves the row out) | W | 100 | >= 0, no maximum |
| n3 | Appliance 3: number of units | (none) | 1 | >= 1, <= 1000 |
| h3 | Appliance 3: hours of use per day | (none) | 6 | >= 0, <= 24 |
| d3 | Appliance 3: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P4 | Appliance 4: power of one unit (0 leaves the row out) | W | 100 | >= 0, no maximum |
| n4 | Appliance 4: number of units | (none) | 1 | >= 1, <= 1000 |
| h4 | Appliance 4: hours of use per day | (none) | 5 | >= 0, <= 24 |
| d4 | Appliance 4: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P5 | Appliance 5: power of one unit (0 leaves the row out) | W | 150 | >= 0, no maximum |
| n5 | Appliance 5: number of units | (none) | 1 | >= 1, <= 1000 |
| h5 | Appliance 5: hours of use per day | (none) | 24 | >= 0, <= 24 |
| d5 | Appliance 5: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P6 | Appliance 6: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n6 | Appliance 6: number of units | (none) | 1 | >= 1, <= 1000 |
| h6 | Appliance 6: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d6 | Appliance 6: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P7 | Appliance 7: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n7 | Appliance 7: number of units | (none) | 1 | >= 1, <= 1000 |
| h7 | Appliance 7: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d7 | Appliance 7: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P8 | Appliance 8: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n8 | Appliance 8: number of units | (none) | 1 | >= 1, <= 1000 |
| h8 | Appliance 8: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d8 | Appliance 8: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P9 | Appliance 9: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n9 | Appliance 9: number of units | (none) | 1 | >= 1, <= 1000 |
| h9 | Appliance 9: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d9 | Appliance 9: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P10 | Appliance 10: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n10 | Appliance 10: number of units | (none) | 1 | >= 1, <= 1000 |
| h10 | Appliance 10: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d10 | Appliance 10: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P11 | Appliance 11: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n11 | Appliance 11: number of units | (none) | 1 | >= 1, <= 1000 |
| h11 | Appliance 11: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d11 | Appliance 11: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| P12 | Appliance 12: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n12 | Appliance 12: number of units | (none) | 1 | >= 1, <= 1000 |
| h12 | Appliance 12: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d12 | Appliance 12: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| tm | Tariff type | choice | 0 | one of 0, 1 |
| meth | Slab billing method | choice | 0 | one of 0, 1 |
| b1 | Slab 1 upper limit (units) | (none) | 100 | > 0, no maximum |
| b2 | Slab 2 upper limit (units) | (none) | 300 | > 0, no maximum |
| b3 | Slab 3 upper limit (units) | (none) | 500 | > 0, no maximum |
| r1 | Slab 1 rate per kWh | (none) | 2.5 | >= 0, no maximum |
| r2 | Slab 2 rate per kWh | (none) | 5 | >= 0, no maximum |
| r3 | Slab 3 rate per kWh | (none) | 6.5 | >= 0, no maximum |
| r4 | Slab 4 rate per kWh | (none) | 7.5 | >= 0, no maximum |
| fm | Fixed monthly charge | (none) | 125 | >= 0, no maximum |
| du | Electricity duty (% of energy and fixed charge) | (none) | 5 | >= 0, <= 100 |
| tx | Tax (% of energy and fixed charge) | (none) | 0 | >= 0, <= 100 |
| ot | Other charges (fixed amount, added at the end) | (none) | 0 | >= 0, no maximum |
| pk | Time-of-use: share of the list energy used at peak (%) | (none) | 25 | >= 0, <= 100 |
| sh | Time-of-use: share used in the shoulder period (%), the rest is off-peak | (none) | 40 | >= 0, <= 100 |
| trp | Time-of-use: peak rate per kWh | (none) | 10 | >= 0, no maximum |
| trs | Time-of-use: shoulder rate per kWh | (none) | 7 | >= 0, no maximum |
| tro | Time-of-use: off-peak rate per kWh | (none) | 5 | >= 0, no maximum |
| Dr | Demand: recorded maximum demand (kW) | (none) | 40 | >= 0, no maximum |
| Dc | Demand: contract demand (kW) | (none) | 50 | >= 0, no maximum |
| mp | Demand: minimum billed demand (% of contract demand) | (none) | 75 | >= 0, <= 100 |
| dd | Demand: charge per kW per month | (none) | 300 | >= 0, no maximum |
| ts | Time-of-use split | choice | 0 | one of 0, 1 |
| pp1 | Time-of-use, appliance 1: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps1 | Time-of-use, appliance 1: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp2 | Time-of-use, appliance 2: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps2 | Time-of-use, appliance 2: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp3 | Time-of-use, appliance 3: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps3 | Time-of-use, appliance 3: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp4 | Time-of-use, appliance 4: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps4 | Time-of-use, appliance 4: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp5 | Time-of-use, appliance 5: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps5 | Time-of-use, appliance 5: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp6 | Time-of-use, appliance 6: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps6 | Time-of-use, appliance 6: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp7 | Time-of-use, appliance 7: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps7 | Time-of-use, appliance 7: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp8 | Time-of-use, appliance 8: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps8 | Time-of-use, appliance 8: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp9 | Time-of-use, appliance 9: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps9 | Time-of-use, appliance 9: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp10 | Time-of-use, appliance 10: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps10 | Time-of-use, appliance 10: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp11 | Time-of-use, appliance 11: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps11 | Time-of-use, appliance 11: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| pp12 | Time-of-use, appliance 12: share of its energy at peak (%) | (none) | 25 | >= 0, <= 100 |
| ps12 | Time-of-use, appliance 12: share in the shoulder period (%) | (none) | 40 | >= 0, <= 100 |
| Dr1 | Demand after the replacement (kW, 0 keeps the recorded demand) | (none) | 0 | >= 0, no maximum |
| k | Appliance to replace (row number, 0 for none) | (none) | 1 | >= 0, <= 12 |
| Pn | Replacement: power of one new unit | W | 1000 | >= 0, no maximum |
| hn | Replacement: hours of use per day | (none) | 8 | >= 0, <= 24 |
| dn | Replacement: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| ci | Replacement: cost of one new unit | (none) | 30000 | >= 0, no maximum |
| co | Replacement: other cost of the change (installation, disposal), total | (none) | 0 | >= 0, no maximum |
| life | Replacement: life of the new equipment (years) | (none) | 10 | >= 0.5, <= 50 |

## Output units

- Em: Energy per month (the list) (kWh)
- Ey: Energy per year (the list) (kWh)
- top: Largest energy user (appliance number)
- topsh: Largest user share of the total (%)
- En: Energy charge
- Fx: Fixed monthly charge
- Du: Electricity duty
- Tx: Tax
- Db: Billed demand (kW, time-of-use tariff)
- Dch: Demand charge (time-of-use tariff)
- Tot: Total bill for the month
- avg: Average cost per kWh (total bill / units)
- Cy: Twelve bills like this one
- dE: Energy saved by the replacement per month (kWh)
- dpct: Energy saved (% of the list)
- Tot1: Total bill for the month after the replacement
- dT: Bill saved per month
- dTy: Bill saved per year (twelve bills)
- inv: Total investment
- pbm: Simple payback (months)
- pby: Simple payback (years)
- net: Net saving over the life (not discounted)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 239 of 239 passed (24 reference, 13 unit, 202 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 41 of 41 passed |
| ETAF boundary, invalid and extreme tests | 542 of 542 passed (238 boundary, 101 extreme, 202 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 41)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"days":30,"meth":0,"b1":100,"b2":300,"b3":500,"r1":2.5,"r2":5,"r3":6.5,"r4":7.5,"fm":125,"du":5,"tx":0,"ot":0,"k":1,"Pn":1000,"hn":8,"dn":100,"ci":30000,"co":0,"life":10,"P1":1500,"n1":1,"h1":8,"d1":100,"P2":75,"n2":1,"h2":10,"d2":100,"P3":100,"n3":1,"h3":6,"d3":100,"P4":100,"n4":1,"h4":5,"d4":100,"P5":150,"n5":1,"h5":24,"d5":100,"P6":0,"n6":1,"h6":4,"d6":100,"P7":0,"n7":1,"h7":4,"d7":100,"P8":0,"n8":1,"h8":4,"d8":100,"P9":0,"n9":1,"h9":4,"d9":100,"P10":0,"n10":1,"h10":4,"d10":100,"P11":0,"n11":1,"h11":4,"d11":100,"P12":0,"n12":1,"h12":4,"d12":100}` | `{"Em":"523.5","Ey":"6369.25","top":"1","topsh":"68.76790831","En":"2726.25","Fx":"125","Du":"142.5625","Tx":"0","Tot":"2993.8125","avg":"5.718839542","Cy":"35925.75","dE":"120","dpct":"22.9226361","Tot1":"2150.1375","dT":"843.675","dTy":"10124.1","inv":"30000","pbm":"35.55871633","pby":"2.963226361","net":"71241"}` | `{"Em":"523.5","Ey":"6369.25","top":"1","topsh":"68.76790831","En":"2726.25","Fx":"125","Du":"142.5625","Tx":"0","Tot":"2993.8125","avg":"5.718839542","Cy":"35925.75","dE":"120","dpct":"22.9226361","Tot1":"2150.1375","dT":"843.675","dTy":"10124.1","inv":"30000","pbm":"35.55871633","pby":"2.963226361","net":"71241"}` |
| `{"days":31,"tm":1,"pk":10,"sh":30,"trp":12,"trs":8,"tro":3,"Dr":25,"Dc":30,"mp":60,"dd":250,"Dr1":0,"fm":90,"du":8,"tx":4,"ot":15,"k":9,"Pn":500,"hn":6,"dn":100,"ci":1500,"co":200,"life":8,"P1":1500,"n1":1,"h1":8,"d1":100,"P2":75,"n2":1,"h2":10,"d2":100,"P3":100,"n3":1,"h3":6,"d3":100,"P4":100,"n4":1,"h4":5,"d4":100,"P5":150,"n5":1,"h5":24,"d5":100,"P6":40,"n6":3,"h6":6,"d6":100,"P7":1200,"n7":1,"h7":2,"d7":50,"P8":300,"n8":2,"h8":4,"d8":100,"P9":60,"n9":5,"h9":8,"d9":80,"P10":800,"n10":1,"h10":1,"d10":100,"P11":25,"n11":4,"h11":12,"d11":100,"P12":2000,"n12":1,"h12":1,"d12":60}` | `{"Em":"833.59","En":"4501.386","Fx":"90","Du":"867.31088","Tx":"433.65544","Db":"25","Dch":"6250","Tot":"12157.35232","avg":"14.58433081","Cy":"145888.2278","dE":"-405.48","Tot1":"14609.69536","dT":"-2452.34304","dTy":"-29428.11648","inv":"7700","pbm":"0","net":"-243124.9318"}` | `{"Em":"833.59","En":"4501.386","Fx":"90","Du":"867.31088","Tx":"433.65544","Db":"25","Dch":"6250","Tot":"12157.35232","avg":"14.58433081","Cy":"145888.2278","dE":"-405.48","Tot1":"14609.69536","dT":"-2452.34304","dTy":"-29428.11648","inv":"7700","pbm":"0","net":"-243124.9318"}` |
| `{"days":30,"tm":1,"pk":25,"sh":40,"trp":11.71,"trs":4.34,"tro":2.1,"Dr":30,"Dc":100,"mp":50,"dd":0,"Dr1":15,"fm":0,"du":5,"tx":0,"ot":100,"k":0,"Pn":30,"hn":0,"dn":100,"ci":0,"co":300,"life":10,"P1":150,"n1":3,"h1":3,"d1":40,"P2":1500,"n2":4,"h2":1,"d2":100,"P3":75,"n3":1,"h3":5,"d3":60,"P4":150,"n4":4,"h4":3,"d4":100,"P5":0,"n5":1,"h5":4,"d5":100,"P6":0,"n6":1,"h6":4,"d6":100,"P7":0,"n7":1,"h7":4,"d7":100,"P8":0,"n8":1,"h8":4,"d8":100,"P9":0,"n9":1,"h9":4,"d9":100,"P10":0,"n10":1,"h10":4,"d10":100,"P11":0,"n11":1,"h11":4,"d11":100,"P12":0,"n12":1,"h12":4,"d12":100,"ts":1,"pp1":0,"ps1":10,"pp2":25,"ps2":50,"pp3":0,"ps3":10,"pp4":0,"ps4":50,"pp5":25,"ps5":40,"pp6":25,"ps6":40,"pp7":25,"ps7":40,"pp8":25,"ps8":40,"pp9":25,"ps9":40,"pp10":25,"ps10":40,"pp11":25,"ps11":40,"pp12":25,"ps12":40}` | `{"Em":"256.95","En":"1239.2658","Fx":"0","Du":"61.96329","Tx":"0","Db":"50","Dch":"0","Tot":"1401.22909","avg":"5.453314225","Cy":"16814.74908","dE":"0","Tot1":"1401.22909","dT":"0","dTy":"0","inv":"0","pbm":"0","net":"0"}` | `{"Em":"256.95","En":"1239.2658","Fx":"0","Du":"61.96329","Tx":"0","Db":"50","Dch":"0","Tot":"1401.22909","avg":"5.453314225","Cy":"16814.74908","dE":"0","Tot1":"1401.22909","dT":"0","dTy":"0","inv":"0","pbm":"0","net":"0"}` |

## Limitations: what is not checked

- The appliance powers, hours and shares of rating, the slab limits, rates and charges, the cost of the new equipment and the service it gives; these are your data and decide the result.
- Sanctioned-load or demand charges, per-unit surcharges, time-of-use rates, subsidies, rebates, minimum charges, power factor penalties and arrears; the planner prices one flat set of slabs. A printed bill is usually higher than the list because the meter also records appliances that are not listed.
- Seasonal or monthly patterns (use Multiple Appliance Electricity Cost for the yearly energy), tariff change over the life, discounting, maintenance and a replacement that gives a different cooling, light or output.

## Open evidence gaps

- None recorded.
