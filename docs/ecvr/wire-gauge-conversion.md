# ECVR: AWG to Diameter and Area

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | wire-gauge-conversion |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /pages/wire-gauge.html |
| Risk category | A (Standard): Unit conversion between gauge systems. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 316d496e0c5670db (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | d = 0.127 mm × 92^((36 − n) / 39)     A = π d² / 4 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): d=0.127mm·92^((36−n)/39); A=πd²/4. |
| Reference | d = 0.127 mm × 92^((36 − n) / 39) A = π d² / 4 |
| Method basis | textbook |
| Standard and edition | ASTM B258, B258-18 (reapproved 2026) (public scope screened; licensed clause review pending) |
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

- Solid round conductor
- Standard AWG definition

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | AWG (use −1 for 00, −2 for 000, −3 for 0000) | (none) | 10 | >= -3, <= 40 |

## Output units

- d: Diameter (mm)
- A: Cross-section (mm²)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 5 of 5 passed (3 reference, 0 unit, 2 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 6 of 6 passed (3 boundary, 1 extreme, 1 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":20}` | `{"d":"0.8118209704","A":"0.5176192419"}` | `{"d":"0.8118209704","A":"0.5176192419"}` |
| `{"n":6}` | `{"d":"4.115378099","A":"13.30176789"}` | `{"d":"4.115378099","A":"13.30176789"}` |
| `{"n":8}` | `{"d":"3.263643206","A":"8.36556406"}` | `{"d":"3.263643206","A":"8.36556406"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
