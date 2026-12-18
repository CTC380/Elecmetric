# ECVR: Breaker Rating Selection

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | breaker-size |
| Calculator version | 1.0.0 |
| Division | 16 Protection |
| Public page | /calculators/breaker-size/ |
| Risk category | C (Critical): Protective devices and settings decide whether a fault is cleared safely. [rule: division 16] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 7f0258112777ed5e (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | In = smallest standard rating ≥ I × margin;  if a cable capacity Iz is entered, In must not exceed Iz |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Design current Ib ≤ In ≤ Iz; In chosen as the smallest preferred rating at or above load × margin, limited by cable capacity Iz when entered. |
| Reference | In = smallest standard rating ≥ I × margin; if a cable capacity Iz is entered, In must not exceed Iz |
| Method basis | simplified: Selection on current only; breaking capacity, trip curve and discrimination are not checked |
| Standard and edition | IEC 60364-4-43; IEC 60947-2, IEC 60364-4-43:2023 Ed 4.0; IEC 60947-2:2024 Ed 6.0 (public scope screened; licensed clause review pending) |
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

- Standard ratings: 6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000 A
- The cable capacity is checked only when you enter one (optional input, 0 = not checked). It is compared as In ≤ Iz; the 1.45 Iz overload condition of the wiring rules is not tested here. When no cable capacity is entered the cable has not been checked. The margin factor is a design choice (for example 1.25 for continuous loads) and is separate from the cable rule
- Standard ratings are common catalogue steps and vary between makers

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Design current | A | 400.94 | > 0, no maximum |
| m | Margin factor | (none) | 1 | >= 1, <= 2 |
| Iz | Cable current capacity (optional) | A | 0 | >= 0, no maximum |

## Output units

- In: Breaker rating (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (8 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 85 of 85 passed |
| ETAF boundary, invalid and extreme tests | 14 of 14 passed (4 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 85)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":6,"m":1}` | `{"In":"6"}` | `{"In":"6"}` |
| `{"I":1250,"m":1}` | `{"In":"1250"}` | `{"In":"1250"}` |
| `{"I":271.56,"m":1.19}` | `{"In":"400"}` | `{"In":"400"}` |

## Limitations: what is not checked

- Breaking capacity against the prospective fault level.
- Trip curve, instantaneous pick-up and let-through energy.
- Selectivity with upstream and downstream devices.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
