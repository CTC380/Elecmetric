# ECVR: Measurement Uncertainty Calculator (Uncertainty Budget, Combined and Expanded Uncertainty)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | measurement-uncertainty |
| Calculator version | 1.0.0 |
| Division | 32 Testing and Measurement |
| Public page | /calculators/measurement-uncertainty/ |
| Risk category | B (Engineering): Test and measurement interpretation. [rule: division 32] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | 8698764c25ebeabb (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Standard uncertainty u: rectangular a / √3     triangular a / √6     arcsine a / √2     resolution d / (2√3)     expanded U / 2     Type A: uA = s / √n; Contribution qi = \|ci\| ui     Combined uc = √(uA² + q1² + q2² + q3² + q4²)     Share of source i = qi² / uc²; Effective degrees of freedom (Welch–Satterthwaite): νeff = uc⁴ / (uA⁴ / (n − 1)), the other sources taken as infinite     Expanded U = k uc     TUR = T / U |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Type A/B standard uncertainties, root-sum-square combination with sensitivity coefficients, expanded uncertainty U=k·uc. |
| Reference | Standard uncertainty u: rectangular a / √3 triangular a / √6 arcsine a / √2 resolution d / (2√3) expanded U / 2 Type A: uA = s / √n Contribution qi = \|ci\| ui Combined uc = √(uA² + q1² + q2² + q3² + q4²) Share of source i = qi² / uc² Effective degrees of freedom (Welch–Satterthwaite): νeff = uc⁴ / (uA⁴ / (n − 1)), the other sources taken as infinite Expanded U = k uc TUR = T / U |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook uncertainty-budget arithmetic on the figures the user enters (standard uncertainty of a rectangular, triangular, U-shaped, resolution or expanded-uncertainty figure, uA = s / sqrt(n), root-sum-square combination with sensitivity coefficients, the Welch-Satterthwaite effective degrees of freedom, a Student t or fixed coverage factor and the ratio T / U); JCGM 100 (the GUM), ISO/IEC 17025 and the reporting rules of a calibration certificate are named as not applied, and no licensed clause text was reviewed. This is a scope screen to confirm. |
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

- One measurand and a result that is a single reading or the mean of n readings; every source is independent of the others (no correlation terms) and acts on the result through its sensitivity coefficient, with all figures in the unit of the result after the coefficient is applied
- The distribution of each Type B source is the one you pick: a data-sheet limit is rectangular unless you know better, a limit that the error sits near the ends of is U-shaped, and a limit that the error clusters in the middle of is triangular; a calibration certificate figure is taken as the expanded uncertainty at k = 2 (use a standard uncertainty entry for any other k)
- The Type A source has n − 1 degrees of freedom and every Type B source is taken as infinite (a Type B figure is treated as exactly known); with no Type A source the effective degrees of freedom are infinite and k is the normal value, 1.960 for 95% and 2.576 for 99%
- The effective degrees of freedom are truncated to a whole number before the t factor is found, as the GUM advises, and a value of one million or more is treated as infinite
- The result is the interval x ± U for the stated coverage; it assumes the result is a linear combination of the sources and the combined distribution is close to normal or to Student t, and the correction for any known systematic error is already applied to x
- The test uncertainty ratio is the plain ratio T / U of the tolerance to the expanded uncertainty; no guard band or decision rule on pass or fail is applied

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| x | Measured value (the result, in the unit of the measurement) | (none) | 230.4 | no minimum, no maximum |
| s | Standard deviation of the repeated readings, s (0 to skip) | (none) | 0.3 | >= 0, no maximum |
| n | Number of readings averaged, n | (none) | 10 | >= 1, no maximum |
| ty1 | Source 1: kind of figure | choice | 4 | one of 1, 2, 3, 4, 5, 6 |
| a1 | Source 1: value | (none) | 0.35 | >= 0, no maximum |
| c1 | Source 1: sensitivity coefficient, c | (none) | 1 | no minimum, no maximum |
| ty2 | Source 2: kind of figure | choice | 2 | one of 1, 2, 3, 4, 5, 6 |
| a2 | Source 2: value | (none) | 0.6 | >= 0, no maximum |
| c2 | Source 2: sensitivity coefficient, c | (none) | 1 | no minimum, no maximum |
| ty3 | Source 3: kind of figure | choice | 5 | one of 1, 2, 3, 4, 5, 6 |
| a3 | Source 3: value | (none) | 0.1 | >= 0, no maximum |
| c3 | Source 3: sensitivity coefficient, c | (none) | 1 | no minimum, no maximum |
| ty4 | Source 4: kind of figure | choice | 2 | one of 1, 2, 3, 4, 5, 6 |
| a4 | Source 4: value | (none) | 5 | >= 0, no maximum |
| c4 | Source 4: sensitivity coefficient, c | (none) | 0.02 | no minimum, no maximum |
| cov | Coverage | choice | 3 | one of 1, 2, 3, 4 |
| T | Tolerance on the measured quantity, ±T (0 to skip) | (none) | 10 | >= 0, no maximum |

## Output units

- uA: Repeatability, standard uncertainty of the mean s / √n
- q1: Source 1: contribution |c| u
- q2: Source 2: contribution |c| u
- q3: Source 3: contribution |c| u
- q4: Source 4: contribution |c| u
- p0: Repeatability share of the variance (%)
- p1: Source 1 share of the variance (%)
- p2: Source 2 share of the variance (%)
- p3: Source 3 share of the variance (%)
- p4: Source 4 share of the variance (%)
- uc: Combined standard uncertainty, uc
- dom: Largest contributor (0 = repeatability, 1 to 4 = source)
- nu: Effective degrees of freedom (blank = infinite)
- k: Coverage factor, k
- U: Expanded uncertainty, U = k uc (±)
- Urel: Expanded uncertainty as a percentage of the reading
- lo: Result interval, lower end (x - U)
- hi: Result interval, upper end (x + U)
- tur: Test uncertainty ratio, T / U

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 39 of 39 passed (20 reference, 0 unit, 19 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 42 of 42 passed |
| ETAF boundary, invalid and extreme tests | 39 of 39 passed (7 boundary, 12 extreme, 19 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 42)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"x":313.412,"s":0,"n":1,"ty1":6,"a1":0.37328,"c1":3,"ty2":4,"a2":2.96496,"c2":0.5,"ty3":3,"a3":3.39424,"c3":0,"ty4":4,"a4":4.32364,"c4":3,"cov":4,"T":88.484}` | `{"q1":"0.7918464578","q2":"0.74124","q4":"6.48546","p1":"1.450173235","p2":"1.270736848","p4":"97.27908992","uc":"6.57553412","dom":"4","k":"2.575829304","U":"16.93745347","Urel":"5.404213455","lo":"296.4745465","hi":"330.3494535","tur":"5.224161952"}` | `{"q1":"0.7918464578","q2":"0.74124","q4":"6.48546","p1":"1.450173235","p2":"1.270736848","p4":"97.27908992","uc":"6.57553412","dom":"4","k":"2.575829304","U":"16.93745347","Urel":"5.404213455","lo":"296.4745465","hi":"330.3494535","tur":"5.224161952"}` |
| `{"x":180.207,"s":2.9095,"n":12,"ty1":5,"a1":5.71532,"c1":0.02,"ty2":2,"a2":2.93798,"c2":1,"ty3":3,"a3":5.62982,"c3":0.02,"ty4":1,"a4":6.91717,"c4":0,"cov":4,"T":0}` | `{"uA":"0.8399003041","q1":"0.03299741541","q2":"1.696243544","q3":"0.04596728781","p0":"19.67252694","p1":"0.03036438714","p2":"80.23818329","p3":"0.0589253854","uc":"1.89364107","dom":"2","nu":"284.2316183","k":"2.593251159","U":"4.9106869","Urel":"2.725025609","lo":"175.2963131","hi":"185.1176869"}` | `{"uA":"0.8399003041","q1":"0.03299741541","q2":"1.696243544","q3":"0.04596728781","p0":"19.67252694","p1":"0.03036438714","p2":"80.23818329","p3":"0.0589253854","uc":"1.89364107","dom":"2","nu":"284.2316183","k":"2.593251159","U":"4.9106869","Urel":"2.725025609","lo":"175.2963131","hi":"185.1176869"}` |
| `{"x":1000,"s":0.5,"n":2,"ty1":1,"a1":0.2,"c1":1,"ty2":2,"a2":3,"c2":-2,"ty3":5,"a3":1,"c3":1,"ty4":2,"a4":0,"c4":1,"cov":1,"T":50}` | `{"uA":"0.3535533906","q1":"0.2","q2":"3.464101615","q3":"0.2886751346","p0":"1.020547013","p1":"0.3265750442","p2":"97.97251327","p3":"0.6803646755","uc":"3.499761897","dom":"2","nu":"9601.386844","k":"2","U":"6.999523793","Urel":"0.6999523793","lo":"993.0004762","hi":"1006.999524","tur":"7.143343101"}` | `{"uA":"0.3535533906","q1":"0.2","q2":"3.464101615","q3":"0.2886751346","p0":"1.020547013","p1":"0.3265750442","p2":"97.97251327","p3":"0.6803646755","uc":"3.499761897","dom":"2","nu":"9601.386844","k":"2","U":"6.999523793","Urel":"0.6999523793","lo":"993.0004762","hi":"1006.999524","tur":"7.143343101"}` |

## Limitations: what is not checked

- Any clause of JCGM 100 (the GUM), JCGM 101, ISO/IEC 17025 or a laboratory accreditation rule: the method is the textbook root-sum-square budget on the figures the user enters, and no licensed text was reviewed.
- Correlation between sources, a measurand that is a non-linear function of several inputs (the sensitivity coefficients are entered, not derived), Type B sources with a finite degrees of freedom, distributions other than the six listed, and the Monte Carlo method.
- Correction of known systematic errors (the value x is taken as already corrected), the choice of the sources and the size of the figures you enter, traceability of the reference, a guard band or decision rule for a pass or fail against the tolerance, and the reporting rules of a calibration certificate.

## Open evidence gaps

- None recorded.
