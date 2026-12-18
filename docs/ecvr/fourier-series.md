# ECVR: Fourier Series Calculator (Harmonics, DC, RMS and THD of Square, Triangle, Sawtooth, Rectified and Pulse Waves)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | fourier-series |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/fourier-series/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 8e45f8a1d02d1b73 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | f(t) = a0 + Σ [ a_n cos(2π n f t) + b_n sin(2π n f t) ],  c_n = √(a_n² + b_n²)\nSquare:  b_n = 4A / (n π) for odd n;  a0 = 0;  RMS = A\nTriangle:  b_n = (8A / (n² π²)) (−1)^((n−1)/2) for odd n;  RMS = A / √3\nSawtooth:  b_n = (2A / (n π)) (−1)^(n+1);  RMS = A / √3\nHalf-wave rectified sine:  a0 = A / π,  b_1 = A / 2,  a_n = −2A / (π (n² − 1)) for even n;  RMS = A / 2\nFull-wave rectified sine (period of the output):  a0 = 2A / π,  a_n = −4A / (π (4 n² − 1));  RMS = A / √2\nPulse train (duty D, centred):  a0 = A D,  a_n = 2A sin(n π D) / (n π);  RMS = A √D\nAC RMS = √(RMS² − a0²);  THD = √(RMS² − a0² − c1² / 2) / (c1 / √2) × 100;  AC power share of N harmonics = Σ c_k² / 2 / (RMS² − a0²) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Coefficients from the Euler-Fourier integrals of each waveform; RMS by Parseval; THD=√(Σcn²,n>1)/c1. |
| Reference | f(t) = a0 + Σ [ a_n cos(2π n f t) + b_n sin(2π n f t) ], c_n = √(a_n² + b_n²)\nSquare: b_n = 4A / (n π) for odd n; a0 = 0; RMS = A\nTriangle: b_n = (8A / (n² π²)) (−1)^((n−1)/2) for odd n; RMS = A / √3\nSawtooth: b_n = (2A / (n π)) (−1)^(n+1); RMS = A / √3\nHalf-wave rectified sine: a0 = A / π, b_1 = A / 2, a_n = −2A / (π (n² − 1)) for even n; RMS = A / 2\nFull-wave rectified sine (period of the output): a0 = 2A / π, a_n = −4A / (π (4 n² − 1)); RMS = A / √2\nPulse train (duty D, centred): a0 = A D, a_n = 2A sin(n π D) / (n π); RMS = A √D\nAC RMS = √(RMS² − a0²); THD = √(RMS² − a0² − c1² / 2) / (c1 / √2) × 100; AC power share of N harmonics = Σ c_k² / 2 / (RMS² − a0²) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook Fourier analysis of ideal periodic waveforms (trigonometric series, RMS by Parseval, THD from the exact RMS); no governing standard for the calculation (harmonic limits such as IEC 61000-3-2 or IEEE 519 are not applied) |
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

- The waveform is ideal, periodic and exactly the shape named, with no rise time, droop or noise
- The time origin is the one stated for each waveform (the square, triangle and sawtooth start at 0 and rise; the pulse is centred on t = 0; the half-wave rectified sine starts at its zero crossing)
- THD is taken over all harmonics, from the exact RMS, and is relative to the fundamental; the DC term is not counted as distortion
- At a jump of the waveform the exact value is shown as the midpoint of the jump, and a partial sum overshoots near a jump by about 9% of the jump however many harmonics are added (the Gibbs phenomenon)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| wave | Waveform | choice | 0 | one of 0, 1, 2, 3, 4, 5 |
| A | Peak amplitude A | (none) | 10 | > 0, no maximum |
| f | Frequency f (Hz) | (none) | 50 | > 0, no maximum |
| D | Duty cycle D of the pulse train (%) | (none) | 25 | no minimum, no maximum |
| n | Harmonic number n to inspect (1 = fundamental) | (none) | 3 | no minimum, no maximum |
| N | Number of harmonics N in the partial sum | (none) | 9 | no minimum, no maximum |
| t | Time t for the partial sum (ms) | (none) | 2 | >= 0, no maximum |

## Output units

- a0: DC (average) value a0
- rms: RMS value
- acrms: AC RMS value (without the DC term)
- c1: Fundamental amplitude c1
- an: Cosine coefficient a_n of the chosen harmonic
- bn: Sine coefficient b_n of the chosen harmonic
- cn: Amplitude c_n of the chosen harmonic
- cpct: Chosen harmonic as % of the fundamental
- thd: Total harmonic distortion, all harmonics (%)
- pshare: AC power carried by harmonics 1 to N (%)
- SN: Partial sum of the first N harmonics at time t
- fx: Exact waveform value at time t
- err: Partial sum minus exact value

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 23 of 23 passed (14 reference, 0 unit, 9 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 58 of 58 passed |
| ETAF boundary, invalid and extreme tests | 17 of 17 passed (1 boundary, 6 extreme, 9 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 58)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"wave":0,"A":39.436,"f":60,"D":25,"n":14,"N":21,"t":5.983115}` | `{"rms":"39.436","acrms":"39.436","c1":"50.21147469","thd":"48.34258476","pshare":"98.15906175","SN":"38.22995819","fx":"39.436","err":"-1.206041808"}` | `{"rms":"39.436","acrms":"39.436","c1":"50.21147469","thd":"48.34258476","pshare":"98.15906175","SN":"38.22995819","fx":"39.436","err":"-1.206041808"}` |
| `{"wave":3,"A":91.207,"f":10,"D":25,"n":15,"N":6,"t":34.083021}` | `{"a0":"29.03208979","rms":"45.6035","acrms":"35.16840876","c1":"45.6035","thd":"43.52361783","pshare":"99.93479724","SN":"76.40206799","fx":"76.75264084","err":"-0.3505728547"}` | `{"a0":"29.03208979","rms":"45.6035","acrms":"35.16840876","c1":"45.6035","thd":"43.52361783","pshare":"99.93479724","SN":"76.40206799","fx":"76.75264084","err":"-0.3505728547"}` |
| `{"wave":0,"A":10,"f":50,"D":25,"n":3,"N":9,"t":2}` | `{"rms":"10","acrms":"10","c1":"12.73239545","bn":"4.244131816","cn":"4.244131816","cpct":"33.33333333","thd":"48.34258476","pshare":"95.96047868","SN":"8.958887794","fx":"10","err":"-1.041112206"}` | `{"rms":"10","acrms":"10","c1":"12.73239545","bn":"4.244131816","cn":"4.244131816","cpct":"33.33333333","thd":"48.34258476","pshare":"95.96047868","SN":"8.958887794","fx":"10","err":"-1.041112206"}` |

## Limitations: what is not checked

- Any waveform that is not one of the six: a measured waveform, a waveform with rise time, droop, noise or a different time origin, or a sum of several waveforms.
- The Gibbs overshoot is only warned about, not corrected; a window or a different summation is not applied.
- The effect of the harmonics on a real circuit (harmonic currents in cables, transformers or capacitors, or resonance); the calculator gives the spectrum only.

## Open evidence gaps

- None recorded.
