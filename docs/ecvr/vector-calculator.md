# ECVR: Vector Calculator (3D)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | vector-calculator |
| Calculator version | 1.0.0 |
| Division | 37 Engineering Mathematics |
| Public page | /calculators/vector-calculator/ |
| Risk category | A (Standard): Engineering mathematics: a result can be reproduced independently by hand. [rule: division 37] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 44a84901a4d145d4 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | A · B = AₓBₓ + AᵧBᵧ + A_zB_z     \|A\| = √(A · A)     A × B = (AᵧB_z − A_zBᵧ, A_zBₓ − AₓB_z, AₓBᵧ − AᵧBₓ)     angle θ: cos θ = A · B / (\|A\| \|B\|)     component of A along B = A · B / \|B\| |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Dot, cross product and norm definitions. |
| Reference | A · B = AₓBₓ + AᵧBᵧ + A_zB_z \|A\| = √(A · A) A × B = (AᵧB_z − A_zBᵧ, A_zBₓ − AₓB_z, AₓBᵧ − AᵧBₓ) angle θ: cos θ = A · B / (\|A\| \|B\|) component of A along B = A · B / \|B\| |
| Method basis | textbook |
| Standard and edition | Not applicable: Pure mathematics or statistics; no electrical standard governs the method |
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

- Both vectors are in a right-handed x, y, z system, and the cross product follows the right-hand rule, so B × A is the negative of A × B
- The angle is between 0° and 180°; vectors at 90° have a dot product of zero, and parallel vectors have a cross product of zero
- A vector with all components zero has no direction, so the angle and the component along it are not defined and are shown as a dash with a warning
- The angle is found from the length of A × B and A · B, which stays accurate for angles close to 0° and 180°
- The tool works on plain numbers and does not track units: enter both vectors in the same unit

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| ax | Vector A, x component | (none) | 3 | >= -1000000000000, <= 1000000000000 |
| ay | Vector A, y component | (none) | 4 | >= -1000000000000, <= 1000000000000 |
| az | Vector A, z component | (none) | 0 | >= -1000000000000, <= 1000000000000 |
| bx | Vector B, x component | (none) | 1 | >= -1000000000000, <= 1000000000000 |
| by | Vector B, y component | (none) | 2 | >= -1000000000000, <= 1000000000000 |
| bz | Vector B, z component | (none) | 2 | >= -1000000000000, <= 1000000000000 |

## Output units

- ma: Length of A, |A|
- mb: Length of B, |B|
- dot: Dot product A · B
- ang: Angle between A and B (degrees)
- cx: Cross product A × B, x component
- cy: Cross product A × B, y component
- cz: Cross product A × B, z component
- mc: Length of A × B, |A × B|
- proj: Component of A along B, (A · B) / |B|

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 17 of 17 passed (5 reference, 0 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 32 of 32 passed |
| ETAF boundary, invalid and extreme tests | 31 of 31 passed (18 boundary, 6 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 32)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"ax":-7.33,"ay":-8.13,"az":4.32,"bx":1.66,"by":-2.73,"bz":-1.35}` | `{"ma":"11.76810095","mb":"3.468573194","dot":"4.1951","cx":"22.7691","cy":"-2.7243","cz":"33.5067","mc":"40.60237272","ang":"84.10104307","proj":"1.209459846"}` | `{"ma":"11.76810095","mb":"3.468573194","dot":"4.1951","cx":"22.7691","cy":"-2.7243","cz":"33.5067","mc":"40.60237272","ang":"84.10104307","proj":"1.209459846"}` |
| `{"ax":2.14,"ay":-7.09,"az":-0.88,"bx":-1.89,"by":-14.28,"bz":5.5}` | `{"ma":"7.458022526","mb":"15.41883588","dot":"92.3606","cx":"-51.5614","cy":"-10.1068","cz":"-43.9593","mc":"68.50653569","ang":"36.56539994","proj":"5.990114993"}` | `{"ma":"7.458022526","mb":"15.41883588","dot":"92.3606","cx":"-51.5614","cy":"-10.1068","cz":"-43.9593","mc":"68.50653569","ang":"36.56539994","proj":"5.990114993"}` |
| `{"ax":2.5,"ay":-1.5,"az":4,"bx":-3,"by":0.5,"bz":2}` | `{"ma":"4.949747468","mb":"3.640054945","dot":"-0.25","cx":"-5","cy":"-17","cz":"-3.25","mc":"18.01561822","ang":"90.79503381","proj":"-0.06868028197"}` | `{"ma":"4.949747468","mb":"3.640054945","dot":"-0.25","cx":"-5","cy":"-17","cz":"-3.25","mc":"18.01561822","ang":"90.79503381","proj":"-0.06868028197"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
