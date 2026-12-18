# ECVR: Busbar Sizing Calculator (Load Area, Number of Bars and Short-Circuit Withstand)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | busbar-sizing |
| Calculator version | 1.0.0 |
| Division | 29 Industrial Electrical |
| Public page | /calculators/busbar-sizing/ |
| Risk category | C (Critical): Busbar current and short-circuit capability. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M5 Busbar and short-circuit |
| Regulatory-update process | Not applicable |
| Fingerprint | 26b08a292f4feaef (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | A(load) = I / J     Ab = w × t     n(load) = ⌈A(load) / Ab⌉     A(fault) = Isc × √t / k     n(fault) = ⌈A(fault) / Ab⌉     n = max(n(load), n(fault))     J(actual) = I / (n × Ab)     Iwithstand = n × Ab × k / √t     m = n × Ab × ρm     R = ρ [1 + α (T − 20)] / (n × Ab)     P = I² R |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Load area is I/J; thermal withstand area is Isc√t/k from the adiabatic energy balance I²t=k²S²; bars needed is the larger of the load and fault counts. |
| Reference | A(load) = I / J Ab = w × t n(load) = ⌈A(load) / Ab⌉ A(fault) = Isc × √t / k n(fault) = ⌈A(fault) / Ab⌉ n = max(n(load), n(fault)) J(actual) = I / (n × Ab) Iwithstand = n × Ab × k / √t m = n × Ab × ρm R = ρ [1 + α (T − 20)] / (n × Ab) P = I² R |
| Method basis | textbook |
| Standard and edition | IEC 61439-1, 2020 Ed 3.0 (public scope screened; licensed clause review pending) |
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

- The current density J is a rule-of-thumb input and not a rating: the real current rating of a busbar depends on the temperature rise allowed, the enclosure, the ambient temperature, the paint and the way the bars are arranged and spaced, so the maker's or the standard's rating governs
- Bars in parallel carry less than the sum of their areas because of the skin and proximity effects, and this calculator does not apply any derating for that
- The short-circuit area uses the adiabatic relation A = Isc × √t / k with k supplied by the user from the standard or the maker for the material and the temperature; it is a thermal check only and is meant for fault times up to about 5 s
- The fault is taken as the r.m.s. current for the whole duration: the electromagnetic force on the bars and their supports, the support spacing and the peak current are not checked
- The resistance is the DC resistance of the bars at the working temperature with ρ and α for copper (0.017241 Ω·mm²/m, 0.00393 per °C) or aluminium (0.02826 Ω·mm²/m, 0.00403 per °C), and the loss is I² R; skin and proximity effects raise the AC value, and the load current is taken as one steady value

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mat | Busbar material | choice | 1 | one of 1, 2 |
| I | Load current per phase | A | 2000 | > 0, no maximum |
| J | Design current density J (A/mm²) | (none) | 1.2 | > 0, <= 10 |
| w | Bar width | mm | 100 | > 0, no maximum |
| th | Bar thickness | mm | 10 | > 0, no maximum |
| Isc | Fault current through the busbar | kA | 40 | > 0, no maximum |
| tsc | Fault duration | s | 0.5 | > 0, <= 5 |
| k | Material constant k (A·√s/mm²) | (none) | 115 | > 0, <= 300 |
| T | Working temperature (°C) | (none) | 65 | >= -50, <= 250 |

## Output units

- Areq: Cross-section the load needs, I / J (mm²)
- Ab: Area of one bar (mm²)
- nL: Bars for the load (rounded up)
- Asc: Cross-section the fault needs, Isc × √t / k (mm²)
- nS: Bars for the fault (rounded up)
- n: Bars to install (the larger of the two)
- Ain: Installed cross-section (mm²)
- Jact: Actual current density (A/mm²)
- Iw: Short-circuit withstand of the installed bars, A × k / √t (kA)
- scm: Installed area / area the fault needs (above 1 is a margin)
- mpm: Mass per metre of the installed bars (kg/m)
- Rm: DC resistance per metre per phase at the working temperature (mΩ)
- Pm: Loss per metre per phase at the load current (DC) (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 27 of 27 passed (6 reference, 5 unit, 16 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 46 of 46 passed |
| ETAF boundary, invalid and extreme tests | 33 of 33 passed (9 boundary, 8 extreme, 15 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 46)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mat":2,"I":1412,"J":1.6,"w":25,"th":8,"Isc":29.7,"tsc":3,"k":94,"T":35}` | `{"Areq":"882.5","Ab":"200","nL":"5","Asc":"547.2543509","nS":"3","n":"5","Ain":"1000","Jact":"1.412","Iw":"54.2709253","scm":"1.827303882","mpm":"2.7","Rm":"0.029968317","Pm":"59.74915221"}` | `{"Areq":"882.5","Ab":"200","nL":"5","Asc":"547.2543509","nS":"3","n":"5","Ain":"1000","Jact":"1.412","Iw":"54.2709253","scm":"1.827303882","mpm":"2.7","Rm":"0.029968317","Pm":"59.74915221"}` |
| `{"mat":1,"I":2057,"J":1.02,"w":50,"th":6,"Isc":59.8,"tsc":1,"k":115,"T":85}` | `{"Areq":"2016.666667","Ab":"300","nL":"7","Asc":"520","nS":"2","n":"7","Ain":"2100","Jact":"0.9795238095","Iw":"241.5","scm":"4.038461538","mpm":"18.816","Rm":"0.0103072445","Pm":"43.61251798"}` | `{"Areq":"2016.666667","Ab":"300","nL":"7","Asc":"520","nS":"2","n":"7","Ain":"2100","Jact":"0.9795238095","Iw":"241.5","scm":"4.038461538","mpm":"18.816","Rm":"0.0103072445","Pm":"43.61251798"}` |
| `{"mat":2,"I":3200,"J":0.9,"w":120,"th":10,"Isc":65,"tsc":1,"k":76,"T":85}` | `{"Areq":"3555.555556","Ab":"1200","nL":"3","Asc":"855.2631579","nS":"1","n":"3","Ain":"3600","Jact":"0.8888888889","Iw":"273.6","scm":"4.209230769","mpm":"9.72","Rm":"0.0099063075","Pm":"101.4405888"}` | `{"Areq":"3555.555556","Ab":"1200","nL":"3","Asc":"855.2631579","nS":"1","n":"3","Ain":"3600","Jact":"0.8888888889","Iw":"273.6","scm":"4.209230769","mpm":"9.72","Rm":"0.0099063075","Pm":"101.4405888"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
