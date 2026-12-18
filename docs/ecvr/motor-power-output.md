# ECVR: Motor Output Power and Efficiency Loss

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | motor-power-output |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/motor-power-output/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 9578a6784e03d456 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Pin = √3 × V × I × pf     Pout = Pin × η     loss = Pin − Pout |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Pin=√3VI pf; Pout=η·Pin. |
| Reference | Pin = √3 × V × I × pf Pout = Pin × η loss = Pin − Pout |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook machine relation (slip, torque, shaft power, transformer efficiency); inputs come from the data sheet |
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

- Three-phase, balanced
- Efficiency is the value at this load, not nameplate

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Line voltage (L-L) | V | 415 | > 0, no maximum |
| I | Line current | A | 140 | > 0, no maximum |
| pf | Power factor | (none) | 0.88 | > 0, <= 1 |
| eff | Efficiency | (none) | 0.93 | > 0, <= 1 |

## Output units

- Pin: Electrical input (kW)
- Pout: Shaft output (kW)
- loss: Motor loss (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (1 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 17 of 17 passed (4 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":415,"I":50.276,"pf":0.631,"eff":0.802}` | `{"Pin":"22.80335776","Pout":"18.28829292","loss":"4.515064836"}` | `{"Pin":"22.80335776","Pout":"18.28829292","loss":"4.515064836"}` |
| `{"V":415,"I":306.911,"pf":0.72,"eff":0.857}` | `{"Pin":"158.8377311","Pout":"136.1239355","loss":"22.71379555"}` | `{"Pin":"158.8377311","Pout":"136.1239355","loss":"22.71379555"}` |
| `{"V":415,"I":348.628,"pf":0.762,"eff":0.703}` | `{"Pin":"190.9527687","Pout":"134.2397964","loss":"56.71297232"}` | `{"Pin":"190.9527687","Pout":"134.2397964","loss":"56.71297232"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
