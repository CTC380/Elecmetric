# ECVR: Capacitor Bank Size (µF)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pf-capacitor-uf |
| Calculator version | 1.0.0 |
| Division | 21 Capacitors and Reactive Power |
| Public page | /calculators/pf-capacitor-uf/ |
| Risk category | B (Engineering): Reactive compensation sizing. [rule: division 21] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | bca4ab83b3aead4a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | C = Q / (3 × 2π f × V²)     I = Q / (√3 × V) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Per-phase delta capacitor C=Q/(3·2πf·V²) (line voltage across each leg). |
| Reference | C = Q / (3 × 2π f × V²) I = Q / (√3 × V) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook power and energy identity (single-phase, three-phase, power factor, per-unit); no governing standard |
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

- Delta connection
- Rated kVAR is at the stated voltage

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Q | Bank rating | kVAR | 58.4 | > 0, no maximum |
| V | Line voltage (L-L) | V | 415 | > 0, no maximum |
| f | Frequency | Hz | 50 | > 0, no maximum |

## Output units

- C: Capacitance per phase (µF)
- I: Bank line current (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (2 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Q":253.292,"V":690,"f":60}` | `{"C":"470.4039049","I":"211.9394266"}` | `{"C":"470.4039049","I":"211.9394266"}` |
| `{"Q":369.833,"V":690,"f":50}` | `{"C":"824.2071003","I":"309.4538871"}` | `{"C":"824.2071003","I":"309.4538871"}` |
| `{"Q":354.174,"V":400,"f":60}` | `{"C":"1957.24107","I":"511.2061356"}` | `{"C":"1957.24107","I":"511.2061356"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
