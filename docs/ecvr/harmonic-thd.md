# ECVR: Current THD

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | harmonic-thd |
| Calculator version | 1.0.0 |
| Division | 20 Harmonics |
| Public page | /calculators/harmonic-thd/ |
| Risk category | B (Engineering): Harmonic distortion assessment. [rule: division 20] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 8c0093d091a144a6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | THD = √(I3² + I5² + I7²) / I1 × 100     Irms = √(I1² + I3² + I5² + I7²) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): THD=√ΣIh²/I1; Irms=√(ΣIh²). |
| Reference | THD = √(I3² + I5² + I7²) / I1 × 100 Irms = √(I1² + I3² + I5² + I7²) |
| Method basis | textbook |
| Standard and edition | IEEE 519; IEC 61000-4-7, IEEE 519-2022; IEC 61000-4-7:2002 + A1:2008 consolidated (public scope screened; licensed clause review pending) |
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

- Only the harmonics entered are included
- Magnitudes are RMS

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I1 | Fundamental current | A | 100 | > 0, no maximum |
| I3 | 3rd harmonic | A | 20 | >= 0, no maximum |
| I5 | 5th harmonic | A | 12 | >= 0, no maximum |
| I7 | 7th harmonic | A | 8 | >= 0, no maximum |

## Output units

- thd: THD (%)
- Irms: Total RMS current (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (2 reference, 4 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 16 of 16 passed (3 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I1":105.892,"I3":11.801,"I5":28.08,"I7":5.704}` | `{"thd":"29.26422728","Irms":"110.3331377"}` | `{"thd":"29.26422728","Irms":"110.3331377"}` |
| `{"I1":455.919,"I3":18.371,"I5":10.456,"I7":29.14}` | `{"thd":"7.896021176","Irms":"457.3380541"}` | `{"thd":"7.896021176","Irms":"457.3380541"}` |
| `{"I1":182.573,"I3":73.574,"I5":42.651,"I7":36.268}` | `{"thd":"50.63907623","Irms":"204.6472805"}` | `{"thd":"50.63907623","Irms":"204.6472805"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
