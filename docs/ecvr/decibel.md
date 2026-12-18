# ECVR: Decibel Converter

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | decibel |
| Calculator version | 1.0.0 |
| Division | 23 Electronics |
| Public page | /calculators/decibel/ |
| Risk category | A (Standard): Logarithmic ratio definition. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | e7face8ccf219021 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | dB = 20 log10(Vout / Vin)     dB = 10 log10(Pout / Pin) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): dB=20log10 of a voltage or current ratio and 10log10 of a power ratio. |
| Reference | dB = 20 log10(Vout / Vin) dB = 10 log10(Pout / Pin) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook circuit identity (Ohm's law, power, series/parallel, AC circuit theory); no governing standard |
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

- Same impedance at input and output for the voltage form

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| rv | Voltage ratio (Vout / Vin) | (none) | 10 | > 0, no maximum |
| rp | Power ratio (Pout / Pin) | (none) | 100 | > 0, no maximum |

## Output units

- dv: Voltage gain (dB)
- dp: Power gain (dB)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 6 of 6 passed (2 reference, 0 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"rv":459.402,"rp":411.389}` | `{"dv":"53.24385763","dp":"26.14252675"}` | `{"dv":"53.24385763","dp":"26.14252675"}` |
| `{"rv":423.789,"rp":963.807}` | `{"dv":"52.5429936","dp":"29.83990076"}` | `{"dv":"52.5429936","dp":"29.83990076"}` |
| `{"rv":793.298,"rp":497.386}` | `{"dv":"57.98872719","dp":"26.96693557"}` | `{"dv":"57.98872719","dp":"26.96693557"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
