# ECVR: Load Factor Calculator (Load Factor, Demand Factor, Diversity Factor and Maximum Demand)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | load-factor |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/load-factor/ |
| Risk category | B (Engineering): Energy and demand figures that drive load, billing and sizing decisions. [rule: division 07] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 7e627749a5a41bd7 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Maximum demand Pmd = connected load × demand factor (or measured)     Average demand Pavg = energy / hours\nLoad factor = Pavg / Pmd = energy / (Pmd × hours)     Demand factor = Pmd / connected load\nDiversity factor = sum of individual maximum demands / Pmd |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Load factor=average/peak demand; demand factor=maximum demand/connected load; diversity factor=Σindividual maxima/system maximum. |
| Reference | Maximum demand Pmd = connected load × demand factor (or measured) Average demand Pavg = energy / hours\nLoad factor = Pavg / Pmd = energy / (Pmd × hours) Demand factor = Pmd / connected load\nDiversity factor = sum of individual maximum demands / Pmd |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook demand relations (load factor = average demand / maximum demand, demand factor, diversity factor); no governing standard for the calculation. Utility demand-interval definitions, tariff rules and code demand-factor tables are not applied, and this is a scope screen, not a clause review |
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

- The energy and the maximum demand cover the same period and the same point of supply
- The maximum demand is the highest average over the utility demand interval (often 15 or 30 minutes), not an instantaneous peak
- The load factor is at most 1 and the diversity factor is at least 1; a result outside these is rejected or flagged
- The demand factor is user data; the calculator does not supply code values

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Pc | Connected load | kW | 500 | > 0, no maximum |
| df | Demand factor (used when no measured maximum demand is entered) | (none) | 0.7 | > 0, <= 1 |
| mdm | Measured maximum demand (optional) | kW |  | > 0, no maximum; optional |
| E | Energy used in the period | kWh | 168000 | > 0, no maximum |
| T | Length of the period | h | 720 | > 0, no maximum |
| Ps | Sum of the individual maximum demands (optional) | kW | 420 | > 0, no maximum; optional |

## Output units

- md: Maximum demand (kW)
- dfo: Demand factor (maximum demand / connected load)
- pavg: Average demand (energy / hours) (kW)
- lf: Load factor (average / maximum demand)
- lfp: Load factor (%)
- gap: Peak above the average (maximum − average demand) (kW)
- emax: Energy at the maximum demand for the whole period (kWh)
- unused: Share of that energy not used (%)
- dvf: Diversity factor (sum of individual maxima / group maximum)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 22 of 22 passed (8 reference, 4 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 24 of 24 passed |
| ETAF boundary, invalid and extreme tests | 21 of 21 passed (2 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 24)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Pc":1711.1,"df":0.41,"mdm":597.8,"E":113370.15,"T":720,"Ps":1079.9}` | `{"md":"597.8","dfo":"0.349365905","pavg":"157.4585417","lf":"0.2633966906","lfp":"26.33966906","gap":"440.3414583","emax":"430416","unused":"73.66033094","dvf":"1.806457009"}` | `{"md":"597.8","dfo":"0.349365905","pavg":"157.4585417","lf":"0.2633966906","lfp":"26.33966906","gap":"440.3414583","emax":"430416","unused":"73.66033094","dvf":"1.806457009"}` |
| `{"Pc":1158.8,"df":0.81,"mdm":631,"E":116170.35,"T":720,"Ps":1100.1}` | `{"md":"631","dfo":"0.5445288229","pavg":"161.3477083","lf":"0.255701598","lfp":"25.5701598","gap":"469.6522917","emax":"454320","unused":"74.4298402","dvf":"1.743423138"}` | `{"md":"631","dfo":"0.5445288229","pavg":"161.3477083","lf":"0.255701598","lfp":"25.5701598","gap":"469.6522917","emax":"454320","unused":"74.4298402","dvf":"1.743423138"}` |
| `{"Pc":2052.6,"df":0.33,"mdm":"","E":109540.39179837919,"T":720,"Ps":700.537}` | `{"md":"677.358","dfo":"0.33","pavg":"152.1394331","lf":"0.2246071251","lfp":"22.46071251","gap":"525.2185669","emax":"487697.76","unused":"77.53928749","dvf":"1.034219718"}` | `{"md":"677.358","dfo":"0.33","pavg":"152.1394331","lf":"0.2246071251","lfp":"22.46071251","gap":"525.2185669","emax":"487697.76","unused":"77.53928749","dvf":"1.034219718"}` |

## Limitations: what is not checked

- That the energy and the maximum demand come from the same period and point of supply, and the demand interval of the utility (15 or 30 minutes) behind the maximum demand.
- Demand factors from a code or utility table: the demand factor is user data and no table value is applied.
- Tariff effects such as demand charges, ratchets and power-factor penalties, and the cost of a low load factor.
- Load shape, coincidence between feeders and the load duration curve: only the three summary figures (energy, maximum and sum of maxima) are used.

## Open evidence gaps

- None recorded.
