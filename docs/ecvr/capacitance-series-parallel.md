# ECVR: Capacitors in Series and Parallel

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | capacitance-series-parallel |
| Calculator version | 1.0.0 |
| Division | 21 Capacitors and Reactive Power |
| Public page | /calculators/capacitance-series-parallel/ |
| Risk category | A (Standard): Textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | fc3b4983aea88454 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Parallel: C = C1 + C2 + C3     Series: 1/C = 1/C1 + 1/C2 + 1/C3 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Parallel capacitors add; series capacitors add reciprocals (charge equal, voltages add). |
| Reference | Parallel: C = C1 + C2 + C3 Series: 1/C = 1/C1 + 1/C2 + 1/C3 |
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

- Ideal capacitors
- Voltage ratings are not checked

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| C1 | Capacitor 1 | µF | 10 | > 0, no maximum |
| C2 | Capacitor 2 | µF | 22 | > 0, no maximum |
| C3 | Capacitor 3 | µF | 47 | > 0, no maximum |

## Output units

- Cp: In parallel (µF)
- Cs: In series (µF)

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
| `{"C1":14.259,"C2":61.891,"C3":22.89}` | `{"Cp":"99.04","Cs":"7.69374092"}` | `{"Cp":"99.04","Cs":"7.69374092"}` |
| `{"C1":15.214,"C2":13.598,"C3":89.191}` | `{"Cp":"118.003","Cs":"6.645354838"}` | `{"Cp":"118.003","Cs":"6.645354838"}` |
| `{"C1":67.508,"C2":28.536,"C3":46.245}` | `{"Cp":"142.289","Cs":"13.98983479"}` | `{"Cp":"142.289","Cs":"13.98983479"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
