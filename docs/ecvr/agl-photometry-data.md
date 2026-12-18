# ECVR: AGL Photometry Data Tool (Mean, Spread and Point Limits of Measured Light Intensity, Required Level and Light Output Against a New Light)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-photometry-data |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-photometry-data/ |
| Risk category | B (Engineering): Airport lighting design and energy quantities. [rule: division 35] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | 7a55aa1bea1103fa (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Lux to candela:  I = E × d²    (E in lux at distance d in metres)\nIavg = (I1 + I2 + … + In) / n    Imin, Imax, standard deviation σ = √( Σ (Ii − Iavg)² / n )    coefficient of variation = σ / Iavg × 100\nLowest allowed point = Fp / 100 × Iavg    points below it are counted\nShortfall = max(0, Ireq − Iavg)    average with uncertainty = Iavg × (1 − u / 100)\nLight output remaining = Iavg / Inew × 100 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): I=E·d² from E=I/d². Mean, standard deviation and coefficient of variation are the population definitions. |
| Reference | Lux to candela: I = E × d² (E in lux at distance d in metres)\nIavg = (I1 + I2 + … + In) / n Imin, Imax, standard deviation σ = √( Σ (Ii − Iavg)² / n ) coefficient of variation = σ / Iavg × 100\nLowest allowed point = Fp / 100 × Iavg points below it are counted\nShortfall = max(0, Ireq − Iavg) average with uncertainty = Iavg × (1 − u / 100)\nLight output remaining = Iavg / Inew × 100 |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook photometry and plain statistics (inverse-square conversion from lux to candela, a simple mean, the lowest and highest point, a count of points below a share of the average, a percentage of a new light); the required average, the lowest allowed point, the average of a new light and the in-service limit are entered by the user and are not looked up. ICAO Annex 14 Volume I (light characteristics and isocandela diagrams), the ICAO Aerodrome Design Manual Part 4 and FAA AC 150/5345-46 define the photometric requirements and are not applied; a scope screen to confirm, not a clause review |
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

- The readings are taken at the points your method prescribes within the main beam, each point counted once; the average is the simple mean of those points, not weighted by the solid angle each stands for
- Lux readings are converted with the inverse-square law, I = E × d², which holds only when the distance is at least five times the largest size of the light and the photometer faces the light squarely; the calculator cannot check either
- The standard deviation is over the n points entered (divisor n), not an estimate for a larger population
- The required average, the point limit, the average of a new light and the in-service limit are your own figures; none is looked up or taken from a standard, and each requirement is a plain comparison with them
- The uncertainty is applied as a single worst-case percentage taken off the average; it is not an uncertainty budget and it does not change the lowest or highest point

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | What the readings are | choice | 0 | one of 0, 1 |
| d | Measuring distance (lux readings) | m | 10 | > 0, no maximum |
| n | Number of readings used | (none) | 9 | no minimum, no maximum |
| I1 | Reading 1 | (none) | 14200 | >= 0, no maximum |
| I2 | Reading 2 | (none) | 15800 | >= 0, no maximum |
| I3 | Reading 3 | (none) | 14900 | >= 0, no maximum |
| I4 | Reading 4 | (none) | 16100 | >= 0, no maximum |
| I5 | Reading 5 | (none) | 18200 | >= 0, no maximum |
| I6 | Reading 6 | (none) | 16400 | >= 0, no maximum |
| I7 | Reading 7 | (none) | 14500 | >= 0, no maximum |
| I8 | Reading 8 | (none) | 15700 | >= 0, no maximum |
| I9 | Reading 9 | (none) | 13800 | >= 0, no maximum |
| I10 | Reading 10 | (none) | 0 | >= 0, no maximum |
| I11 | Reading 11 | (none) | 0 | >= 0, no maximum |
| I12 | Reading 12 | (none) | 0 | >= 0, no maximum |
| Ireq | Required minimum average intensity (cd) | (none) | 15000 | > 0, no maximum |
| Fp | Lowest allowed point, as % of the average | (none) | 50 | > 0, <= 100 |
| Inew | Average intensity of a new light (cd) | (none) | 17000 | > 0, no maximum |
| Pn | Lowest allowed light output, as % of a new light | (none) | 50 | > 0, <= 100 |
| u | Measuring uncertainty of the photometer (%) | (none) | 5 | >= 0, no maximum |

## Output units

- avg: Average intensity (cd)
- mn: Lowest intensity (cd)
- mx: Highest intensity (cd)
- imin: Number of the lowest point
- imax: Number of the highest point
- mnavg: Lowest as a share of the average (Imin / Iavg)
- mxavg: Highest as a share of the average (Imax / Iavg)
- sd: Standard deviation of the points (cd)
- cv: Coefficient of variation (%)
- lim: Lowest allowed point (cd)
- nfail: Points below the lowest allowed point
- okavg: Average meets the requirement (1 = yes, 0 = no)
- okpt: Every point meets the point limit (1 = yes, 0 = no)
- short: Average is short of the requirement by (cd, 0 if met)
- avgU: Average with the uncertainty taken off (cd)
- okU: Requirement still met with the uncertainty (1 = yes, 0 = no)
- pctnew: Light output compared with a new light (%)
- oknew: Light output meets the in-service limit (1 = yes, 0 = no)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 65 of 65 passed (27 reference, 1 unit, 37 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 39 of 39 passed |
| ETAF boundary, invalid and extreme tests | 74 of 74 passed (17 boundary, 19 extreme, 37 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 39)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":0,"d":10,"n":11,"I1":31812.78,"I2":32127.7,"I3":31825.25,"I4":32701.89,"I5":32837.93,"I6":30920.93,"I7":31400.85,"I8":30948.98,"I9":31872.84,"I10":31634.32,"I11":34012.63,"I12":0,"Ireq":28807.9,"Fp":75,"Inew":53347.9,"Pn":80,"u":5}` | `{"avg":"32008.73636","mn":"30920.93","mx":"34012.63","imin":"6","imax":"11","mnavg":"0.9660153293","mxavg":"1.062604584","sd":"858.350413","cv":"2.68161293","lim":"24006.55227","nfail":"0","okavg":"1","okpt":"1","short":"0","avgU":"30408.29955","okU":"1","pctnew":"59.99999318","oknew":"0"}` | `{"avg":"32008.73636","mn":"30920.93","mx":"34012.63","imin":"6","imax":"11","mnavg":"0.9660153293","mxavg":"1.062604584","sd":"858.350413","cv":"2.68161293","lim":"24006.55227","nfail":"0","okavg":"1","okpt":"1","short":"0","avgU":"30408.29955","okU":"1","pctnew":"59.99999318","oknew":"0"}` |
| `{"mode":1,"d":5.03,"n":8,"I1":650.3,"I2":616.46,"I3":491.97,"I4":588.36,"I5":645.09,"I6":600.82,"I7":490.59,"I8":574.83,"I9":0,"I10":0,"I11":0,"I12":0,"Ireq":13259.5,"Fp":90,"Inew":17332.7,"Pn":50,"u":0}` | `{"avg":"14732.77732","mn":"12412.36853","mx":"16453.17527","imin":"7","imax":"1","mnavg":"0.8425002469","mxavg":"1.116773498","sd":"1462.734438","cv":"9.928436479","lim":"13259.49959","nfail":"2","okavg":"1","okpt":"0","short":"0","avgU":"14732.77732","okU":"1","pctnew":"84.99989801","oknew":"1"}` | `{"avg":"14732.77732","mn":"12412.36853","mx":"16453.17527","imin":"7","imax":"1","mnavg":"0.8425002469","mxavg":"1.116773498","sd":"1462.734438","cv":"9.928436479","lim":"13259.49959","nfail":"2","okavg":"1","okpt":"0","short":"0","avgU":"14732.77732","okU":"1","pctnew":"84.99989801","oknew":"1"}` |
| `{"mode":0,"d":10,"n":12,"I1":10500,"I2":11200,"I3":9800,"I4":10100,"I5":10900,"I6":11500,"I7":9600,"I8":10300,"I9":10700,"I10":11000,"I11":9900,"I12":10400,"Ireq":10000,"Fp":50,"Inew":12000,"Pn":50,"u":3}` | `{"avg":"10491.66667","mn":"9600","mx":"11500","imin":"7","imax":"6","mnavg":"0.9150119142","mxavg":"1.096108022","sd":"563.4097581","cv":"5.37006918","lim":"5245.833333","nfail":"0","okavg":"1","okpt":"1","short":"0","avgU":"10176.91667","okU":"1","pctnew":"87.43055556","oknew":"1"}` | `{"avg":"10491.66667","mn":"9600","mx":"11500","imin":"7","imax":"6","mnavg":"0.9150119142","mxavg":"1.096108022","sd":"563.4097581","cv":"5.37006918","lim":"5245.833333","nfail":"0","okavg":"1","okpt":"1","short":"0","avgU":"10176.91667","okU":"1","pctnew":"87.43055556","oknew":"1"}` |

## Limitations: what is not checked

- Where the measuring points are, how many there are, the grid or isocandela pattern, the size of the main beam, the setting of the light and the aiming of the photometer: the points and their pattern come from the user's method, and no solid-angle weighting is applied, so the average is a plain mean of the readings entered.
- The required average, the lowest allowed point, the average of a new light and the in-service limit: they are the user's figures, are not looked up, and no ICAO, FAA or other photometric requirement is applied. The photometric requirements for the light type, and their current edition, must be checked in the source.
- Colour, the inverse-square conversion's own conditions (a distance of at least five times the largest size of the light and a photometer facing the light squarely are not checked), photometer calibration, stray light, supply current and lamp condition during the test, and any full measurement uncertainty budget: the uncertainty is one worst-case percentage taken off the average.

## Open evidence gaps

- None recorded.
