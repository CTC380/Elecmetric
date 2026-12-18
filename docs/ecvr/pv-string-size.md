# ECVR: Solar PV String Length

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pv-string-size |
| Calculator version | 1.0.0 |
| Division | 25 Solar PV |
| Public page | /calculators/solar-pv-string-size/ |
| Risk category | C (Critical): String voltage against equipment and system limits at temperature extremes. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 35b7b1fed10c6b8d (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Voc(cold) = Voc × (1 + tc × (Tmin − 25))     N = floor(Vmax / Voc(cold)) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Voc corrected for cold temperature; maximum modules per string=floor(Vmax/Voc,cold). |
| Reference | Voc(cold) = Voc × (1 + tc × (Tmin − 25)) N = floor(Vmax / Voc(cold)) |
| Method basis | textbook |
| Standard and edition | IEC 62548-1, 2023 + AMD1:2025, consolidated version (public scope screened; licensed clause review pending) |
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

- Standard test conditions are 25 °C
- Linear temperature coefficient

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Voc | Module open-circuit voltage (STC) | V | 49.5 | > 0, no maximum |
| tc | Voc temperature coefficient (%/°C) | (none) | -0.28 | >= -1, <= 0 |
| Tmin | Lowest site temperature (°C) | (none) | -5 | >= -60, <= 25 |
| Vmax | Maximum system voltage | V | 1000 | > 0, no maximum |

## Output units

- Vc: Cold open-circuit voltage per module (V)
- N: Maximum modules per string

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (2 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 22 of 22 passed |
| ETAF boundary, invalid and extreme tests | 17 of 17 passed (6 boundary, 4 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 22)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Voc":61.67,"tc":-0.349,"Tmin":-18.9,"Vmax":1000}` | `{"Vc":"71.11852237","N":"14"}` | `{"Vc":"71.11852237","N":"14"}` |
| `{"Voc":36.46,"tc":-0.342,"Tmin":3,"Vmax":1500}` | `{"Vc":"39.2032504","N":"38"}` | `{"Vc":"39.2032504","N":"38"}` |
| `{"Voc":40,"tc":-0.5,"Tmin":-15,"Vmax":1200}` | `{"Vc":"48","N":"25"}` | `{"Vc":"48","N":"25"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
