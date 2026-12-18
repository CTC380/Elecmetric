# ECVR: SCR Triggering Calculator (Gate Resistor, Gate Power and Resistor-Triggered Firing Angle)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | scr-triggering |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/scr-triggering/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 967edfd9b78360b7 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Mode 1:  IG = k × IGT     Rmax = (Vs − VGT) / IG     PGpk = VGT × IG     Pres = (Vs − VGT) × IG     duty = tp / T     PGav = PGpk × duty\nMode 2:  Vm = √2 × Vac     Vth = VGT + VD + IGT × Rg     α = asin(Vth / Vm)     θ = 180° − α     Rfire = (Vm − VGT − VD) / IGT\nHalf-wave resistive load:  Vavg = Vm (1 + cos α) / (2π)     Vrms = Vm √((π − α + sin 2α / 2) / (4π)) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Gate current IG=k·IGT; Rmax=(Vs−VG)/IG. |
| Reference | Mode 1: IG = k × IGT Rmax = (Vs − VGT) / IG PGpk = VGT × IG Pres = (Vs − VGT) × IG duty = tp / T PGav = PGpk × duty\nMode 2: Vm = √2 × Vac Vth = VGT + VD + IGT × Rg α = asin(Vth / Vm) θ = 180° − α Rfire = (Vm − VGT − VD) / IGT\nHalf-wave resistive load: Vavg = Vm (1 + cos α) / (2π) Vrms = Vm √((π − α + sin 2α / 2) / (4π)) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook thyristor gate-drive and resistor-triggering relations (gate resistor from VGT and IGT with a margin, gate power against the data-sheet ratings, firing angle asin(Vth/Vm) and half-wave load voltages); the limits are the user's data-sheet figures and no standard sets the calculation, so this is a scope screen to confirm, not a clause review. |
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

- VGT and IGT are the data-sheet trigger values, taken as constants: the gate is modelled as a fixed voltage VGT in series with the gate resistor
- Mode 1 drives a gate current k times IGT; the gate-cathode voltage is taken as VGT while it conducts
- Mode 2 fires when the supply reaches VGT + VD + IGT × Rg on the rising half-cycle, so the firing angle can only be between 0 and 90°; a delay beyond 90° needs a phase-shift or pulse circuit
- Mode 2 uses IGT itself (no margin), which is the point where firing is just guaranteed; the load is a resistance with no inductance, and the SCR drop and gate-circuit capacitance are ignored
- Peak gate current (IGM), latching and holding current, dv/dt and di/dt are not checked

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | What to calculate | choice | 1 | one of 1, 2 |
| VGT | Gate trigger voltage VGT | V | 1 | > 0, no maximum |
| IGT | Gate trigger current IGT | mA | 15 | > 0, no maximum |
| Vs | Trigger source voltage (mode 1) | V | 12 | > 0, no maximum |
| k | Safety margin on IGT (mode 1) | (none) | 2 | >= 1, no maximum |
| tp | Pulse width (mode 1, 0 for a continuous gate current) | µs | 100 | >= 0, no maximum |
| T | Pulse repetition period (mode 1) | ms | 10 | > 0, no maximum |
| PGM | Peak gate power rating PGM | W | 5 | > 0, no maximum |
| PGAV | Average gate power rating PG(AV) | W | 0.5 | > 0, no maximum |
| Vac | AC supply voltage, RMS (mode 2) | V | 230 | > 0, no maximum |
| VD | Series diode drop in the gate path (mode 2) | V | 0.7 | >= 0, no maximum |
| Rg | Total series gate resistance (mode 2) | kΩ | 10 | >= 0, no maximum |

## Output units

- IG: Gate current driven (mA)
- Rmax: Largest series gate resistor (Ω)
- PGpk: Gate power during the pulse (VGT × IG) (W)
- Pres: Resistor power during the pulse (W)
- duty: Duty cycle of the gate current (%)
- PGav: Average gate power (W)
- Vm: Peak of the AC supply (V)
- Vth: Supply voltage at which the gate fires (V)
- alpha: Firing angle (degrees)
- theta: Conduction angle (degrees)
- Vavg: Average load voltage (resistive load, half-wave) (V)
- Vrms: RMS load voltage (resistive load, half-wave) (V)
- Rfire: Largest total gate resistance that still fires (Ω)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 40 of 40 passed (8 reference, 10 unit, 22 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 39 of 39 passed |
| ETAF boundary, invalid and extreme tests | 38 of 38 passed (4 boundary, 11 extreme, 22 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 39)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":1,"VGT":1.5,"IGT":100,"Vs":10.74,"k":1,"tp":50,"T":10,"PGM":5,"PGAV":0.5,"Vac":110,"VD":0,"Rg":0.561}` | `{"IG":"100","Rmax":"92.4","PGpk":"0.15","Pres":"0.924","duty":"0.5","PGav":"0.00075"}` | `{"IG":"100","Rmax":"92.4","PGpk":"0.15","Pres":"0.924","duty":"0.5","PGav":"0.00075"}` |
| `{"mode":1,"VGT":0.6,"IGT":30,"Vs":13.66,"k":1.5,"tp":500,"T":10,"PGM":5,"PGAV":0.5,"Vac":400,"VD":0,"Rg":17.769}` | `{"IG":"45","Rmax":"290.2222222","PGpk":"0.027","Pres":"0.5877","duty":"5","PGav":"0.00135"}` | `{"IG":"45","Rmax":"290.2222222","PGpk":"0.027","Pres":"0.5877","duty":"5","PGav":"0.00135"}` |
| `{"mode":2,"VGT":0.8,"IGT":30,"Vs":12,"k":2,"tp":100,"T":10,"PGM":5,"PGAV":0.5,"Vac":120,"VD":0,"Rg":2.5}` | `{"Vm":"169.7056275","Vth":"75.8","Rfire":"5630.187583","alpha":"26.52932407","theta":"153.4706759","Vavg":"51.17503853","Vrms":"83.99226956"}` | `{"Vm":"169.7056275","Vth":"75.8","Rfire":"5630.187583","alpha":"26.52932407","theta":"153.4706759","Vavg":"51.17503853","Vrms":"83.99226956"}` |

## Limitations: what is not checked

- Peak gate current (IGM), latching and holding current of the load, dv/dt, di/dt, gate-cathode reverse voltage and the spread of VGT and IGT with temperature: the data-sheet values you enter are used as constants.
- Phase-shift RC triggering, firing beyond 90°, inductive or back-EMF loads, full-wave circuits, triggering with a UJT, DIAC or opto-coupler, and the on-state drop of the SCR.
- That the data-sheet figures are the right ones for the device and the lowest operating temperature.

## Open evidence gaps

- None recorded.
