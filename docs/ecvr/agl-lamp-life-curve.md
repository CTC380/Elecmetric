# ECVR: AGL Lamp Life at a Different Circuit Current

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-lamp-life-curve |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-lamp-life-curve/ |
| Risk category | B (Engineering): Airport lighting design and energy quantities. [rule: division 35] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | ca8d333a0b4e3d9a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Life = T1 × (I / I1)^(−m)     m = ln(T2 / T1) / ln(I1 / I2)     Replacements per year = n × H / T3 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Life ∝ I^(−m); the exponent m follows from two known life/current points as m=ln(T2/T1)/ln(I1/I2). Replacements per year are lamps × hours / life. |
| Reference | Life = T1 × (I / I1)^(−m) m = ln(T2 / T1) / ln(I1 / I2) Replacements per year = n × H / T3 |
| Method basis | simplified: Empirical life-versus-current relationship; manufacturer curve governs |
| Standard and edition | Not applicable: Lamp life versus current is empirical and fitting-specific. The calculator interpolates manufacturer-provided life points; no universal AGL standard prescribes its exponent. |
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

- Life follows a power law in the circuit current between the points
- Rated life is an average, so some lamps fail earlier
- Operating hours are all at the evaluated current

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I1 | First data point: current | A | 6.6 | > 0, no maximum |
| T1 | First data point: life | h | 1000 | > 0, no maximum |
| I2 | Second data point: current | A | 6.1 | > 0, no maximum |
| T2 | Second data point: life | h | 2000 | > 0, no maximum |
| I3 | Current to evaluate | A | 5.2 | > 0, no maximum |
| n | Fittings on the circuit | (none) | 60 | >= 1, <= 500 |
| H | Hours of operation per year | (none) | 4380 | > 0, <= 8760 |

## Output units

- m: Life exponent m
- T3: Life at the evaluated current (h)
- rt: Life relative to the first point
- rep: Lamp replacements per year

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 21 of 21 passed (2 reference, 5 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 25 of 25 passed |
| ETAF boundary, invalid and extreme tests | 27 of 27 passed (5 boundary, 7 extreme, 14 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 25)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I1":5.24,"T1":231,"I2":5.5,"T2":1750,"I3":2.93,"n":241,"H":4380}` | `{"m":"-41.81490361","T3":"6.410148554e-9","rt":"2.774956084e-11","rep":"164673250700000"}` | `{"m":"-41.81490361","T3":"6.410148554e-9","rt":"2.774956084e-11","rep":"164673250700000"}` |
| `{"I1":6.5,"T1":3132,"I2":3.17,"T2":4469,"I3":5.62,"n":189,"H":4380}` | `{"m":"0.4950667765","T3":"3365.879837","rt":"1.074674277","rep":"245.9446089"}` | `{"m":"0.4950667765","T3":"3365.879837","rt":"1.074674277","rep":"245.9446089"}` |
| `{"I1":4.24,"T1":1345,"I2":5,"T2":2544,"I3":2.55,"n":115,"H":8760}` | `{"m":"-3.865625545","T3":"188.4052106","rt":"0.1400782235","rep":"5346.985876"}` | `{"m":"-3.865625545","T3":"188.4052106","rt":"0.1400782235","rep":"5346.985876"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
