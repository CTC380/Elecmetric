# ECVR: Lighting Power for a Target Lux

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | lux-to-watts |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /pages/lux-to-watts.html |
| Risk category | A (Standard): Unit relationship. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 8b0fb9bed2d863e9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Φ = E × A / (UF × MF)     P = Φ / η     power density = P / A |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Φ=EA/(UF·MF); P=Φ/η. |
| Reference | Φ = E × A / (UF × MF) P = Φ / η power density = P / A |
| Method basis | simplified: Estimate from assumed efficacy and geometry |
| Standard and edition | Not applicable: The calculation converts a user-selected illuminance target to approximate lamp power using user-entered UF, MF and efficacy. Lighting standards govern the target and design process, not this simplified conversion. |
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

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E | Target illuminance (lux) | (none) | 300 | > 0, no maximum |
| A | Area | m² | 50 | > 0, no maximum |
| eta | Luminous efficacy (lm/W) | (none) | 100 | > 0, no maximum |
| uf | Utilisation factor | (none) | 0.6 | > 0, <= 1 |
| mf | Maintenance factor | (none) | 0.8 | > 0, <= 1 |

## Output units

- phi: Lamp lumens needed
- P: Electrical power (W)
- pd: Power density (W/m²)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (4 reference, 1 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 15 of 15 passed |
| ETAF boundary, invalid and extreme tests | 20 of 20 passed (4 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 15)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"E":654,"A":1576.6,"eta":42.7,"uf":0.56,"mf":0.88}` | `{"phi":"2092322.24","P":"49000.52085","pd":"31.07986861"}` | `{"phi":"2092322.24","P":"49000.52085","pd":"31.07986861"}` |
| `{"E":58,"A":634.9,"eta":109.5,"uf":0.77,"mf":0.99}` | `{"phi":"48306.7034","P":"441.1571087","pd":"0.6948450286"}` | `{"phi":"48306.7034","P":"441.1571087","pd":"0.6948450286"}` |
| `{"E":367,"A":1121.7,"eta":92.3,"uf":0.75,"mf":0.84}` | `{"phi":"653434.7619","P":"7079.466543","pd":"6.311372509"}` | `{"phi":"653434.7619","P":"7079.466543","pd":"6.311372509"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
