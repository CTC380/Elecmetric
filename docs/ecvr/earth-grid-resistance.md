# ECVR: Earth Grid Resistance

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | earth-grid-resistance |
| Calculator version | 1.0.0 |
| Division | 18 Earthing |
| Public page | /calculators/earth-grid-resistance/ |
| Risk category | C (Critical): Earthing results decide touch and step voltage safety. [rule: division 18] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M4 Earthing and electrical safety |
| Regulatory-update process | Not applicable |
| Fingerprint | a53689eddd82ebdf (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Rg = ρ / (4r) + ρ / LT     r = √(A / π) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Rg=ρ/(4r)+ρ/LT with equivalent radius r=√(A/π). |
| Reference | Rg = ρ / (4r) + ρ / LT r = √(A / π) |
| Method basis | simplified: Laurent-Niemann form without the depth refinement |
| Standard and edition | IEEE 80; IEEE 81; IEC 60364-5-54, IEEE 80-2013 (inactive-reserved legacy guide); IEEE 81-2025; IEC 60364-5-54:2011 + A1:2021 Ed 3.1 (public scope screened; licensed clause review pending) |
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

- Uniform soil
- Grid buried at shallow depth
- Laurent-Niemann form; the Sverak refinement adds a depth term

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| rho | Soil resistivity | Ω·m | 100 | > 0, no maximum |
| A | Area covered by the grid | m² | 900 | > 0, no maximum |
| LT | Total buried conductor length | m | 600 | > 0, no maximum |

## Output units

- Rg: Grid resistance (Ω)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (1 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"rho":214.443,"A":1719.441,"LT":354.09}` | `{"Rg":"2.897187491"}` | `{"Rg":"2.897187491"}` |
| `{"rho":273.221,"A":1752.451,"LT":480.118}` | `{"Rg":"3.461122402"}` | `{"Rg":"3.461122402"}` |
| `{"rho":193.036,"A":341.478,"LT":340.759}` | `{"Rg":"5.195325365"}` | `{"Rg":"5.195325365"}` |

## Limitations: what is not checked

- Burial depth refinement, measured resistivity and layered soil.
- Step and touch voltage, ground potential rise and a full earthing study.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
