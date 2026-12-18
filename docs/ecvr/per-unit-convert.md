# ECVR: Per-Unit Base Conversion

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | per-unit-convert |
| Calculator version | 1.0.0 |
| Division | 19 Power Systems |
| Public page | /calculators/per-unit-convert/ |
| Risk category | A (Standard): Unit conversion between per-unit and actual values. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 5d89f336c089175e (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Znew = Zold × (Snew / Sold) × (Vold / Vnew)² |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Znew=Zold(Snew/Sold)(Vold/Vnew)². |
| Reference | Znew = Zold × (Snew / Sold) × (Vold / Vnew)² |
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

- Same physical impedance, different base

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| z | Impedance on old base (pu) | (none) | 0.08 | > 0, no maximum |
| S1 | Old MVA base | MVA | 10 | > 0, no maximum |
| V1 | Old voltage base | kV | 11 | > 0, no maximum |
| S2 | New MVA base | MVA | 100 | > 0, no maximum |
| V2 | New voltage base | kV | 11 | > 0, no maximum |

## Output units

- zn: Impedance on new base (pu)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (2 reference, 4 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 16 of 16 passed (5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"z":0.278,"S1":31.173,"V1":4.242,"S2":187.293,"V2":15.764}` | `{"zn":"0.1209473113"}` | `{"zn":"0.1209473113"}` |
| `{"z":0.036,"S1":21.8,"V1":29.141,"S2":118.886,"V2":20.309}` | `{"zn":"0.404211388"}` | `{"zn":"0.404211388"}` |
| `{"z":0.058,"S1":17.616,"V1":10.225,"S2":186.48,"V2":1.295}` | `{"zn":"38.27719009"}` | `{"zn":"38.27719009"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
