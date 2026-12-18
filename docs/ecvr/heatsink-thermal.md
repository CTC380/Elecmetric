# ECVR: Heatsink Thermal Resistance

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | heatsink-thermal |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/heatsink-thermal/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | ba57df25bc84863d (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | θja(max) = (Tj − Ta) / P     θsa(max) = θja(max) − θjc − θcs |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): θja=(Tj−Ta)/P; heatsink-to-ambient budget subtracts junction-case and case-sink resistances. |
| Reference | θja(max) = (Tj − Ta) / P θsa(max) = θja(max) − θjc − θcs |
| Method basis | simplified: Steady-state thermal estimate |
| Standard and edition | Not applicable: The thermal-resistance network is a general heat-transfer calculation. Heatsink and semiconductor limits are manufacturer-specific; no single standard governs this simplified equation. |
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

- Steady-state dissipation
- Single heat path from junction through case and sink to ambient

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Power dissipated | W | 15 | > 0, no maximum |
| Ta | Ambient temperature (°C) | (none) | 40 | >= -50, <= 150 |
| Tj | Maximum junction temperature (°C) | (none) | 125 | >= 0, <= 300 |
| tjc | Junction to case θjc (°C/W) | (none) | 1.5 | >= 0, no maximum |
| tcs | Case to sink θcs (°C/W) | (none) | 0.5 | >= 0, no maximum |

## Output units

- tja: Total allowed θja
- tsa: Heatsink to ambient θsa, at most (°C/W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (4 reference, 1 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 23 of 23 passed (8 boundary, 5 extreme, 9 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":43.877,"Ta":41.087,"Tj":121.19,"tjc":0.261,"tcs":0.797}` | `{"tja":"1.825626182","tsa":"0.7676261823"}` | `{"tja":"1.825626182","tsa":"0.7676261823"}` |
| `{"P":66.703,"Ta":41.677,"Tj":127.845,"tjc":0.798,"tcs":0.941}` | `{"tja":"1.29181596","tsa":"-0.4471840397"}` | `{"tja":"1.29181596","tsa":"-0.4471840397"}` |
| `{"P":43.89,"Ta":25.482,"Tj":145.4,"tjc":0.883,"tcs":0.553}` | `{"tja":"2.73223969","tsa":"1.29623969"}` | `{"tja":"2.73223969","tsa":"1.29623969"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
