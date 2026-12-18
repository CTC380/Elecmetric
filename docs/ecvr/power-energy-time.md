# ECVR: Watts, Joules, kWh and Time (any two)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | power-energy-time |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /pages/kw-to-kwh.html |
| Risk category | A (Standard): Unit relationship between energy, power and time. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | b5f0d37c43eda4e9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E = P × t     (1 W × 1 s = 1 J,  1 kW × 1 h = 1 kWh = 3.6 MJ) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): E=P·t. |
| Reference | E = P × t (1 W × 1 s = 1 J, 1 kW × 1 h = 1 kWh = 3.6 MJ) |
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

- Constant power over the whole time
- Real (active) power, not apparent power

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Power | W | 100 | > 0, no maximum; optional |
| E | Energy | J |  | > 0, no maximum; optional |
| t | Time | s | 10 | > 0, no maximum; optional |

## Output units

- P: Power (W)
- E: Energy (J)
- t: Time (s)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (8 reference, 2 unit, 3 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 32 of 32 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 32)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":3983.281,"t":2171.379}` | `{"E":"8649212.714"}` | `{"E":"8649212.715"}` |
| `{"P":3048.511,"t":4268.124}` | `{"E":"13011422.96"}` | `{"E":"13011422.96"}` |
| `{"P":3.085097,"PUnit":"kW","t":1.9393088888888887,"tUnit":"h"}` | `{"E":"21538641.73"}` | `{"E":"21538641.73"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
