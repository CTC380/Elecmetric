# ECVR: PID Tuning Calculator (Ziegler-Nichols, Cohen-Coon, Lambda and Tyreus-Luyben Settings for P, PI and PID Controllers)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pid-tuning |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/pid-tuning/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 3d34bc1ed6515ada (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Reaction curve (K, τ, θ):  Z-N  P: Kc = τ / (K θ);  PI: Kc = 0.9 τ / (K θ), Ti = θ / 0.3;  PID: Kc = 1.2 τ / (K θ), Ti = 2 θ, Td = 0.5 θ\nCohen-Coon (r = θ / τ):  P: Kc = (τ / (K θ)) (1 + r / 3);  PI: Kc = (τ / (K θ)) (0.9 + r / 12), Ti = θ (30 + 3 r) / (9 + 20 r);  PID: Kc = (τ / (K θ)) (4/3 + r / 4), Ti = θ (32 + 6 r) / (13 + 8 r), Td = 4 θ / (11 + 2 r)\nLambda:  PI: Kc = τ / (K (λ + θ)), Ti = τ;  PID: Kc = (τ + θ/2) / (K (λ + θ/2)), Ti = τ + θ/2, Td = τ θ / (2 τ + θ)\nUltimate (Ku, Pu):  Z-N  P: Kc = 0.5 Ku;  PI: Kc = 0.45 Ku, Ti = Pu / 1.2;  PID: Kc = 0.6 Ku, Ti = Pu / 2, Td = Pu / 8;  Tyreus-Luyben  PI: Kc = Ku / 3.2, Ti = 2.2 Pu;  PID: Kc = Ku / 2.2, Ti = 2.2 Pu, Td = Pu / 6.3\nParallel form:  Ki = Kc / Ti,  Kd = Kc × Td;  proportional band = 100 / Kc |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Controller gains taken from the published tuning tables for reaction-curve or ultimate-gain data. |
| Reference | Reaction curve (K, τ, θ): Z-N P: Kc = τ / (K θ); PI: Kc = 0.9 τ / (K θ), Ti = θ / 0.3; PID: Kc = 1.2 τ / (K θ), Ti = 2 θ, Td = 0.5 θ\nCohen-Coon (r = θ / τ): P: Kc = (τ / (K θ)) (1 + r / 3); PI: Kc = (τ / (K θ)) (0.9 + r / 12), Ti = θ (30 + 3 r) / (9 + 20 r); PID: Kc = (τ / (K θ)) (4/3 + r / 4), Ti = θ (32 + 6 r) / (13 + 8 r), Td = 4 θ / (11 + 2 r)\nLambda: PI: Kc = τ / (K (λ + θ)), Ti = τ; PID: Kc = (τ + θ/2) / (K (λ + θ/2)), Ti = τ + θ/2, Td = τ θ / (2 τ + θ)\nUltimate (Ku, Pu): Z-N P: Kc = 0.5 Ku; PI: Kc = 0.45 Ku, Ti = Pu / 1.2; PID: Kc = 0.6 Ku, Ti = Pu / 2, Td = Pu / 8; Tyreus-Luyben PI: Kc = Ku / 3.2, Ti = 2.2 Pu; PID: Kc = Ku / 2.2, Ti = 2.2 Pu, Td = Pu / 6.3\nParallel form: Ki = Kc / Ti, Kd = Kc × Td; proportional band = 100 / Kc |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook control-system tuning rules (Ziegler-Nichols reaction-curve and ultimate-gain settings, Cohen-Coon, Lambda / IMC and Tyreus-Luyben formulas applied to a first-order-plus-dead-time model or to an ultimate gain and period); these are published empirical recipes and no standard sets them, so this is a scope screen to confirm. |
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

- The settings are for the ideal (non-interacting) PID form, u = Kc (e + ∫e dt / Ti + Td de/dt), with the same units on the process gain K and the controller output
- Methods 1 to 3 assume the process is a first-order lag plus dead time with constant K, τ and θ; a real process is only approximated by it, and the quality of the fit decides how good the settings are
- The Ziegler-Nichols and Cohen-Coon rules are tuned for a quarter-amplitude decay after a load disturbance, which is lively: expect large overshoot on a set-point change
- Cohen-Coon was fitted for θ / τ from about 0.1 to 1; the Ziegler-Nichols reaction-curve rules for about 0.1 to 1 as well
- Lambda tuning uses Ti = τ with a PI, and the Padé form with a half dead time for the PID; it has no proportional-only form
- Tyreus-Luyben has no proportional-only form; it gives a larger Ti and a smaller gain than Ziegler-Nichols, which is less oscillatory
- The derivative term is ideal: filtering of the derivative, set-point weighting, output limits and anti-windup are not part of the result

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| method | Tuning method | choice | 1 | one of 1, 2, 3, 4, 5 |
| ctype | Controller | choice | 3 | one of 1, 2, 3 |
| K | Process gain K (methods 1 to 3) | (none) | 2 | > 0, no maximum |
| tau | Process time constant τ (methods 1 to 3) | s | 50 | > 0, no maximum |
| theta | Dead time θ (methods 1 to 3) | s | 10 | > 0, no maximum |
| lam | Lambda λ, desired closed-loop time constant (method 3) | s | 30 | > 0, no maximum |
| Ku | Ultimate gain Ku (methods 4 and 5) | (none) | 4 | > 0, no maximum |
| Pu | Ultimate period Pu (methods 4 and 5) | s | 20 | > 0, no maximum |

## Output units

- Kc: Controller gain Kc
- Ti: Integral time Ti (s)
- Td: Derivative time Td (s)
- Ki: Parallel-form integral gain Ki = Kc / Ti (per second)
- Kd: Parallel-form derivative gain Kd = Kc × Td (seconds)
- PB: Proportional band 100 / Kc (%)
- r: Dead-time ratio θ / τ

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 35 of 35 passed (19 reference, 4 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 66 of 66 passed |
| ETAF boundary, invalid and extreme tests | 19 of 19 passed (6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 66)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"method":1,"ctype":2,"K":1,"tau":400,"theta":348.042,"lam":850.924,"Ku":2.489914,"Pu":1102.178544}` | `{"r":"0.870105","Kc":"1.034357922","PB":"96.67833333","Ti":"1160.14","Ki":"0.0008915802596"}` | `{"r":"0.870105","Kc":"1.034357922","PB":"96.67833333","Ti":"1160.14","Ki":"0.0008915802596"}` |
| `{"method":1,"ctype":1,"K":0.4,"tau":12,"theta":2.583,"lam":6.177,"Ku":19.867173,"Pu":9.563811}` | `{"r":"0.21525","Kc":"11.61440186","PB":"8.61"}` | `{"r":"0.21525","Kc":"11.61440186","PB":"8.61"}` |
| `{"method":5,"ctype":3,"K":2,"tau":50,"theta":10,"lam":30,"Ku":4,"Pu":20}` | `{"Kc":"1.818181818","PB":"55","Ti":"44","Ki":"0.04132231405","Td":"3.174603175","Kd":"5.772005772"}` | `{"Kc":"1.818181818","PB":"55","Ti":"44","Ki":"0.04132231405","Td":"3.174603175","Kd":"5.772005772"}` |

## Limitations: what is not checked

- The fit of the first-order-plus-dead-time model to the real process, the step-test or relay-test procedure itself, and the sampling, filtering and noise of the measurement: the model values you enter are used as exact.
- Closed-loop stability, overshoot, settling time and robustness (gain and phase margins) of the result: the settings are starting values from empirical rules, not a simulated or proven design.
- Interacting or series PID forms, derivative filtering, set-point weighting, output limits, anti-windup, integrating or unstable processes, and cascade, feed-forward or dead-time-compensator (Smith predictor) schemes.

## Open evidence gaps

- None recorded.
