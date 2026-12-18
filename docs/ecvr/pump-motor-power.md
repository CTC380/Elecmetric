# ECVR: Pump Shaft and Motor Power

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pump-motor-power |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/pump-motor-power/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 22a436094d390234 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ph = ρ × g × Q × H     Ps = Ph / ηpump     Pin = Ps / ηmotor |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ph=ρgQH; shaft power over pump efficiency; input over motor efficiency. |
| Reference | Ph = ρ × g × Q × H Ps = Ph / ηpump Pin = Ps / ηmotor |
| Method basis | textbook |
| Standard and edition | Not applicable: Hydraulic power and efficiency conversion are basic engineering relationships. Pump acceptance standards govern tests and performance, not this generic power equation. |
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

- g = 9.80665 m/s²
- Steady flow at the duty point

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Q | Flow | m³/h | 100 | > 0, no maximum |
| H | Total head | m | 30 | > 0, no maximum |
| rho | Liquid density (kg/m³) | (none) | 1000 | >= 1, <= 20000 |
| ep | Pump efficiency | (none) | 0.7 | > 0, <= 1 |
| em | Motor efficiency | (none) | 0.92 | > 0, <= 1 |

## Output units

- Ph: Hydraulic power (kW)
- Ps: Pump shaft power (kW)
- Pm: Motor electrical input (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (1 reference, 2 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 23 of 23 passed (7 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Q":415.886,"H":55.478,"rho":1000,"ep":0.757,"em":0.952}` | `{"Ph":"62.85115629","Ps":"83.02662654","Pm":"87.21284301"}` | `{"Ph":"62.85115629","Ps":"83.02662654","Pm":"87.21284301"}` |
| `{"Q":135.217,"H":91.055,"rho":1000,"ep":0.503,"em":0.929}` | `{"Ph":"33.53924405","Ps":"66.6784176","Pm":"71.7744"}` | `{"Ph":"33.53924405","Ps":"66.6784176","Pm":"71.7744"}` |
| `{"Q":354.559,"H":78.637,"rho":1000,"ep":0.56,"em":0.852}` | `{"Ph":"75.95102258","Ps":"135.626826","Pm":"159.1864155"}` | `{"Ph":"75.95102258","Ps":"135.626826","Pm":"159.1864155"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
