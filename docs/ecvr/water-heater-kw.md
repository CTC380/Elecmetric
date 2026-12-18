# ECVR: Heater Power for Heating a Liquid

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | water-heater-kw |
| Calculator version | 1.0.0 |
| Division | 29 Industrial Electrical |
| Public page | /calculators/water-heater-kw/ |
| Risk category | B (Engineering): Industrial load and thermal design. [rule: division 29] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 2c2bedd31464200a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Q = m × c × ΔT     P = Q / (t × η) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Q=mcΔT; P=Q/(tη). |
| Reference | Q = m × c × ΔT P = Q / (t × η) |
| Method basis | simplified: Heating estimate without losses unless entered |
| Standard and edition | Not applicable: The heat-energy equation is a general thermodynamic identity. Heater sizing standards depend on the equipment and application, not this generic equation. |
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

- 1 L of water is 1 kg
- Losses during heating are lumped in the efficiency

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Liquid volume | L | 1000 | > 0, no maximum |
| dT | Temperature rise (K) | (none) | 40 | > 0, <= 100 |
| t | Heating time | h | 2 | > 0, no maximum |
| eff | Heater and tank efficiency | (none) | 0.9 | > 0, <= 1 |
| c | Specific heat (kJ/kg·K) | (none) | 4.186 | >= 0.5, <= 10 |

## Output units

- E: Heat energy needed (kWh)
- P: Heater rating (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (1 reference, 2 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 23 of 23 passed (7 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":573.316,"dT":28.125,"t":2.477,"eff":0.821,"c":4.186}` | `{"E":"18.74922481","P":"9.21964402"}` | `{"E":"18.74922481","P":"9.21964402"}` |
| `{"V":2671.709,"dT":14.476,"t":7.012,"eff":0.848,"c":4.186}` | `{"E":"44.97119739","P":"7.563045122"}` | `{"E":"44.97119739","P":"7.563045122"}` |
| `{"V":2724.608,"dT":65.485,"t":5.818,"eff":0.869,"c":4.186}` | `{"E":"207.4639214","P":"41.03449463"}` | `{"E":"207.4639214","P":"41.03449464"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
