# ECVR: Amps to Watts

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | amps-to-watts |
| Calculator version | 1.0.0 |
| Division | 05 Single Phase |
| Public page | /pages/amps-to-watts.html |
| Risk category | B (Engineering): Single-phase current and power conversions used to size circuits. [rule: division 05] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | e39e8468f006c122 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | P = k × V × I × pf     k = 1 (single-phase, DC), √3 (three-phase L-L) or 3 (three-phase L-N) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): P=k·V·I·pf with k=1 single-phase/DC, √3 three-phase line-to-line, 3 three-phase line-to-neutral. |
| Reference | P = k × V × I × pf k = 1 (single-phase, DC), √3 (three-phase L-L) or 3 (three-phase L-N) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook power and energy identity (single-phase, three-phase, power factor, per-unit); no governing standard |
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

- Single-phase AC by default; choose DC or three-phase above
- V is RMS
- DC takes the power factor as 1

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Current | A | 10 | > 0, no maximum |
| V | Voltage | V | 230 | > 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| phase | Current type | choice | 1 | one of 3, 1, 0 |
| vt | Voltage type (three-phase only) | choice | 0 | one of 0, 1 |

## Output units

- P: Real power (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (4 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 12 of 12 passed (2 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":8.297,"V":230,"pf":0.606}` | `{"P":"1156.43586"}` | `{"P":"1156.43586"}` |
| `{"I":70.972,"V":415,"pf":0.552,"phase":0}` | `{"P":"29453.38"}` | `{"P":"29453.38"}` |
| `{"I":133.557,"V":415,"pf":0.654,"phase":3}` | `{"P":"62784.59941"}` | `{"P":"62784.59941"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
