# ECVR: Copper vs Aluminium Conductor

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | copper-vs-aluminium |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /calculators/copper-vs-aluminium/ |
| Risk category | B (Engineering): Cable resistance, loss and selection support. [rule: division 10] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 68a7006db7eac923 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R = ρ L / A     A(Al) = A(Cu) × ρAl / ρCu |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Equal resistance for equal length requires A(Al)=A(Cu)·ρAl/ρCu. |
| Reference | R = ρ L / A A(Al) = A(Cu) × ρAl / ρCu |
| Method basis | textbook |
| Standard and edition | Not applicable: The calculator compares conductor resistivity using a textbook relationship. Material specifications and conductor resistance are standardized separately; no single standard governs this comparison equation. |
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

- ρ at 20 °C: copper 1.7241e-8, aluminium 2.8264e-8 Ω·m
- Density: copper 8960, aluminium 2700 kg/m³

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| A | Copper cross-section | mm² | 95 | > 0, no maximum |
| L | Length | m | 100 | > 0, no maximum |

## Output units

- Rcu: Copper resistance (20 °C) (Ω)
- Ral: Aluminium resistance, same size (Ω)
- Aeq: Aluminium size for equal resistance (mm²)
- wr: Aluminium mass vs copper (equal resistance)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 7 of 7 passed (1 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 15 of 15 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 15)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"A":2.5,"L":1052.3}` | `{"Rcu":"7.25708172","Ral":"11.89688288","Aeq":"4.098370164","wr":"0.4939999751"}` | `{"Rcu":"7.25708172","Ral":"11.89688288","Aeq":"4.098370164","wr":"0.4939999751"}` |
| `{"A":70,"L":1905.5}` | `{"Rcu":"0.46932465","Ral":"0.7693864571","Aeq":"114.7543646","wr":"0.4939999751"}` | `{"Rcu":"0.46932465","Ral":"0.7693864571","Aeq":"114.7543646","wr":"0.4939999751"}` |
| `{"A":400,"L":731}` | `{"Rcu":"0.0315079275","Ral":"0.05165246","Aeq":"655.7392263","wr":"0.4939999751"}` | `{"Rcu":"0.0315079275","Ral":"0.05165246","Aeq":"655.7392263","wr":"0.4939999751"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
