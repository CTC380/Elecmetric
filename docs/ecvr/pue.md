# ECVR: Data Centre PUE

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pue |
| Calculator version | 1.0.0 |
| Division | 34 Data Center Electrical |
| Public page | /calculators/pue/ |
| Risk category | A (Standard): Ratio definition. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | c8afa5ae1ca6e15f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | PUE = total facility power / IT power     DCiE = 1 / PUE × 100 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): PUE=total facility power/IT power; DCiE=1/PUE. |
| Reference | PUE = total facility power / IT power DCiE = 1 / PUE × 100 |
| Method basis | textbook |
| Standard and edition | ISO/IEC 30134-2, 2026 Ed 2 (public scope screened; licensed clause review pending) |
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

- Both powers are averaged over the same period
- IT power is measured at the PDU or rack outlet

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Pt | Total facility power | kW | 1500 | > 0, no maximum |
| Pit | IT equipment power | kW | 1000 | > 0, no maximum |

## Output units

- pue: PUE
- dcie: DCiE (IT share of total, %)
- oh: Overhead (cooling, losses, lighting) (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (3 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Pt":1243.417,"Pit":381.072}` | `{"pue":"3.26294506","dcie":"30.6471602","oh":"862.345"}` | `{"pue":"3.26294506","dcie":"30.6471602","oh":"862.345"}` |
| `{"Pt":637.2,"Pit":443.487}` | `{"pue":"1.436795216","dcie":"69.59934087","oh":"193.713"}` | `{"pue":"1.436795216","dcie":"69.59934087","oh":"193.713"}` |
| `{"Pt":2742.619,"Pit":330.559}` | `{"pue":"8.2969122","dcie":"12.05267666","oh":"2412.06"}` | `{"pue":"8.2969122","dcie":"12.05267666","oh":"2412.06"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
