# ECVR: Transformer OC and SC Test Calculator

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-test-data |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-test-data/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 39bf01dfe58657a5 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | cos φ₀ = P₀ / (√3 V₀ I₀)     Rc = a² V₀φ² / P₀φ     Y₀ = I₀ / V₀φ, G = P₀φ / V₀φ², B = √(Y₀² − G²), Xm = a² / B     R = Pscφ / Isc², Z = Vscφ / Isc, X = √(Z² − R²)     Pcu = Psc (Irated / Isc)²     E = \|Vφ + x Irated (cos φ ∓ j sin φ)(R + jX)\|, regulation = (E − Vφ) / Vφ     η = x S pf / (x S pf + P₀ + x² Pcu)     x_max = √(P₀ / Pcu)     a = V1 / V2 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Core and copper parameters from P0,V0,I0 and Psc,Vsc,Isc. |
| Reference | cos φ₀ = P₀ / (√3 V₀ I₀) Rc = a² V₀φ² / P₀φ Y₀ = I₀ / V₀φ, G = P₀φ / V₀φ², B = √(Y₀² − G²), Xm = a² / B R = Pscφ / Isc², Z = Vscφ / Isc, X = √(Z² − R²) Pcu = Psc (Irated / Isc)² E = \|Vφ + x Irated (cos φ ∓ j sin φ)(R + jX)\|, regulation = (E − Vφ) / Vφ η = x S pf / (x S pf + P₀ + x² Pcu) x_max = √(P₀ / Pcu) a = V1 / V2 |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook equivalent-circuit reduction of open-circuit and short-circuit test readings; no governing standard for the calculation (test procedure and loss tolerances are set by the transformer standard and are not applied here) |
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

- Values are for the equivalent star: each phase carries the line voltage divided by √3 and one third of the total power. A single-phase transformer uses the readings as they are
- The open-circuit test is taken on the LV side at rated voltage and the short-circuit test on the HV side at about rated current. The magnetising branch is referred to the HV side by the square of the voltage ratio a = V1 / V2, so both branches are on the same side
- The core loss is taken as the open-circuit power as measured; it is not corrected if the test voltage is not rated, and a warning is shown if it is more than 5% away. The copper loss is scaled from the test current to rated current by the square of the current ratio
- The series branch uses the short-circuit result alone, with the magnetising branch left out; this is the usual approximate equivalent circuit. The short-circuit resistance is the winding resistance at the test temperature, not corrected to a reference winding temperature
- Regulation uses the exact phasor sum of the series drop, not the approximation; efficiency counts only the core and copper losses, so stray, dielectric and cooling losses are not included
- Efficiency is highest at the load where the copper loss equals the core loss; the maximum efficiency is given at the same power factor as the chosen load

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| S | Rated power S | kVA | 500 | > 0, no maximum |
| V1 | Rated voltage, short-circuit (HV) side | V | 11000 | > 0, no maximum |
| V2 | Rated voltage, open-circuit (LV) side | V | 433 | > 0, no maximum |
| ph | Phases | choice | 3 | one of 3, 1 |
| V0 | Open-circuit test voltage V₀ | V | 433 | > 0, no maximum |
| I0 | Open-circuit test current I₀ | A | 6.5 | > 0, no maximum |
| P0 | Open-circuit test power P₀ | W | 1100 | > 0, no maximum |
| Vsc | Short-circuit test voltage Vsc | V | 475 | > 0, no maximum |
| Isc | Short-circuit test current Isc | A | 26.24 | > 0, no maximum |
| Psc | Short-circuit test power Psc | W | 5200 | > 0, no maximum |
| xp | Load for regulation and efficiency (% of rated) | (none) | 75 | > 0, <= 200 |
| pf | Load power factor | (none) | 0.8 | > 0, <= 1 |
| lead | Load power factor type | choice | 0 | one of 0, 1 |

## Output units

- Ir: Rated current, HV side (A)
- cos0: No-load power factor cos φ₀
- Ic: Core-loss current Ic, LV side (A)
- Im: Magnetising current Im, LV side (A)
- Rc: Core-loss resistance Rc, referred to HV (Ω)
- Xm: Magnetising reactance Xm, referred to HV (Ω)
- R: Series resistance R, HV side (per phase) (Ω)
- X: Series reactance X, HV side (per phase) (Ω)
- Z: Series impedance Z, HV side (per phase) (Ω)
- pR: Resistance R (% on rating)
- pX: Reactance X (% on rating)
- pZ: Impedance Z (% on rating)
- Pc: Core loss (constant) (kW)
- Pcu: Copper loss at rated current (kW)
- reg: Voltage regulation at the chosen load (%)
- eff: Efficiency at the chosen load (%)
- xm: Load for maximum efficiency (% of rated)
- em: Maximum efficiency at that load and the same power factor (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 36 of 36 passed (5 reference, 9 unit, 22 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 39 of 39 passed |
| ETAF boundary, invalid and extreme tests | 38 of 38 passed (4 boundary, 11 extreme, 22 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 39)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"S":100,"V1":22000,"V2":3300,"ph":1,"V0":3300,"I0":1.114,"P0":1254.3,"Vsc":680.45,"Isc":4.314,"Psc":847.9,"xp":25,"pf":0.65,"lead":1}` | `{"Ir":"4.545454545","cos0":"0.3411947119","Ic":"0.3800909091","Im":"1.047151804","Rc":"385872.5983","Xm":"140062.4686","R":"45.56006696","X":"151.0074054","Z":"157.7306444","pR":"0.9413236976","pX":"3.119987715","pZ":"3.258897612","Pc":"1.2543","Pcu":"0.9413236976","reg":"-0.437419045","eff":"92.52335702","xm":"115.4333276","em":"96.76477754"}` | `{"Ir":"4.545454545","cos0":"0.3411947119","Ic":"0.3800909091","Im":"1.047151804","Rc":"385872.5983","Xm":"140062.4686","R":"45.56006696","X":"151.0074054","Z":"157.7306444","pR":"0.9413236976","pX":"3.119987715","pZ":"3.258897612","Pc":"1.2543","Pcu":"0.9413236976","reg":"-0.437419045","eff":"92.52335702","xm":"115.4333276","em":"96.76477754"}` |
| `{"S":100,"V1":22000,"V2":690,"ph":1,"V0":690,"I0":3.036,"P0":493.4,"Vsc":1502.76,"Isc":4.768,"Psc":3323.5,"xp":75,"pf":0.72,"lead":1}` | `{"Ir":"4.545454545","cos0":"0.2355311145","Ic":"0.7150724638","Im":"2.950587632","Rc":"980948.5205","Xm":"237732.0598","R":"146.1918593","X":"279.2202737","Z":"315.1761745","pR":"3.020492961","pX":"5.769013919","pZ":"6.511904432","Pc":"0.4934","Pcu":"3.020492961","reg":"-1.260270957","eff":"96.09835809","xm":"40.41668212","em":"96.72015756"}` | `{"Ir":"4.545454545","cos0":"0.2355311145","Ic":"0.7150724638","Im":"2.950587632","Rc":"980948.5205","Xm":"237732.0598","R":"146.1918593","X":"279.2202737","Z":"315.1761745","pR":"3.020492961","pX":"5.769013919","pZ":"6.511904432","Pc":"0.4934","Pcu":"3.020492961","reg":"-1.260270957","eff":"96.09835809","xm":"40.41668212","em":"96.72015756"}` |
| `{"S":100,"V1":6600,"V2":230,"ph":1,"V0":230,"I0":2,"P0":150,"Vsc":300,"Isc":15.15,"Psc":1400,"xp":50,"pf":1,"lead":0}` | `{"Ir":"15.15151515","cos0":"0.3260869565","Ic":"0.652173913","Im":"1.890679557","Rc":"290400","Xm":"100171.0225","R":"6.099619863","X":"18.83913632","Z":"19.8019802","pR":"1.400280042","pX":"4.324870597","pZ":"4.545909136","Pc":"0.15","Pcu":"1.400280042","reg":"0.723355418","eff":"99.00976373","xm":"32.72941027","em":"99.09171857"}` | `{"Ir":"15.15151515","cos0":"0.3260869565","Ic":"0.652173913","Im":"1.890679557","Rc":"290400","Xm":"100171.0225","R":"6.099619863","X":"18.83913632","Z":"19.8019802","pR":"1.400280042","pX":"4.324870597","pZ":"4.545909136","Pc":"0.15","Pcu":"1.400280042","reg":"0.723355418","eff":"99.00976373","xm":"32.72941027","em":"99.09171857"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
