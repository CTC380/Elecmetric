# ECVR: Fault Current by Fault Type

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | fault-types |
| Calculator version | 1.0.0 |
| Division | 17 Short Circuit |
| Public page | /calculators/fault-types/ |
| Risk category | C (Critical): Fault levels decide breaking-capacity and equipment-withstand choices. [rule: division 17] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | e16f567a83cf403c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | I3φ = V / (√3 Z1)     ILL = (√3 / 2) × I3φ     ILE = √3 V / (2 Z1 + Z0) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Three-phase I=V/(√3Z1); line-to-line (√3/2)I3φ; line-to-earth √3V/(2Z1+Z0) from sequence networks. |
| Reference | I3φ = V / (√3 Z1) ILL = (√3 / 2) × I3φ ILE = √3 V / (2 Z1 + Z0) |
| Method basis | simplified: Z2 = Z1, magnitude addition, bolted fault |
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

- Z2 = Z1
- Impedances combined as magnitudes (no angle): this lowers the earth-fault current, which is conservative for the tripping check but not for a breaking-capacity check
- Bolted fault, no arc resistance

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | System voltage (L-L) | V | 415 | > 0, no maximum |
| Z1 | Positive-sequence impedance to the fault | mΩ | 20 | > 0, no maximum |
| r0 | Zero-sequence ÷ positive-sequence impedance | (none) | 1 | >= 0.1, <= 20 |

## Output units

- I3: Three-phase fault (kA)
- Ill: Line-to-line fault (kA)
- Ie: Line-to-earth fault (kA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (2 reference, 2 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 13 of 13 passed (3 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":400,"Z1":66.742,"r0":1}` | `{"I3":"3.460191599","Ill":"2.996613826"}` | `{"I3":"3.460191599","Ill":"2.996613826"}` |
| `{"V":400,"Z1":24.183,"r0":1}` | `{"I3":"9.549688115","Ill":"8.270272505"}` | `{"I3":"9.549688115","Ill":"8.270272505"}` |
| `{"V":400,"Z1":27.17,"r0":1}` | `{"I3":"8.499819937","Ill":"7.361059993"}` | `{"I3":"8.499819937","Ill":"7.361059993"}` |

## Limitations: what is not checked

- Arc resistance and the angle of the impedances (they are combined as magnitudes).
- Z2 = Z1 is assumed.
- Maximum versus minimum fault-level cases and the IEC 60909 factors.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
