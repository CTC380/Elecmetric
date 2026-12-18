# ECVR: Induction Motor Slip

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | motor-slip |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/motor-slip/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | a2de67b24467f487 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ns = 120 × f / p     slip = (Ns − N) / Ns × 100 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ns=120f/p; slip=(Ns−N)/Ns. |
| Reference | Ns = 120 × f / p slip = (Ns − N) / Ns × 100 |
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

- Motor operation (rotor at or below synchronous speed)
- Poles is the total pole count

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| f | Supply frequency | Hz | 50 | > 0, no maximum |
| poles | Number of poles | (none) | 4 | >= 2, <= 48 |
| N | Rotor speed | rpm | 1470 | > 0, no maximum |

## Output units

- Ns: Synchronous speed (rpm)
- slip: Slip (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (4 reference, 1 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (3 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"f":50,"poles":4,"N":1461}` | `{"Ns":"1500","slip":"2.6"}` | `{"Ns":"1500","slip":"2.6"}` |
| `{"f":60,"poles":4,"N":1699.1999999999998}` | `{"Ns":"1800","slip":"5.6"}` | `{"Ns":"1800","slip":"5.6"}` |
| `{"f":60,"poles":6,"N":1138.8}` | `{"Ns":"1200","slip":"5.1"}` | `{"Ns":"1200","slip":"5.1"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
