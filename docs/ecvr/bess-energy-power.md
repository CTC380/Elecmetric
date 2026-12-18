# ECVR: BESS Energy and Power Calculator (MWh, MW, Round-Trip Efficiency and C-Rate)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | bess-energy-power |
| Calculator version | 1.0.0 |
| Division | 15 Batteries and UPS |
| Public page | /calculators/bess-energy-power/ |
| Risk category | B (Engineering): Battery and UPS sizing and runtime. [rule: division 15] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 99a7d643135ce714 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Eout = P × t     η1 = √ηrt     Edc = Eout / η1     Ein = Eout / ηrt     Loss = Ein − Eout\nNameplate = Edc / (DoD × SOH)     C(discharge) = (P / η1) / Nameplate     C(charge) = (Edc / Tc) / Nameplate\nConverter kVA = P / pf     Per year = Eout × cycles per day × 365     Years to cycle life = Ncyc / (cycles per day × 365) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Round-trip efficiency is split equally between charge and discharge (η1=√ηrt); nameplate energy accounts for depth of discharge and state of health; C-rate is power over energy. |
| Reference | Eout = P × t η1 = √ηrt Edc = Eout / η1 Ein = Eout / ηrt Loss = Ein − Eout\nNameplate = Edc / (DoD × SOH) C(discharge) = (P / η1) / Nameplate C(charge) = (Edc / Tc) / Nameplate\nConverter kVA = P / pf Per year = Eout × cycles per day × 365 Years to cycle life = Ncyc / (cycles per day × 365) |
| Method basis | textbook |
| Standard and edition | Not applicable: Energy and power sizing from user data (duration, round-trip efficiency, depth of discharge, end-of-life capacity, C-rate limit and cycle life); no standard sets the method. Standards such as IEC 62933 (electrical energy storage systems), IEC 62619 and the grid code govern the installed system and its safety, not this first estimate |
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

- One full discharge at constant AC power for the whole duration, then one recharge in the time given
- The AC round-trip efficiency is split equally between charge and discharge (one-way efficiency = √ηrt) and held constant; it is a single average figure, not a curve
- The nameplate energy is sized so that, after the capacity falls to the end-of-life share and only the usable depth is drawn, the battery still delivers the duration
- The C-rate limit applies to both directions and is taken against the nameplate energy
- The auxiliary load (cooling, control) is part of the round-trip figure; there is no separate stand-by loss
- A year is 365 days of the same cycling; the cycle life and the end-of-life share are user data for the depth of discharge used

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Pd | Power to deliver at the connection point (AC) | kW | 1000 | > 0, no maximum |
| Td | Duration at that power | h | 4 | > 0, no maximum |
| rt | AC round-trip efficiency | (none) | 0.88 | > 0, <= 1 |
| DoD | Usable depth of discharge | (none) | 0.9 | > 0, <= 1 |
| SOH | Capacity at end of life (share of nameplate) | (none) | 0.8 | > 0, <= 1 |
| Tc | Time available to recharge | h | 4 | > 0, no maximum |
| Cm | Battery maximum C-rate (1/h) | (none) | 0.5 | > 0, <= 5 |
| pf | Converter power factor at rated output | (none) | 1 | > 0, <= 1 |
| n | Full cycles per day | (none) | 1 | > 0, <= 4 |
| Ncyc | Cycle life at this depth of discharge | (none) | 6000 | > 0, no maximum |

## Output units

- Eout: Energy delivered per discharge (AC) (kWh)
- Edc: Energy drawn from the battery per discharge (DC) (kWh)
- Ein: Energy taken from the grid to recharge (AC) (kWh)
- Eloss: Energy lost per cycle (kWh)
- Enom: Nameplate energy required (holds the duration at end of life) (kWh)
- Ebol: Usable energy when new (kWh)
- Ehr: Nameplate energy to rated power ratio (hours)
- Pdc: Battery DC power at discharge (kW)
- Cd: Discharge C-rate (1/h)
- Pch: Grid power to recharge in the time given (AC) (kW)
- Cc: Charge C-rate (1/h)
- S: Converter rating (power / power factor) (kVA)
- Eyr: Energy delivered per year (MWh)
- Lyr: Energy lost per year (MWh)
- yrs: Years to reach the cycle life

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 33 of 33 passed (10 reference, 3 unit, 20 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 38 of 38 passed |
| ETAF boundary, invalid and extreme tests | 43 of 43 passed (12 boundary, 10 extreme, 20 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 38)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Pd":57988,"Td":6.5,"rt":0.82,"DoD":0.67,"SOH":0.72,"Tc":2.5,"Cm":0.78,"pf":0.97,"n":2,"Ncyc":11500}` | `{"Eout":"376922","Edc":"416240.7167","Ein":"459660.9756","Eloss":"82738.97561","Enom":"862853.8904","Ebol":"578112.1065","Ehr":"14.87986981","Pdc":"64037.03334","Cd":"0.07421538462","Pch":"183864.3902","Cc":"0.19296","S":"59781.4433","Eyr":"275153.06","Lyr":"60399.4522","yrs":"15.75342466"}` | `{"Eout":"376922","Edc":"416240.7167","Ein":"459660.9756","Eloss":"82738.97561","Enom":"862853.8904","Ebol":"578112.1065","Ehr":"14.87986981","Pdc":"64037.03334","Cd":"0.07421538462","Pch":"183864.3902","Cc":"0.19296","S":"59781.4433","Eyr":"275153.06","Lyr":"60399.4522","yrs":"15.75342466"}` |
| `{"Pd":9054,"Td":6.5,"rt":0.752,"DoD":0.83,"SOH":0.71,"Tc":1.75,"Cm":0.61,"pf":0.83,"n":0.5,"Ncyc":11250}` | `{"Eout":"58851","Edc":"67864.85515","Ein":"78259.30851","Eloss":"19408.30851","Enom":"115161.8109","Ebol":"95584.30303","Ehr":"12.71944012","Pdc":"10440.74695","Cd":"0.09066153846","Pch":"44719.60486","Cc":"0.3367428571","S":"10908.43373","Eyr":"10740.3075","Lyr":"3542.016303","yrs":"61.64383562"}` | `{"Eout":"58851","Edc":"67864.85515","Ein":"78259.30851","Eloss":"19408.30851","Enom":"115161.8109","Ebol":"95584.30303","Ehr":"12.71944012","Pdc":"10440.74695","Cd":"0.09066153846","Pch":"44719.60486","Cc":"0.3367428571","S":"10908.43373","Eyr":"10740.3075","Lyr":"3542.016303","yrs":"61.64383562"}` |
| `{"Pd":100,"Td":0.5,"rt":0.8,"DoD":0.5,"SOH":0.6,"Tc":0.5,"Cm":1,"pf":0.8,"n":4,"Ncyc":1500}` | `{"Eout":"50","Edc":"55.90169944","Ein":"62.5","Eloss":"12.5","Enom":"186.3389981","Ebol":"93.16949906","Ehr":"1.863389981","Pdc":"111.8033989","Cd":"0.6","Pch":"125","Cc":"0.6","S":"125","Eyr":"73","Lyr":"18.25","yrs":"1.02739726"}` | `{"Eout":"50","Edc":"55.90169944","Ein":"62.5","Eloss":"12.5","Enom":"186.3389981","Ebol":"93.16949906","Ehr":"1.863389981","Pdc":"111.8033989","Cd":"0.6","Pch":"125","Cc":"0.6","S":"125","Eyr":"73","Lyr":"18.25","yrs":"1.02739726"}` |

## Limitations: what is not checked

- Temperature, the change of efficiency with power and state of charge, degradation year by year, stand-by and auxiliary losses as a separate item, and the converter and transformer losses beyond the single round-trip figure.
- Ramp rate, frequency response or other grid services, the dispatch against a price or load profile, revenue, cost and the grid-code or interconnection limits.
- Battery chemistry limits, cell balancing, thermal runaway protection, fire and safety standards, cable and protection sizing; the data sheet, the warranty and the project study are the user's data.

## Open evidence gaps

- None recorded.
