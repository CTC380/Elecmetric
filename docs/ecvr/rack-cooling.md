# ECVR: Rack Heat Load and Airflow

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | rack-cooling |
| Calculator version | 1.0.0 |
| Division | 34 Data Center Electrical |
| Public page | /calculators/rack-cooling/ |
| Risk category | B (Engineering): Data-centre power and cooling efficiency. [rule: division 34] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | c726e8d109e32519 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Heat = P (all power becomes heat)     BTU/h = 3.41214 × W     ton = 12 000 BTU/h     V̇ = P / (ρ × cp × ΔT) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): All electrical power becomes heat; airflow V̇=P/(ρ cp ΔT). |
| Reference | Heat = P (all power becomes heat) BTU/h = 3.41214 × W ton = 12 000 BTU/h V̇ = P / (ρ × cp × ΔT) |
| Method basis | simplified: Heat-load and airflow estimate |
| Standard and edition | Not applicable: Heat load and airflow relationships are basic thermal calculations. Facility cooling design depends on equipment data and project thermal criteria; no single standard governs this calculator’s simplified equation. |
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

- Air density 1.2 kg/m³, specific heat 1005 J/(kg·K)
- All electrical power ends up as heat in the room
- No allowance for bypass or recirculation

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | IT power in the rack | kW | 10 | > 0, no maximum |
| dT | Air temperature rise across the rack (K) | (none) | 12 | > 0, no maximum |

## Output units

- btu: Heat load (BTU/h)
- tons: Cooling (US refrigeration tons)
- air: Airflow required (m³/h)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 7 of 7 passed (2 reference, 1 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":11.575,"dT":18.144}` | `{"btu":"39495.53937","tons":"3.291294947","air":"1904.334149"}` | `{"btu":"39495.5394","tons":"3.29129495","air":"1904.334149"}` |
| `{"P":36.369,"dT":8.771}` | `{"btu":"124096.1789","tons":"10.34134825","air":"12377.62845"}` | `{"btu":"124096.1791","tons":"10.34134825","air":"12377.62845"}` |
| `{"P":39.196,"dT":17.016}` | `{"btu":"133742.3033","tons":"11.14519194","air":"6876.056951"}` | `{"btu":"133742.3035","tons":"11.14519195","air":"6876.056951"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
