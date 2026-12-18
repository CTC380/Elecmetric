# ECVR: Load Energy and Cost (Voltage, Current and Power Factor to kWh and Cost)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | load-energy-cost |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/industrial-energy-cost/ |
| Risk category | A (Standard): Simple energy x tariff arithmetic. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | a1662f908e17d21f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | P = n × √3 × V × I × (load / 100) × pf     (three-phase L-N: 3 × V; single-phase: V; DC: pf = 1)     E = P × hours × days     Cost = E × tariff |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): P=n√3VI·load%·pf; energy=P·hours; cost=energy·tariff. |
| Reference | P = n × √3 × V × I × (load / 100) × pf (three-phase L-N: 3 × V; single-phase: V; DC: pf = 1) E = P × hours × days Cost = E × tariff |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook real power and energy of an AC or DC load (P = sqrt3 x V x I x pf for balanced three-phase, E = P x hours x days, cost = E x tariff); no standard sets the calculation. IEC 61557-12 and IEC 62053 energy-meter classes, utility metering codes and tariff orders are not applied or reviewed here, so this is a scope screen to confirm. |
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

- Balanced load, sinusoidal waveforms, the same current in every phase
- V is line-to-line RMS for three-phase unless line-to-neutral is chosen
- The power factor entered applies at the current entered; real motors lose power factor at part load, so use measured values for a part-loaded motor
- The load runs at the same power for every hour entered on every day of the period
- One flat tariff; no demand charge, fixed charge, duty, tax or time-of-use rate

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| phase | Current type | choice | 3 | one of 3, 1, 0 |
| vt | Voltage type (three-phase only) | choice | 0 | one of 0, 1 |
| V | Voltage | V | 415 | > 0, no maximum |
| I | Running current of one load | A | 10 | > 0, no maximum |
| pf | Power factor | (none) | 0.8 | > 0, <= 1 |
| n | Number of identical loads | (none) | 1 | >= 1, <= 100000 |
| lf | Average load while running (% of the current entered) | (none) | 100 | >= 0, <= 100 |
| h | Hours of operation per day | (none) | 8 | >= 0, <= 24 |
| dm | Days of operation per month | (none) | 30 | >= 1, <= 31 |
| dy | Days of operation per year | (none) | 365 | >= 1, <= 366 |
| tar | Tariff per kWh | (none) | 8 | > 0, no maximum |
| cur | Currency symbol on the results | choice | 0 | one of 0, 1, 2, 3, 4 |

## Output units

- P: Real power of all loads while running (kW)
- S: Apparent power of all loads while running (kVA)
- Ed: Energy per day (kWh)
- Em: Energy per month (kWh)
- Ey: Energy per year (kWh)
- Ch: Cost per hour of running
- Cd: Cost per day
- Cm: Cost per month
- Cy: Cost per year

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 30 of 30 passed (10 reference, 2 unit, 18 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 33 of 33 passed |
| ETAF boundary, invalid and extreme tests | 45 of 45 passed (17 boundary, 9 extreme, 18 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 33)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"phase":3,"vt":0,"V":415,"I":10,"pf":0.8,"n":1,"lf":100,"h":8,"dm":30,"dy":365,"tar":8}` | `{"P":"5.750408681","S":"7.188010851","Ed":"46.00326945","Em":"1380.098083","Ey":"16791.19335","Ch":"46.00326945","Cd":"368.0261556","Cm":"11040.78467","Cy":"134329.5468"}` | `{"P":"5.750408681","S":"7.188010851","Ed":"46.00326945","Em":"1380.098083","Ey":"16791.19335","Ch":"46.00326945","Cd":"368.0261556","Cm":"11040.78467","Cy":"134329.5468"}` |
| `{"phase":0,"vt":0,"V":110,"I":0.95,"pf":0.8,"n":24,"lf":100,"h":21.42,"dm":30,"dy":365,"tar":11.3}` | `{"P":"2.508","S":"2.508","Ed":"53.72136","Em":"1611.6408","Ey":"19608.2964","Ch":"28.3404","Cd":"607.051368","Cm":"18211.54104","Cy":"221573.7493"}` | `{"P":"2.508","S":"2.508","Ed":"53.72136","Em":"1611.6408","Ey":"19608.2964","Ch":"28.3404","Cd":"607.051368","Cm":"18211.54104","Cy":"221573.7493"}` |
| `{"phase":3,"vt":1,"V":690,"I":479.98,"pf":0.95,"n":30,"lf":100,"h":4.52,"dm":31,"dy":300,"tar":13.83}` | `{"P":"28316.4201","S":"29806.758","Ed":"127990.2189","Em":"3967696.784","Ey":"38397065.66","Ch":"391616.09","Cd":"1770104.727","Cm":"54873246.53","Cy":"531031418"}` | `{"P":"28316.4201","S":"29806.758","Ed":"127990.2189","Em":"3967696.784","Ey":"38397065.66","Ch":"391616.09","Cd":"1770104.727","Cm":"54873246.53","Cy":"531031418"}` |

## Limitations: what is not checked

- That the load is balanced, sinusoidal and steady, or that the power factor entered holds at the current entered; a part-loaded motor has a lower power factor than at full load.
- Demand, fixed, duty, tax and time-of-use charges, and a slab tariff; use Electricity Bill from Meter Readings for those.
- The voltage, current, power factor, hours and days, which are your measurements or estimates and decide the result; connected load, rated input power, average power and maximum demand are not interchangeable.

## Open evidence gaps

- None recorded.
