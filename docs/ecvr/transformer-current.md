# ECVR: Transformer Full-Load Current

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-current |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-current/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | bee538c239019c0a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | I = S / (√3 × V) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): I=S/(√3V). |
| Reference | I = S / (√3 × V) |
| Method basis | textbook |
| Standard and edition | IEC 60076-1, 2011 Ed 3.0 (public scope screened; licensed clause review pending) |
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

- Three-phase transformer
- Rated kVA at rated voltage

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| S | Transformer rating | kVA | 1000 | > 0, no maximum |
| V | Winding voltage (L-L) | V | 415 | > 0, no maximum |

## Output units

- I: Rated current (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (3 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"S":2792.473,"V":400}` | `{"I":"4030.587596"}` | `{"I":"4030.587596"}` |
| `{"S":1710.655,"V":230}` | `{"I":"4294.117934"}` | `{"I":"4294.117934"}` |
| `{"S":2463.398,"V":230}` | `{"I":"6183.667384"}` | `{"I":"6183.667384"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
