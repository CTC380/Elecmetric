# ECVR: mAh to Wh and Wh to mAh

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | battery-mah-wh |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /pages/mah-to-wh.html |
| Risk category | A (Standard): Unit conversion. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | cf56f346c515a177 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Wh = mAh × V / 1000     mAh = Wh × 1000 / V |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Wh = Ah × V; mAh = 1000 × Ah. |
| Reference | Wh = mAh × V / 1000 mAh = Wh × 1000 / V |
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

- Nominal (mid-discharge) voltage, not the full-charge voltage
- Constant voltage over the discharge

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Q | Battery capacity | mAh | 5000 | > 0, no maximum; optional |
| V | Nominal voltage | V | 3.7 | > 0, no maximum; optional |
| E | Energy | Wh |  | > 0, no maximum; optional |

## Output units

- Q: Battery capacity (mAh)
- V: Nominal voltage (V)
- E: Energy (Wh)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (6 reference, 2 unit, 3 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 32 of 32 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 32)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Q":19960.411,"V":7.116}` | `{"E":"142.0382847"}` | `{"E":"142.0382847"}` |
| `{"Q":10186.685,"V":46.561}` | `{"E":"474.3022403"}` | `{"E":"474.3022403"}` |
| `{"Q":15.064884,"QUnit":"Ah","V":43.159}` | `{"E":"650.1853286"}` | `{"E":"650.1853286"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
