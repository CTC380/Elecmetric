# ECVR: Illuminance from Lamp Power (watts to lux)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | watts-to-lux |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /pages/watts-to-lux.html |
| Risk category | A (Standard): Unit relationship. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 0a8acb4a27e21d82 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Φ = P × η     E = Φ × UF × MF / A |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Φ=Pη; E=ΦUF·MF/A. |
| Reference | Φ = P × η E = Φ × UF × MF / A |
| Method basis | simplified: Estimate from assumed efficacy and geometry |
| Standard and edition | Not applicable: The calculator estimates illuminance from user-entered efficacy, utilisation and maintenance factors. Lighting standards govern design targets and verification, not this simplified estimate. |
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

- Uniform illuminance across the area
- Factors apply to the whole installation
- Power is lamp or luminaire input power as stated for the efficacy

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Electrical power | W | 100 | > 0, no maximum |
| eta | Luminous efficacy (lm/W) | (none) | 100 | > 0, no maximum |
| A | Area | m² | 20 | > 0, no maximum |
| uf | Utilisation factor | (none) | 0.6 | > 0, <= 1 |
| mf | Maintenance factor | (none) | 0.8 | > 0, <= 1 |

## Output units

- E: Average illuminance (lux)
- phi: Lamp lumens (lm)
- pd: Power density (W/m²)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (4 reference, 2 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 20 of 20 passed (4 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":3353.7,"eta":139.1,"A":821.6,"uf":0.6,"mf":0.54}` | `{"E":"183.9653032","phi":"466499.67","pd":"4.08191334"}` | `{"E":"183.9653032","phi":"466499.67","pd":"4.08191334"}` |
| `{"P":1341.9,"eta":79.5,"A":144.5,"uf":0.97,"mf":0.87}` | `{"E":"623.0320975","phi":"106681.05","pd":"9.28650519"}` | `{"E":"623.0320975","phi":"106681.05","pd":"9.28650519"}` |
| `{"P":2995.7,"eta":162.9,"A":1730.7,"uf":0.87,"mf":0.49}` | `{"E":"120.2023457","phi":"487999.53","pd":"1.730918126"}` | `{"E":"120.2023457","phi":"487999.53","pd":"1.730918126"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
