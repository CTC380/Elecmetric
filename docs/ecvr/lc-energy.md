# ECVR: Energy in a Capacitor and an Inductor

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | lc-energy |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/lc-energy/ |
| Risk category | A (Standard): Textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 0fe8b6f786efec18 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ec = ½ C V²     El = ½ L I² |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ec=½CV²; El=½LI². |
| Reference | Ec = ½ C V² El = ½ L I² |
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

- Ideal components

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| C | Capacitance | µF | 100 | > 0, no maximum |
| V | Capacitor voltage | V | 400 | > 0, no maximum |
| L | Inductance | mH | 50 | > 0, no maximum |
| I | Inductor current | A | 10 | > 0, no maximum |

## Output units

- Ec: Capacitor energy (J)
- El: Inductor energy (J)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (1 reference, 4 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"C":1769.8,"V":641.253,"L":227.932,"I":7.357}` | `{"Ec":"363.8756673","El":"6.168460921"}` | `{"Ec":"363.8756673","El":"6.168460921"}` |
| `{"C":907.93,"V":510.99,"L":308.743,"I":23.908}` | `{"Ec":"118.5351553","El":"88.23758606"}` | `{"Ec":"118.5351553","El":"88.23758606"}` |
| `{"C":508.424,"V":642.635,"L":343.93,"I":23.88}` | `{"Ec":"104.9844065","El":"98.0637979"}` | `{"Ec":"104.9844065","El":"98.0637979"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
