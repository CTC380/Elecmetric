# ECVR: Bode Plot Calculator (Magnitude and Phase, Gain and Phase Crossover, Gain Margin and Phase Margin)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | bode-plot |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/bode-plot/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | f9ac3aac22ec5b5f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | G(jω) = K e^(−jωθ) Π(1 + jω/zᵢ) / ((jω)ⁿ Π(1 + jω/pⱼ))\n\|G\| in dB = 20 log10 K − 20 n log10 ω + Σ 10 log10(1 + (ω/zᵢ)²) − Σ 10 log10(1 + (ω/pⱼ)²)\nPhase = Σ atan(ω/zᵢ) − 90° n − Σ atan(ω/pⱼ) − ω θ (180/π)\nStraight-line magnitude: 20 log10 K − 20 n log10 ω + Σ (ω > zᵢ) 20 log10(ω/zᵢ) − Σ (ω > pⱼ) 20 log10(ω/pⱼ)\nGain crossover ωgc: \|G\| = 1;  phase margin PM = 180° + phase(ωgc).  Phase crossover ωpc: phase = −180°;  gain margin GM = −20 log10 \|G(ωpc)\| |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Magnitude in dB is the sum of logarithms of each factor; phase is the sum of factor angles minus delay term ωθ; gain and phase margins are measured at the phase and gain crossovers. |
| Reference | G(jω) = K e^(−jωθ) Π(1 + jω/zᵢ) / ((jω)ⁿ Π(1 + jω/pⱼ))\n\|G\| in dB = 20 log10 K − 20 n log10 ω + Σ 10 log10(1 + (ω/zᵢ)²) − Σ 10 log10(1 + (ω/pⱼ)²)\nPhase = Σ atan(ω/zᵢ) − 90° n − Σ atan(ω/pⱼ) − ω θ (180/π)\nStraight-line magnitude: 20 log10 K − 20 n log10 ω + Σ (ω > zᵢ) 20 log10(ω/zᵢ) − Σ (ω > pⱼ) 20 log10(ω/pⱼ)\nGain crossover ωgc: \|G\| = 1; phase margin PM = 180° + phase(ωgc). Phase crossover ωpc: phase = −180°; gain margin GM = −20 log10 \|G(ωpc)\| |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook frequency-response analysis (magnitude and phase of a rational open-loop transfer function with an ideal dead time, gain and phase crossovers, gain and phase margins and the Bode stability rule); no governing standard, so this is a scope screen to confirm. |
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

- The transfer function is open loop, a constant times real first-order factors, integrators and an ideal dead time; complex pole or zero pairs (resonances) are not included
- The phase is the sum of the factor phases (it is not wrapped to ±180°), so a phase below −180° is shown as such
- Crossovers are the first frequencies that cut 0 dB and −180°, found by a scan from 10⁻⁶ to 10⁶ rad/s and then refinement; a loop that crosses more than once is judged on the first crossing only
- The Bode stability rule (a positive phase margin and gain margin mean a stable closed loop) holds for an open loop that is itself stable and has no right-half-plane zeros; an unstable open loop needs the Nyquist criterion
- Phase margin and gain margin measure the distance to instability for the model entered; they do not include model error or sampling delay

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| K | Gain K (DC gain, or the constant in front of the integrators) | (none) | 10 | > 0, no maximum |
| n | Integrators n (poles at the origin) | choice | 1 | one of 0, 1, 2 |
| z1 | Zero corner frequency z1 (rad/s, 0 = none) | (none) | 0 | >= 0, no maximum |
| z2 | Zero corner frequency z2 (rad/s, 0 = none) | (none) | 0 | >= 0, no maximum |
| p1 | Pole corner frequency p1 (rad/s, 0 = none) | (none) | 1 | >= 0, no maximum |
| p2 | Pole corner frequency p2 (rad/s, 0 = none) | (none) | 10 | >= 0, no maximum |
| p3 | Pole corner frequency p3 (rad/s, 0 = none) | (none) | 0 | >= 0, no maximum |
| theta | Dead time θ | s | 0 | >= 0, no maximum |
| w | Frequency to evaluate ω (rad/s) | (none) | 1 | > 0, no maximum |

## Output units

- mag: Magnitude |G(jω)|
- dB: Magnitude (dB)
- ph: Phase (degrees)
- asym: Straight-line (asymptotic) magnitude (dB)
- err: Exact minus straight-line magnitude (dB)
- slope: Slope of the straight-line magnitude at ω (dB per decade)
- wgc: Gain crossover frequency (rad/s)
- PM: Phase margin (degrees)
- wpc: Phase crossover frequency (rad/s)
- GM: Gain margin (dB)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (8 reference, 1 unit, 16 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 60 of 60 passed |
| ETAF boundary, invalid and extreme tests | 31 of 31 passed (6 boundary, 8 extreme, 16 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 60)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"K":10.885,"n":0,"z1":0,"z2":0,"p1":10,"p2":0,"p3":0,"theta":0,"w":28.565}` | `{"mag":"3.596585283","dB":"11.11780726","ph":"-70.70593334","asym":"11.6198841","err":"-0.5020768418","slope":"-20","wgc":"108.3896789","PM":"95.27116981"}` | `{"mag":"3.596585283","dB":"11.11780726","ph":"-70.70593334","asym":"11.6198841","err":"-0.5020768418","slope":"-20","wgc":"108.3896789","PM":"95.27116981"}` |
| `{"K":1.452,"n":1,"z1":3,"z2":0,"p1":2,"p2":5,"p3":400,"theta":0,"w":88.85}` | `{"mag":"0.0005977551435","dB":"-64.46953357","ph":"-189.946941","asym":"-64.24939005","err":"-0.2201435124","slope":"-40","wgc":"1.286752552","PM":"65.84282777","wpc":"39.95643084","GM":"50.46361381"}` | `{"mag":"0.0005977551435","dB":"-64.46953357","ph":"-189.946941","asym":"-64.24939005","err":"-0.2201435124","slope":"-40","wgc":"1.286752552","PM":"65.84282777","wpc":"39.95643084","GM":"50.46361381"}` |
| `{"K":10,"n":1,"z1":50,"z2":0,"p1":1,"p2":10,"p3":0,"theta":0,"w":100}` | `{"mag":"0.0002224859557","dB":"-73.05394797","ph":"-200.2815193","asym":"-73.97940009","err":"0.9254521195","slope":"-40","wgc":"3.017305282","PM":"4.999532308","wpc":"3.58057437","GM":"2.985961649"}` | `{"mag":"0.0002224859557","dB":"-73.05394797","ph":"-200.2815193","asym":"-73.97940009","err":"0.9254521195","slope":"-40","wgc":"3.017305282","PM":"4.999532308","wpc":"3.58057437","GM":"2.985961649"}` |

## Limitations: what is not checked

- Complex pole or zero pairs (resonances), right-half-plane zeros or poles, transfer functions entered as polynomials, and the Nyquist criterion for an unstable open loop.
- Crossovers after the first, the closed-loop response, bandwidth, peaking, sampling delay and the effect of model error: the margins are those of the model entered.
- Hand-drawn plot accuracy beyond the straight-line approximation shown, and any reading of corner frequencies in Hz (they must be entered in rad/s).

## Open evidence gaps

- None recorded.
