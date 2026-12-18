# ECVR: Transformer Turns Ratio Calculator (Voltage Ratio, Turns, Currents and Referred Impedance)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-turns-ratio |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-turns-ratio/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 6bb0c91d54d0b656 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Winding voltage: Vw = V (single-phase, or three-phase delta) or V / √3 (three-phase star)     Turns ratio a = Vwp / Vws     Line ratio = Vp / Vs; Secondary turns Ns = Np / a     Volts per turn = Vwp / Np = Vws / Ns; Line current I = S / (k V), k = 1 (single-phase) or √3 (three-phase)     Winding current = I (star or single-phase) or I / √3 (delta); Referred impedance Z′ = a² ZL (the primary winding sees a squared ratio times the load) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): V1/V2=N1/N2=I2/I1; impedance referred by ratio squared. |
| Reference | Winding voltage: Vw = V (single-phase, or three-phase delta) or V / √3 (three-phase star) Turns ratio a = Vwp / Vws Line ratio = Vp / Vs Secondary turns Ns = Np / a Volts per turn = Vwp / Np = Vws / Ns Line current I = S / (k V), k = 1 (single-phase) or √3 (three-phase) Winding current = I (star or single-phase) or I / √3 (delta) Referred impedance Z′ = a² ZL (the primary winding sees a squared ratio times the load) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook identity for the ideal transformer (voltage ratio, turns ratio, volts per turn, rated currents, referred impedance); rating, test and tolerance requirements of IEC 60076 are not applied by this calculator |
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

- An ideal transformer: no magnetising current, no leakage reactance and no winding resistance, so the ratio of the no-load voltages equals the ratio of the turns
- Rated voltages are taken as the no-load line voltages; under load the secondary voltage falls by the regulation, which this calculator does not include (use the transformer regulation calculator)
- A balanced three-phase transformer with three identical windings per side. The turns ratio is per phase, so it differs from the line voltage ratio when one side is delta and the other star (for example Dyn11 has a turns ratio √3 times the line ratio)
- Secondary turns must be a whole number in practice; the rounded value and the ratio error it causes are shown. Tapping ranges are not included
- Phase shift and the vector group are not shown here (use the vector group calculator)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| phase | Phases | choice | 3 | one of 3, 1 |
| hv | Primary winding connection (three-phase only) | choice | 2 | one of 2, 1 |
| lv | Secondary winding connection (three-phase only) | choice | 1 | one of 1, 2 |
| Vp | Primary rated voltage | V | 11000 | > 0, no maximum |
| Vs | Secondary rated voltage | V | 415 | > 0, no maximum |
| S | Rated apparent power | kVA | 1000 | > 0, no maximum |
| Np | Primary turns per phase | (none) | 2295 | > 0, no maximum |
| ZL | Load impedance across one secondary winding | Ω | 0.5 | > 0, no maximum |

## Output units

- av: Line voltage ratio Vp / Vs
- at: Turns ratio per phase (winding voltage ratio)
- Ns: Secondary turns per phase (exact)
- Nr: Secondary turns to build (nearest whole turn)
- err: Ratio error from rounding the turns (%)
- vt: Volts per turn (V)
- Ip: Rated primary line current (A)
- Is: Rated secondary line current (A)
- Ipw: Primary winding current (A)
- Isw: Secondary winding current (A)
- Zr: Load impedance referred to one primary winding (Ω)
- pb: Check: primary kVA minus secondary kVA (kVA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 19 of 19 passed (5 reference, 4 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 46 of 46 passed |
| ETAF boundary, invalid and extreme tests | 16 of 16 passed (5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 46)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"phase":3,"hv":1,"lv":2,"Vp":6596.6,"Vs":110,"S":2785,"Np":1397.1,"ZL":176.886}` | `{"av":"59.96909091","at":"34.62317078","Ns":"40.35159024","Nr":"40","vt":"2.726038784","Ip":"243.7498863","Is":"14617.45909","Ipw":"243.7498863","Isw":"8439.393939","Zr":"212044.5609","err":"0.8789755927"}` | `{"av":"59.96909091","at":"34.62317078","Ns":"40.35159024","Nr":"40","vt":"2.726038784","Ip":"243.7498863","Is":"14617.45909","Ipw":"243.7498863","Isw":"8439.393939","Zr":"212044.5609","err":"0.8789755927"}` |
| `{"phase":1,"hv":1,"lv":1,"Vp":7627.6,"Vs":415,"S":4635.4,"Np":3267.1,"ZL":151.991}` | `{"av":"18.37975904","at":"18.37975904","Ns":"177.7553228","Nr":"178","vt":"2.334669891","Ip":"607.7140909","Is":"11169.63855","Ipw":"607.7140909","Isw":"11169.63855","Zr":"51344.92208","err":"-0.1374591151"}` | `{"av":"18.37975904","at":"18.37975904","Ns":"177.7553228","Nr":"178","vt":"2.334669891","Ip":"607.7140909","Is":"11169.63855","Ipw":"607.7140909","Isw":"11169.63855","Zr":"51344.92208","err":"-0.1374591151"}` |
| `{"phase":1,"hv":2,"lv":1,"Vp":11000,"Vs":230,"S":25,"Np":4780,"ZL":5}` | `{"av":"47.82608696","at":"47.82608696","Ns":"99.94545455","Nr":"100","vt":"2.30125523","Ip":"2.272727273","Is":"108.6956522","Ipw":"2.272727273","Isw":"108.6956522","Zr":"11436.67297","err":"-0.05454545455"}` | `{"av":"47.82608696","at":"47.82608696","Ns":"99.94545455","Nr":"100","vt":"2.30125523","Ip":"2.272727273","Is":"108.6956522","Ipw":"2.272727273","Isw":"108.6956522","Zr":"11436.67297","err":"-0.05454545455"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
