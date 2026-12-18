# ECVR: Railway Backup Load Calculator (Signalling and Telecom Standby Battery: Backup Energy, Battery Size, Charger and Runtime)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | railway-backup-load |
| Calculator version | 1.0.0 |
| Division | 15 Batteries and UPS |
| Public page | /calculators/railway-backup-load/ |
| Risk category | C (Critical): Backup supply for railway safety systems. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 7474b1ee5f2703c3 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Average load = Σ P × share     Design load = average × (1 + growth)     Power from battery = design load / η     I = power from battery / V; Ah taken = I × t     Usable fraction = DoD × end-of-life capacity × low-temperature factor; Nameplate Ah = Ah taken / usable fraction     Nameplate kWh = Ah × V / 1000; Charger current = Ah taken / (recharge time × charge efficiency) + I     Runtime = installed Ah × usable fraction / I |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Backup energy = average load × autonomy, divided by DoD and efficiency; charger sized for load plus recharge. |
| Reference | Average load = Σ P × share Design load = average × (1 + growth) Power from battery = design load / η I = power from battery / V Ah taken = I × t Usable fraction = DoD × end-of-life capacity × low-temperature factor Nameplate Ah = Ah taken / usable fraction Nameplate kWh = Ah × V / 1000 Charger current = Ah taken / (recharge time × charge efficiency) + I Runtime = installed Ah × usable fraction / I |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook battery sizing arithmetic on the figures the user enters (connected power times the share drawn, a growth margin, a converter efficiency, ampere-hours taken as current times the backup time, nameplate capacity as ampere-hours over depth of discharge times end-of-life capacity times a low-temperature factor, the first size at or above it in a list, a charger current from the recharge time and charge efficiency, and runtime as usable ampere-hours over current); the backup time, the loads and the capacity allowances are entered by the user and are not looked up. Railway standards such as EN 50129 (safety-related electronic systems for signalling), EN 50155 (rolling stock electronics), EN 50122 (railway electrical safety and earthing) and EN 50160 or a national rule on signalling power supply, and battery standards such as IEC 60896 or IEC 62485-2, govern the installed equipment and its safety and are not applied; a scope screen to confirm, not a clause review |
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

- The loads draw a constant average power over the whole backup time at the shares you enter; the calculator does not follow a load profile or the short peaks of point machines and other motors
- The three capacity allowances (depth of discharge, end-of-life capacity and low-temperature factor) are your inputs from the battery data sheet and are multiplied together; no standard supplies them
- The battery capacity is taken at the discharge rate of the backup time, with no Peukert or rate correction and no allowance for voltage falling towards the end of discharge or for the end-of-discharge voltage the loads can accept
- The charger current is the ampere-hours taken, divided by the recharge time and the charge efficiency, plus the load current at the bus; a charger current limit, the float voltage and the charge profile are not modelled
- The standard sizes are 50, 65, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500 and 2000 Ah, a convention to confirm against the product range you use

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | DC bus voltage of the battery | V | 110 | > 0, no maximum |
| P1 | Load 1 (for example interlocking): connected power, W | (none) | 2400 | >= 0, no maximum |
| d1 | Load 1: share drawn during the outage, % | (none) | 100 | >= 0, <= 100 |
| P2 | Load 2 (for example trackside signals): connected power, W | (none) | 1800 | >= 0, no maximum |
| d2 | Load 2: share drawn during the outage, % | (none) | 60 | >= 0, <= 100 |
| P3 | Load 3 (for example telecom, GSM-R): connected power, W | (none) | 900 | >= 0, no maximum |
| d3 | Load 3: share drawn during the outage, % | (none) | 100 | >= 0, <= 100 |
| P4 | Load 4 (for example point machines): connected power, W | (none) | 1500 | >= 0, no maximum |
| d4 | Load 4: share drawn during the outage, % | (none) | 10 | >= 0, <= 100 |
| t | Required backup time, h | (none) | 4 | > 0, <= 240 |
| eta | Efficiency from the battery to the loads, % | (none) | 92 | >= 30, <= 100 |
| dod | Usable depth of discharge, % | (none) | 80 | > 0, <= 100 |
| age | Capacity at end of life, % of nameplate | (none) | 80 | > 0, <= 100 |
| tmp | Low-temperature capacity factor, % | (none) | 90 | > 0, <= 100 |
| g | Growth margin on the load, % | (none) | 10 | >= 0, <= 200 |
| trc | Recharge time, h | (none) | 12 | > 0, <= 240 |
| ec | Charge efficiency (ampere-hours in ÷ out), % | (none) | 90 | >= 50, <= 100 |
| Ai | Installed battery capacity to check, Ah (0 to skip) | (none) | 300 | >= 0, no maximum |

## Output units

- Pc: Connected load, all groups at full power (W)
- Pa: Average load during the outage (W)
- Pd: Design load with growth margin (W)
- Pb: Power taken from the battery (W)
- Ib: Average battery current (A)
- Ipk: Battery current with every group at full power (A)
- Ahd: Ampere-hours taken from the battery over the backup time (Ah)
- Eb: Energy taken from the battery (kWh)
- Uf: Usable fraction of nameplate (depth of discharge × ageing × temperature)
- En: Nameplate battery energy needed (kWh)
- Ah: Nameplate battery capacity needed (Ah)
- Ahs: Next standard battery size at or above it (Ah)
- Cpk: Full-power battery current as a multiple of that size (C)
- Ich: Charger current to recharge in the set time and carry the loads (A)
- Pch: Charger output power at the bus voltage (kW)
- trun: Runtime of the installed battery at the design load (h)
- mg: Runtime margin over the required backup time (h, negative = short)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 54 of 54 passed (17 reference, 1 unit, 36 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 42 of 42 passed |
| ETAF boundary, invalid and extreme tests | 91 of 91 passed (36 boundary, 18 extreme, 36 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 42)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":24,"P1":882,"d1":100,"P2":354,"d2":100,"P3":2304,"d3":100,"P4":3960,"d4":87.8,"t":6,"eta":95.5,"dod":50,"age":80,"tmp":90,"g":5,"trc":8,"ec":85,"Ai":0}` | `{"Pc":"7500","Pa":"7016.88","Pd":"7367.724","Pb":"7714.894241","Ib":"321.4539267","Ipk":"343.5863874","Ahd":"1928.72356","Eb":"46.28936545","Uf":"0.36","En":"128.5815707","Ah":"5357.565445","Ich":"605.0897444","Pch":"14.52215387"}` | `{"Pc":"7500","Pa":"7016.88","Pd":"7367.724","Pb":"7714.894241","Ib":"321.4539267","Ipk":"343.5863874","Ahd":"1928.72356","Eb":"46.28936545","Uf":"0.36","En":"128.5815707","Ah":"5357.565445","Ich":"605.0897444","Pch":"14.52215387"}` |
| `{"V":48,"P1":2640,"d1":100,"P2":1380,"d2":100,"P3":0,"d3":79.3,"P4":3960,"d4":100,"t":8,"eta":92,"dod":50,"age":100,"tmp":85,"g":20,"trc":12,"ec":90,"Ai":0}` | `{"Pc":"7980","Pa":"7980","Pd":"9576","Pb":"10408.69565","Ib":"216.8478261","Ipk":"216.8478261","Ahd":"1734.782609","Eb":"83.26956522","Uf":"0.425","En":"195.9283887","Ah":"4081.841432","Ich":"377.4758454","Pch":"18.11884058"}` | `{"Pc":"7980","Pa":"7980","Pd":"9576","Pb":"10408.69565","Ib":"216.8478261","Ipk":"216.8478261","Ahd":"1734.782609","Eb":"83.26956522","Uf":"0.425","En":"195.9283887","Ah":"4081.841432","Ich":"377.4758454","Pch":"18.11884058"}` |
| `{"V":110,"P1":3000,"d1":100,"P2":3000,"d2":100,"P3":0,"d3":100,"P4":0,"d4":100,"t":4,"eta":92,"dod":80,"age":100,"tmp":100,"g":0,"trc":8,"ec":95,"Ai":0}` | `{"Pc":"6000","Pa":"6000","Pd":"6000","Pb":"6521.73913","Ib":"59.28853755","Ipk":"59.28853755","Ahd":"237.1541502","Eb":"26.08695652","Uf":"0.8","En":"32.60869565","Ah":"296.4426877","Ahs":"300","Cpk":"0.1976284585","Ich":"90.493031","Pch":"9.95423341"}` | `{"Pc":"6000","Pa":"6000","Pd":"6000","Pb":"6521.73913","Ib":"59.28853755","Ipk":"59.28853755","Ahd":"237.1541502","Eb":"26.08695652","Uf":"0.8","En":"32.60869565","Ah":"296.4426877","Ahs":"300","Cpk":"0.1976284585","Ich":"90.493031","Pch":"9.95423341"}` |

## Limitations: what is not checked

- Any clause of EN 50129, EN 50155, EN 50122, EN 50160, IEC 60896, IEC 62485-2 or a national railway signalling or telecom power rule: the backup time, the loads and the three capacity allowances are the user's inputs, and no licensed clause text was reviewed. The calculator does not decide which loads are safety-related or what autonomy a railway operator requires.
- A load profile over the outage, the short peaks of point machines, lamp proving, level-crossing barriers and other motors, the voltage falling towards the end of discharge and the end-of-discharge voltage the loads accept, Peukert or discharge-rate correction, battery chemistry, ageing curves, temperature over the year and cell balancing.
- The charger float voltage, charge profile and current limit, the rectifier or UPS design, battery string and cable sizing, protection, ventilation of the battery room, and the cost, weight or space of the battery.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
