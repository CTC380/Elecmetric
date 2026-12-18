# ECVR: Lumens and Watts (luminous efficacy)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | lumens-watts |
| Calculator version | 1.0.0 |
| Division | 28 Lighting |
| Public page | /pages/lumens-to-watts.html |
| Risk category | A (Standard): Unit relationship. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | caa13d410e8aa9a9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Φ = P × η     P = Φ / η     η = Φ / P |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): η=Φ/P. |
| Reference | Φ = P × η P = Φ / η η = Φ / P |
| Method basis | textbook |
| Standard and edition | Not applicable: Luminous efficacy is a ratio of source lumens to electrical watts. Actual efficacy is product-specific; this calculator uses a user-entered value and does not apply a standards table. |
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

- Power is the lamp or luminaire input power as stated for the efficacy
- Efficacy is taken from the data sheet

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| phi | Luminous flux (lm) | (none) |  | > 0, no maximum; optional |
| P | Electrical power | W | 10 | > 0, no maximum; optional |
| eta | Luminous efficacy (lm/W) | (none) | 100 | > 0, no maximum; optional |

## Output units

- phi: Luminous flux (lm)
- P: Electrical power (W)
- eta: Luminous efficacy (lm/W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (6 reference, 1 unit, 3 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":218.36,"eta":19.3}` | `{"phi":"4214.348"}` | `{"phi":"4214.348"}` |
| `{"P":1105.81,"eta":59.2}` | `{"phi":"65463.952"}` | `{"phi":"65463.952"}` |
| `{"phi":197444.863,"P":1622.39}` | `{"eta":"121.7"}` | `{"eta":"121.7"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
