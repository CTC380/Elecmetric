# ECVR: Earth Rod Resistance

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | earth-rod-resistance |
| Calculator version | 1.0.0 |
| Division | 18 Earthing |
| Public page | /calculators/earth-resistance/ |
| Risk category | C (Critical): Earthing results decide touch and step voltage safety. [rule: division 18] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M4 Earthing and electrical safety |
| Regulatory-update process | Not applicable |
| Fingerprint | 005e995d63cc31ce (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R = ρ / (2π L) × (ln(8L / d) − 1) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): R=ρ/(2πL)·(ln(8L/d)−1) for a vertical rod in uniform soil. |
| Reference | R = ρ / (2π L) × (ln(8L / d) − 1) |
| Method basis | simplified: Single rod, uniform soil |
| Standard and edition | IEEE 81; IEC 60364-5-54, IEEE 81-2025; IEC 60364-5-54:2011 + A1:2021 Ed 3.1 (public scope screened; licensed clause review pending) |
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
- Single rod, no nearby electrodes

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| rho | Soil resistivity (Ω·m) | (none) | 100 | > 0, no maximum |
| L | Rod length driven in soil | m | 3 | > 0, no maximum |
| d | Rod diameter | mm | 16 | > 0, no maximum |

## Output units

- R: Earth resistance (Ω)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (2 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"rho":323.913,"L":1.713,"d":22.679}` | `{"R":"162.6322914"}` | `{"R":"162.6322914"}` |
| `{"rho":390.115,"L":5.554,"d":23.027}` | `{"R":"73.39133642"}` | `{"R":"73.39133642"}` |
| `{"rho":335.624,"L":4.79,"d":20.231}` | `{"R":"73.0041484"}` | `{"R":"73.0041484"}` |

## Limitations: what is not checked

- Measured soil resistivity, layering and seasonal variation.
- Neighbouring electrodes, and step and touch voltage.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
