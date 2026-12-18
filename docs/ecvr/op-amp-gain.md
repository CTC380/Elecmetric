# ECVR: Op-Amp Gain

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | op-amp-gain |
| Calculator version | 1.0.0 |
| Division | 23 Electronics |
| Public page | /calculators/op-amp-gain/ |
| Risk category | B (Engineering): Electronic circuit design values. [rule: division 23] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 3013d769d993abdf (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Inverting: A = −Rf / Rin     Non-inverting: A = 1 + Rf / Rin |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Virtual short and zero input current give A=−Rf/Rin (inverting) and 1+Rf/Rin (non-inverting). |
| Reference | Inverting: A = −Rf / Rin Non-inverting: A = 1 + Rf / Rin |
| Method basis | textbook |
| Standard and edition | Not applicable: Ideal inverting and non-inverting gain are textbook circuit equations. Device bandwidth, offset, stability and output limits are manufacturer-specific. |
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

- Ideal op-amp
- Output stays within the supply rails

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Rf | Feedback resistor | kΩ | 100 | > 0, no maximum |
| Rin | Input resistor | kΩ | 10 | > 0, no maximum |
| Vin | Input voltage | V | 0.5 | > 0, no maximum |
| cfg | Configuration | choice | 1 | one of 1, 2 |

## Output units

- A: Voltage gain
- Vo: Output voltage (V)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (2 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 12 of 12 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 12)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Rf":530.74,"Rin":95.856,"Vin":0.934,"cfg":1}` | `{"A":"-5.536846937","Vo":"-5.171415039"}` | `{"A":"-5.536846937","Vo":"-5.171415039"}` |
| `{"Rf":162.472,"Rin":68.554,"Vin":0.13,"cfg":1}` | `{"A":"-2.369985705","Vo":"-0.3080981416"}` | `{"A":"-2.369985705","Vo":"-0.3080981416"}` |
| `{"Rf":105.43,"Rin":78.363,"Vin":0.592,"cfg":2}` | `{"A":"2.345405357","Vo":"1.388479971"}` | `{"A":"2.345405357","Vo":"1.388479971"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
