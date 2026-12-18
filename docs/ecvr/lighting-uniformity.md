# ECVR: Lighting Uniformity Calculator (Average, Minimum, Maximum and Uniformity Ratios from Measured or Calculated Lux Points)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | lighting-uniformity |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /calculators/lighting-uniformity/ |
| Risk category | B (Engineering): Lighting design quantities. [rule: division 28] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | e9ac6bef05d0f8a7 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Eavg = (E1 + E2 + … + En) / n\nUo = Emin / Eavg    U1 = Emin / Emax    Emax / Eavg\nStandard deviation σ = √( Σ (Ei − Eavg)² / n )    Coefficient of variation = σ / Eavg × 100\nLowest point needed = Uo,required × Eavg    Shortfall = max(0, Uo,required × Eavg − Emin) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Eavg is the mean of points; uniformity = Emin/Eavg and Emin/Emax. |
| Reference | Eavg = (E1 + E2 + … + En) / n\nUo = Emin / Eavg U1 = Emin / Emax Emax / Eavg\nStandard deviation σ = √( Σ (Ei − Eavg)² / n ) Coefficient of variation = σ / Eavg × 100\nLowest point needed = Uo,required × Eavg Shortfall = max(0, Uo,required × Eavg − Emin) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook statistics of illuminance readings (mean, minimum, maximum, Uo = Emin / Eavg, U1 = Emin / Emax, population standard deviation); the required average and uniformity are entered by the user and are not looked up, and no lighting standard (EN 12464-1, EN 12193, IES) is applied |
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

- The points are a fair sample of the area: a regular grid, or the positions your method prescribes, each point counted once
- All readings are illuminance on the same plane (horizontal, vertical or the plane in your method) and in the same unit, lux
- The average is the simple mean of the points. An area-weighted mean, or a grid whose points do not each stand for the same area, is not handled
- The standard deviation is over the n points entered (divisor n), not an estimate for a larger population (divisor n − 1)
- Uo = Emin / Eavg is the usual definition of uniformity; some specifications use Emin / Emax or another ratio, so check which one your document names, and enter your own requirements

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Number of points used | (none) | 8 | no minimum, no maximum |
| E1 | Point 1 (lux) | (none) | 420 | >= 0, no maximum |
| E2 | Point 2 (lux) | (none) | 380 | >= 0, no maximum |
| E3 | Point 3 (lux) | (none) | 510 | >= 0, no maximum |
| E4 | Point 4 (lux) | (none) | 465 | >= 0, no maximum |
| E5 | Point 5 (lux) | (none) | 350 | >= 0, no maximum |
| E6 | Point 6 (lux) | (none) | 495 | >= 0, no maximum |
| E7 | Point 7 (lux) | (none) | 440 | >= 0, no maximum |
| E8 | Point 8 (lux) | (none) | 400 | >= 0, no maximum |
| E9 | Point 9 (lux) | (none) | 0 | >= 0, no maximum |
| E10 | Point 10 (lux) | (none) | 0 | >= 0, no maximum |
| E11 | Point 11 (lux) | (none) | 0 | >= 0, no maximum |
| E12 | Point 12 (lux) | (none) | 0 | >= 0, no maximum |
| Er | Required average illuminance (lux) | (none) | 400 | > 0, no maximum |
| Ur | Required uniformity Uo (Emin / Eavg) | (none) | 0.6 | > 0, <= 1 |

## Output units

- avg: Average illuminance Eavg (lux)
- mn: Minimum illuminance Emin (lux)
- mx: Maximum illuminance Emax (lux)
- uo: Uniformity Uo = Emin / Eavg
- u1: Ratio U1 = Emin / Emax
- mxavg: Ratio Emax / Eavg
- sd: Standard deviation of the points (lux)
- cv: Coefficient of variation (%)
- imin: Number of the lowest point
- imax: Number of the highest point
- okem: Average meets the requirement (1 = yes, 0 = no)
- okuo: Uniformity meets the requirement (1 = yes, 0 = no)
- minreq: Lowest point needed for the required Uo (lux)
- short: Lux the lowest point is short by (0 if met)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 46 of 46 passed (17 reference, 0 unit, 29 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 59 of 59 passed (14 boundary, 15 extreme, 29 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":3,"E1":159.64,"E2":227.31,"E3":150.97,"E4":83.21,"E5":64.42,"E6":200.99,"E7":102.55,"E8":234.83,"E9":87.68,"E10":212.79,"E11":209.85,"E12":177.64,"Er":153.6,"Ur":0.54}` | `{"avg":"179.3066667","mn":"150.97","mx":"227.31","uo":"0.841965348","u1":"0.6641590779","mxavg":"1.267716389","sd":"34.12752783","cv":"19.03305017","imin":"3","imax":"2","okem":"1","okuo":"1","minreq":"96.8256"}` | `{"avg":"179.3066667","mn":"150.97","mx":"227.31","uo":"0.841965348","u1":"0.6641590779","mxavg":"1.267716389","sd":"34.12752783","cv":"19.03305017","imin":"3","imax":"2","okem":"1","okuo":"1","minreq":"96.8256"}` |
| `{"n":8,"E1":47.46,"E2":76.41,"E3":55.6,"E4":65.5,"E5":60.93,"E6":34.43,"E7":49.21,"E8":78.59,"E9":77.71,"E10":74.73,"E11":41.09,"E12":71.29,"Er":40.5,"Ur":0.45}` | `{"avg":"58.51625","mn":"34.43","mx":"78.59","uo":"0.5883835687","u1":"0.4380964499","mxavg":"1.343045735","sd":"14.03228237","cv":"23.98014631","imin":"6","imax":"8","okem":"1","okuo":"1","minreq":"26.3323125"}` | `{"avg":"58.51625","mn":"34.43","mx":"78.59","uo":"0.5883835687","u1":"0.4380964499","mxavg":"1.343045735","sd":"14.03228237","cv":"23.98014631","imin":"6","imax":"8","okem":"1","okuo":"1","minreq":"26.3323125"}` |
| `{"n":3,"E1":250.5,"E2":249.5,"E3":500,"E4":0,"E5":0,"E6":0,"E7":0,"E8":0,"E9":0,"E10":0,"E11":0,"E12":0,"Er":333.33,"Ur":0.75}` | `{"avg":"333.3333333","mn":"249.5","mx":"500","uo":"0.7485","u1":"0.499","mxavg":"1.5","sd":"117.8518373","cv":"35.35555119","imin":"2","imax":"3","okem":"1","okuo":"0","minreq":"250","short":"0.5"}` | `{"avg":"333.3333333","mn":"249.5","mx":"500","uo":"0.7485","u1":"0.499","mxavg":"1.5","sd":"117.8518373","cv":"35.35555119","imin":"2","imax":"3","okem":"1","okuo":"0","minreq":"250","short":"0.5"}` |

## Limitations: what is not checked

- The required average illuminance and uniformity themselves: they are the user's figures and are not looked up from any lighting standard, task or area class.
- Whether the number and position of the points follow the measurement or calculation grid a standard prescribes, and whether the points represent equal areas (the mean is not area-weighted).
- Other uniformity definitions (for example a ratio to the maximum only, or a gradient between neighbouring points), glare, colour rendering and the maintenance factor of the installation.

## Open evidence gaps

- None recorded.
