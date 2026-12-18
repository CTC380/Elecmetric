# ECVR: Maximum Demand

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | maximum-demand |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /calculators/maximum-demand/ |
| Risk category | B (Engineering): Energy and demand figures that drive load, billing and sizing decisions. [rule: division 07] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 3b0ba7077dc975ff (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | MD = connected × demand factor / diversity factor     S = MD / pf |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): MD=connected×demand factor/diversity factor; S=MD/pf. |
| Reference | MD = connected × demand factor / diversity factor S = MD / pf |
| Method basis | simplified: Demand-factor estimate |
| Standard and edition | Not applicable: Demand and diversity factors depend on the adopted wiring code, occupancy and utility rules. The calculator accepts user-defined factors and does not implement a specific standard method. |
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

- Demand factor = max demand ÷ connected load for each group
- Diversity factor ≥ 1 reflects groups peaking at different times

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Pc | Connected load | kW | 500 | > 0, no maximum |
| df | Demand factor | (none) | 0.7 | > 0, <= 1 |
| dv | Diversity factor | (none) | 1.2 | >= 1, <= 5 |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |

## Output units

- md: Maximum demand (kW)
- S: Maximum demand (kVA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (1 reference, 1 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 15 of 15 passed |
| ETAF boundary, invalid and extreme tests | 20 of 20 passed (7 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 15)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Pc":2258.2,"df":0.221,"dv":2.698,"pf":0.935}` | `{"md":"184.9748703","S":"197.8340859"}` | `{"md":"184.9748703","S":"197.8340859"}` |
| `{"Pc":3761.9,"df":0.266,"dv":1.055,"pf":0.89}` | `{"md":"948.4980095","S":"1065.728101"}` | `{"md":"948.4980095","S":"1065.728101"}` |
| `{"Pc":3967.4,"df":0.471,"dv":1.264,"pf":0.927}` | `{"md":"1478.358703","S":"1594.777457"}` | `{"md":"1478.358703","S":"1594.777457"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
