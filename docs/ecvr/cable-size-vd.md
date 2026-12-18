# ECVR: Cable Size for Voltage Drop

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | cable-size-vd |
| Calculator version | 1.0.0 |
| Division | 10 Cable and Wire |
| Public page | /calculators/cable-size/ |
| Risk category | C (Critical): Selects a conductor size; an undersized conductor is a fire and safety risk. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 867488132171bd31 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | A = k × I × L × ρθ × cos φ / (Vmax − k × I × L × X × sin φ)     k = √3 (three-phase) or 2 (single-phase) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Rearranging Vmax = k·I·L(ρθ cosφ/A + X sinφ) for A gives the stated expression. |
| Reference | Sizes for voltage drop only from the IEC 60228 size list; ampacity is a separate check: A = k × I × L × ρθ × cos φ / (Vmax − k × I × L × X × sin φ) k = √3 (three-phase) or 2 (single-phase) |
| Method basis | standard-method: Sizes for voltage drop only from the IEC 60228 size list; ampacity is a separate check |
| Standard and edition | IEC 60364-5-52; IEC 60228, IEC 60364-5-52:2009 + A1:2024 Ed 3.1; IEC 60228:2023 Ed 4.0 (public scope screened; licensed clause review pending) |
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

- Resistivity is the 20 °C value corrected linearly to the full-load conductor temperature (70 or 90 °C), about 0.0206 and 0.0220 Ω·mm²/m for copper; some wiring-rule methods use higher tabulated values at operating temperature, so check against the method you follow, especially near a size boundary
- Power factor is lagging (inductive); a leading load is not supported
- Reactance treated as constant, independent of size
- Standard sizes from the IEC 60228 preferred series, 1.5 to 630 mm²
- Copper 0.017241 and aluminium 0.02826 Ω·mm²/m at 20 °C

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Load current | A | 400.94 | > 0, no maximum |
| L | Route length | m | 180 | > 0, no maximum |
| V | System voltage (L-L) | V | 400 | > 0, no maximum |
| lim | Allowed drop (%) | (none) | 3 | > 0, <= 20 |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| mat | Conductor | choice | 1 | one of 1, 2 |
| ins | Insulation | choice | 2 | one of 1, 2 |
| X | Cable reactance | Ω/km | 0.08 | >= 0, no maximum |
| phase | Phase | choice | 3 | one of 3, 1 |

## Output units

- Amin: Minimum cross-section (mm²)
- Astd: Standard size (mm²)
- Vd: Drop at standard size (V)
- pct: Drop as % of system voltage

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 21 of 21 passed (5 reference, 4 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 24 of 24 passed (5 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":294.6,"L":78,"V":400,"lim":3,"pf":0.825,"mat":2,"ins":2,"X":0.095,"phase":1}` | `{"Amin":"144.1092528","Astd":"150","Vd":"11.62563727","pct":"2.906409317"}` | `{"Amin":"144.1092528","Astd":"150","Vd":"11.62563727","pct":"2.906409317"}` |
| `{"I":90.4,"L":298.7,"V":690,"lim":5,"pf":0.64,"mat":2,"ins":1,"X":0.083,"phase":3}` | `{"Amin":"32.24718037","Astd":"35","Vd":"32.02110488","pct":"4.640739837"}` | `{"Amin":"32.24718037","Astd":"35","Vd":"32.02110488","pct":"4.640739837"}` |
| `{"I":202.2,"L":213.3,"V":400,"lim":5,"pf":0.731,"mat":2,"ins":2,"X":0.089,"phase":3}` | `{"Amin":"127.9510974","Astd":"150","Vd":"17.72701917","pct":"4.431754792"}` | `{"Amin":"127.9510974","Astd":"150","Vd":"17.72701917","pct":"4.431754792"}` |

## Limitations: what is not checked

- Current-carrying capacity (no ampacity table is embedded).
- Installation method, grouping, ambient and soil correction.
- Short-circuit withstand and protective-device coordination.
- Cable manufacturer AC resistance and reactance (a constant reactance is assumed).

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
