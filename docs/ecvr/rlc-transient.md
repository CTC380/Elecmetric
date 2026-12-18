# ECVR: RLC Circuit Calculator (Step Response, Damping, Overshoot and Settling Time)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | rlc-transient |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/rlc-transient/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | a5ec4c2c23f98ce4 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Series: α = R / (2L).  Parallel: α = 1 / (2RC).  Both: ω₀ = 1/√(LC), ζ = α/ω₀, Q = 1/(2ζ)     Output y obeys y″ + 2α y′ + ω₀² y = ω₀² A, starting from rest     ζ < 1: y = A [1 − e^(−αt) (cos ω_d t + (α/ω_d) sin ω_d t)], ω_d = √(ω₀² − α²), overshoot = 100 e^(−πζ/√(1−ζ²))     ζ = 1: y = A [1 − (1 + αt) e^(−αt)]     ζ > 1: y = A [1 − (s₂ e^(s₁t) − s₁ e^(s₂t)) / (s₂ − s₁)], s = −α ± √(α² − ω₀²)     Critical R: series 2√(L/C), parallel ½√(L/C) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Second-order ODE; damping ratio from α/ω0 sets overdamped, critical or underdamped response. |
| Reference | Series: α = R / (2L). Parallel: α = 1 / (2RC). Both: ω₀ = 1/√(LC), ζ = α/ω₀, Q = 1/(2ζ) Output y obeys y″ + 2α y′ + ω₀² y = ω₀² A, starting from rest ζ < 1: y = A [1 − e^(−αt) (cos ω_d t + (α/ω_d) sin ω_d t)], ω_d = √(ω₀² − α²), overshoot = 100 e^(−πζ/√(1−ζ²)) ζ = 1: y = A [1 − (1 + αt) e^(−αt)] ζ > 1: y = A [1 − (s₂ e^(s₁t) − s₁ e^(s₂t)) / (s₂ − s₁)], s = −α ± √(α² − ω₀²) Critical R: series 2√(L/C), parallel ½√(L/C) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook circuit identity (second-order step response of an ideal RLC circuit, damping ratio, overshoot, settling time); no governing standard |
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

- Ideal L and C (no series resistance in the coil, no leakage in the capacitor); all losses are in R
- A single step from rest: the capacitor starts uncharged and the inductor carries no current
- The series case reads the capacitor voltage and the parallel case the inductor current; other outputs (the resistor voltage, the other element) are not given
- Settling time is the standard approximation 4 divided by the slowest decay rate (α for under and critical damping, the slower pole for overdamping), to the 2% band
- A real inductor has winding resistance and a real capacitor has ESR, which add to R and change the damping; a switch, a source impedance or a non-linear load needs a circuit simulator

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| typ | Circuit | choice | 1 | one of 1, 2 |
| R | Resistance R | Ω | 20 | > 0, no maximum |
| L | Inductance L | mH | 10 | > 0, no maximum |
| C | Capacitance C | µF | 10 | > 0, no maximum |
| A | Step size (V for series, A for parallel) | (none) | 10 | > 0, no maximum |
| t | Time at which to read the output | ms | 2 | >= 0, no maximum |

## Output units

- alpha: Damping coefficient α (1/s)
- w0: Natural angular frequency ω₀ = 1/√(LC) (rad/s)
- zeta: Damping ratio ζ = α / ω₀
- Q: Quality factor Q = 1 / (2ζ)
- f0: Natural frequency f₀ (Hz)
- fd: Damped ringing frequency (underdamped only, else 0) (Hz)
- Rc: Resistance that gives critical damping (Ω)
- Mp: Overshoot above the final value (underdamped only, else 0) (%)
- ts: Settling time to 2% (about 4 / slowest decay rate) (ms)
- yt: Output at the chosen time

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 19 of 19 passed (5 reference, 4 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 50 of 50 passed |
| ETAF boundary, invalid and extreme tests | 17 of 17 passed (1 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 50)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"typ":2,"R":9.291,"L":39.1,"C":170,"A":115.8,"t":8.4934}` | `{"alpha":"316.5618847","w0":"387.8708667","zeta":"0.8161527762","Q":"0.6126303978","f0":"61.73156572","Rc":"7.582875444","yt":"107.8641288","fd":"35.67073185","Mp":"1.182809456","ts":"12.63576"}` | `{"alpha":"316.5618847","w0":"387.8708667","zeta":"0.8161527762","Q":"0.6126303978","f0":"61.73156572","Rc":"7.582875444","yt":"107.8641288","fd":"35.67073185","Mp":"1.182809456","ts":"12.63576"}` |
| `{"typ":2,"R":64.765,"L":86.1,"C":6.6,"A":12.1,"t":4.9965}` | `{"alpha":"1169.73019","w0":"1326.558652","zeta":"0.881777966","Q":"0.5670361693","f0":"211.1283668","Rc":"57.10834997","yt":"12.13402889","fd":"99.58180435","Mp":"0.2813819491","ts":"3.419592"}` | `{"alpha":"1169.73019","w0":"1326.558652","zeta":"0.881777966","Q":"0.5670361693","f0":"211.1283668","Rc":"57.10834997","yt":"12.13402889","fd":"99.58180435","Mp":"0.2813819491","ts":"3.419592"}` |
| `{"typ":1,"R":2,"L":10,"C":10,"A":10,"t":3}` | `{"alpha":"100","w0":"3162.27766","zeta":"0.0316227766","Q":"15.8113883","f0":"503.292121","Rc":"63.2455532","yt":"17.40944483","fd":"503.040412","Mp":"90.53844735","ts":"40"}` | `{"alpha":"100","w0":"3162.27766","zeta":"0.0316227766","Q":"15.8113883","f0":"503.292121","Rc":"63.2455532","yt":"17.40944483","fd":"503.040412","Mp":"90.53844735","ts":"40"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
