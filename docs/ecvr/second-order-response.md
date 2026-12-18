# ECVR: Second-Order Response Calculator (Damping Ratio, Overshoot, Rise and Settling Time)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | second-order-response |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/second-order-response/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 971f30eb092c424a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Standard form G(s) = K ωn² / (s² + 2 ζ ωn s + ωn²)     denominator s² + a1 s + a0:  ωn = √a0,  ζ = a1 / (2 √a0),  K = b0 / a0\nUnderdamped (ζ < 1):  poles −ζ ωn ± j ωd,  ωd = ωn √(1 − ζ²),  overshoot = 100 exp (−π ζ / √(1 − ζ²)) %,  peak time = π / ωd\nFrom the overshoot: ζ = −ln (OS / 100) / √(π² + ln² (OS / 100)),  ωd = π / peak time,  ωn = ωd / √(1 − ζ²)\nStep response: y = K [1 − e^(−ζ ωn t) (cos ωd t + (ζ ωn / ωd) sin ωd t)];  critically damped y = K [1 − (1 + ωn t) e^(−ωn t)];  overdamped from the two real poles\nRise time and settling time are found exactly from y(t); the textbook 2% settling time is 4 / (ζ ωn) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Standard second-order step response: overshoot exp(−πζ/√(1−ζ²)); settling ≈4/(ζωn). |
| Reference | Standard form G(s) = K ωn² / (s² + 2 ζ ωn s + ωn²) denominator s² + a1 s + a0: ωn = √a0, ζ = a1 / (2 √a0), K = b0 / a0\nUnderdamped (ζ < 1): poles −ζ ωn ± j ωd, ωd = ωn √(1 − ζ²), overshoot = 100 exp (−π ζ / √(1 − ζ²)) %, peak time = π / ωd\nFrom the overshoot: ζ = −ln (OS / 100) / √(π² + ln² (OS / 100)), ωd = π / peak time, ωn = ωd / √(1 − ζ²)\nStep response: y = K [1 − e^(−ζ ωn t) (cos ωd t + (ζ ωn / ωd) sin ωd t)]; critically damped y = K [1 − (1 + ωn t) e^(−ωn t)]; overdamped from the two real poles\nRise time and settling time are found exactly from y(t); the textbook 2% settling time is 4 / (ζ ωn) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook control theory (standard second-order transfer function: damping ratio, natural frequency, percent overshoot, peak, rise and settling time from the exact step response); no governing standard for the calculation |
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

- A linear second-order system with no zeros and no delay, started from rest and driven by a unit step; the output is the response y(t) and K is its final value
- The rise, peak and settling times are found by solving the exact step response (not the usual approximations), and the textbook 4 / (ζ ωn) is given beside the exact 2% settling time for underdamped systems only: it is the envelope time and is close for ζ below about 0.7 but not for a heavily damped system
- Settling time is the last time the response is outside the band of 2% or 5% of the final value around it; an undamped system (ζ = 0) never settles and is not accepted
- Higher-order systems, a zero in the numerator (which adds overshoot), time delay, saturation and a changing input are not covered; a closed loop of higher order can often be approximated by its dominant pair of poles, which this gives
- Percent overshoot, peak time and the peak value apply to an underdamped system; a critically damped or overdamped response has no overshoot and no peak, and those outputs show a dash

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | What is known | choice | 1 | one of 1, 2, 3 |
| zeta | Damping ratio ζ (first choice) | (none) | 0.5 | > 0, <= 1000 |
| wn | Natural frequency ωn in rad/s (first choice) | (none) | 10 | > 0, no maximum |
| K | DC gain K (first choice) | (none) | 1 | > 0, no maximum |
| OS | Percent overshoot (second choice) | (none) | 16.3 | > 0, <= 99.999 |
| tp | Peak time (second choice) | s | 0.363 | > 0, no maximum |
| a1 | Denominator coefficient a1 of s (third choice) | (none) | 10 | > 0, no maximum |
| a0 | Denominator constant a0 (third choice) | (none) | 100 | > 0, no maximum |
| b0 | Numerator b0 (third choice) | (none) | 100 | > 0, no maximum |

## Output units

- zeta: Damping ratio ζ
- wn: Natural frequency ωn (rad/s)
- K: DC gain K
- pa: Pole real part (rad/s): −ζ ωn when underdamped, the slower pole when overdamped
- pb: Second real pole (rad/s), critically damped and overdamped only
- wd: Damped frequency ωd = ωn √(1 − ζ²) (rad/s), underdamped only
- Mp: Percent overshoot, underdamped only
- tp: Peak time π / ωd, underdamped only (s)
- tr: Rise time, 10% to 90% of the final value (s)
- ts2: Settling time to within 2% of the final value (s)
- ts5: Settling time to within 5% of the final value (s)
- ts2a: Textbook approximation 4 / (ζ ωn) for the 2% settling time, underdamped only (s)
- yfin: Final value of the output for a unit step
- ypk: Peak value of the output, underdamped only

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 31 of 31 passed (14 reference, 1 unit, 16 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 51 of 51 passed |
| ETAF boundary, invalid and extreme tests | 29 of 29 passed (4 boundary, 8 extreme, 16 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 51)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":1,"zeta":5.5591,"wn":54.714,"K":4.856,"OS":16.3,"tp":0.363,"a1":10,"a0":100,"b0":100}` | `{"zeta":"5.5591","wn":"54.714","K":"4.856","yfin":"4.856","pa":"-4.961588019","pb":"-603.3596068","tr":"0.4428470438","ts2":"0.7901261162","ts5":"0.6054492086"}` | `{"zeta":"5.5591","wn":"54.714","K":"4.856","yfin":"4.856","pa":"-4.961588019","pb":"-603.3596068","tr":"0.4428470438","ts2":"0.7901261162","ts5":"0.6054492086"}` |
| `{"mode":1,"zeta":0.2346,"wn":15.832,"K":3.927,"OS":16.3,"tp":0.363,"a1":10,"a0":100,"b0":100}` | `{"zeta":"0.2346","wn":"15.832","K":"3.927","yfin":"3.927","pa":"-3.7141872","wd":"15.39016041","tp":"0.2041299486","Mp":"46.85198344","ypk":"5.76687739","tr":"0.07844038885","ts2":"1.052330331","ts5":"0.6862432425","ts2a":"1.076951641"}` | `{"zeta":"0.2346","wn":"15.832","K":"3.927","yfin":"3.927","pa":"-3.7141872","wd":"15.39016041","tp":"0.2041299486","Mp":"46.85198344","ypk":"5.76687739","tr":"0.07844038885","ts2":"1.052330331","ts5":"0.6862432425","ts2a":"1.076951641"}` |
| `{"mode":1,"zeta":0.2,"wn":50,"K":2,"OS":16.3,"tp":0.363,"a1":10,"a0":100,"b0":100}` | `{"zeta":"0.2","wn":"50","K":"2","yfin":"2","pa":"-10","wd":"48.98979486","tp":"0.06412749151","Mp":"52.66205993","ypk":"3.053241199","tr":"0.02406859802","ts2":"0.3920380746","ts5":"0.2748887284","ts2a":"0.4"}` | `{"zeta":"0.2","wn":"50","K":"2","yfin":"2","pa":"-10","wd":"48.98979486","tp":"0.06412749151","Mp":"52.66205993","ypk":"3.053241199","tr":"0.02406859802","ts2":"0.3920380746","ts5":"0.2748887284","ts2a":"0.4"}` |

## Limitations: what is not checked

- The system itself: that a real loop or circuit is well described by a second-order model with no zeros and no delay. A zero in the numerator, higher-order poles, time delay and saturation change the response and are not included.
- An undamped system (ζ = 0, never settles) and an unstable one (negative damping); use the Routh-Hurwitz test for stability first.
- Gain and phase margins and the frequency response; this is a time-domain calculator only.

## Open evidence gaps

- None recorded.
