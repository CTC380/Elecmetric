# ECVR: Equipment Replacement Energy Savings (Existing Against New: Energy, Cost, Payback)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | replacement-savings |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/electricity-savings-calculator/ |
| Risk category | A (Standard): Simple before/after cost arithmetic. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 08369acf44653018 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E = n × P × (share / 100) × hours per day × days     Saving = E existing − E new     Cost = E × tariff; Percent saved = saving / E existing × 100     Yearly saving = daily saving × days per year; Investment = n × cost per unit + other cost     Payback = investment / yearly cost saving     Net = yearly saving × life − investment |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Annual energy difference × tariff; payback = cost/saving. |
| Reference | E = n × P × (share / 100) × hours per day × days Saving = E existing − E new Cost = E × tariff Percent saved = saving / E existing × 100 Yearly saving = daily saving × days per year Investment = n × cost per unit + other cost Payback = investment / yearly cost saving Net = yearly saving × life − investment |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook energy saving and simple payback of replacing equipment (energy = quantity x power x share of rating x hours x days, saving = existing less new, payback = investment / yearly cost saving); no standard sets the calculation. Energy audit and efficiency standards such as ISO 50001, ISO 50002 and BEE or IEC efficiency classes are not applied or reviewed here, so this is a scope screen to confirm. |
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

- Both loads are constant while on, at the share of rating entered, for the hours entered, on every day of the period
- The new equipment gives the same useful output as the existing one; this calculator compares electrical energy only and cannot check that
- One flat tariff, no tariff rise, no discounting, no maintenance, lamp-life or residual-value effects; payback is simple payback
- Monthly figures use the days per month entered and yearly figures use the days per year entered, so twelve months match the year only if the two agree (30 and 360)
- Savings in demand or fixed charges, power factor and cooling load are not included

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Number of units replaced | (none) | 1 | >= 1, <= 100000 |
| Pe | Existing unit: power of one unit | W | 100 | > 0, no maximum |
| he | Existing unit: hours of use per day | (none) | 10 | >= 0, <= 24 |
| de | Existing unit: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| Pn | New unit: power of one unit | W | 20 | > 0, no maximum |
| hn | New unit: hours of use per day | (none) | 10 | >= 0, <= 24 |
| dn | New unit: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| dm | Days of use per month | (none) | 30 | >= 1, <= 31 |
| dy | Days of use per year | (none) | 365 | >= 1, <= 366 |
| tar | Tariff per kWh | (none) | 8 | > 0, no maximum |
| ci | Cost of one new unit | (none) | 150 | >= 0, no maximum |
| co | Other cost of the change (installation, disposal), total | (none) | 0 | >= 0, no maximum |
| life | Life of the new equipment (years) | (none) | 10 | >= 0.5, <= 50 |
| cur | Currency symbol on the results | choice | 0 | one of 0, 1, 2, 3, 4 |

## Output units

- Eo: Existing energy per month (kWh)
- En: New energy per month (kWh)
- Co: Existing cost per month
- Cn: New cost per month
- dE: Energy saved per month (kWh)
- dC: Cost saved per month
- pct: Energy saved (%)
- dEy: Energy saved per year (kWh)
- dCy: Cost saved per year
- inv: Total investment
- pbm: Simple payback (months)
- pby: Simple payback (years)
- net: Net saving over the life (not discounted)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 38 of 38 passed (10 reference, 2 unit, 26 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 32 of 32 passed |
| ETAF boundary, invalid and extreme tests | 66 of 66 passed (26 boundary, 13 extreme, 26 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 32)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":1,"Pe":100,"he":10,"de":100,"Pn":20,"hn":10,"dn":100,"dm":30,"dy":360,"tar":8,"ci":150,"co":0,"life":10}` | `{"Eo":"30","En":"6","Co":"240","Cn":"48","dE":"24","dC":"192","pct":"80","dEy":"288","dCy":"2304","inv":"150","pby":"0.06510416667","pbm":"0.78125","net":"22890"}` | `{"Eo":"30","En":"6","Co":"240","Cn":"48","dE":"24","dC":"192","pct":"80","dEy":"288","dCy":"2304","inv":"150","pby":"0.06510416667","pbm":"0.78125","net":"22890"}` |
| `{"n":83,"Pe":1500,"he":23.56,"de":100,"Pn":454.8,"hn":16.26,"dn":100,"dm":31,"dy":365,"tar":6.97,"ci":80,"co":0,"life":1}` | `{"Eo":"90929.82","En":"19027.4585","Co":"633780.8454","Cn":"132621.3858","dE":"71902.3615","dC":"501159.4596","pct":"79.07456706","dEy":"846592.3208","dCy":"5900748.476","inv":"6640","pby":"0.001125280975","pbm":"0.0135033717","net":"5894108.476"}` | `{"Eo":"90929.82","En":"19027.4585","Co":"633780.8454","Cn":"132621.3858","dE":"71902.3615","dC":"501159.4596","pct":"79.07456706","dEy":"846592.3208","dCy":"5900748.476","inv":"6640","pby":"0.001125280975","pbm":"0.0135033717","net":"5894108.476"}` |
| `{"n":47,"Pe":750,"he":22.14,"de":100,"Pn":496.1,"hn":18.49,"dn":80,"dm":31,"dy":300,"tar":3.24,"ci":0,"co":500,"life":10}` | `{"Eo":"24193.485","En":"10691.91942","Co":"78386.8914","Cn":"34641.81892","dE":"13501.56558","dC":"43745.07248","pct":"55.80661728","dEy":"130660.3121","dCy":"423339.4111","inv":"500","pby":"0.001181085405","pbm":"0.01417302486","net":"4232894.111"}` | `{"Eo":"24193.485","En":"10691.91942","Co":"78386.8914","Cn":"34641.81892","dE":"13501.56558","dC":"43745.07248","pct":"55.80661728","dEy":"130660.3121","dCy":"423339.4111","inv":"500","pby":"0.001181085405","pbm":"0.01417302486","net":"4232894.111"}` |

## Limitations: what is not checked

- That the new equipment gives the same light, flow, cooling or other useful output as the existing one; only electrical energy is compared.
- Tariff rise, discounting, maintenance, lamp or equipment life differences, residual value, financing, demand charges and the effect on cooling load; use the Energy Savings Estimator for discounting and several measures together.
- The powers, hours and shares of rating, which are your measurements or estimates and decide the result.

## Open evidence gaps

- None recorded.
