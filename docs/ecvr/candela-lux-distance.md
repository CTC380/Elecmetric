# ECVR: Candela, Lux and Distance (any two)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | candela-lux-distance |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /pages/candela-to-lux.html |
| Risk category | A (Standard): Inverse-square relationship. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | e35b8bd724b7b4f0 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E = I × cos θ / d²     I = E × d² / cos θ     d = √(I × cos θ / E) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): E=I cosθ/d²; the other two forms are algebraic rearrangements. |
| Reference | E = I × cos θ / d² I = E × d² / cos θ d = √(I × cos θ / E) |
| Method basis | textbook |
| Standard and edition | Not applicable: The inverse-square illuminance relationship is a photometric identity. Lighting standards set application criteria, not this generic point-source conversion equation. |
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

- Treated as a point source: the distance should be at least five times the size of the source
- Distance is measured along the line from the source to the point
- No light is absorbed or reflected on the way

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Luminous intensity (cd) | (none) | 1000 | > 0, no maximum; optional |
| E | Illuminance (lux) | (none) |  | > 0, no maximum; optional |
| d | Distance from the source | m | 5 | > 0, no maximum; optional |
| th | Angle of incidence (°) | (none) | 0 | >= 0, <= 89 |

## Output units

- I: Luminous intensity (cd)
- E: Illuminance (lux)
- d: Distance (m)
- fc: Illuminance (footcandles)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (6 reference, 1 unit, 5 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 16 of 16 passed (3 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":35142.8,"d":58.26,"th":0}` | `{"E":"10.35369579","fc":"0.9618898138"}` | `{"E":"10.35369579","fc":"0.9618898138"}` |
| `{"I":27570.3,"d":17.81,"th":85}` | `{"E":"7.57547137","fc":"0.7037843197"}` | `{"E":"7.57547137","fc":"0.7037843197"}` |
| `{"I":30881.1,"E":21.062556694054273,"th":75}` | `{"d":"19.48"}` | `{"d":"19.48"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
