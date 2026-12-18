# ECVR: Lumens, Lux and Area (any two)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | lumens-lux-area |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /pages/lumens-to-lux.html |
| Risk category | A (Standard): Unit relationship. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 69f8a2f46b946f8d (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E = Φ × u / A     Φ = E × A / u     A = Φ × u / E     (1 fc = 10.7639 lx) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): E=Φ·u/A with utilisation u; 1 fc=10.7639 lx. |
| Reference | E = Φ × u / A Φ = E × A / u A = Φ × u / E (1 fc = 10.7639 lx) |
| Method basis | textbook |
| Standard and edition | Not applicable: Lumen, illuminance and area relationships are photometric identities. Lighting standards set design criteria, but do not govern this generic unit/area conversion equation. |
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

- Light is spread evenly over the area
- u is the fraction of lamp lumens that reach the surface

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| phi | Luminous flux (lm) | (none) | 3000 | > 0, no maximum; optional |
| E | Illuminance (lux) | (none) |  | > 0, no maximum; optional |
| A | Area | m² | 20 | > 0, no maximum; optional |
| u | Fraction of lumens reaching the surface | (none) | 1 | > 0, <= 1 |

## Output units

- phi: Luminous flux (lm)
- E: Illuminance (lux)
- A: Area (m²)
- fc: Illuminance (footcandles)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (6 reference, 1 unit, 5 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 15 of 15 passed (2 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"phi":16002.4,"A":74.16,"u":0.92}` | `{"E":"198.5195254","fc":"18.4430674"}` | `{"E":"198.5195254","fc":"18.4430674"}` |
| `{"phi":9590,"A":175.83,"u":0.48}` | `{"E":"26.17983279","fc":"2.432186053"}` | `{"E":"26.17983279","fc":"2.432186053"}` |
| `{"phi":18579,"E":66.32077544071613,"u":0.65}` | `{"A":"182.09"}` | `{"A":"182.09"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
