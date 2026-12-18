# ECVR: Millicandela and Lumens from Beam Angle

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | millicandela-lumens-beam |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /pages/lumens-to-millicandela.html |
| Risk category | A (Standard): Unit relationship. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 9953ae606c1bd7b6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ω = 2π × (1 − cos(θ / 2))     Φ (lm) = I (cd) × Ω     I (mcd) = Φ / Ω × 1,000 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Φ=I·Ω with Ω=2π(1−cos(θ/2)); mcd conversion ×1000. |
| Reference | Ω = 2π × (1 − cos(θ / 2)) Φ (lm) = I (cd) × Ω I (mcd) = Φ / Ω × 1,000 |
| Method basis | textbook |
| Standard and edition | Not applicable: This is a photometric unit/solid-angle conversion. No separate standard governs the idealized beam-angle equation. |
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
| I | Luminous intensity (mcd) | (none) | 5000 | > 0, no maximum; optional |
| phi | Luminous flux (lm) | (none) |  | > 0, no maximum; optional |
| th | Full beam angle (°) | (none) | 30 | > 0, <= 360 |

## Output units

- I: Luminous intensity (mcd)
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
| `{"I":135161,"th":353.6}` | `{"phi":"1697.159051","om":"12.55657365"}` | `{"phi":"1697.159051","om":"12.55657365"}` |
| `{"I":124252,"th":41.5}` | `{"phi":"50.63983417","om":"0.4075574975"}` | `{"phi":"50.63983417","om":"0.4075574975"}` |
| `{"phi":2.6772259980536477,"th":35.9}` | `{"I":"8754","om":"0.305828878"}` | `{"I":"8754","om":"0.305828878"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
