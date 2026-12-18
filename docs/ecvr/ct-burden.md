# ECVR: CT Burden Calculator (Lead Resistance, Total VA and Accuracy Limit)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ct-burden |
| Calculator version | 1.0.0 |
| Division | 16 Protection |
| Public page | /calculators/ct-burden/ |
| Risk category | C (Critical): Protective devices and settings decide whether a fault is cleared safely. [rule: division 16] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | aab42262ef8872df (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | RL = ρ [1 + α (T − 20)] × (n × L) / A     Rrelay = S(relay) / Is²     Rtotal = RL + Rrelay + Rmeter + Rcontacts     S = Is² × Rtotal     ALF′ = ALF × (Sn + Is² Rct) / (S + Is² Rct)     ALF needed = Ifmax / Ip     Lmax = (Sn / Is² − Rrelay − Rmeter − Rcontacts) × A / (ρ [1 + α (T − 20)] × n) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Burden VA is Is²×total resistance; accuracy limit factor scales as (Sn+Is²Rct)/(S+Is²Rct). |
| Reference | RL = ρ [1 + α (T − 20)] × (n × L) / A Rrelay = S(relay) / Is² Rtotal = RL + Rrelay + Rmeter + Rcontacts S = Is² × Rtotal ALF′ = ALF × (Sn + Is² Rct) / (S + Is² Rct) ALF needed = Ifmax / Ip Lmax = (Sn / Is² − Rrelay − Rmeter − Rcontacts) × A / (ρ [1 + α (T − 20)] × n) |
| Method basis | textbook |
| Standard and edition | IEC 61869-2, 2012 Ed 1.0 (public scope screened; licensed clause review pending) |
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

- The burden is a resistance at power factor 1 (a lead cable and a relay with a small inductance); a relay or meter with a large inductive part, or a CT rated at power factor 0.8, needs the data sheet
- The lead resistance is the DC resistance of one copper or aluminium conductor, with the temperature correction, multiplied by n = 2 (out and back) or n = 1 (balanced three-phase star fault with a common return); an earth-fault or single-phase fault always uses n = 2
- The relay and meter burdens are taken at the rated secondary current; some relays have a burden that changes with current, so use the value at the fault current for the saturation check
- The actual accuracy limit factor uses the standard relationship ALF′ = ALF × (Sn + Sct) / (S + Sct), which is valid for a CT that is not driven far past its knee and ignores the remanent flux and the DC offset of the fault current
- The comparison with Ifmax / Ip is a first check only: it does not include the DC offset, the transient factor or the remanence that a protection CT specification (for example class TPS or TPY) adds

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Is | CT rated secondary current | choice | 5 | one of 1, 5 |
| Sn | CT rated burden Sn | VA | 30 | > 0, no maximum |
| ALF | Rated accuracy limit factor (ALF) | (none) | 20 | > 0, <= 100 |
| Rct | CT secondary winding resistance Rct | Ω | 0.2 | >= 0, no maximum |
| L | Lead cable length (one way) | m | 50 | > 0, no maximum |
| A | Lead cable conductor cross-section | mm² | 2.5 | > 0, no maximum |
| rho | Resistivity at 20 °C (Ω·mm²/m) | (none) | 0.017241 | > 0, no maximum |
| T | Lead cable temperature (°C) | (none) | 20 | >= -50, <= 250 |
| alpha | Temperature coefficient (per °C) | (none) | 0.00393 | > 0, <= 0.01 |
| conn | Lead connection | choice | 2 | one of 2, 1 |
| Srelay | Relay burden at rated current | VA | 2 | >= 0, no maximum |
| Smeter | Meter or other series burden at rated current | VA | 1 | >= 0, no maximum |
| Rc | Contact and terminal resistance | Ω | 0.05 | >= 0, no maximum |
| Ifmax | Maximum fault current (primary) | A | 4000 | > 0, no maximum |
| Ip | CT primary rating | A | 400 | > 0, no maximum |

## Output units

- RL: Lead loop resistance (Ω)
- Rr: Relay burden as resistance (Ω)
- Rm: Meter burden as resistance (Ω)
- Rt: Total external burden (resistance) (Ω)
- S: Total external burden (VA)
- use: Share of the rated burden used (%)
- Smar: Margin to the rated burden (VA)
- Sct: CT internal burden, Is² × Rct (VA)
- ALFa: Actual accuracy limit factor at this burden
- ALFr: Accuracy limit factor the fault needs, Ifmax / Ip
- ALFm: Ratio of actual to needed (above 1 is a margin)
- Rmax: Lead resistance left at the rated burden (Ω)
- Lmax: Longest lead cable (one way) at the rated burden (m)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 44 of 44 passed (9 reference, 9 unit, 26 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 48 of 48 passed |
| ETAF boundary, invalid and extreme tests | 50 of 50 passed (11 boundary, 13 extreme, 25 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 48)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Is":1,"Sn":10,"ALF":15,"Rct":0.898,"L":20,"A":2.5,"rho":0.017241,"T":55,"alpha":0.00393,"conn":1,"Srelay":2.62,"Smeter":0.08,"Rc":0.024,"Ifmax":41280,"Ip":1600}` | `{"RL":"0.1568999964","Rr":"2.62","Rm":"0.08","Rt":"2.880899996","S":"2.880899996","use":"28.80899996","Smar":"7.119100004","Sct":"0.898","ALFa":"43.25862027","ALFr":"25.8","ALFm":"1.676690708","Rmax":"7.276","Lmax":"927.4697472"}` | `{"RL":"0.1568999964","Rr":"2.62","Rm":"0.08","Rt":"2.880899996","S":"2.880899996","use":"28.80899996","Smar":"7.119100004","Sct":"0.898","ALFa":"43.25862027","ALFr":"25.8","ALFm":"1.676690708","Rmax":"7.276","Lmax":"927.4697472"}` |
| `{"Is":1,"Sn":5,"ALF":15,"Rct":5.477,"L":65.5,"A":6,"rho":0.02826,"T":20,"alpha":0.00403,"conn":2,"Srelay":0.47,"Smeter":1.06,"Rc":0.125,"Ifmax":4943,"Ip":200}` | `{"RL":"0.61701","Rr":"0.47","Rm":"1.06","Rt":"2.27201","S":"2.27201","use":"45.4402","Smar":"2.72799","Sct":"5.477","ALFa":"20.28065521","ALFr":"24.715","ALFm":"0.8205808297","Rmax":"3.345","Lmax":"355.0955414"}` | `{"RL":"0.61701","Rr":"0.47","Rm":"1.06","Rt":"2.27201","S":"2.27201","use":"45.4402","Smar":"2.72799","Sct":"5.477","ALFa":"20.28065521","ALFr":"24.715","ALFm":"0.8205808297","Rmax":"3.345","Lmax":"355.0955414"}` |
| `{"Is":5,"Sn":5,"ALF":20,"Rct":0.2,"L":50,"A":2.5,"rho":0.017241,"T":20,"alpha":0.00393,"conn":2,"Srelay":3,"Smeter":2,"Rc":0.1,"Ifmax":4000,"Ip":400}` | `{"RL":"0.68964","Rr":"0.12","Rm":"0.08","Rt":"0.98964","S":"24.741","use":"494.82","Smar":"-19.741","Sct":"5","ALFa":"6.724723446","ALFr":"10","ALFm":"0.6724723446","Rmax":"-0.1"}` | `{"RL":"0.68964","Rr":"0.12","Rm":"0.08","Rt":"0.98964","S":"24.741","use":"494.82","Smar":"-19.741","Sct":"5","ALFa":"6.724723446","ALFr":"10","ALFm":"0.6724723446","Rmax":"-0.1"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
