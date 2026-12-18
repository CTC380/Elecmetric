# ECVR: Lighting Level (Lumen Method)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | lumen-method |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /calculators/lumen-method/ |
| Risk category | B (Engineering): Lighting design quantities. [rule: division 28] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | ab0dfe97c3c7b0ac (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | N = E × A / (Φ × UF × MF) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): N=E·A/(Φ·UF·MF) from required lumens at the working plane. |
| Reference | N = E × A / (Φ × UF × MF) |
| Method basis | simplified: Lumen-method estimate |
| Standard and edition | ISO/CIE 8995-1, 2025 Ed 1 (public scope screened; licensed clause review pending) |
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

- Uniform layout
- Utilisation factor taken from the luminaire data for this room

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E | Required illuminance (lux) | (none) | 500 | > 0, no maximum |
| A | Room area | m² | 100 | > 0, no maximum |
| phi | Lumens per luminaire | (none) | 4000 | > 0, no maximum |
| uf | Utilisation factor | (none) | 0.6 | > 0, <= 1 |
| mf | Maintenance factor | (none) | 0.8 | > 0, <= 1 |

## Output units

- N: Luminaires (calculated)
- Nr: Luminaires (rounded up)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (2 reference, 1 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 20 of 20 passed (4 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"E":732.749,"A":187.568,"phi":7542.014,"uf":0.589,"mf":0.818}` | `{"N":"37.82318086"}` | `{"N":"37.82318086"}` |
| `{"E":428.75,"A":318.575,"phi":1738.424,"uf":0.69,"mf":0.74}` | `{"N":"153.8789823"}` | `{"N":"153.8789823"}` |
| `{"E":670.755,"A":67.065,"phi":3321.127,"uf":0.679,"mf":0.829}` | `{"N":"24.06301598"}` | `{"N":"24.06301598"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
