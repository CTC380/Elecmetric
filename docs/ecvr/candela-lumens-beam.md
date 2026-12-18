# ECVR: Candela and Lumens from Beam Angle

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | candela-lumens-beam |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /pages/lumens-to-candela.html |
| Risk category | A (Standard): Unit relationship. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 9292f51e8c9e70e0 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ω = 2π × (1 − cos(θ / 2))     Φ = I × Ω     I = Φ / Ω |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ω=2π(1−cos(θ/2)); Φ=I·Ω for uniform intensity inside the cone. |
| Reference | Ω = 2π × (1 − cos(θ / 2)) Φ = I × Ω I = Φ / Ω |
| Method basis | textbook |
| Standard and edition | Not applicable: Candela, lumens and solid-angle relationships are photometric definitions. No separate design standard governs this idealized beam-angle conversion. |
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

- Intensity is the same everywhere inside the cone
- No light outside the cone

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Luminous intensity (cd) | (none) | 1000 | > 0, no maximum; optional |
| phi | Luminous flux (lm) | (none) |  | > 0, no maximum; optional |
| th | Full beam angle (°) | (none) | 60 | > 0, <= 360 |

## Output units

- I: Luminous intensity (cd)
- phi: Luminous flux (lm)
- om: Solid angle (sr)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (5 reference, 0 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 20 of 20 passed |
| ETAF boundary, invalid and extreme tests | 12 of 12 passed (2 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 20)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":36245.9,"th":210.6}` | `{"phi":"287834.0772","om":"7.941148578"}` | `{"phi":"287834.0772","om":"7.941148578"}` |
| `{"I":3505.5,"th":107.5}` | `{"phi":"9001.693569","om":"2.567877213"}` | `{"phi":"9001.693569","om":"2.567877213"}` |
| `{"phi":310749.4570316923,"th":188.7}` | `{"I":"45970.5","om":"6.759758041"}` | `{"I":"45970.5","om":"6.759758041"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
