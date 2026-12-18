# ECVR: Line and Phase Quantities (Star / Delta)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | line-phase |
| Calculator version | 1.0.0 |
| Division | 06 Three Phase |
| Public page | /calculators/line-phase/ |
| Risk category | B (Engineering): Three-phase current and power used to size equipment. [rule: division 06] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 508ea2a09c0e78b8 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Star: Vph = VL / √3, Iph = IL     Delta: Vph = VL, Iph = IL / √3     Zph = Vph / Iph     S = √3 VL IL |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Star: Vph=VL/√3, Iph=IL; delta: Vph=VL, Iph=IL/√3; S=√3VLIL. |
| Reference | Star: Vph = VL / √3, Iph = IL Delta: Vph = VL, Iph = IL / √3 Zph = Vph / Iph S = √3 VL IL |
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

- Balanced three-phase load

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| VL | Line voltage (L-L) | V | 400 | > 0, no maximum |
| IL | Line current | A | 10 | > 0, no maximum |
| con | Connection | choice | 1 | one of 1, 2 |

## Output units

- Vp: Phase voltage (V)
- Ip: Phase current (A)
- Zp: Impedance per phase (Ω)
- S: Total apparent power (kVA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 8 of 8 passed (2 reference, 2 unit, 4 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 7 of 7 passed (2 extreme, 4 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"VL":690,"IL":383.535,"con":2}` | `{"Vp":"690","Ip":"221.4340355","Zp":"3.116052139","S":"458.3684535"}` | `{"Vp":"690","Ip":"221.4340355","Zp":"3.116052139","S":"458.3684535"}` |
| `{"VL":415,"IL":86.527,"con":1}` | `{"Vp":"239.6003617","Ip":"86.527","Zp":"2.76908204","S":"62.19570149"}` | `{"Vp":"239.6003617","Ip":"86.527","Zp":"2.76908204","S":"62.19570149"}` |
| `{"VL":400,"IL":78.27,"con":1}` | `{"Vp":"230.9401077","Ip":"78.27","Zp":"2.950557144","S":"54.22704668"}` | `{"Vp":"230.9401077","Ip":"78.27","Zp":"2.950557144","S":"54.22704668"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
