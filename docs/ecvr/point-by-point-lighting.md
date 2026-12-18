# ECVR: Point-by-Point Lighting Calculator (Illuminance, Uniformity and Light Spread from a Grid of Identical Luminaires)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | point-by-point-lighting |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /calculators/point-by-point-lighting/ |
| Risk category | B (Engineering): Lighting design quantities. [rule: division 28] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | fd72d4a6a121902b (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E at a point = MF × Σ I(γ) × cos γ / d²    I(γ) = I0 × cos^m γ    cos γ = h / d    d² = r² + h²; So each luminaire gives MF × I0 × h^(m+1) / (r² + h²)^((m+3)/2), r being its horizontal distance from the point; Eavg = mean of the grid points    Uo = Emin / Eavg    U1 = Emin / Emax    Lowest point needed = Uo,required × Eavg; Flux of one luminaire Φ = I0 × 2π / (m + 1)    Share landing on the area = (Eavg / MF) × area / (n × Φ)    Half-intensity angle = arccos(0.5^(1/m)) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): E=I(θ)cosθ/d² per luminaire, summed over luminaires at each grid point. |
| Reference | E at a point = MF × Σ I(γ) × cos γ / d² I(γ) = I0 × cos^m γ cos γ = h / d d² = r² + h² So each luminaire gives MF × I0 × h^(m+1) / (r² + h²)^((m+3)/2), r being its horizontal distance from the point Eavg = mean of the grid points Uo = Emin / Eavg U1 = Emin / Emax Lowest point needed = Uo,required × Eavg Flux of one luminaire Φ = I0 × 2π / (m + 1) Share landing on the area = (Eavg / MF) × area / (n × Φ) Half-intensity angle = arccos(0.5^(1/m)) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook photometry (inverse-square law, cosine law, a cosine-power intensity pattern, a rectangular array of identical point sources, a plain mean of grid points, Uo = Emin / Eavg and U1 = Emin / Emax); the required average and uniformity are entered by the user and are not looked up, and no lighting standard (EN 12464-1, EN 13201, IES) is applied |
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

- Direct light only: nothing reflected from walls, floor or ceiling is added, so the result is lower than a lit room and the area edge is dark because no light comes from beyond it
- The plane is horizontal and the luminaires hang straight down with no tilt; the illuminance is the horizontal component on that plane
- Every luminaire is the same and has the same maintenance factor, with intensity I0 × cos^m γ at the angle γ from the vertical, round the vertical axis; a real luminaire with a different pattern in different planes is not matched
- Each luminaire is a point source: the plane must be farther away than about five times the luminaire size
- The calculation points are at the centres of equal rectangles over the area the array serves; the average is the plain mean of those points, so a different grid, or points outside the array, will give different averages and a different minimum
- No obstruction, shadowing, glare, colour or visual-comfort assessment

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| nx | Luminaires along the length (x) | (none) | 4 | no minimum, no maximum |
| ny | Luminaires across the width (y) | (none) | 3 | no minimum, no maximum |
| Sx | Spacing along x | m | 3 | > 0, no maximum |
| Sy | Spacing along y | m | 3 | > 0, no maximum |
| h | Mounting height above the plane | m | 3.5 | > 0, no maximum |
| I0 | Intensity straight down (cd) | (none) | 3000 | > 0, no maximum |
| m | Light spread exponent (0 to 20) | (none) | 1.5 | >= 0, <= 20 |
| MF | Maintenance factor | (none) | 0.8 | > 0, <= 1 |
| px | Calculation points along x | (none) | 12 | no minimum, no maximum |
| py | Calculation points along y | (none) | 9 | no minimum, no maximum |
| Er | Required average illuminance (lux) | (none) | 300 | > 0, no maximum |
| Ur | Required uniformity Uo (Emin / Eavg) | (none) | 0.5 | > 0, <= 1 |
| xp | Point of interest: distance along x | m | 6 | >= 0, no maximum |
| yp | Point of interest: distance along y | m | 4.5 | >= 0, no maximum |

## Output units

- A: Area served (m²)
- nl: Number of luminaires
- avg: Average illuminance Eavg (lux)
- mn: Minimum illuminance Emin (lux)
- mx: Maximum illuminance Emax (lux)
- uo: Uniformity Uo = Emin / Eavg
- u1: Ratio U1 = Emin / Emax
- xmn: Darkest point: distance along x (m)
- ymn: Darkest point: distance along y (m)
- Ep: Illuminance at the point of interest (lux)
- Ea0: Illuminance directly under one luminaire, that one alone (lux)
- okem: Average meets the requirement (1 = yes, 0 = no)
- okuo: Uniformity meets the requirement (1 = yes, 0 = no)
- minreq: Lowest point needed for the required Uo (lux)
- short: Lux the lowest point is short by (0 if met)
- g50: Half-intensity angle from the vertical (°)
- phi: Flux implied by the pattern, all luminaires (lm)
- share: Share of that flux landing on the area, before maintenance (ratio)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 45 of 45 passed (16 reference, 5 unit, 24 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 38 of 38 passed |
| ETAF boundary, invalid and extreme tests | 48 of 48 passed (9 boundary, 14 extreme, 24 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 38)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"nx":7,"ny":1,"Sx":10.34,"Sy":3.95,"h":1.93,"I0":23110,"m":8,"MF":0.63,"px":15,"py":5,"Er":147.7,"Ur":0.05,"xp":64.385,"yp":3.016}` | `{"A":"285.901","nl":"7","avg":"246.1639039","mn":"0.05808532677","mx":"3908.641905","uo":"0.0002359619987","u1":"0.00001486074401","xmn":"31.36466667","ymn":"0.395","Ep":"4.421759319","Ea0":"3908.641843","phi":"112936.7652","share":"0.9891545461","g50":"23.50804975","minreq":"12.3081952","short":"12.25010987","okem":"1","okuo":"0"}` | `{"A":"285.901","nl":"7","avg":"246.1639039","mn":"0.05808532677","mx":"3908.641905","uo":"0.0002359619987","u1":"0.00001486074401","xmn":"31.36466667","ymn":"0.395","Ep":"4.421759319","Ea0":"3908.641843","phi":"112936.7652","share":"0.9891545461","g50":"23.50804975","minreq":"12.3081952","short":"12.25010987","okem":"1","okuo":"0"}` |
| `{"nx":9,"ny":1,"Sx":7.37,"Sy":8.79,"h":6.34,"I0":67755,"m":8,"MF":0.6,"px":13,"py":9,"Er":528.5,"Ur":0.412,"xp":43.387,"yp":4.334}` | `{"A":"583.0407","nl":"9","avg":"406.5742774","mn":"104.6473602","mx":"1029.80915","uo":"0.2573880495","u1":"0.1016182078","xmn":"7.653461538","ymn":"0.4883333333","Ep":"473.6846043","Ea0":"1011.379355","phi":"425717.2205","share":"0.9280391611","g50":"23.50804975","minreq":"167.5086023","short":"62.86124207","okem":"0","okuo":"0"}` | `{"A":"583.0407","nl":"9","avg":"406.5742774","mn":"104.6473602","mx":"1029.80915","uo":"0.2573880495","u1":"0.1016182078","xmn":"7.653461538","ymn":"0.4883333333","Ep":"473.6846043","Ea0":"1011.379355","phi":"425717.2205","share":"0.9280391611","g50":"23.50804975","minreq":"167.5086023","short":"62.86124207","okem":"0","okuo":"0"}` |
| `{"nx":1,"ny":1,"Sx":6,"Sy":6,"h":8,"I0":20000,"m":12,"MF":0.75,"px":1,"py":1,"Er":100,"Ur":0.5,"xp":3,"yp":3}` | `{"A":"36","nl":"1","avg":"234.375","mn":"234.375","mx":"234.375","uo":"1","u1":"1","xmn":"3","ymn":"3","Ep":"234.375","Ea0":"234.375","phi":"9666.438934","share":"1.163820521","g50":"19.28727857","minreq":"117.1875","short":"0","okem":"1","okuo":"1"}` | `{"A":"36","nl":"1","avg":"234.375","mn":"234.375","mx":"234.375","uo":"1","u1":"1","xmn":"3","ymn":"3","Ep":"234.375","Ea0":"234.375","phi":"9666.438934","share":"1.163820521","g50":"19.28727857","minreq":"117.1875","short":"0","okem":"1","okuo":"1"}` |

## Limitations: what is not checked

- Light reflected from walls, floor and ceiling (only direct light is counted), obstructions, tilted or aimed luminaires, luminaires that differ from one another, and any real candela table: the intensity is the fitted pattern I0 cos^m(g), the same in every plane round the vertical.
- The required average illuminance and uniformity themselves, and whether the calculation grid, the task area and the area edge follow a standard or specification: they are the user's figures and choices, and no lighting standard is applied.
- Glare, colour rendering, flicker, the size of the luminaire (each is treated as a point source), the maintenance factor of the installation (it is the user's figure), and any road, sports or floodlighting layout rules.

## Open evidence gaps

- None recorded.
