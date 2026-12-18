# ECVR: Short-Circuit Calculator (Source, Transformer and Cable Impedance)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | short-circuit-impedance |
| Calculator version | 1.0.0 |
| Division | 17 Short Circuit |
| Public page | /calculators/short-circuit-impedance/ |
| Risk category | C (Critical): Fault levels decide breaking-capacity and equipment-withstand choices. [rule: division 17] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 761ed41154e4d84a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Network: Zq = c V² / Ssc, split by its X/R ratio     Transformer: ZT = (uk / 100) V² / St, RT = Pk V² / St², XT = √(ZT² − RT²); Cable: R = r20 [1 + α (T − 20)] L / n, X = x L / n; Total Z = √(R² + X²) with R and X summed along the path     Ik″ = c V / (√3 Z)     Ik2 = (√3 / 2) Ik″     Sk″ = √3 V Ik″; Peak: ip = κ √2 Ik″, κ = 1.02 + 0.98 e^(−3 R / X) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Source Zq=cV²/Ssc; transformer and cable impedances referred to a common voltage and summed. |
| Reference | Network: Zq = c V² / Ssc, split by its X/R ratio Transformer: ZT = (uk / 100) V² / St, RT = Pk V² / St², XT = √(ZT² − RT²) Cable: R = r20 [1 + α (T − 20)] L / n, X = x L / n Total Z = √(R² + X²) with R and X summed along the path Ik″ = c V / (√3 Z) Ik2 = (√3 / 2) Ik″ Sk″ = √3 V Ik″ Peak: ip = κ √2 Ik″, κ = 1.02 + 0.98 e^(−3 R / X) |
| Method basis | textbook |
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

- A balanced three-phase bolted short circuit, the method of IEC 60909 for the initial symmetrical current in a radial network far from generators: the positive, negative and zero-sequence impedances are equal for the line-to-line figure, and the source is a network with a given fault level and X/R ratio
- Network, transformer and cable are in series on one voltage level. The network fault level is taken as the value at the transformer primary and referred to the secondary through the nominal voltage, so one voltage level (the system voltage) is used throughout
- The IEC 60909 transformer correction factor KT is not applied. For a typical transformer it would lower the transformer impedance by a few percent, so the result is a little low for the maximum current. Motor contribution, generators, arc resistance and the decay of the current with time are not included
- The peak uses the IEC 60909 method (a), κ = 1.02 + 0.98 e^(−3 R/X), taken from the R/X of the whole path. Cable resistance is corrected with a linear temperature coefficient (copper 0.00393, aluminium 0.00403 per °C)
- The cable is a single run described by its per-conductor resistance and reactance; a cable with several parallel runs is entered with the number in parallel. Mutual effects between parallel cables are ignored

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Nominal system voltage (L-L) | V | 415 | > 0, no maximum |
| c | Voltage factor c | choice | 1.05 | one of 1.05, 1.1, 1, 0.95 |
| Ssc | Upstream network fault level | MVA | 250 | > 0, no maximum |
| xrq | Upstream network X/R ratio | (none) | 10 | > 0, <= 100 |
| tx | Supply transformer between the network and the fault | choice | 1 | one of 1, 0 |
| St | Transformer rating | kVA | 1000 | > 0, no maximum |
| uk | Transformer impedance voltage uk (%) | (none) | 6 | > 0, <= 100 |
| Pk | Transformer load (copper) loss at rated current | kW | 10.5 | >= 0, no maximum |
| r20 | Cable resistance at 20 °C | Ω/km | 0.0754 | > 0, no maximum |
| x | Cable reactance | Ω/km | 0.072 | >= 0, no maximum |
| L | Cable length | m | 50 | > 0, no maximum |
| n | Conductors per phase in parallel | choice | 1 | one of 1, 2, 3, 4, 5, 6, 7, 8, 9 |
| mat | Conductor material | choice | 1 | one of 1, 2 |
| T | Cable conductor temperature (°C) | (none) | 20 | >= -50, <= 250 |

## Output units

- Ik: Initial symmetrical three-phase short-circuit current at the fault (kA)
- ip: Peak short-circuit current (kA)
- Ik2: Line-to-line short-circuit current (kA)
- Sk: Short-circuit level at the fault (MVA)
- Ib: Three-phase short-circuit current at the busbar (before the cable) (kA)
- red: Fall in fault current caused by the cable (%)
- R: Total resistance to the fault (mΩ)
- X: Total reactance to the fault (mΩ)
- Z: Total impedance to the fault (mΩ)
- xr: X/R ratio at the fault
- kap: Peak factor κ
- Zq: Network impedance (at the system voltage) (mΩ)
- Zt: Transformer impedance (mΩ)
- Zc: Cable impedance (mΩ)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 33 of 33 passed (6 reference, 7 unit, 20 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 50 of 50 passed |
| ETAF boundary, invalid and extreme tests | 39 of 39 passed (9 boundary, 10 extreme, 19 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 50)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":690,"c":1.1,"Ssc":120.8,"xrq":7.85,"tx":0,"St":100,"uk":7.75,"Pk":3.762,"r20":0.1561,"x":0.0292,"L":515,"n":2,"mat":1,"T":20}` | `{"Ik":"10.32941795","ip":"14.90062499","Ik2":"8.945538352","Sk":"12.34484293","Ib":"101.0781341","red":"89.78075917","R":"40.7435963","X":"11.81959344","Z":"42.42338304","xr":"0.2900969604","kap":"1.020031625","Zq":"4.335347682","Zc":"40.8929539"}` | `{"Ik":"10.32941795","ip":"14.90062499","Ik2":"8.945538352","Sk":"12.34484293","Ib":"101.0781341","red":"89.78075917","R":"40.7435963","X":"11.81959344","Z":"42.42338304","xr":"0.2900969604","kap":"1.020031625","Zq":"4.335347682","Zc":"40.8929539"}` |
| `{"V":480,"c":1.1,"Ssc":418.1,"xrq":10.83,"tx":0,"St":315,"uk":4.87,"Pk":10.105,"r20":1.9671,"x":0.0973,"L":54,"n":3,"mat":1,"T":20}` | `{"Ik":"8.577007867","ip":"12.37231527","Ik2":"7.427906701","Sk":"7.130790433","Ib":"502.8961407","red":"98.29447729","R":"35.46353436","X":"2.355003087","Z":"35.5416419","xr":"0.06640632779","kap":"1.02","Zq":"0.6061707725","Zc":"35.45108888"}` | `{"Ik":"8.577007867","ip":"12.37231527","Ik2":"7.427906701","Sk":"7.130790433","Ib":"502.8961407","red":"98.29447729","R":"35.46353436","X":"2.355003087","Z":"35.5416419","xr":"0.06640632779","kap":"1.02","Zq":"0.6061707725","Zc":"35.45108888"}` |
| `{"V":415,"c":1.05,"Ssc":500,"xrq":20,"tx":1,"St":3150,"uk":7,"Pk":27,"r20":0.0754,"x":0.072,"L":0.001,"n":1,"mat":1,"T":20}` | `{"Ik":"60.0702943","ip":"145.2563824","Ik2":"52.02240088","Sk":"43.17859273","Ib":"60.07144572","red":"0.001916743081","R":"0.4867759185","X":"4.159714901","Z":"4.188099671","xr":"8.545441018","kap":"1.70985966","Zq":"0.3616725","Zt":"3.827222222","Zc":"0.0001042552637"}` | `{"Ik":"60.0702943","ip":"145.2563824","Ik2":"52.02240088","Sk":"43.17859273","Ib":"60.07144572","red":"0.001916743081","R":"0.4867759185","X":"4.159714901","Z":"4.188099671","xr":"8.545441018","kap":"1.70985966","Zq":"0.3616725","Zt":"3.827222222","Zc":"0.0001042552637"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
