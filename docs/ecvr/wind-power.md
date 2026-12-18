# ECVR: Wind Turbine Power

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | wind-power |
| Calculator version | 1.0.0 |
| Division | 26 Renewable Energy |
| Public page | /calculators/wind-power/ |
| Risk category | B (Engineering): Renewable energy yield estimates. [rule: division 26] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 146e1b5c4fd30f53 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | A = π D² / 4     Pwind = ½ ρ A v³     Pout = Pwind × Cp × η |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Kinetic power ½ρAv³ times power coefficient Cp (≤0.593) and efficiency. |
| Reference | A = π D² / 4 Pwind = ½ ρ A v³ Pout = Pwind × Cp × η |
| Method basis | simplified: Idealised turbine power with an assumed power coefficient |
| Standard and edition | Not applicable: The Betz/available-wind-power relationship is a physics equation. Wind-turbine standards govern power-performance measurement and turbine design, not this theoretical power estimate. |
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

- Steady wind at hub height
- Cp is for this wind speed, taken from the power curve
- Standard sea-level air density 1.225 kg/m³

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| D | Rotor diameter | m | 90 | > 0, no maximum |
| v | Wind speed | m/s | 10 | > 0, no maximum |
| cp | Power coefficient Cp | (none) | 0.4 | > 0, <= 0.5925925926 |
| rho | Air density (kg/m³) | (none) | 1.225 | >= 0.5, <= 1.5 |
| eff | Drive-train and generator efficiency | (none) | 0.95 | > 0, <= 1 |

## Output units

- A: Swept area (m²)
- Pw: Power in the wind (kW)
- Pe: Electrical output (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (3 reference, 2 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 23 of 23 passed (7 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"D":74.929,"v":5.036,"cp":0.258,"rho":1.225,"eff":0.962}` | `{"A":"4409.504138","Pw":"344.947508","Pe":"85.6145917"}` | `{"A":"4409.504138","Pw":"344.947508","Pe":"85.6145917"}` |
| `{"D":121.535,"v":10.486,"cp":0.336,"rho":1.225,"eff":0.863}` | `{"A":"11600.92481","Pw":"8192.722883","Pe":"2375.627469"}` | `{"A":"11600.92481","Pw":"8192.722883","Pe":"2375.627469"}` |
| `{"D":146.37,"v":13.544,"cp":0.354,"rho":1.225,"eff":0.914}` | `{"A":"16826.50919","Pw":"25605.95367","Pe":"8284.959946"}` | `{"A":"16826.50919","Pw":"25605.95367","Pe":"8284.959946"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
