# ECVR: Fan and Pump Affinity Laws

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | fan-pump-affinity |
| Calculator version | 1.0.0 |
| Division | 29 Industrial Electrical |
| Public page | /calculators/fan-pump-affinity/ |
| Risk category | B (Engineering): Industrial load and thermal design. [rule: division 29] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 8374366871fbab06 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Q2/Q1 = N2/N1     H2/H1 = (N2/N1)²     P2/P1 = (N2/N1)³ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Flow ∝ N, head ∝ N², power ∝ N³ from dimensional similarity. |
| Reference | Q2/Q1 = N2/N1 H2/H1 = (N2/N1)² P2/P1 = (N2/N1)³ |
| Method basis | simplified: Idealised affinity laws |
| Standard and edition | Not applicable: Fan and pump affinity laws are general similarity relationships. Application limits and performance curves are manufacturer-specific; no single standard governs this generic calculator. |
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

- Same fan or pump, same fluid density
- System resistance is friction-dominated with little static head
- Efficiency stays the same across the speed range

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| N1 | Original speed | rpm | 1450 | > 0, no maximum |
| N2 | New speed | rpm | 1160 | > 0, no maximum |
| P1 | Power at original speed | kW | 22 | > 0, no maximum |

## Output units

- Q: Flow (% of original)
- H: Head or pressure (% of original)
- P2: Power at new speed (kW)
- sav: Power saved (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (2 reference, 1 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"N1":1723.934,"N2":829.622,"P1":84.455}` | `{"Q":"48.12376808","H":"23.15897054","P2":"9.412483799"}` | `{"Q":"48.12376808","H":"23.15897054","P2":"9.412483799"}` |
| `{"N1":1155.016,"N2":1321.945,"P1":24.388}` | `{"Q":"114.4525271","H":"130.9938095","P2":"36.56388588"}` | `{"Q":"114.4525271","H":"130.9938095","P2":"36.56388588"}` |
| `{"N1":1701.76,"N2":935.338,"P1":35.17}` | `{"Q":"54.9629795","H":"30.20929116","P2":"5.839600953"}` | `{"Q":"54.9629795","H":"30.20929116","P2":"5.839600953"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
