# ECVR: AGL Light Intensity at Distance (Allard's Law)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-light-intensity-distance |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-light-intensity-distance/ |
| Risk category | B (Engineering): Airport lighting design and energy quantities. [rule: division 35] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | 385b8a6aa166b3df (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E = I × T / d²     T = exp(−σ d)     σ = ln(20) / MOR |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Illuminance E=I·T/d² with atmospheric transmissivity T=exp(−σd); meteorological optical range defines σ=ln(20)/MOR (5% contrast threshold). |
| Reference | E = I × T / d² T = exp(−σ d) σ = ln(20) / MOR |
| Method basis | textbook |
| Standard and edition | Not applicable: Allard’s law is an optical visibility relationship. This calculator is not an ICAO/DGCA RVR observation system or an approved RVR calculation; no AGL electrical standard governs the simplified illuminance-at-distance equation. |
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

- Point source seen head-on
- Uniform atmosphere along the path
- MOR is defined at 5% transmissivity (ln 20 = 2.9957)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Intensity toward the observer (cd) | (none) | 10000 | > 0, no maximum |
| d | Distance to the light | m | 300 | > 0, no maximum |
| mor | Meteorological optical range (MOR) | m | 800 | > 0, no maximum |

## Output units

- E: Illuminance at the eye (lux)
- Ec: Illuminance in clear air (lux)
- T: Atmospheric transmissivity over the path (%)
- sig: Extinction coefficient (per km)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (5 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 20 of 20 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 20)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":293248,"d":790.7,"mor":4258}` | `{"E":"0.2689140849","Ec":"0.4690418361","T":"57.33264375","sig":"0.7035538454"}` | `{"E":"0.2689140849","Ec":"0.4690418361","T":"57.33264375","sig":"0.7035538454"}` |
| `{"I":221959,"d":2819.1,"mor":2315}` | `{"E":"0.0007273067223","Ec":"0.02792876915","T":"2.604148856","sig":"1.294052818"}` | `{"E":"0.0007273067223","Ec":"0.02792876915","T":"2.604148856","sig":"1.294052818"}` |
| `{"I":56286,"d":1555,"mor":3200}` | `{"E":"0.005429006181","Ec":"0.02327767496","T":"23.3228026","sig":"0.9361663355"}` | `{"E":"0.005429006181","Ec":"0.02327767496","T":"23.3228026","sig":"0.9361663355"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
