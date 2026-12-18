# ECVR: PWM Inverter Calculator (Modulation Index, Output Voltage and Carrier Harmonics)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pwm-inverter |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/pwm-inverter/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 8f279d4746d42edb (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Frequency modulation ratio mf = fc / f1     Amplitude modulation index ma = reference peak / carrier peak\nFundamental (peak): half bridge ma Vdc / 2     full bridge ma Vdc     three-phase bridge ma Vdc / 2 per phase, line to line (√3 / 2) ma Vdc = 0.612 ma Vdc RMS\nLinear range: ma ≤ 1 (sinusoidal reference);  ma ≤ 2 / √3 = 1.1547 (third-harmonic injection or space-vector PWM)\nCarrier harmonics (sinusoidal reference, natural sampling): amplitude / fundamental = 4 / (π m ma) × J_n (m π ma / 2) at the frequency m fc ± n f1, when m + n is odd\nUnipolar full bridge: only odd n (no groups at mf, mf ± 2, 3mf).  Three-phase line voltage: none where n is a multiple of 3 (no groups at mf, 2mf ± 3, 3mf)\nLoad: Z = √(R² + (2π f L)²) at each frequency, I = V / Z, P = (phases) R I² |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Modulation indices ma=Vcontrol/Vtri, mf=fc/f1; fundamental amplitude ma·Vdc/2 (linear range). |
| Reference | Frequency modulation ratio mf = fc / f1 Amplitude modulation index ma = reference peak / carrier peak\nFundamental (peak): half bridge ma Vdc / 2 full bridge ma Vdc three-phase bridge ma Vdc / 2 per phase, line to line (√3 / 2) ma Vdc = 0.612 ma Vdc RMS\nLinear range: ma ≤ 1 (sinusoidal reference); ma ≤ 2 / √3 = 1.1547 (third-harmonic injection or space-vector PWM)\nCarrier harmonics (sinusoidal reference, natural sampling): amplitude / fundamental = 4 / (π m ma) × J_n (m π ma / 2) at the frequency m fc ± n f1, when m + n is odd\nUnipolar full bridge: only odd n (no groups at mf, mf ± 2, 3mf). Three-phase line voltage: none where n is a multiple of 3 (no groups at mf, 2mf ± 3, 3mf)\nLoad: Z = √(R² + (2π f L)²) at each frequency, I = V / Z, P = (phases) R I² |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook power-electronics theory (sinusoidal PWM with natural sampling: modulation index and frequency ratio, fundamental output voltage, carrier harmonics from the double Fourier series, series R-L load current); no governing standard for the calculation. Converter and drive product standards, harmonic emission limits (for example IEC 61000-3-2 and IEEE 519) and switch ratings are not applied here |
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

- A voltage-source inverter with ideal switches (no dead time, no switch drop) and a constant DC bus, a triangular carrier and natural sampling (the reference is compared with the carrier continuously), so the fundamental follows ma exactly in the linear range
- The carrier harmonics are those of the double Fourier series of a naturally sampled sinusoidal PWM wave (Bessel functions J_n). They are the sidebands of the carrier and its multiples, and they are tabulated for the sinusoidal reference only: with third-harmonic injection or space-vector PWM the sideband sizes differ a little and are not calculated, and the harmonic and distortion outputs show a dash
- Each listed group is a harmonic at m fc ± n f1. The two sidebands of a group (± n) have the same size, which is shown once; the distortion output adds all the components of the six listed groups (the smaller groups at 4mf and above are not included), so it is a lower bound on the true distortion
- At a low mf the groups come close in frequency and can fall on the same harmonic, where their sizes add as phasors and the single-group figure is no longer the harmonic at that frequency; this is flagged below mf = 9. Synchronised PWM with a whole, odd mf (an odd multiple of 3 for a three-phase bridge) keeps the waveform symmetrical, with no even harmonics and no DC; a fractional mf gives sub-harmonics that are not calculated
- The load is a series R-L in each phase (star-connected, isolated neutral, for the three-phase bridge, so the carrier groups that are in phase in the three legs, a multiple of 3 at the sideband order, drive no current). The load current is found at each harmonic from V / Z and added in quadrature; the overmodulation range, dead time, switch losses and DC bus ripple are not included

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| topo | Inverter circuit | choice | 4 | one of 1, 2, 3, 4 |
| mod | Reference wave | choice | 1 | one of 1, 2 |
| Vdc | DC bus voltage Vdc | V | 600 | > 0, no maximum |
| ma | Amplitude modulation index ma | (none) | 0.8 | > 0, <= 2 |
| fc | Carrier (switching) frequency fc | Hz | 1950 | > 0, no maximum |
| f1 | Output (fundamental) frequency f1 | Hz | 50 | > 0, no maximum |
| R | Load resistance per phase R | Ω | 5 | > 0, no maximum |
| L | Load inductance per phase L | mH | 10 | >= 0, no maximum |

## Output units

- mf: Frequency modulation ratio mf = fc / f1
- lim: Largest ma in the linear range
- V1pk: Fundamental output voltage, peak (one phase to the load neutral for a three-phase bridge) (V)
- V1: Fundamental output voltage, RMS (same voltage) (V)
- VLL: Fundamental line-to-line voltage, RMS (three-phase bridge) (V)
- Vmax: Fundamental RMS at the end of the linear range (line to line for a three-phase bridge) (V)
- h1: Harmonic at mf, as % of the fundamental
- h2: Harmonic at mf ± 2 (each of the two), as % of the fundamental
- h3: Harmonic at 2mf ± 1 (each of the two), as % of the fundamental
- h4: Harmonic at 2mf ± 3 (each of the two), as % of the fundamental
- h5: Harmonic at 3mf, as % of the fundamental
- h6: Harmonic at 3mf ± 2 (each of the two), as % of the fundamental
- thd: Voltage distortion of the listed carrier groups, as % of the fundamental
- Z1: Load impedance at the fundamental |R + j 2π f1 L| (Ω)
- phi: Load angle at the fundamental (degrees)
- I1: Fundamental load current, RMS per phase (A)
- Ih: Load current of the listed carrier groups, RMS per phase (A)
- It: Total load current, RMS per phase (fundamental plus listed groups) (A)
- P: Load power R I² (all phases) from the total current (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 34 of 34 passed (17 reference, 5 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 51 of 51 passed |
| ETAF boundary, invalid and extreme tests | 22 of 22 passed (3 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 51)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"topo":1,"mod":1,"Vdc":110,"ma":0.485,"fc":2700,"f1":100,"R":36.1,"L":34.42}` | `{"mf":"27","lim":"1","V1pk":"26.675","V1":"18.86207339","Vmax":"38.89087297","Z1":"42.0823619","phi":"30.92490694","I1":"0.4482180309","h1":"225.7914976","h2":"18.14127441","h3":"73.65552","h4":"8.348556308","h5":"5.546414789","h6":"35.99095635","thd":"255.4430283","Ih":"0.07540641995","It":"0.4545168109","P":"7.457737683"}` | `{"mf":"27","lim":"1","V1pk":"26.675","V1":"18.86207339","Vmax":"38.89087297","Z1":"42.0823619","phi":"30.92490694","I1":"0.4482180309","h1":"225.7914976","h2":"18.14127441","h3":"73.65552","h4":"8.348556308","h5":"5.546414789","h6":"35.99095635","thd":"255.4430283","Ih":"0.07540641995","It":"0.4545168109","P":"7.457737683"}` |
| `{"topo":3,"mod":1,"Vdc":48,"ma":0.155,"fc":1025,"f1":25,"R":13.72,"L":47.03}` | `{"mf":"41","lim":"1","V1pk":"7.44","V1":"5.260874452","Vmax":"33.9411255","Z1":"15.58245466","phi":"28.2999879","I1":"0.3376152581","h1":"0","h2":"0","h3":"97.06517384","h4":"0.9734332145","h5":"0","h6":"0","thd":"137.277788","Ih":"0.01192161215","It":"0.337825676","P":"1.56581129"}` | `{"mf":"41","lim":"1","V1pk":"7.44","V1":"5.260874452","Vmax":"33.9411255","Z1":"15.58245466","phi":"28.2999879","I1":"0.3376152581","h1":"0","h2":"0","h3":"97.06517384","h4":"0.9734332145","h5":"0","h6":"0","thd":"137.277788","Ih":"0.01192161215","It":"0.337825676","P":"1.56581129"}` |
| `{"topo":4,"mod":1,"Vdc":540,"ma":0.5,"fc":4950,"f1":50,"R":5,"L":10}` | `{"mf":"99","lim":"1","V1pk":"135","V1":"95.45941546","Vmax":"330.6811153","Z1":"5.90504906","phi":"32.14190764","I1":"16.16572775","VLL":"165.3405576","h1":"0","h2":"18.64489264","h3":"72.17028449","h4":"0","h5":"0","h6":"35.96797643","thd":"117.0459509","Ih":"0.1838422838","It":"16.16677308","P":"3920.468276"}` | `{"mf":"99","lim":"1","V1pk":"135","V1":"95.45941546","Vmax":"330.6811153","Z1":"5.90504906","phi":"32.14190764","I1":"16.16572775","VLL":"165.3405576","h1":"0","h2":"18.64489264","h3":"72.17028449","h4":"0","h5":"0","h6":"35.96797643","thd":"117.0459509","Ih":"0.1838422838","It":"16.16677308","P":"3920.468276"}` |

## Limitations: what is not checked

- The DC bus, the carrier and output frequencies and the load values themselves: they decide the result and come from your design.
- Dead time, switch voltage drop and switching loss, DC bus ripple, and the overmodulation range above the linear limit; the harmonic groups above 3mf and the sub-harmonics of a fractional mf.
- The carrier harmonics of third-harmonic injection and space-vector PWM (only the fundamental is given for those), a measured waveform, and harmonic emission limits such as IEC 61000-3-2 and IEEE 519, which are not applied here.

## Open evidence gaps

- None recorded.
