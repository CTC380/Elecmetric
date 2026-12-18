# ECVR: Transformer Fault Current

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | fault-current |
| Calculator version | 1.0.0 |
| Division | 17 Short Circuit |
| Public page | /calculators/transformer-fault-current/ |
| Risk category | C (Critical): Fault levels decide breaking-capacity and equipment-withstand choices. [rule: division 17] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 4386a8fd461ced85 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Isc = S / (√3 × V × Z%/100) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Isc=S/(√3·V·z) with z=Z%/100. |
| Reference | Isc = S / (√3 × V × Z%/100) |
| Method basis | simplified: Infinite source, terminal fault, cable impedance ignored (upper bound) |
| Standard and edition | IEC 60909-0, 2026 Ed 3.0 (public scope screened; licensed clause review pending) |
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

- Infinite source (utility impedance ignored)
- Terminal fault, cable impedance ignored
- Gives an upper bound

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| S | Transformer rating | kVA | 1000 | > 0, no maximum |
| V | Secondary voltage (L-L) | V | 415 | > 0, no maximum |
| Z | Impedance | (none) | 5 | > 0, <= 100 |

## Output units

- Isc: Fault current at terminals (kA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (5 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 12 of 12 passed (2 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"S":2792.473,"V":400,"Z":5.409}` | `{"Isc":"74.51631717"}` | `{"Isc":"74.51631717"}` |
| `{"S":1710.655,"V":230,"Z":5.352}` | `{"Isc":"80.23389263"}` | `{"Isc":"80.23389263"}` |
| `{"S":2463.398,"V":230,"Z":6.851}` | `{"Isc":"90.25934002"}` | `{"Isc":"90.25934002"}` |

## Limitations: what is not checked

- Source (utility) impedance and cable impedance, so the value is an upper bound.
- Minimum fault level, needed for protection to operate.
- Motor contribution and the IEC 60909 voltage factor.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
