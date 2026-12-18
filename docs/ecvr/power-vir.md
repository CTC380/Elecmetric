# ECVR: Power from Voltage and Current

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | power-vir |
| Calculator version | 1.0.0 |
| Division | 02 Ohm's Law |
| Public page | /pages/volts-to-watts.html |
| Risk category | A (Standard): Single textbook identity. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 94030486dca1ac49 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | P = V × I     R = V / I |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): P=VI; R=V/I. |
| Reference | P = V × I R = V / I |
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

- Steady DC or purely resistive AC load
- AC values are RMS

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Voltage | V | 230 | > 0, no maximum |
| I | Current | A | 5 | > 0, no maximum |

## Output units

- P: Power (W)
- R: Resistance (Ω)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (3 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":592.108,"I":24.921}` | `{"P":"14755.92347","R":"23.7593997"}` | `{"P":"14755.92347","R":"23.7593997"}` |
| `{"V":2.482,"I":59.602}` | `{"P":"147.932164","R":"0.04164289789"}` | `{"P":"147.932164","R":"0.04164289789"}` |
| `{"V":473.138,"I":44.788}` | `{"P":"21190.90474","R":"10.5639457"}` | `{"P":"21190.90474","R":"10.5639457"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
