# ECVR: Generator Fuel Consumption and Autonomy

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | generator-fuel |
| Calculator version | 1.0.0 |
| Division | 14 Generators |
| Public page | /calculators/generator-fuel/ |
| Risk category | B (Engineering): Generator and alternator sizing. [rule: division 14] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 6abbca5f73d7ef5c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Fuel mass flow = P × SFC     L/h = mass flow / density     runtime = tank / (L/h) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Mass flow = power × specific fuel consumption; volume flow divides by density; runtime = tank / flow. |
| Reference | Fuel mass flow = P × SFC L/h = mass flow / density runtime = tank / (L/h) |
| Method basis | simplified: Fuel-consumption estimate |
| Standard and edition | Not applicable: Fuel use is based on manufacturer-specific SFC and fuel density. No universal standard fixes the consumption value or this calculator’s simplified autonomy equation. |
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

- Steady load
- SFC taken at the stated load

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Electrical load | kW | 400 | > 0, no maximum |
| sfc | Specific fuel consumption (g/kWh) | (none) | 230 | >= 100, <= 600 |
| d | Fuel density (kg/L) | (none) | 0.84 | >= 0.5, <= 1.2 |
| Tk | Tank volume | L | 500 | > 0, no maximum |

## Output units

- lph: Fuel consumption (L/h)
- rt: Runtime on one tank (h)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (1 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 19 of 19 passed (6 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":1158.575,"sfc":238.004,"d":0.84,"Tk":4376.465}` | `{"lph":"328.2684337","rt":"13.33197027"}` | `{"lph":"328.2684337","rt":"13.33197027"}` |
| `{"P":1610.924,"sfc":211.322,"d":0.84,"Tk":4360.032}` | `{"lph":"405.2662875","rt":"10.75843744"}` | `{"lph":"405.2662875","rt":"10.75843744"}` |
| `{"P":1853.57,"sfc":222.322,"d":0.84,"Tk":1044.602}` | `{"lph":"490.5826066","rt":"2.129309083"}` | `{"lph":"490.5826066","rt":"2.129309083"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
