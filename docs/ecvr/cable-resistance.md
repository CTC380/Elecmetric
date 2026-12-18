# ECVR: Cable Resistance

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | cable-resistance |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /calculators/cable-resistance/ |
| Risk category | B (Engineering): Cable resistance, loss and selection support. [rule: division 10] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 5a5406fb471f2807 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R = ρ × [1 + α (T − 20)] × L / A |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): R=ρT·L/A with ρT=ρ20(1+α(T−20)). |
| Reference | R = ρ × [1 + α (T − 20)] × L / A |
| Method basis | textbook |
| Standard and edition | IEC 60228, 2023 Ed 4.0 (public scope screened; licensed clause review pending) |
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
| Standards Referenced | Yes |

## Assumptions

- Single conductor, one way
- Linear temperature correction
- DC resistance, no skin or proximity effect

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| L | Length | m | 100 | > 0, no maximum |
| A | Cross-section | mm² | 16 | > 0, no maximum |
| rho | Resistivity at 20 °C (Ω·mm²/m) | (none) | 0.017241 | > 0, no maximum |
| T | Operating temperature (°C) | (none) | 20 | >= -50, <= 250 |
| alpha | Temperature coefficient (per °C) | (none) | 0.00393 | > 0, <= 0.01 |

## Output units

- R: Resistance (Ω)
- Rk: Per unit length (Ω/km)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (3 reference, 2 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 20 of 20 passed (5 boundary, 5 extreme, 9 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"L":49.713,"A":2.5,"rho":0.017241,"T":64.533,"alpha":0.00393}` | `{"R":"0.4028428978","Rk":"8.103371308"}` | `{"R":"0.4028428978","Rk":"8.103371308"}` |
| `{"L":786.894,"A":240,"rho":0.017241,"T":31.543,"alpha":0.00393}` | `{"R":"0.05909285593","Rk":"0.07509633563"}` | `{"R":"0.05909285593","Rk":"0.07509633563"}` |
| `{"L":203.353,"A":240,"rho":0.017241,"T":47.916,"alpha":0.00393}` | `{"R":"0.01621105378","Rk":"0.0797187835"}` | `{"R":"0.01621105378","Rk":"0.0797187835"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
