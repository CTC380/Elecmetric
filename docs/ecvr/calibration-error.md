# ECVR: Calibration Error Calculator (As-Found and As-Left Error, Zero and Span Shift, Test Uncertainty Ratio)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | calibration-error |
| Calculator version | 1.0.0 |
| Division | 31 Instrumentation |
| Public page | /calculators/calibration-error/ |
| Risk category | B (Engineering): Instrumentation and measurement scaling. [rule: division 31] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | 9ba922dde721baa2 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Reference at point k: Rk = lo + pk/100 × (hi − lo)     Error (units) = reading − Rk     Error (% of span) = (reading − Rk) / (hi − lo) × 100; Out of tolerance when \|error % of span\| > tolerance; As-found line: error = z + (sp/100) × p, least squares over the points (p in % of span)     zero error z, span error sp     left-over = largest \|error − line\|; TUR = tolerance / reference accuracy |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Reference at a test point is lo+p%·span; error is reading minus reference, expressed as % of span; out of tolerance when \|error\| exceeds tolerance. |
| Reference | Reference at point k: Rk = lo + pk/100 × (hi − lo) Error (units) = reading − Rk Error (% of span) = (reading − Rk) / (hi − lo) × 100 Out of tolerance when \|error % of span\| > tolerance As-found line: error = z + (sp/100) × p, least squares over the points (p in % of span) zero error z, span error sp left-over = largest \|error − line\| TUR = tolerance / reference accuracy |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook calibration arithmetic (error as a percentage of span, as-found and as-left comparison against a user-set tolerance, least-squares zero and span error, test uncertainty ratio); no governing standard sets the calculation. The 4 : 1 ratio is a common practice guideline, not a requirement here, and traceability and uncertainty methods (ISO/IEC 17025, JCGM 100 GUM) are not applied; a scope screen to confirm, not a clause review |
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

- Errors are stated as a percentage of span (full scale range), the usual basis for a transmitter or gauge; a tolerance given as a percentage of reading is not checked
- A point is out of tolerance only when its error is larger than the tolerance; an error equal to the tolerance passes
- The reading and the reference are in the same unit, the reference value is exact, and the reference accuracy is used only for the ratio; it is not subtracted from the errors or used as a guard band
- The zero and span error come from a least-squares straight line through the as-found errors and the applied points, so they describe the error that adjusting zero and span could remove; they need at least two different applied points
- One reading per point: no separate upward and downward runs, so hysteresis and repeatability are not separated, and no temperature, mounting or static-pressure effect is included
- The 4 to 1 test uncertainty ratio is a common practice guideline, not a requirement of this calculator's method; your procedure or quality system may set another ratio

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| lo | Instrument range low value (0% of span) | (none) | 0 | no minimum, no maximum |
| hi | Instrument range high value (100% of span) | (none) | 10 | no minimum, no maximum |
| tol | Calibration tolerance (± % of span) | (none) | 0.5 | > 0, no maximum |
| unc | Reference standard accuracy (± % of span, 0 to skip) | (none) | 0.05 | >= 0, no maximum |
| n | Number of test points | choice | 5 | one of 3, 4, 5 |
| p1 | Point 1: applied value (% of span) | (none) | 0 | >= 0, <= 100 |
| a1 | Point 1: as-found reading | (none) | 0.02 | no minimum, no maximum |
| b1 | Point 1: as-left reading | (none) | 0 | no minimum, no maximum |
| p2 | Point 2: applied value (% of span) | (none) | 25 | >= 0, <= 100 |
| a2 | Point 2: as-found reading | (none) | 2.54 | no minimum, no maximum |
| b2 | Point 2: as-left reading | (none) | 2.51 | no minimum, no maximum |
| p3 | Point 3: applied value (% of span) | (none) | 50 | >= 0, <= 100 |
| a3 | Point 3: as-found reading | (none) | 5.08 | no minimum, no maximum |
| b3 | Point 3: as-left reading | (none) | 5.01 | no minimum, no maximum |
| p4 | Point 4: applied value (% of span) | (none) | 75 | >= 0, <= 100 |
| a4 | Point 4: as-found reading | (none) | 7.62 | no minimum, no maximum |
| b4 | Point 4: as-left reading | (none) | 7.5 | no minimum, no maximum |
| p5 | Point 5: applied value (% of span) | (none) | 100 | >= 0, <= 100 |
| a5 | Point 5: as-found reading | (none) | 10.14 | no minimum, no maximum |
| b5 | Point 5: as-left reading | (none) | 10.01 | no minimum, no maximum |

## Output units

- f1: Point 1 as-found error (% of span)
- f2: Point 2 as-found error (% of span)
- f3: Point 3 as-found error (% of span)
- f4: Point 4 as-found error (% of span)
- f5: Point 5 as-found error (% of span)
- l1: Point 1 as-left error (% of span)
- l2: Point 2 as-left error (% of span)
- l3: Point 3 as-left error (% of span)
- l4: Point 4 as-left error (% of span)
- l5: Point 5 as-left error (% of span)
- fm: Largest as-found error (% of span, magnitude)
- fmu: Largest as-found error (in the range unit, magnitude)
- wf: Point with the largest as-found error
- lm: Largest as-left error (% of span, magnitude)
- nbf: As-found points outside tolerance
- nbl: As-left points outside tolerance
- z: Zero error from the as-found line (% of span at 0%)
- sp: Span error from the as-found line (change in error from 0% to 100%, % of span)
- nonlin: Error left after a zero and span adjustment (largest distance from the line, % of span)
- tur: Test uncertainty ratio (tolerance : reference accuracy)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 40 of 40 passed (14 reference, 0 unit, 26 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 39 of 39 passed |
| ETAF boundary, invalid and extreme tests | 62 of 62 passed (16 boundary, 19 extreme, 26 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 39)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"lo":0,"hi":1,"tol":0.25,"unc":0.025,"n":4,"p1":10,"a1":0.1035,"b1":0.1008,"p2":20,"a2":0.1993,"b2":0.1996,"p3":30,"a3":0.3024,"b3":0.2979,"p4":40,"a4":0.3992,"b4":0.398,"p5":70,"a5":0.6977,"b5":0.6996}` | `{"f1":"0.35","l1":"0.08","f2":"-0.07","l2":"-0.04","f3":"0.24","l3":"-0.21","f4":"-0.08","l4":"-0.2","fm":"0.35","fmu":"0.0035","wf":"1","lm":"0.21","nbf":"1","nbl":"0","z":"0.355","sp":"-0.98","nonlin":"0.229","tur":"10"}` | `{"f1":"0.35","l1":"0.08","f2":"-0.07","l2":"-0.04","f3":"0.24","l3":"-0.21","f4":"-0.08","l4":"-0.2","fm":"0.35","fmu":"0.0035","wf":"1","lm":"0.21","nbf":"1","nbl":"0","z":"0.355","sp":"-0.98","nonlin":"0.229","tur":"10"}` |
| `{"lo":100,"hi":200,"tol":0.5,"unc":0,"n":4,"p1":20,"a1":120.3317,"b1":120.0189,"p2":25,"a2":124.9927,"b2":124.4529,"p3":30,"a3":129.4523,"b3":129.5128,"p4":80,"a4":180.1057,"b4":180.5084,"p5":90,"a5":189.9119,"b5":190.1169}` | `{"f1":"0.3317","l1":"0.0189","f2":"-0.0073","l2":"-0.5471","f3":"-0.5477","l3":"-0.4872","f4":"0.1057","l4":"0.5084","fm":"0.5477","fmu":"0.5477","wf":"3","lm":"0.5471","nbf":"1","nbl":"2","z":"-0.08009460916","sp":"0.1308247978","nonlin":"0.5068528302"}` | `{"f1":"0.3317","l1":"0.0189","f2":"-0.0073","l2":"-0.5471","f3":"-0.5477","l3":"-0.4872","f4":"0.1057","l4":"0.5084","fm":"0.5477","fmu":"0.5477","wf":"3","lm":"0.5471","nbf":"1","nbl":"2","z":"-0.08009460916","sp":"0.1308247978","nonlin":"0.5068528302"}` |
| `{"lo":0,"hi":16,"tol":6.25,"unc":0,"n":3,"p1":0,"a1":0,"b1":0,"p2":50,"a2":9,"b2":8,"p3":100,"a3":16,"b3":16,"p4":75,"a4":0,"b4":0,"p5":100,"a5":0,"b5":0}` | `{"f1":"0","l1":"0","f2":"6.25","l2":"0","f3":"0","l3":"0","fm":"6.25","fmu":"1","wf":"2","lm":"0","nbf":"0","nbl":"0","z":"2.083333333","sp":"0","nonlin":"4.166666667"}` | `{"f1":"0","l1":"0","f2":"6.25","l2":"0","f3":"0","l3":"0","fm":"6.25","fmu":"1","wf":"2","lm":"0","nbf":"0","nbl":"0","z":"2.083333333","sp":"0","nonlin":"4.166666667"}` |

## Limitations: what is not checked

- A tolerance stated as a percentage of reading or a combined reading-and-span specification: the check is made on a percentage of span only. Separate upward and downward runs, so hysteresis and repeatability are not separated, and no temperature, mounting-position or static-pressure effect.
- The uncertainty of the calibration itself: the reference accuracy is used only for the ratio and is not subtracted from the errors or used as a guard band. The traceability of the reference, its own calibration status and the stability of the environment are not checked, and no measurement uncertainty budget is made.
- That the tolerance, the number of points and the acceptance rule suit the instrument and your procedure. The 4 to 1 ratio is a common practice guideline, not a requirement of the method; your quality system or the manufacturer's data sheet sets the real criteria.

## Open evidence gaps

- None recorded.
