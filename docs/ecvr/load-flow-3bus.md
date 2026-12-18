# ECVR: Load Flow Calculator (3-Bus, Newton-Raphson or Gauss-Seidel)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | load-flow-3bus |
| Calculator version | 1.0.0 |
| Division | 19 Power Systems |
| Public page | /calculators/load-flow-3bus/ |
| Risk category | B (Engineering): Power-system studies that feed protection and design decisions. [rule: division 19] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 0bde9eb472eddeb8 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Pk = Σj \|Vk\|\|Vj\| (Gkj cos δkj + Bkj sin δkj)     Qk = Σj \|Vk\|\|Vj\| (Gkj sin δkj − Bkj cos δkj)     Newton-Raphson: [ΔP; ΔQ] = J [Δδ; Δ\|V\|]     Gauss-Seidel: Vk = (1 / Ykk) [ (Pk − jQk) / Vk* − Σj≠k Ykj Vj ]     Sij = Vi (Vi − Vj)* yij* |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Bus power injections Pk,Qk from the polar nodal equations, solved by Newton-Raphson or Gauss-Seidel iteration. |
| Reference | Pk = Σj \|Vk\|\|Vj\| (Gkj cos δkj + Bkj sin δkj) Qk = Σj \|Vk\|\|Vj\| (Gkj sin δkj − Bkj cos δkj) Newton-Raphson: [ΔP; ΔQ] = J [Δδ; Δ\|V\|] Gauss-Seidel: Vk = (1 / Ykk) [ (Pk − jQk) / Vk* − Σj≠k Ykj Vj ] Sij = Vi (Vi − Vj)* yij* |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook network analysis (bus admittance matrix with Newton-Raphson and Gauss-Seidel power-flow iteration); no governing standard for the calculation. Voltage limits and planning criteria come from the grid code or utility and are not applied here |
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

- Per-unit steady-state model, balanced three-phase, with each line as a series resistance and reactance only: there is no line charging (shunt capacitance), no off-nominal tap and no shunt at any bus
- Bus 1 is the slack bus: its voltage magnitude is set and its angle is the zero reference. It supplies whatever real and reactive power the rest of the network needs, including the losses. Bus 2 is always a load (PQ) bus. Bus 3 is either a load (PQ) bus or a generator (PV) bus that holds its voltage magnitude
- Loads are constant power, taken as positive when drawn from the network. At a generator bus, P3 is the real power injected into the network and the reactive output is solved for; no reactive limit is applied, so check the Qg3 result against the machine capability
- Newton-Raphson uses the exact polar Jacobian and stops when every real and reactive power mismatch is below 1e-10 per unit. Gauss-Seidel uses a plain update with no acceleration factor and stops when no bus voltage changes by more than 1e-11 per unit; it can need very many iterations on a weakly loaded or high-impedance network
- Both methods start from a flat profile (1.0 pu, 0°, or the generator setpoint at bus 3). If the case has no solution, for example a load beyond the network capability (voltage collapse), the iteration does not converge and the inputs are rejected
- Flows are given at the sending end of each line as shown, with power leaving the named bus positive. The line loss is the sum of the two end flows on every line. The slack real power is the load plus the loss less the real power delivered at bus 3

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Sb | Base power Sbase | MVA | 100 | > 0, no maximum |
| V1 | Slack bus 1 voltage (pu) | (none) | 1.05 | >= 0.5, <= 1.5 |
| R12 | Line 1-2 resistance R (pu) | (none) | 0.02 | >= 0, no maximum |
| X12 | Line 1-2 reactance X (pu) | (none) | 0.06 | >= 0, no maximum |
| R13 | Line 1-3 resistance R (pu) | (none) | 0.08 | >= 0, no maximum |
| X13 | Line 1-3 reactance X (pu) | (none) | 0.24 | >= 0, no maximum |
| R23 | Line 2-3 resistance R (pu) | (none) | 0.06 | >= 0, no maximum |
| X23 | Line 2-3 reactance X (pu) | (none) | 0.18 | >= 0, no maximum |
| P2 | Bus 2 load real power P2 | MW | 80 | no minimum, no maximum |
| Q2 | Bus 2 load reactive power Q2 | MVAR | 40 | no minimum, no maximum |
| t3 | Bus 3 type | choice | 0 | one of 0, 1 |
| P3 | Bus 3 real power P3 | MW | 60 | no minimum, no maximum |
| Q3 | Bus 3 load reactive power Q3 (load bus only) | MVAR | 25 | no minimum, no maximum; optional |
| V3 | Bus 3 voltage setpoint (generator bus only, pu) | (none) |  | >= 0.5, <= 1.5; optional |
| method | Method | choice | 0 | one of 0, 1 |

## Output units

- it: Iterations to converge
- V2: Bus 2 voltage |V2| (pu)
- a2: Bus 2 angle (degrees)
- V3: Bus 3 voltage |V3| (pu)
- a3: Bus 3 angle (degrees)
- Pg: Slack bus real power output (MW)
- Qg: Slack bus reactive power output (MVAR)
- Qg3: Bus 3 reactive output (generator bus only) (MVAR)
- P12: Line 1-2 real power, bus 1 end (MW)
- Q12: Line 1-2 reactive power, bus 1 end (MVAR)
- P13: Line 1-3 real power, bus 1 end (MW)
- Q13: Line 1-3 reactive power, bus 1 end (MVAR)
- P23: Line 2-3 real power, bus 2 end (MW)
- Q23: Line 2-3 reactive power, bus 2 end (MVAR)
- Pl: Total line loss (MW)
- mis: Final power mismatch (pu)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 34 of 34 passed (9 reference, 5 unit, 20 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 42 of 42 passed |
| ETAF boundary, invalid and extreme tests | 48 of 48 passed (12 boundary, 13 extreme, 22 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 42)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Sb":200,"V1":1.002,"R12":0.057,"X12":0.0519,"R13":0.0304,"X13":0.2026,"R23":0.0543,"X23":0.1095,"P2":332.05840313242066,"Q2":-220.39438173987747,"t3":0,"P3":-78.1065726581517,"method":1,"Q3":-45.17025459207918}` | `{"V2":"0.9926503237","a2":"-6.782480777","V3":"1.02883153","a3":"-3.032949355","Pg":"285.4787076","Qg":"-229.283218","P12":"236.5051743","Q12":"-196.8200639","P13":"48.97353324","Q13":"-32.46315402","P23":"-122.4273827","Q23":"-0.895306511","Pl":"31.5268771"}` | `{"V2":"0.9926503237","a2":"-6.782480777","V3":"1.02883153","a3":"-3.032949355","Pg":"285.4787076","Qg":"-229.283218","P12":"236.5051743","Q12":"-196.8200639","P13":"48.97353324","Q13":"-32.46315402","P23":"-122.4273827","Q23":"-0.8953065103","Pl":"31.5268771"}` |
| `{"Sb":100,"V1":1.026,"R12":0.0597,"X12":0.1936,"R13":0.022,"X13":0.061,"R23":0.0139,"X23":0.2222,"P2":31.702004364096652,"Q2":-14.45583960208251,"t3":1,"P3":-100.4197960112493,"method":0,"V3":1.0090852748963681}` | `{"V2":"1.021827505","a2":"-3.61321164","V3":"1.009085275","a3":"-3.540550476","Pg":"134.9525603","Qg":"-12.01634535","P12":"32.0897244","Q12":"-6.607753097","P13":"102.8628359","Q13":"-5.408592257","P23":"-0.2210403477","Q23":"5.873948967","Pl":"2.830759883","Qg3":"5.756417896"}` | `{"V2":"1.021827505","a2":"-3.61321164","V3":"1.009085275","a3":"-3.540550476","Pg":"134.9525603","Qg":"-12.01634536","P12":"32.0897244","Q12":"-6.607753102","P13":"102.8628359","Q13":"-5.408592257","P23":"-0.2210403486","Q23":"5.873948971","Pl":"2.830759883","Qg3":"5.756417891"}` |
| `{"Sb":50,"V1":1.02,"R12":0.01,"X12":0.08,"R13":0.015,"X13":0.1,"R23":0.02,"X23":0.12,"P2":29.99999999999995,"Q2":11.999999999999918,"t3":1,"P3":44.99999999999994,"method":1,"V3":1}` | `{"V2":"0.9952512708","a2":"-0.4963245967","V3":"1","a3":"2.697842364","Pg":"-14.54137183","Qg":"28.93149119","P12":"7.356248454","Q12":"14.88158872","P13":"-21.89762029","Q13":"14.04990247","P23":"-22.69672657","Q23":"2.457788529","Pl":"0.458628168","Qg3":"-13.94364804"}` | `{"V2":"0.9952512708","a2":"-0.4963245967","V3":"1","a3":"2.697842364","Pg":"-14.54137183","Qg":"28.93149119","P12":"7.356248455","Q12":"14.88158872","P13":"-21.89762029","Q13":"14.04990247","P23":"-22.69672657","Q23":"2.457788529","Pl":"0.458628168","Qg3":"-13.94364804"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
