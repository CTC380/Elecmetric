# ECVR: Joules, Volts, Charge and eV (any two)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | energy-voltage-charge |
| Calculator version | 1.0.0 |
| Division | 02 Ohm's Law |
| Public page | /pages/joules-to-volts.html |
| Risk category | A (Standard): Single textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 78b4d3819dcda96b (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E = Q × V     (1 eV = 1.602176634×10⁻¹⁹ J, the energy of one elementary charge e through 1 V) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): E=QV; 1 eV=1.602176634×10⁻¹⁹ J (SI exact). |
| Reference | E = Q × V (1 eV = 1.602176634×10⁻¹⁹ J, the energy of one elementary charge e through 1 V) |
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

- Magnitudes only: signs and direction are ignored
- Charge moves through the whole potential difference
- Elementary charge e = 1.602176634×10⁻¹⁹ C (exact SI value)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E | Energy | J |  | > 0, no maximum; optional |
| V | Voltage | V | 12 | > 0, no maximum; optional |
| Q | Charge | C | 2 | > 0, no maximum; optional |

## Output units

- E: Energy (J)
- Eev: Energy in electronvolts (eV)
- V: Voltage (V)
- Q: Charge (C)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (7 reference, 2 unit, 3 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Q":47.148,"V":575.641}` | `{"E":"27140.32187"}` | `{"E":"27140.32187"}` |
| `{"Q":42.147,"V":550.665}` | `{"E":"23208.87775"}` | `{"E":"23208.87776"}` |
| `{"E":32227.34,"EUnit":"eV","Q":10,"QUnit":"e"}` | `{"V":"3222.734"}` | `{"V":"3222.734"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
