# ECVR: First-Order Differential Equation Solver (a dy/dt + b y = Step, Ramp or Sine Forcing, Transient and Steady State)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | first-order-ode |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/first-order-ode/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | d8380ea90a818144 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Equation: a dy/dt + b y = g(t)     y(0) = y₀     τ = a / b     Solution y = y_p(t) + C e^(−t/τ)     C = y₀ − y_p(0)\nStep g = F: y_p = F / b     Ramp g = F t: y_p = (F / b)(t − τ)     Sine g = F sin ωt: y_p = (F / b)(sin ωt − ωτ cos ωt) / (1 + ω²τ²)\nSlope: dy/dt = (g(t) − b y) / a     Sine steady state: amplitude (F / b) / √(1 + ω²τ²), lag arctan(ωτ)\nSettling into a band of p% of the transient: t = τ ln(100 / p)     Check: classical fourth-order Runge-Kutta on y′ = (g − b y) / a |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Particular plus homogeneous solution with C=y0−yp(0); τ=a/b. |
| Reference | Equation: a dy/dt + b y = g(t) y(0) = y₀ τ = a / b Solution y = y_p(t) + C e^(−t/τ) C = y₀ − y_p(0)\nStep g = F: y_p = F / b Ramp g = F t: y_p = (F / b)(t − τ) Sine g = F sin ωt: y_p = (F / b)(sin ωt − ωτ cos ωt) / (1 + ω²τ²)\nSlope: dy/dt = (g(t) − b y) / a Sine steady state: amplitude (F / b) / √(1 + ω²τ²), lag arctan(ωτ)\nSettling into a band of p% of the transient: t = τ ln(100 / p) Check: classical fourth-order Runge-Kutta on y′ = (g − b y) / a |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook first-order linear differential equation (integrating factor, particular and complementary solution, step, ramp and sine response, fourth-order Runge-Kutta check); no governing standard, so this is a scope screen to confirm. |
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

- A first-order linear equation with constant coefficients a and b, both above zero, and one forcing of the three forms shown. Sums of forcings, a switched forcing, a variable coefficient or a nonlinear term are not handled
- The unit of time is whatever you use for a / b and t; the values y, F and y(0) share one unit set by the physical quantity. The solver does not convert units
- The ramp never settles: its forced part keeps growing with t, so the settling time refers to the transient only. The output follows the input ramp with a lag in time equal to τ
- The sine response is the full solution from t = 0, transient and steady state together; the steady-state amplitude and phase lag describe it after the transient has died away
- The Runge-Kutta check uses 4000 equal steps from 0 to t. It is a numerical cross-check of the closed form, not a second method for stiff or very long runs, and a long time with a fast sine can make it differ without the closed form being wrong

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| ft | Forcing g(t) on the right-hand side | choice | 1 | one of 1, 2, 3 |
| a | Coefficient a of dy/dt | (none) | 2 | > 0, no maximum |
| b | Coefficient b of y | (none) | 4 | > 0, no maximum |
| F | Size F of the forcing | (none) | 12 | no minimum, no maximum |
| w | Angular frequency ω of the sine (rad per unit of time) | (none) | 2 | >= 0, no maximum |
| y0 | Starting value y(0) | (none) | 0 | no minimum, no maximum |
| t | Time t at which to read the solution | (none) | 1 | >= 0, no maximum |
| band | Settling band for the transient (% of its starting size) | (none) | 2 | > 0, < 100 |

## Output units

- tau: Time constant τ = a / b
- yp: Forced (particular) part at time t
- ytr: Transient (decaying) part at time t
- yt: Solution y(t)
- dydt: Slope dy/dt at time t
- gt: Forcing g(t) at time t
- C: Transient size at t = 0, y(0) minus the forced part at 0
- yinf: Final value F / b (step only)
- amp: Steady-state amplitude (sine only)
- lag: Phase lag of the output behind the sine (degrees, sine only)
- tset: Time for the transient to settle into the band
- rk4: Check: y(t) by 4000 Runge-Kutta steps
- dy: Check: difference between the Runge-Kutta value and the closed form

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 21 of 21 passed (9 reference, 0 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 66 of 66 passed |
| ETAF boundary, invalid and extreme tests | 23 of 23 passed (3 boundary, 7 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 66)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"ft":1,"a":13.574,"b":10.289,"F":3.66,"w":1.448,"y0":-10.55,"t":6.924,"band":2}` | `{"tau":"1.31927301","yp":"0.3557197007","ytr":"-0.05732275139","yt":"0.2983969493","dydt":"0.04345025704","gt":"3.66","C":"-10.9057197","tset":"5.161026366","yinf":"0.3557197007"}` | `{"tau":"1.31927301","yp":"0.3557197007","ytr":"-0.05732275139","yt":"0.2983969493","dydt":"0.04345025704","gt":"3.66","C":"-10.9057197","tset":"5.161026366","yinf":"0.3557197007"}` |
| `{"ft":3,"a":4.771,"b":11.029,"F":9.58,"w":1.829,"y0":0.38,"t":2.3351,"band":1}` | `{"tau":"0.4325868166","yp":"-0.3023846172","ytr":"0.003632588377","yt":"-0.2987520288","dydt":"-1.124814676","gt":"-8.661426947","C":"0.8026646785","tset":"1.992135911","amp":"0.6811914237","lag":"38.35109041"}` | `{"tau":"0.4325868166","yp":"-0.3023846172","ytr":"0.003632588377","yt":"-0.2987520288","dydt":"-1.124814676","gt":"-8.661426947","C":"0.8026646785","tset":"1.992135911","amp":"0.6811914237","lag":"38.35109041"}` |
| `{"ft":2,"a":4,"b":2,"F":-6,"w":2,"y0":7,"t":6,"band":10}` | `{"tau":"2","yp":"-12","ytr":"0.04978706837","yt":"-11.95021293","dydt":"-3.024893534","gt":"-36","C":"1","tset":"4.605170186"}` | `{"tau":"2","yp":"-12","ytr":"0.04978706837","yt":"-11.95021293","dydt":"-3.024893534","gt":"-36","C":"1","tset":"4.605170186"}` |

## Limitations: what is not checked

- Sums of forcings, switched or piecewise forcing, a variable coefficient, a negative b (growth) and any nonlinear or higher-order equation; a circuit with two storage elements needs the second-order tools.
- Units: the solver works in one consistent set and does not convert them. Component values and the circuit equation that gives a and b are the user's responsibility.
- Stiff or very long numerical runs; the Runge-Kutta line is a cross-check on the closed form, not a general ODE integrator.

## Open evidence gaps

- None recorded.
