# ECVR: Inductive and Capacitive Reactance

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | reactance |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/reactance/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | f131ceb52ae5b1dd (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | XL = 2π f L     XC = 1 / (2π f C) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): XL=2πfL; XC=1/(2πfC). |
| Reference | XL = 2π f L XC = 1 / (2π f C) |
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

- Sinusoidal, single frequency
- Ideal components

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| f | Frequency | Hz | 50 | > 0, no maximum |
| L | Inductance | mH | 100 | > 0, no maximum |
| C | Capacitance | µF | 100 | > 0, no maximum |

## Output units

- XL: Inductive reactance XL (Ω)
- XC: Capacitive reactance XC (Ω)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (2 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"f":50,"L":166.286,"C":495.923}` | `{"XL":"52.2402876","XC":"6.418534454"}` | `{"XL":"52.2402876","XC":"6.418534454"}` |
| `{"f":50,"L":143.399,"C":187.617}` | `{"XL":"45.05012449","XC":"16.96594052"}` | `{"XL":"45.05012449","XC":"16.96594052"}` |
| `{"f":60,"L":322.513,"C":432.731}` | `{"XL":"121.5845366","XC":"6.129864477"}` | `{"XL":"121.5845366","XC":"6.129864477"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
