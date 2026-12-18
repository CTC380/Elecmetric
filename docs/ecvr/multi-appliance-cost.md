# ECVR: Multiple Appliance Electricity Cost (Household or Building Load List)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | multi-appliance-cost |
| Calculator version | 1.3.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/multiple-appliance-cost/ |
| Risk category | A (Standard): Simple energy x tariff arithmetic. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | d331b93c8320a935 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Row: E per day = n × P × (share / 100) × hours     Total Ed = ΣE per day; Month: Em = Ed × days     Year: Ey = Σ (row E per day × 365 × months of use / 12 + row E per day at the other-month hours × 365 × (12 − months of use) / 12); with a monthly pattern: Ey = Σ rows n × P × share × Σ over months (hours in month × days in month)     Cost = energy (kWh) × tariff     Share = row energy / total × 100 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Per-row E=nP·share·hours; totals × tariff. |
| Reference | Row: E per day = n × P × (share / 100) × hours Total Ed = ΣE per day Month: Em = Ed × days Year: Ey = Σ (row E per day × 365 × months of use / 12 + row E per day at the other-month hours × 365 × (12 − months of use) / 12); with a monthly pattern: Ey = Σ rows n × P × share × Σ over months (hours in month × days in month) Cost = energy (kWh) × tariff Share = row energy / total × 100 |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook energy and cost of a list of appliances (energy = quantity x power x share of rating x hours, summed over the rows, month = daily x days, year = daily x 365, cost = kWh x one flat tariff); no standard sets the calculation. Tariff orders and the utility's billing rules are not applied (slabs, fixed charges, duty, tax and time-of-use are outside it), and ISO 50002 and IS 14161 energy audit methods are not applied or reviewed here, so this is a scope screen to confirm. |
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

- Each row is one kind of appliance: n identical units, each drawing the stated power, for the stated hours a day, every day of the period
- The share of rating is the average fraction of the entered power actually drawn while the appliance is on. Rated power, connected load, average power and maximum demand are different quantities and are not interchangeable
- One flat tariff per kWh: no slabs, fixed charge, demand charge, time-of-use rate, duty or tax
- The monthly figure uses the days entered (30 by default) for a month in which every appliance is in use. The yearly figure uses 365 days and, for each appliance, only the months of use per year you enter (12 by default), so twelve monthly figures do not add up to the year unless the days entered are 30.42 and every appliance runs all year
- Seasonal use has two levels per appliance: the hours a day in its months of use, and (optionally) a lower number of hours a day in the remaining months. Whole months only. Alternatively set the hours pattern of a row to enter hours per day for each of the twelve months; the yearly energy is then the sum of each month’s hours × the days of that calendar month (365 days in all), and the months of use and other-month fields of that row are ignored. The daily and monthly results still use the hours-per-day field

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| days | Days of use per month | (none) | 30 | >= 1, <= 31 |
| tar | Tariff per kWh | (none) | 8 | >= 0, no maximum |
| cur | Currency symbol on the results | choice | 0 | one of 0, 1, 2, 3, 4 |
| P1 | Appliance 1: power of one unit (0 leaves the row out) | W | 1500 | >= 0, no maximum |
| n1 | Appliance 1: number of units | (none) | 1 | >= 1, <= 1000 |
| h1 | Appliance 1: hours of use per day | (none) | 8 | >= 0, <= 24 |
| d1 | Appliance 1: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m1 | Appliance 1: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o1 | Appliance 1: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u1 | Appliance 1: hours pattern | choice | 0 | one of 0, 1 |
| g1m1 | Appliance 1: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g1m2 | Appliance 1: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g1m3 | Appliance 1: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g1m4 | Appliance 1: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g1m5 | Appliance 1: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g1m6 | Appliance 1: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g1m7 | Appliance 1: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g1m8 | Appliance 1: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g1m9 | Appliance 1: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g1m10 | Appliance 1: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g1m11 | Appliance 1: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g1m12 | Appliance 1: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P2 | Appliance 2: power of one unit (0 leaves the row out) | W | 75 | >= 0, no maximum |
| n2 | Appliance 2: number of units | (none) | 1 | >= 1, <= 1000 |
| h2 | Appliance 2: hours of use per day | (none) | 10 | >= 0, <= 24 |
| d2 | Appliance 2: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m2 | Appliance 2: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o2 | Appliance 2: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u2 | Appliance 2: hours pattern | choice | 0 | one of 0, 1 |
| g2m1 | Appliance 2: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g2m2 | Appliance 2: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g2m3 | Appliance 2: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g2m4 | Appliance 2: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g2m5 | Appliance 2: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g2m6 | Appliance 2: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g2m7 | Appliance 2: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g2m8 | Appliance 2: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g2m9 | Appliance 2: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g2m10 | Appliance 2: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g2m11 | Appliance 2: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g2m12 | Appliance 2: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P3 | Appliance 3: power of one unit (0 leaves the row out) | W | 100 | >= 0, no maximum |
| n3 | Appliance 3: number of units | (none) | 1 | >= 1, <= 1000 |
| h3 | Appliance 3: hours of use per day | (none) | 6 | >= 0, <= 24 |
| d3 | Appliance 3: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m3 | Appliance 3: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o3 | Appliance 3: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u3 | Appliance 3: hours pattern | choice | 0 | one of 0, 1 |
| g3m1 | Appliance 3: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g3m2 | Appliance 3: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g3m3 | Appliance 3: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g3m4 | Appliance 3: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g3m5 | Appliance 3: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g3m6 | Appliance 3: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g3m7 | Appliance 3: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g3m8 | Appliance 3: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g3m9 | Appliance 3: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g3m10 | Appliance 3: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g3m11 | Appliance 3: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g3m12 | Appliance 3: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P4 | Appliance 4: power of one unit (0 leaves the row out) | W | 100 | >= 0, no maximum |
| n4 | Appliance 4: number of units | (none) | 1 | >= 1, <= 1000 |
| h4 | Appliance 4: hours of use per day | (none) | 5 | >= 0, <= 24 |
| d4 | Appliance 4: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m4 | Appliance 4: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o4 | Appliance 4: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u4 | Appliance 4: hours pattern | choice | 0 | one of 0, 1 |
| g4m1 | Appliance 4: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g4m2 | Appliance 4: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g4m3 | Appliance 4: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g4m4 | Appliance 4: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g4m5 | Appliance 4: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g4m6 | Appliance 4: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g4m7 | Appliance 4: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g4m8 | Appliance 4: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g4m9 | Appliance 4: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g4m10 | Appliance 4: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g4m11 | Appliance 4: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g4m12 | Appliance 4: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P5 | Appliance 5: power of one unit (0 leaves the row out) | W | 150 | >= 0, no maximum |
| n5 | Appliance 5: number of units | (none) | 1 | >= 1, <= 1000 |
| h5 | Appliance 5: hours of use per day | (none) | 24 | >= 0, <= 24 |
| d5 | Appliance 5: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m5 | Appliance 5: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o5 | Appliance 5: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u5 | Appliance 5: hours pattern | choice | 0 | one of 0, 1 |
| g5m1 | Appliance 5: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g5m2 | Appliance 5: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g5m3 | Appliance 5: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g5m4 | Appliance 5: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g5m5 | Appliance 5: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g5m6 | Appliance 5: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g5m7 | Appliance 5: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g5m8 | Appliance 5: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g5m9 | Appliance 5: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g5m10 | Appliance 5: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g5m11 | Appliance 5: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g5m12 | Appliance 5: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P6 | Appliance 6: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n6 | Appliance 6: number of units | (none) | 1 | >= 1, <= 1000 |
| h6 | Appliance 6: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d6 | Appliance 6: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m6 | Appliance 6: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o6 | Appliance 6: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u6 | Appliance 6: hours pattern | choice | 0 | one of 0, 1 |
| g6m1 | Appliance 6: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g6m2 | Appliance 6: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g6m3 | Appliance 6: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g6m4 | Appliance 6: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g6m5 | Appliance 6: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g6m6 | Appliance 6: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g6m7 | Appliance 6: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g6m8 | Appliance 6: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g6m9 | Appliance 6: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g6m10 | Appliance 6: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g6m11 | Appliance 6: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g6m12 | Appliance 6: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P7 | Appliance 7: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n7 | Appliance 7: number of units | (none) | 1 | >= 1, <= 1000 |
| h7 | Appliance 7: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d7 | Appliance 7: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m7 | Appliance 7: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o7 | Appliance 7: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u7 | Appliance 7: hours pattern | choice | 0 | one of 0, 1 |
| g7m1 | Appliance 7: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g7m2 | Appliance 7: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g7m3 | Appliance 7: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g7m4 | Appliance 7: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g7m5 | Appliance 7: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g7m6 | Appliance 7: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g7m7 | Appliance 7: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g7m8 | Appliance 7: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g7m9 | Appliance 7: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g7m10 | Appliance 7: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g7m11 | Appliance 7: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g7m12 | Appliance 7: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P8 | Appliance 8: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n8 | Appliance 8: number of units | (none) | 1 | >= 1, <= 1000 |
| h8 | Appliance 8: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d8 | Appliance 8: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m8 | Appliance 8: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o8 | Appliance 8: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u8 | Appliance 8: hours pattern | choice | 0 | one of 0, 1 |
| g8m1 | Appliance 8: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g8m2 | Appliance 8: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g8m3 | Appliance 8: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g8m4 | Appliance 8: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g8m5 | Appliance 8: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g8m6 | Appliance 8: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g8m7 | Appliance 8: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g8m8 | Appliance 8: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g8m9 | Appliance 8: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g8m10 | Appliance 8: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g8m11 | Appliance 8: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g8m12 | Appliance 8: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P9 | Appliance 9: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n9 | Appliance 9: number of units | (none) | 1 | >= 1, <= 1000 |
| h9 | Appliance 9: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d9 | Appliance 9: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m9 | Appliance 9: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o9 | Appliance 9: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u9 | Appliance 9: hours pattern | choice | 0 | one of 0, 1 |
| g9m1 | Appliance 9: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g9m2 | Appliance 9: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g9m3 | Appliance 9: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g9m4 | Appliance 9: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g9m5 | Appliance 9: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g9m6 | Appliance 9: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g9m7 | Appliance 9: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g9m8 | Appliance 9: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g9m9 | Appliance 9: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g9m10 | Appliance 9: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g9m11 | Appliance 9: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g9m12 | Appliance 9: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P10 | Appliance 10: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n10 | Appliance 10: number of units | (none) | 1 | >= 1, <= 1000 |
| h10 | Appliance 10: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d10 | Appliance 10: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m10 | Appliance 10: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o10 | Appliance 10: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u10 | Appliance 10: hours pattern | choice | 0 | one of 0, 1 |
| g10m1 | Appliance 10: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g10m2 | Appliance 10: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g10m3 | Appliance 10: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g10m4 | Appliance 10: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g10m5 | Appliance 10: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g10m6 | Appliance 10: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g10m7 | Appliance 10: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g10m8 | Appliance 10: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g10m9 | Appliance 10: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g10m10 | Appliance 10: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g10m11 | Appliance 10: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g10m12 | Appliance 10: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P11 | Appliance 11: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n11 | Appliance 11: number of units | (none) | 1 | >= 1, <= 1000 |
| h11 | Appliance 11: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d11 | Appliance 11: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m11 | Appliance 11: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o11 | Appliance 11: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u11 | Appliance 11: hours pattern | choice | 0 | one of 0, 1 |
| g11m1 | Appliance 11: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g11m2 | Appliance 11: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g11m3 | Appliance 11: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g11m4 | Appliance 11: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g11m5 | Appliance 11: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g11m6 | Appliance 11: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g11m7 | Appliance 11: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g11m8 | Appliance 11: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g11m9 | Appliance 11: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g11m10 | Appliance 11: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g11m11 | Appliance 11: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g11m12 | Appliance 11: hours per day in December | (none) | 0 | >= 0, <= 24 |
| P12 | Appliance 12: power of one unit (0 leaves the row out) | W | 0 | >= 0, no maximum |
| n12 | Appliance 12: number of units | (none) | 1 | >= 1, <= 1000 |
| h12 | Appliance 12: hours of use per day | (none) | 4 | >= 0, <= 24 |
| d12 | Appliance 12: share of its rating drawn while on (%) | (none) | 100 | >= 0, <= 100 |
| m12 | Appliance 12: months of use per year (12 = all year) | (none) | 12 | >= 0, <= 12 |
| o12 | Appliance 12: hours of use per day in the months not in use (0 = none) | (none) | 0 | >= 0, <= 24 |
| u12 | Appliance 12: hours pattern | choice | 0 | one of 0, 1 |
| g12m1 | Appliance 12: hours per day in January | (none) | 0 | >= 0, <= 24 |
| g12m2 | Appliance 12: hours per day in February | (none) | 0 | >= 0, <= 24 |
| g12m3 | Appliance 12: hours per day in March | (none) | 0 | >= 0, <= 24 |
| g12m4 | Appliance 12: hours per day in April | (none) | 0 | >= 0, <= 24 |
| g12m5 | Appliance 12: hours per day in May | (none) | 0 | >= 0, <= 24 |
| g12m6 | Appliance 12: hours per day in June | (none) | 0 | >= 0, <= 24 |
| g12m7 | Appliance 12: hours per day in July | (none) | 0 | >= 0, <= 24 |
| g12m8 | Appliance 12: hours per day in August | (none) | 0 | >= 0, <= 24 |
| g12m9 | Appliance 12: hours per day in September | (none) | 0 | >= 0, <= 24 |
| g12m10 | Appliance 12: hours per day in October | (none) | 0 | >= 0, <= 24 |
| g12m11 | Appliance 12: hours per day in November | (none) | 0 | >= 0, <= 24 |
| g12m12 | Appliance 12: hours per day in December | (none) | 0 | >= 0, <= 24 |

## Output units

- Pc: Connected load (all units, rated) (kW)
- Pavg: Average power over the day (kW)
- Ed: Energy per day (kWh)
- Em: Energy per month (kWh)
- Ey: Energy per year (kWh)
- Cd: Cost per day
- Cm: Cost per month
- Cy: Cost per year
- top: Largest energy user (appliance number)
- topsh: Largest user share of the total (%)
- E1: Appliance 1 energy per month (kWh)
- E2: Appliance 2 energy per month (kWh)
- E3: Appliance 3 energy per month (kWh)
- E4: Appliance 4 energy per month (kWh)
- E5: Appliance 5 energy per month (kWh)
- E6: Appliance 6 energy per month (kWh)
- E7: Appliance 7 energy per month (kWh)
- E8: Appliance 8 energy per month (kWh)
- E9: Appliance 9 energy per month (kWh)
- E10: Appliance 10 energy per month (kWh)
- E11: Appliance 11 energy per month (kWh)
- E12: Appliance 12 energy per month (kWh)
- C1: Appliance 1 cost per month
- C2: Appliance 2 cost per month
- C3: Appliance 3 cost per month
- C4: Appliance 4 cost per month
- C5: Appliance 5 cost per month
- C6: Appliance 6 cost per month
- C7: Appliance 7 cost per month
- C8: Appliance 8 cost per month
- C9: Appliance 9 cost per month
- C10: Appliance 10 cost per month
- C11: Appliance 11 cost per month
- C12: Appliance 12 cost per month
- s1: Appliance 1 share of the total (%)
- s2: Appliance 2 share of the total (%)
- s3: Appliance 3 share of the total (%)
- s4: Appliance 4 share of the total (%)
- s5: Appliance 5 share of the total (%)
- s6: Appliance 6 share of the total (%)
- s7: Appliance 7 share of the total (%)
- s8: Appliance 8 share of the total (%)
- s9: Appliance 9 share of the total (%)
- s10: Appliance 10 share of the total (%)
- s11: Appliance 11 share of the total (%)
- s12: Appliance 12 share of the total (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 470 of 470 passed (22 reference, 12 unit, 436 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 1283 of 1283 passed (628 boundary, 218 extreme, 436 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"days":30,"tar":8,"P1":1500,"n1":1,"h1":8,"d1":100,"P2":75,"n2":1,"h2":10,"d2":100,"P3":100,"n3":1,"h3":6,"d3":100,"P4":100,"n4":1,"h4":5,"d4":100,"P5":150,"n5":1,"h5":24,"d5":100,"P6":0,"n6":1,"h6":4,"d6":100,"P7":0,"n7":1,"h7":4,"d7":100,"P8":0,"n8":1,"h8":4,"d8":100}` | `{"Pc":"1.925","Pavg":"0.7270833333","Ed":"17.45","Em":"523.5","Ey":"6369.25","Cd":"139.6","Cm":"4188","Cy":"50954","E1":"360","C1":"2880","s1":"68.76790831","E2":"22.5","C2":"180","s2":"4.297994269","E3":"18","C3":"144","s3":"3.438395415","E4":"15","C4":"120","s4":"2.865329513","E5":"108","C5":"864","s5":"20.63037249","E6":"0","C6":"0","s6":"0","E7":"0","C7":"0","s7":"0","E8":"0","C8":"0","s8":"0","top":"1","topsh":"68.76790831"}` | `{"Pc":"1.925","Pavg":"0.7270833333","Ed":"17.45","Em":"523.5","Ey":"6369.25","Cd":"139.6","Cm":"4188","Cy":"50954","E1":"360","C1":"2880","s1":"68.76790831","E2":"22.5","C2":"180","s2":"4.297994269","E3":"18","C3":"144","s3":"3.438395415","E4":"15","C4":"120","s4":"2.865329513","E5":"108","C5":"864","s5":"20.63037249","E6":"0","C6":"0","s6":"0","E7":"0","C7":"0","s7":"0","E8":"0","C8":"0","s8":"0","top":"1","topsh":"68.76790831"}` |
| `{"days":28,"tar":10.09,"P1":40,"n1":9,"h1":2.2,"d1":25.6,"P2":150,"n2":10,"h2":6.58,"d2":46.6,"P3":2000,"n3":3,"h3":22.35,"d3":80,"P4":0,"n4":1,"h4":4,"d4":100,"P5":0,"n5":1,"h5":4,"d5":100,"P6":0,"n6":1,"h6":4,"d6":100,"P7":0,"n7":1,"h7":4,"d7":100,"P8":0,"n8":1,"h8":4,"d8":100}` | `{"Pc":"7.86","Pavg":"4.6700905","Ed":"112.082172","Em":"3138.300816","Ey":"40909.99278","Cd":"1130.909115","Cm":"31665.45523","Cy":"412781.8272","E1":"5.677056","C1":"57.28149504","s1":"0.180895852","E2":"128.78376","C2":"1299.428138","s2":"4.103614266","E3":"3003.84","C3":"30308.7456","s3":"95.71548988","E4":"0","C4":"0","s4":"0","E5":"0","C5":"0","s5":"0","E6":"0","C6":"0","s6":"0","E7":"0","C7":"0","s7":"0","E8":"0","C8":"0","s8":"0","top":"3","topsh":"95.71548988"}` | `{"Pc":"7.86","Pavg":"4.6700905","Ed":"112.082172","Em":"3138.300816","Ey":"40909.99278","Cd":"1130.909115","Cm":"31665.45523","Cy":"412781.8272","E1":"5.677056","C1":"57.28149504","s1":"0.180895852","E2":"128.78376","C2":"1299.428138","s2":"4.103614266","E3":"3003.84","C3":"30308.7456","s3":"95.71548988","E4":"0","C4":"0","s4":"0","E5":"0","C5":"0","s5":"0","E6":"0","C6":"0","s6":"0","E7":"0","C7":"0","s7":"0","E8":"0","C8":"0","s8":"0","top":"3","topsh":"95.71548988"}` |
| `{"days":31,"tar":3.74,"P1":500,"n1":6,"h1":17.13,"d1":40,"P2":75,"n2":12,"h2":17.88,"d2":25,"P3":18,"n3":9,"h3":10.26,"d3":100,"P4":150,"n4":2,"h4":13.16,"d4":25,"P5":0,"n5":1,"h5":4,"d5":100,"P6":0,"n6":1,"h6":4,"d6":100,"P7":0,"n7":1,"h7":4,"d7":100,"P8":0,"n8":1,"h8":4,"d8":100}` | `{"Pc":"4.362","Pavg":"1.134505","Ed":"27.22812","Em":"844.07172","Ey":"9938.2638","Cd":"101.8331688","Cm":"3156.828233","Cy":"37169.10661","E1":"637.236","C1":"2383.26264","s1":"75.49548041","E2":"124.713","C2":"466.42662","s2":"14.77516626","E3":"51.52572","C3":"192.7061928","s3":"6.104424397","E4":"30.597","C4":"114.43278","s4":"3.624928934","E5":"0","C5":"0","s5":"0","E6":"0","C6":"0","s6":"0","E7":"0","C7":"0","s7":"0","E8":"0","C8":"0","s8":"0","top":"1","topsh":"75.49548041"}` | `{"Pc":"4.362","Pavg":"1.134505","Ed":"27.22812","Em":"844.07172","Ey":"9938.2638","Cd":"101.8331688","Cm":"3156.828233","Cy":"37169.10661","E1":"637.236","C1":"2383.26264","s1":"75.49548041","E2":"124.713","C2":"466.42662","s2":"14.77516626","E3":"51.52572","C3":"192.7061928","s3":"6.104424397","E4":"30.597","C4":"114.43278","s4":"3.624928934","E5":"0","C5":"0","s5":"0","E6":"0","C6":"0","s6":"0","E7":"0","C7":"0","s7":"0","E8":"0","C8":"0","s8":"0","top":"1","topsh":"75.49548041"}` |

## Limitations: what is not checked

- The powers, hours and shares of rating themselves, which are your measurements or estimates and decide the result; a cycling load such as a refrigerator or an air conditioner needs a measured average power.
- Slab or telescopic tariffs, fixed and demand charges, time-of-use rates, power factor penalties, electricity duty and tax; the result is the energy cost at one rate, not a bill. Use Electricity Bill from Tariff Slabs for a bill.
- Seasonal or weekday patterns, standby power of appliances that are switched off but plugged in, and the difference between the real power and the apparent power of a load.

## Open evidence gaps

- None recorded.
