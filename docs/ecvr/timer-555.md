# ECVR: 555 Timer Astable

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | timer-555 |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/timer-555/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | a5f263c94dab4d5e (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | f = 1 / (ln2 × (R1 + 2 R2) × C)     Th = ln2 × (R1 + R2) × C     Tl = ln2 × R2 × C |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Capacitor charges via R1+R2 and discharges via R2 between 1/3 and 2/3 Vcc, giving ln2 time factors. |
| Reference | f = 1 / (ln2 × (R1 + 2 R2) × C) Th = ln2 × (R1 + R2) × C Tl = ln2 × R2 × C |
| Method basis | textbook |
| Standard and edition | Not applicable: The astable 555 timing equations are textbook approximations. Actual timing depends on IC variant, tolerances, threshold levels and manufacturer data. |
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

- Ideal components, supply well within the 555 range
- The common 1.44 / ((R1 + 2R2) C) is this formula with ln2 rounded

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| R1 | R1 (VCC to discharge) | kΩ | 10 | > 0, no maximum |
| R2 | R2 (discharge to threshold) | kΩ | 47 | > 0, no maximum |
| C | Timing capacitor C | µF | 10 | > 0, no maximum |

## Output units

- f: Frequency (Hz)
- T: Period (s)
- Th: Output high time (s)
- Tl: Output low time (s)
- duty: Duty cycle (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (2 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"R1":79.845,"R2":44.296,"C":37.676}` | `{"f":"0.2273863966","duty":"73.70174012"}` | `{"f":"0.2273381142","duty":"73.70174012"}` |
| `{"R1":30.492,"R2":85.136,"C":45.411}` | `{"f":"0.158277747","duty":"57.59399095"}` | `{"f":"0.1582441389","duty":"57.59399095"}` |
| `{"R1":15.037,"R2":99.998,"C":99.145}` | `{"f":"0.06768475081","duty":"53.49644008"}` | `{"f":"0.06767037885","duty":"53.49644008"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
