# ECVR: Solar Inverter Sizing Calculator (DC to AC Ratio, String Voltage Windows, Input Current and Clipping)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | solar-inverter-sizing |
| Calculator version | 1.0.0 |
| Division | 25 Solar PV |
| Public page | /calculators/solar-inverter-sizing/ |
| Risk category | B (Engineering): Photovoltaic sizing and yield. [rule: division 25] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | ae552e88c31196c8 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Pdc = Ns × Np × Pm     r = Pdc / Pac     Pac(target) = Pdc / r(target)\nVoc(cold) = Ns × Voc × (1 + tcVoc × (Tmin − 25))     Vmp(hot) = Ns × Vmp × (1 + tcVmp × (Tmax − 25))     Vmp(cold) = Ns × Vmp × (1 + tcVmp × (Tmin − 25))\nIsc(input) = ceil(Np / MPPT inputs) × Isc     Peak AC = Pdc × k × η     Clipped = (Peak AC − Pac) / Peak AC |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): DC/AC ratio=Pdc/Pac; string voltage window against MPPT limits; clipping estimate. |
| Reference | Pdc = Ns × Np × Pm r = Pdc / Pac Pac(target) = Pdc / r(target)\nVoc(cold) = Ns × Voc × (1 + tcVoc × (Tmin − 25)) Vmp(hot) = Ns × Vmp × (1 + tcVmp × (Tmax − 25)) Vmp(cold) = Ns × Vmp × (1 + tcVmp × (Tmin − 25))\nIsc(input) = ceil(Np / MPPT inputs) × Isc Peak AC = Pdc × k × η Clipped = (Peak AC − Pac) / Peak AC |
| Method basis | textbook |
| Standard and edition | IEC 62548-1, 2023 + AMD1:2025, consolidated version (public scope screened; licensed clause review pending) |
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
| Standards Referenced | Yes |

## Assumptions

- Identical modules in every string, all strings of the same length, one orientation
- The temperature coefficients are linear and the cold and hot cell temperatures are your data
- The short-circuit current is the module STC value; extra current from high irradiance or reflection is not added, so check the inverter data sheet and your code for the margin required
- The peak output fraction and the efficiency are user data; the clipped share is for the peak instant only, not a yearly energy loss, which needs an irradiance profile
- The 1.0 and 1.5 ratio flags are common practice guidelines, not requirements of a standard
- Not checked: string fuse and cable sizing, DC protection and isolation, maximum current per MPPT input at the maximum power point, inverter derating with temperature or altitude, grid-code limits and export limits

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Pm | Module rated power (STC) | W | 550 | > 0, no maximum |
| Ns | Modules in series per string | (none) | 12 | >= 1, no maximum |
| Np | Strings in the array (in parallel) | (none) | 2 | >= 1, no maximum |
| Voc | Module open-circuit voltage (STC) | V | 49.5 | > 0, no maximum |
| tcVoc | Voc temperature coefficient (%/°C) | (none) | -0.28 | >= -1, <= 0 |
| Vmp | Module maximum-power voltage (STC) | V | 41.5 | > 0, no maximum |
| tcVmp | Vmp temperature coefficient (%/°C) | (none) | -0.3 | >= -1, <= 0 |
| Isc | Module short-circuit current (STC) | A | 13.9 | > 0, no maximum |
| Tmin | Lowest cell temperature (°C) | (none) | -5 | >= -60, <= 25 |
| Tmax | Highest cell temperature (°C) | (none) | 70 | >= 25, <= 120 |
| Pac | Inverter AC rating | kW | 10 | > 0, no maximum |
| Vdcmax | Inverter maximum DC input voltage | V | 1000 | > 0, no maximum |
| Vlo | MPPT window: lowest voltage | V | 200 | > 0, no maximum |
| Vhi | MPPT window: highest voltage | V | 800 | > 0, no maximum |
| nm | MPPT inputs | (none) | 2 | >= 1, no maximum |
| Ilim | Maximum short-circuit current per MPPT input | A | 18 | > 0, no maximum |
| eta | Inverter efficiency at high load (fraction) | (none) | 0.98 | > 0, <= 1 |
| k | Peak array output as a fraction of its STC rating | (none) | 0.85 | > 0, <= 1.3 |
| rt | Target DC to AC ratio | (none) | 1.25 | > 0, no maximum |

## Output units

- Pdc: Array rating (modules × rated power) (kW)
- nmod: Number of modules
- r: DC to AC ratio (array / inverter)
- Pt: Inverter AC rating for the target ratio (kW)
- Pa: Largest array for this inverter at the target ratio (kW)
- Vc: String open-circuit voltage at the lowest temperature (V)
- Nmax: Most modules per string for the maximum DC voltage
- Vh: String maximum-power voltage at the highest temperature (V)
- Vk: String maximum-power voltage at the lowest temperature (V)
- spi: Strings on the busiest MPPT input
- Iin: Short-circuit current on that input (A)
- Pk: AC output at the assumed peak (before clipping) (kW)
- ld: Inverter loading at the assumed peak (%)
- clip: Share of peak power clipped (%)
- thr: Array output, as % of its rating, at which the inverter reaches its rating

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 56 of 56 passed (9 reference, 9 unit, 38 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 36 of 36 passed |
| ETAF boundary, invalid and extreme tests | 74 of 74 passed (19 boundary, 19 extreme, 35 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 36)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Pm":600,"Ns":18,"Np":6,"Voc":41.52,"tcVoc":-0.227,"Vmp":35.88,"tcVmp":-0.39,"Isc":15.44,"Tmin":-19,"Tmax":86,"Pac":39.5,"Vdcmax":600,"Vlo":277,"Vhi":598,"nm":2,"Ilim":24.5,"eta":0.958,"k":0.9,"rt":1.02}` | `{"Pdc":"64.8","nmod":"108","r":"1.640506329","Pt":"63.52941176","Pa":"40.29","Vc":"822.0063168","Nmax":"13","Vh":"492.194664","Vk":"756.666144","spi":"3","Iin":"46.32","Pk":"55.87056","ld":"141.4444557","thr":"63.62921725","clip":"29.30086972"}` | `{"Pdc":"64.8","nmod":"108","r":"1.640506329","Pt":"63.52941176","Pa":"40.29","Vc":"822.0063168","Nmax":"13","Vh":"492.194664","Vk":"756.666144","spi":"3","Iin":"46.32","Pk":"55.87056","ld":"141.4444557","thr":"63.62921725","clip":"29.30086972"}` |
| `{"Pm":500,"Ns":8,"Np":5,"Voc":34.87,"tcVoc":-0.327,"Vmp":29.78,"tcVmp":-0.232,"Isc":11.79,"Tmin":-14,"Tmax":87,"Pac":23.5,"Vdcmax":600,"Vlo":221,"Vhi":475,"nm":1,"Ilim":15,"eta":0.98,"k":0.93,"rt":1.28}` | `{"Pdc":"20","nmod":"40","r":"0.8510638298","Pt":"15.625","Pa":"30.08","Vc":"314.5357688","Nmax":"15","Vh":"203.9715584","Vk":"259.7959552","spi":"5","Iin":"58.95","Pk":"18.228","ld":"77.56595745","thr":"119.8979592"}` | `{"Pdc":"20","nmod":"40","r":"0.8510638298","Pt":"15.625","Pa":"30.08","Vc":"314.5357688","Nmax":"15","Vh":"203.9715584","Vk":"259.7959552","spi":"5","Iin":"58.95","Pk":"18.228","ld":"77.56595745","thr":"119.8979592"}` |
| `{"Pm":400,"Ns":10,"Np":2,"Voc":41,"tcVoc":-0.3,"Vmp":34,"tcVmp":-0.33,"Isc":11.2,"Tmin":0,"Tmax":60,"Pac":12,"Vdcmax":600,"Vlo":150,"Vhi":550,"nm":1,"Ilim":20,"eta":0.97,"k":0.7,"rt":1}` | `{"Pdc":"8","nmod":"20","r":"0.6666666667","Pt":"8","Pa":"12","Vc":"440.75","Nmax":"13","Vh":"300.73","Vk":"368.05","spi":"2","Iin":"22.4","Pk":"5.432","ld":"45.26666667","thr":"154.6391753"}` | `{"Pdc":"8","nmod":"20","r":"0.6666666667","Pt":"8","Pa":"12","Vc":"440.75","Nmax":"13","Vh":"300.73","Vk":"368.05","spi":"2","Iin":"22.4","Pk":"5.432","ld":"45.26666667","thr":"154.6391753"}` |

## Limitations: what is not checked

- Yearly clipping loss or energy yield: the calculator works at one assumed peak instant and has no irradiance profile, tilt, shading or soiling model.
- The short-circuit current uplift for high irradiance or reflection, string fuse and DC cable sizing, DC isolation and protection, and the code or inverter data sheet margin on Voc; the data sheet limits and the code are the user's data.
- Inverter derating with temperature or altitude, the maximum current per MPPT input at the maximum power point, unequal strings or mixed orientations on one input, grid-code limits and export limits.

## Open evidence gaps

- None recorded.
