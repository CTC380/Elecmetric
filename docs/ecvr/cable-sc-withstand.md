# ECVR: Cable Short-Circuit Withstand

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | cable-sc-withstand |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /calculators/cable-sc-withstand/ |
| Risk category | C (Critical): Short-circuit withstand of a conductor; an error leaves a cable unprotected. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | efbeb54eb2bee337 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | S = I × √t / k |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): For short clearing times heat is not lost, so I²t=k²S² and S=I√t/k. |
| Reference | Adiabatic k values published in IEC 60364-4-43 / 60364-5-54; edition not revalidated: S = I × √t / k |
| Method basis | standard-method: Adiabatic k values published in IEC 60364-4-43 / 60364-5-54; edition not revalidated |
| Standard and edition | IEC 60364-4-43; IEC 60949, IEC 60364-4-43:2023 Ed 4.0; IEC 60949:1988 Ed 1.0 (public scope screened; licensed clause review pending) |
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

- Adiabatic heating (clearing time up to 5 s; below about 0.1 s use the let-through energy of the protective device instead)
- k values at the normal starting temperature, as published in IEC 60364-4-43 and IEC 60364-5-54. For PVC the standard lowers k for conductors above 300 mm² (copper 103, aluminium 68), and this calculator applies that when the required area is above 300 mm²
- Fault current is the prospective rms value at the cable
- IEC-type k values apply on every basis. AS/NZS 3008.1.1:2025 uses its own K and final-temperature tables (for XLPE a higher K, reported as 167.4 for 250 °C), so do not use this result as an AS/NZS 3008 check

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Isc | Fault current (rms) | kA | 25 | > 0, no maximum |
| t | Clearing time | s | 1 | > 0, <= 5 |
| mat | Conductor and insulation | choice | 2 | one of 1, 2, 3, 4 |

## Output units

- Amin: Minimum cross-section (mm²)
- Astd: Standard size (mm²)
- k: Material constant k

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (8 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 9 of 9 passed (2 boundary, 2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Isc":27.35,"t":1.03,"mat":4}` | `{"Amin":"295.2895578","k":"94","Astd":"300"}` | `{"Amin":"295.2895578","k":"94","Astd":"300"}` |
| `{"Isc":12.23,"t":1.79,"mat":3}` | `{"Amin":"215.297695","k":"76","Astd":"240"}` | `{"Amin":"215.297695","k":"76","Astd":"240"}` |
| `{"Isc":9.47,"t":0.72,"mat":2}` | `{"Amin":"56.19273749","k":"143","Astd":"70"}` | `{"Amin":"56.19273749","k":"143","Astd":"70"}` |

## Limitations: what is not checked

- The k values against the current edition of the standard (initial and final temperatures, size range, insulation).
- The real clearing time at the fault level: take it from the protective-device curve.
- Let-through energy of the breaker, and the withstand of screens and armour.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
