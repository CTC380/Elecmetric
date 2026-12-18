# ECVR: Electricity Bill from Meter Readings (Slabs, Fixed Charges, Duty and Tax)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | electricity-bill-meter |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/electricity-bill-calculator/ |
| Risk category | B (Engineering): Tariff structure changes by regulator order. [rule: override] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Required (rates, slabs or tax rules change by order) |
| Fingerprint | c40bccc8fb70d947 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Units = (current − previous) × multiplier; Telescopic: Uj = units in block j, Energy = Σ Uj × rj     Non-telescopic: all units × r of the slab the total falls in; Subtotal = Energy + ld × fixed per kW + fixed monthly + units × surcharge; Duty = Subtotal × duty %     Tax = Subtotal × tax %     Total = Subtotal + Duty + Tax + Other |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Units from meter difference × multiplier; telescopic energy is the sum over blocks; fixed, duty and tax as entered. |
| Reference | Units = (current − previous) × multiplier Telescopic: Uj = units in block j, Energy = Σ Uj × rj Non-telescopic: all units × r of the slab the total falls in Subtotal = Energy + ld × fixed per kW + fixed monthly + units × surcharge Duty = Subtotal × duty % Tax = Subtotal × tax % Total = Subtotal + Duty + Tax + Other |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook bill arithmetic (units = reading difference x multiplier, telescopic or non-telescopic slab charges, fixed charges, surcharge, duty and tax as percentages of a subtotal); no standard sets the calculation. The tariff order of the utility or regulator governs the real bill and none is embedded or applied, so this is a scope screen to confirm. |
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

- Units are the meter difference times the multiplier; a slab limit is inclusive (units equal to a limit stay in that slab)
- Slab limits, rates, fixed charges, duty and tax are the values you enter from your tariff order, for one billing period
- Duty and tax are each a percentage of the same subtotal (energy, fixed charges and surcharge); they are added, not compounded, and Other charges are added after them
- No demand charge on recorded maximum demand, power factor penalty, time-of-day rate, subsidy, rebate or arrears
- Slab limits are used as entered: a tariff that sets limits per month, per day or by sanctioned load must be converted to the billing period first

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| prev | Previous meter reading (kWh) | (none) | 1200 | >= 0, no maximum |
| cur | Current meter reading (kWh) | (none) | 1650 | >= 0, no maximum |
| mf | Meter multiplier | (none) | 1 | > 0, no maximum |
| meth | Slab billing method | choice | 0 | one of 0, 1 |
| b1 | Slab 1 upper limit (units) | (none) | 100 | > 0, no maximum |
| b2 | Slab 2 upper limit (units) | (none) | 300 | > 0, no maximum |
| b3 | Slab 3 upper limit (units) | (none) | 500 | > 0, no maximum |
| r1 | Slab 1 rate per kWh | (none) | 2.5 | >= 0, no maximum |
| r2 | Slab 2 rate per kWh | (none) | 5 | >= 0, no maximum |
| r3 | Slab 3 rate per kWh | (none) | 6.5 | >= 0, no maximum |
| r4 | Slab 4 rate per kWh | (none) | 7.5 | >= 0, no maximum |
| ld | Sanctioned load (kW) | (none) | 5 | >= 0, no maximum |
| fkw | Fixed charge per kW of sanctioned load | (none) | 25 | >= 0, no maximum |
| fm | Fixed monthly charge | (none) | 0 | >= 0, no maximum |
| fps | Surcharge per kWh (fuel or power purchase adjustment) | (none) | 0.3 | >= 0, no maximum |
| du | Electricity duty (% of energy, fixed and surcharge) | (none) | 5 | >= 0, <= 100 |
| tx | Tax (% of energy, fixed and surcharge) | (none) | 0 | >= 0, <= 100 |
| ot | Other charges (fixed amount, added at the end) | (none) | 0 | >= 0, no maximum |
| cur2 | Currency symbol on the results | choice | 0 | one of 0, 1, 2, 3, 4 |

## Output units

- u: Units billed (kWh)
- sl: Slab that applies (non-telescopic) or highest slab reached (telescopic)
- U1: Slab 1 units
- U2: Slab 2 units
- U3: Slab 3 units
- U4: Slab 4 units
- K1: Slab 1 charge
- K2: Slab 2 charge
- K3: Slab 3 charge
- K4: Slab 4 charge
- En: Energy charge
- Fx: Fixed charges (load-based plus monthly)
- Sc: Per-unit surcharge
- Sb: Subtotal before duty and tax
- Du: Electricity duty
- Tx: Tax
- Tot: Total bill
- avg: Average cost per kWh (total bill / units)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 44 of 44 passed (10 reference, 0 unit, 34 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 34 of 34 passed |
| ETAF boundary, invalid and extreme tests | 69 of 69 passed (17 boundary, 17 extreme, 34 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 34)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"prev":1200,"cur":1650,"mf":1,"meth":0,"b1":100,"b2":300,"b3":500,"r1":2.5,"r2":5,"r3":6.5,"r4":7.5,"ld":5,"fkw":25,"fm":0,"fps":0.3,"du":5,"tx":0,"ot":0}` | `{"u":"450","sl":"3","En":"2225","Fx":"125","Sc":"135","Sb":"2485","Du":"124.25","Tx":"0","Tot":"2609.25","avg":"5.798333333","U1":"100","K1":"250","U2":"200","K2":"1000","U3":"150","K3":"975","U4":"0","K4":"0"}` | `{"u":"450","sl":"3","En":"2225","Fx":"125","Sc":"135","Sb":"2485","Du":"124.25","Tx":"0","Tot":"2609.25","avg":"5.798333333","U1":"100","K1":"250","U2":"200","K2":"1000","U3":"150","K3":"975","U4":"0","K4":"0"}` |
| `{"prev":21276,"cur":21276,"mf":40,"meth":1,"b1":178,"b2":309,"b3":417,"r1":2.3,"r2":2.91,"r3":4.66,"r4":9.17,"ld":0,"fkw":25,"fm":0,"fps":0,"du":15,"tx":5,"ot":12}` | `{"u":"0","sl":"1","En":"0","Fx":"0","Sc":"0","Sb":"0","Du":"0","Tx":"0","Tot":"12","avg":"0","U1":"0","K1":"0","U2":"0","K2":"0","U3":"0","K3":"0","U4":"0","K4":"0"}` | `{"u":"0","sl":"1","En":"0","Fx":"0","Sc":"0","Sb":"0","Du":"0","Tx":"0","Tot":"12","avg":"0","U1":"0","K1":"0","U2":"0","K2":"0","U3":"0","K3":"0","U4":"0","K4":"0"}` |
| `{"prev":10584,"cur":10629.6,"mf":10,"meth":1,"b1":170,"b2":456,"b3":509,"r1":1.95,"r2":4.63,"r3":6.24,"r4":9.93,"ld":1,"fkw":25,"fm":20,"fps":0.25,"du":0,"tx":0,"ot":150}` | `{"u":"456","sl":"2","En":"2111.28","Fx":"45","Sc":"114","Sb":"2270.28","Du":"0","Tx":"0","Tot":"2420.28","avg":"5.307631579","U1":"0","K1":"0","U2":"456","K2":"2111.28","U3":"0","K3":"0","U4":"0","K4":"0"}` | `{"u":"456","sl":"2","En":"2111.28","Fx":"45","Sc":"114","Sb":"2270.28","Du":"0","Tx":"0","Tot":"2420.28","avg":"5.307631579","U1":"0","K1":"0","U2":"456","K2":"2111.28","U3":"0","K3":"0","U4":"0","K4":"0"}` |

## Limitations: what is not checked

- The tariff values themselves (slabs, rates, charges, duty and tax), which come from your tariff order and change by utility, category and year; none is embedded.
- Demand charges on recorded maximum demand, minimum charges, power factor penalties or incentives, time-of-day rates, subsidies, rebates, arrears and late-payment surcharges.
- Slab limits that differ per month, per day or by load, meter rollover, and estimated or average readings.

## Open evidence gaps

- None recorded.
