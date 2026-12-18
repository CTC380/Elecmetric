# ECVR: RMS, Peak and Peak-to-Peak

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | rms-peak |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/rms-peak/ |
| Risk category | A (Standard): Waveform identities. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | f6daeef2d3f58e06 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Vrms = Vpeak / √2     Vpp = 2 × Vpeak |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Sine: Vrms=Vpeak/√2; Vpp=2Vpeak. |
| Reference | Vrms = Vpeak / √2 Vpp = 2 × Vpeak |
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

- Pure sine wave, no DC offset

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Vp | Peak voltage | V | 325 | > 0, no maximum |

## Output units

- Vrms: RMS voltage (V)
- Vpp: Peak-to-peak (V)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 5 of 5 passed (2 reference, 1 unit, 2 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 4 of 4 passed (1 extreme, 2 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Vp":391.745}` | `{"Vrms":"277.005546","Vpp":"783.49"}` | `{"Vrms":"277.005546","Vpp":"783.49"}` |
| `{"Vp":648.397}` | `{"Vrms":"458.4859156","Vpp":"1296.794"}` | `{"Vrms":"458.4859156","Vpp":"1296.794"}` |
| `{"Vp":201.008}` | `{"Vrms":"142.1341199","Vpp":"402.016"}` | `{"Vrms":"142.1341199","Vpp":"402.016"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
