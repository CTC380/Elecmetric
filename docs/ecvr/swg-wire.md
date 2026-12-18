# ECVR: SWG to Diameter and Area

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | swg-wire |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /calculators/swg-wire/ |
| Risk category | A (Standard): Unit conversion between gauge systems. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 08c503bfbb67484c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | d = table value for the SWG number (7/0 = 0.500 in … 50 = 0.0010 in)     A = π d² / 4 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Diameter from the SWG table; A=πd²/4. |
| Reference | d = table value for the SWG number (7/0 = 0.500 in … 50 = 0.0010 in) A = π d² / 4 |
| Method basis | textbook |
| Standard and edition | Not applicable: SWG is a historical gauge table conversion, not a current universal cable-selection or ampacity method. Gauge conversion does not establish conductor compliance or current-carrying capacity. |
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

- Solid round conductor
- Diameters are the standard SWG table values; the series is a table, not a formula

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | SWG number (use 0 for 1/0, −1 for 2/0, down to −6 for 7/0) | (none) | 18 | >= -6, <= 50 |

## Output units

- d: Diameter (mm)
- din: Diameter (inches) (in)
- A: Cross-section (mm²)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 8 of 8 passed (6 reference, 0 unit, 2 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 57 of 57 passed |
| ETAF boundary, invalid and extreme tests | 6 of 6 passed (3 boundary, 1 extreme, 1 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 57)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":-6}` | `{"d":"12.7","din":"0.5","A":"126.6768698"}` | `{"d":"12.7","din":"0.5","A":"126.6768698"}` |
| `{"n":22}` | `{"d":"0.7112","din":"0.028","A":"0.3972586636"}` | `{"d":"0.7112","din":"0.028","A":"0.3972586636"}` |
| `{"n":50}` | `{"d":"0.0254","din":"0.001","A":"0.0005067074791"}` | `{"d":"0.0254","din":"0.001","A":"0.0005067074791"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
