# ECVR: RC Filter Cutoff

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | rc-filter-cutoff |
| Calculator version | 1.0.0 |
| Division | 23 Electronics |
| Public page | /calculators/rc-filter-cutoff/ |
| Risk category | A (Standard): Textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 8d50b6fbc3735647 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | fc = 1 / (2π R C)     Low-pass: \|H\| = 1 / √(1 + (f/fc)²), φ = −atan(f/fc)     High-pass: \|H\| = (f/fc) / √(1 + (f/fc)²), φ = atan(fc/f) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): First-order transfer H=1/(1+jωRC); cutoff where \|H\|=1/√2 at ωc=1/RC. |
| Reference | fc = 1 / (2π R C) Low-pass: \|H\| = 1 / √(1 + (f/fc)²), φ = −atan(f/fc) High-pass: \|H\| = (f/fc) / √(1 + (f/fc)²), φ = atan(fc/f) |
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

- Ideal source and an unloaded output
- First-order filter, so 20 dB per decade roll-off

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| R | Resistance | kΩ | 1 | > 0, no maximum |
| C | Capacitance | nF | 100 | > 0, no maximum |
| f | Frequency of interest | Hz | 1000 | > 0, no maximum |
| type | Filter type | choice | 1 | one of 1, 2 |

## Output units

- fc: Cutoff frequency (−3 dB) (Hz)
- g: Gain at the frequency of interest (dB)
- ph: Phase shift (°)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (3 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"R":94.339,"C":229.477,"f":6728.462,"type":1}` | `{"fc":"7.351732554"}` | `{"fc":"7.351732554"}` |
| `{"R":45.061,"C":9.041,"f":81.363,"type":1}` | `{"fc":"390.6635003"}` | `{"fc":"390.6635003"}` |
| `{"R":4.85,"C":723.291,"f":5326.072,"type":1}` | `{"fc":"45.36963986"}` | `{"fc":"45.36963986"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
