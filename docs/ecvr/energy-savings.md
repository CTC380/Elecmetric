# ECVR: Energy Savings Estimator (Motors, Lighting and Distribution Losses: Savings, Payback and Net Present Value)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | energy-savings |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/energy-savings/ |
| Risk category | A (Standard): Simple before/after energy arithmetic. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | b858dc7b13a4cb6a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Motors: E = n × Pshaft × (1/ηold − 1/ηnew) × hours     Lighting: E = n × (Wold × h − Wnew × h × (1 − controls %))     Distribution: E = (loss before − loss after) × hours; S1 = total E × tariff     simple payback = investment / (S1 + maintenance); PV = S1 × Σ (1 + e)^(t−1) / (1 + d)^t  for t = 1 to life, plus maintenance × Σ 1 / (1 + d)^t     NPV = PV − investment     SIR = PV / investment     CO₂ = E × emission factor |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Savings are differences in input energy for motors, lighting, distribution; payback and NPV are standard discounted cash-flow formulas. |
| Reference | Motors: E = n × Pshaft × (1/ηold − 1/ηnew) × hours Lighting: E = n × (Wold × h − Wnew × h × (1 − controls %)) Distribution: E = (loss before − loss after) × hours S1 = total E × tariff simple payback = investment / (S1 + maintenance) PV = S1 × Σ (1 + e)^(t−1) / (1 + d)^t for t = 1 to life, plus maintenance × Σ 1 / (1 + d)^t NPV = PV − investment SIR = PV / investment CO₂ = E × emission factor |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook energy-saving and investment arithmetic (motor input power at two efficiencies, lamp power difference with a controls cut, a supplied loss reduction, simple payback, discounted present value with a rising tariff, savings to investment ratio, emission factor); no governing standard sets the calculation. Energy audit and management standards (ISO 50001, ISO 50002, IEC 60034-30-1 efficiency classes) are not applied; a scope screen to confirm, not a clause review |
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

- Each measure runs the stated hours at the stated load every year, with the same savings in every year (no ageing, no change of use)
- Savings are taken at the end of each year and the investment is spent at the start (year 0); the energy tariff rises at the stated yearly rate and maintenance saving does not
- Energy tariff only: demand or capacity charges, power factor penalties and taxes are not included, and no residual value, financing, tax, inflation of costs or replacement cost during the life is included
- Motor savings assume the same shaft load and hours before and after, and the efficiencies are those at that load; a change of speed or load (a variable-speed drive) is not modelled
- Lighting savings are the difference in connected power at the stated hours, plus the controls cut on the new fittings; a change in light output or the heat effect on air conditioning is not included
- The distribution saving is a loss reduction in kilowatts that you supply; the calculator does not work out the loss
- The grid emission factor is an average; the saving in carbon is the energy saved times that factor

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| tar | Energy tariff (per kWh) | (none) | 8 | > 0, no maximum |
| esc | Yearly rise in the tariff (%) | (none) | 3 | >= -10, <= 30 |
| dr | Discount rate (%) | (none) | 10 | >= 0, <= 50 |
| life | Analysis life (years) | (none) | 10 | >= 1, <= 40 |
| ef | Grid emission factor (kg CO₂ per kWh) | (none) | 0.7 | >= 0, <= 2 |
| maint | Yearly maintenance saving, all measures (currency) | (none) | 0 | >= 0, no maximum |
| nm | Motors: number of motors replaced (0 to leave out) | (none) | 4 | >= 0, <= 100000 |
| Pm | Motors: shaft output of each at its average load | kW | 15 | > 0, no maximum |
| eo | Motors: efficiency of the existing motor at that load (%) | (none) | 90 | >= 50, <= 99.9 |
| en | Motors: efficiency of the new motor at that load (%) | (none) | 94 | >= 50, <= 99.9 |
| hm | Motors: running hours per year | (none) | 6000 | >= 1, <= 8760 |
| cm | Motors: installed cost of each new motor (currency) | (none) | 90000 | >= 0, no maximum |
| nl | Lighting: number of fittings replaced (0 to leave out) | (none) | 200 | >= 0, <= 1000000 |
| Wo | Lighting: existing fitting power including control gear | W | 120 | > 0, no maximum |
| Wn | Lighting: new fitting power including driver | W | 50 | > 0, no maximum |
| hl | Lighting: burning hours per year (existing) | (none) | 4000 | >= 1, <= 8760 |
| ct | Lighting: hours cut by controls on the new fittings (%) | (none) | 10 | >= 0, <= 95 |
| cl | Lighting: installed cost of each new fitting (currency) | (none) | 2200 | >= 0, no maximum |
| dist | Distribution: include a loss reduction? | choice | 1 | one of 1, 0 |
| Lb | Distribution: losses before | kW | 18 | > 0, no maximum |
| La | Distribution: losses after | kW | 11 | >= 0, no maximum |
| hd | Distribution: hours per year the loss occurs | (none) | 8000 | >= 1, <= 8760 |
| cd | Distribution: total cost of the measure (currency) | (none) | 150000 | >= 0, no maximum |

## Output units

- Em: Motors: energy saved per year (kWh)
- El: Lighting: energy saved per year (kWh)
- Ed: Distribution: energy saved per year (kWh)
- Et: Total energy saved per year (kWh)
- pct: Share of the covered equipment's energy that is saved (%)
- S: Cost saved in the first year (energy and maintenance)
- Inv: Total investment
- pb: Simple payback (years)
- PV: Present value of the savings over the life
- NPV: Net present value (present value less investment)
- sir: Savings to investment ratio
- co2: Carbon dioxide avoided per year (tonnes)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 60 of 60 passed (11 reference, 5 unit, 44 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 34 of 34 passed |
| ETAF boundary, invalid and extreme tests | 107 of 107 passed (41 boundary, 22 extreme, 43 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 34)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"tar":8.4,"esc":8,"dr":5,"life":17,"ef":0.68,"maint":0,"nm":0,"Pm":143.5,"eo":79.8,"en":80.7,"hm":500,"cm":60000,"nl":500,"Wo":169,"Wn":110,"hl":8760,"ct":0,"cl":1500,"dist":1,"Lb":45.3,"La":14.7,"hd":2000,"cd":30000}` | `{"El":"258420","Ed":"61200","Et":"319620","pct":"38.47042681","S":"2684808","Inv":"780000","PV":"54976421.56","NPV":"54196421.56","co2":"217.3416","pb":"0.2905235682","sir":"70.48259174"}` | `{"El":"258420","Ed":"61200","Et":"319620","pct":"38.47042681","S":"2684808","Inv":"780000","PV":"54976421.56","NPV":"54196421.56","co2":"217.3416","pb":"0.2905235682","sir":"70.48259174"}` |
| `{"tar":10.23,"esc":3,"dr":5,"life":17,"ef":0.61,"maint":0,"nm":1,"Pm":19.5,"eo":70.1,"en":72.1,"hm":2000,"cm":20000,"nl":100,"Wo":183,"Wn":80,"hl":1000,"ct":40,"cl":1500,"dist":1,"Lb":47.1,"La":15.2,"hd":8000,"cd":30000}` | `{"Em":"1543.26789","El":"13500","Ed":"255200","Et":"270243.2679","pct":"59.9561568","S":"2764588.631","Inv":"200000","PV":"38547772.42","NPV":"38347772.42","co2":"164.8483934","pb":"0.07234349364","sir":"192.7388621"}` | `{"Em":"1543.26789","El":"13500","Ed":"255200","Et":"270243.2679","pct":"59.9561568","S":"2764588.631","Inv":"200000","PV":"38547772.42","NPV":"38347772.42","co2":"164.8483934","pb":"0.07234349364","sir":"192.7388621"}` |
| `{"tar":8,"esc":0,"dr":30,"life":5,"ef":0.7,"maint":0,"nm":0,"Pm":15,"eo":90,"en":94,"hm":6000,"cm":90000,"nl":100,"Wo":100,"Wn":50,"hl":4000,"ct":0,"cl":6400,"dist":0,"Lb":18,"La":11,"hd":8000,"cd":150000}` | `{"El":"20000","Et":"20000","pct":"50","S":"160000","Inv":"640000","PV":"389691.1604","NPV":"-250308.8396","co2":"14","pb":"4","sir":"0.608892438"}` | `{"El":"20000","Et":"20000","pct":"50","S":"160000","Inv":"640000","PV":"389691.1604","NPV":"-250308.8397","co2":"14","pb":"4","sir":"0.608892438"}` |

## Limitations: what is not checked

- Demand or capacity charges, power factor penalties, taxes, residual value, financing, cost inflation, or replacement cost during the life; and the savings are the same in every year, with no ageing or change of use.
- A variable-speed drive or any change of motor load or hours, motor efficiency classes, the loss power of the distribution measure itself (you supply it), the effect of lighting changes on air conditioning, or a change in light output.
- The measured baseline: the hours, loads and efficiencies are as entered, and the result is only as good as they are; the emission factor is an average, not a marginal figure.

## Open evidence gaps

- None recorded.
