# ECVR: RC and RL Time Constant Calculator (Charging, Discharging and Step Response)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | rc-rl-transient |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/rc-rl-transient/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 77a206c7d0c42d48 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | RC: τ = R × C     RL: τ = L / R     Fraction of the change done after time t: f = 1 − e^(−t/τ)\nOutput y(t) = y₀ + (y_final − y₀) × f     RC charging: y₀ = 0, y_final = V     RC discharging: y₀ = V, y_final = 0     RL step: y₀ = 0, y_final = V / R     RL decay: y₀ = I₀, y_final = 0\nTime to reach a share p of the change: t = −τ ln(1 − p/100)     Half-time = τ ln 2     10 to 90% time = τ ln 9     99% time = τ ln 100\nCompanion: RC current = (V − v_C)/R when charging, v_C/R when discharging; RL inductor voltage = V − R i for the step, R i for the decay     Energy: ½ C v_C² or ½ L i² |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Solution of first-order ODE: v=V(1−e^(−t/τ)); τ=RC or L/R. |
| Reference | RC: τ = R × C RL: τ = L / R Fraction of the change done after time t: f = 1 − e^(−t/τ)\nOutput y(t) = y₀ + (y_final − y₀) × f RC charging: y₀ = 0, y_final = V RC discharging: y₀ = V, y_final = 0 RL step: y₀ = 0, y_final = V / R RL decay: y₀ = I₀, y_final = 0\nTime to reach a share p of the change: t = −τ ln(1 − p/100) Half-time = τ ln 2 10 to 90% time = τ ln 9 99% time = τ ln 100\nCompanion: RC current = (V − v_C)/R when charging, v_C/R when discharging; RL inductor voltage = V − R i for the step, R i for the decay Energy: ½ C v_C² or ½ L i² |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook circuit identity (first-order step response of a resistor with a capacitor or an inductor, tau = RC or L/R, exponential charge, discharge, rise and decay); no governing standard |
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

- Ideal resistor and an ideal capacitor or inductor; all loss is in R. A real inductor has winding resistance, which belongs in R, and a real capacitor has leakage and ESR
- One time constant: a single resistor with a single capacitor or inductor, a constant source and a switch that operates at t = 0. A network with several storage elements needs the second-order or a circuit simulator
- RC charging starts from an uncharged capacitor and the RL step starts from zero current; the discharge and decay cases start from the value you enter
- The RL decay case assumes the current is carried by R after the switch operates (a freewheel path). It does not model an inductor being opened with no path, where the voltage is set by arcing or a snubber, not by R
- The corner frequency 1 / (2πτ) is the cutoff of the equivalent first-order low-pass or high-pass filter; it is a property of τ and is given for convenience
- The companion value is the magnitude: the resistor current in the RC cases, the inductor voltage in the RL cases

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| typ | Circuit and event | choice | 1 | one of 1, 2, 3, 4 |
| R | Resistance R | kΩ | 1 | > 0, no maximum |
| C | Capacitance C (RC cases) | µF | 1 | > 0, no maximum |
| L | Inductance L (RL cases) | H | 1 | > 0, no maximum |
| V | Source voltage, or starting capacitor voltage | V | 10 | no minimum, no maximum |
| I0 | Starting inductor current (RL decay case) | A | 0.01 | no minimum, no maximum |
| t | Time at which to read the output | ms | 2 | >= 0, no maximum |
| pl | Level to find the time for, as a percentage of the total change | (none) | 90 | > 0, < 100 |

## Output units

- tau: Time constant τ (RC or L/R) (ms)
- fc: Corner frequency 1 / (2πτ) (Hz)
- y0: Starting value of the output (V for RC, A for RL)
- yfin: Final value of the output (V for RC, A for RL)
- yt: Output at the chosen time (V for RC, A for RL)
- pct: Share of the change completed at that time (%)
- z: Companion at that time: resistor current (A) for RC, inductor voltage (V) for RL, magnitude
- en: Energy stored at that time (½CV² or ½LI²) (mJ)
- tlev: Time to complete the chosen percentage of the change (ms)
- thalf: Half-time (50% of the change, 0.693 τ) (ms)
- t1090: 10 to 90% rise or fall time (2.197 τ) (ms)
- t99: Time to complete 99% of the change (4.605 τ) (ms)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (7 reference, 6 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 22 of 22 passed (2 boundary, 7 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"typ":1,"R":82.398,"C":1350.67,"L":0.078,"V":322.95,"I0":34.58,"t":474354.790781,"pl":18}` | `{"tau":"111292.5067","fc":"0.001430059829","yfin":"322.95","yt":"318.3993834","pct":"98.59092224","z":"0.00005522727057","en":"68464.22463","tlev":"22086.10242","thalf":"77142.08721","t1090":"244534.6309","t99":"512520.9337"}` | `{"tau":"111292.5067","fc":"0.001430059829","yfin":"322.95","yt":"318.3993834","pct":"98.59092224","z":"0.00005522727057","en":"68464.22463","tlev":"22086.10242","thalf":"77142.08721","t1090":"244534.6309","t99":"512520.9336"}` |
| `{"typ":1,"R":27.045,"C":1987.1,"L":15.724,"V":249.63,"I0":8.785,"t":313429.000422,"pl":80}` | `{"tau":"53741.1195","fc":"0.002961511494","yfin":"249.63","yt":"248.8981802","pct":"99.7068382","z":"0.00002705933778","en":"61550.72465","tlev":"86492.99518","thalf":"37250.50546","t1090":"118081.3086","t99":"247487.0013"}` | `{"tau":"53741.1195","fc":"0.002961511494","yfin":"249.63","yt":"248.8981802","pct":"99.7068382","z":"0.00002705933778","en":"61550.72465","tlev":"86492.99518","thalf":"37250.50546","t1090":"118081.3086","t99":"247487.0013"}` |
| `{"typ":4,"R":94.753,"C":292.06,"L":16.18,"V":272.84,"I0":4.778,"t":0.352456,"pl":5.4}` | `{"tau":"0.1707597649","fc":"932.0400694","y0":"4.778","yt":"0.606516167","pct":"87.30606599","z":"57469.22637","en":"2976.002454","tlev":"0.009479337295","thalf":"0.1183616496","t1090":"0.3751975522","t99":"0.7863777782"}` | `{"tau":"0.1707597649","fc":"932.0400694","y0":"4.778","yt":"0.606516167","pct":"87.30606599","z":"57469.22637","en":"2976.002454","tlev":"0.009479337295","thalf":"0.1183616496","t1090":"0.3751975522","t99":"0.7863777781"}` |

## Limitations: what is not checked

- Winding resistance, leakage, ESR, source impedance, saturation of the inductor and the switching behaviour of the contact or transistor: all loss is assumed to be in the single resistor R.
- An inductor opened with no current path (the voltage is then set by arcing or a snubber, not by R); only a decay through R is modelled.
- Circuits with more than one capacitor or inductor, and a source that is not constant. Use the RLC or second-order calculators or a circuit simulator.

## Open evidence gaps

- None recorded.
