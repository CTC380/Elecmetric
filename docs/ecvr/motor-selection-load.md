# ECVR: Motor Selection and Load Calculator (Size a Three-Phase Induction Motor to a Driven Load and Check the Duty)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | motor-selection-load |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/motor-selection-load/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 5cfcce4de17e09f9 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Pm = Pl / ηt     Pdes = Pm (1 + margin)     Preq = Pdes / derating     Psel = smallest standard rating ≥ Preq     Tn = 60 Psel / (2π N)     Tm = 60 Pm / (2π N)     Tstart = kLR Tn (Vs / V)²     Tbreak = b Tm     Tbd = kbd Tn (Vr / V)²     Tpeak = pk Tm     tacc = (Jm + Jl / i²) (2π N / 60) / (kavg Tn (Vs / V)² − c Tm)     Pin = Pm / η     I = Pin / (√3 V cos φ) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Required shaft power over transmission efficiency, checked against rated power and duty. |
| Reference | Pm = Pl / ηt Pdes = Pm (1 + margin) Preq = Pdes / derating Psel = smallest standard rating ≥ Preq Tn = 60 Psel / (2π N) Tm = 60 Pm / (2π N) Tstart = kLR Tn (Vs / V)² Tbreak = b Tm Tbd = kbd Tn (Vr / V)² Tpeak = pk Tm tacc = (Jm + Jl / i²) (2π N / 60) / (kavg Tn (Vs / V)² − c Tm) Pin = Pm / η I = Pin / (√3 V cos φ) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook induction-motor sizing and torque relations on the figures the user enters (shaft power over drive efficiency, a margin and a derating factor, the first rating at or above the need in the IEC 60072 preferred output list, torque P / omega, starting torque and breakdown torque proportional to the voltage squared, acceleration time J omega / T, input power P / eta and I = P / (sqrt(3) V cos phi)); IEC 60034-1, IEC 60034-30-1 and NEMA MG 1 are named as not applied (no duty-type derating, service factor rule, efficiency class or sizing clause); the margins, the derating factor and every torque ratio are the user's figures. A scope screen to confirm, not a clause review. |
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

- A three-phase cage induction motor on a balanced sinusoidal supply driving one machine at constant speed through a drive of constant efficiency
- The motor is chosen from the IEC 60072 preferred output ratings (0.18 kW to 1,000 kW); the rated speed, the torque ratios, the efficiency and the power factor are entered once and taken as the same for the rating chosen and its neighbours
- The margin, the derating factor and the torque margin are your figures; the common practice figures often used (a few tens of per cent) are not applied for you
- Torque at start and at breakdown is taken as proportional to the square of the terminal voltage; the load torque is independent of the voltage
- The acceleration time is the total inertia at the motor shaft times the final angular speed over a constant average accelerating torque, the motor average less the average load torque; it is a first estimate and the real time depends on the full torque and load curves
- The loading uses the shaft power the load needs against the nameplate rating, and a second figure takes the derated output as the capacity; the input power and current use the efficiency and power factor you enter for that loading, which fall as the loading falls

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Pl | Power the driven machine needs at its shaft, Pl | kW | 18 | > 0, no maximum |
| gr | Speed ratio of the drive, motor speed / load speed | (none) | 1 | > 0, <= 100 |
| etat | Drive (coupling, gearbox, belt) efficiency (%) | (none) | 98 | > 0, <= 100 |
| mg | Design margin on the power (%) | (none) | 10 | >= 0, <= 100 |
| der | Derating factor of the motor (ambient, altitude, supply) | (none) | 1 | >= 0.3, <= 1 |
| N | Rated speed of the motor, N | rpm | 1470 | > 0, no maximum |
| Tlr | Locked-rotor torque, multiples of rated torque | (none) | 2 | > 0, <= 5 |
| Tav | Average motor torque while accelerating, multiples of rated torque | (none) | 1.6 | > 0, <= 5 |
| Tbd | Breakdown (pull-out) torque, multiples of rated torque | (none) | 2.2 | > 0, <= 5 |
| Vst | Terminal voltage while starting (% of rated) | (none) | 90 | > 0, <= 120 |
| Vrun | Terminal voltage while running (% of rated) | (none) | 100 | > 0, <= 120 |
| bk | Breakaway torque of the load (% of its full-load torque) | (none) | 40 | >= 0, <= 300 |
| ld | Average load torque while accelerating (% of full-load torque) | (none) | 33 | >= 0, <= 300 |
| pk | Peak running load, multiples of the normal load | (none) | 1.2 | >= 1, <= 5 |
| tm | Torque margin you require over the load (%) | (none) | 25 | >= 0, <= 200 |
| Jl | Load inertia at the load shaft, Jl (kg·m²) | (none) | 1.5 | >= 0, no maximum |
| Jm | Motor rotor inertia, Jm (kg·m²) | (none) | 0.3 | >= 0, no maximum |
| V | Line voltage of the supply, V | V | 415 | > 0, no maximum |
| eta | Motor efficiency at the operating load (%) | (none) | 91 | > 0, <= 100 |
| pf | Motor power factor at the operating load | (none) | 0.84 | > 0, <= 1 |

## Output units

- Pshaft: Power the motor must deliver, Pl / ηt (kW)
- Pdes: Design power with the margin (kW)
- Preq: Nameplate rating needed, design power / derating factor (kW)
- Psel: Smallest standard rating that covers it (kW)
- load: Loading, shaft power / rating (%)
- loadd: Loading of the derated output (%)
- spare: Spare power at the derated output (kW)
- Plow: Next smaller standard rating (kW)
- loadlow: Load on the derated output of that smaller size (%)
- Nl: Load shaft speed (rpm)
- Tl: Load torque at the load shaft (N·m)
- Tmr: Load torque at the motor shaft (N·m)
- Tn: Rated torque of the selected motor (N·m)
- Tst: Starting torque available at the start voltage (N·m)
- Tbrk: Breakaway torque of the load at the motor shaft (N·m)
- rst: Starting torque / breakaway torque
- Tpk: Peak running torque at the motor shaft (N·m)
- Tbdv: Breakdown torque at the running voltage (N·m)
- rbd: Breakdown torque / peak running torque
- Jt: Total inertia at the motor shaft, Jm + Jl / ratio² (kg·m²)
- Tacc: Average accelerating torque (N·m)
- tacc: Time to accelerate to full speed (s)
- Pin: Electrical input power at the operating load (kW)
- Iop: Line current at the operating load (A)
- Q: Reactive power at the operating load (kvar)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 60 of 60 passed (18 reference, 2 unit, 40 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 99 of 99 passed (38 boundary, 20 extreme, 40 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Pl":6.742,"gr":6,"etat":91.5,"mg":5,"der":0.8,"N":1450,"Tlr":1.95,"Tav":2.12,"Tbd":2.19,"Vst":100,"Vrun":95,"bk":135.8,"ld":53.6,"pk":1.33,"tm":40,"Jl":17.968,"Jm":0.357,"V":415,"eta":85.6,"pf":0.83}` | `{"Pshaft":"7.368306011","Pdes":"7.736721311","Preq":"9.670901639","Psel":"11","load":"66.9846001","loadd":"83.73075012","spare":"1.431693989","Plow":"7.5","loadlow":"122.8051002","Nl":"241.6666667","Tl":"266.4056176","Tmr":"48.5256134","Tn":"72.44293961","Tst":"141.2637322","Tpk":"64.53906582","Tbdv":"143.1816591","rbd":"2.218526984","Tbrk":"65.897783","rst":"2.143679587","Jt":"0.8561111111","Tacc":"127.5693032","tacc":"1.019014985","Pin":"8.607834125","Iop":"14.42803121","Q":"5.784499696"}` | `{"Pshaft":"7.368306011","Pdes":"7.736721311","Preq":"9.670901639","Psel":"11","load":"66.9846001","loadd":"83.73075012","spare":"1.431693989","Plow":"7.5","loadlow":"122.8051002","Nl":"241.6666667","Tl":"266.4056176","Tmr":"48.5256134","Tn":"72.44293961","Tst":"141.2637322","Tpk":"64.53906582","Tbdv":"143.1816591","rbd":"2.218526984","Tbrk":"65.897783","rst":"2.143679587","Jt":"0.8561111111","Tacc":"127.5693032","tacc":"1.019014985","Pin":"8.607834125","Iop":"14.42803121","Q":"5.784499696"}` |
| `{"Pl":0.604,"gr":1.5,"etat":91,"mg":30,"der":1,"N":1450,"Tlr":1.79,"Tav":1.84,"Tbd":2.46,"Vst":80,"Vrun":95,"bk":77.7,"ld":88.9,"pk":1.12,"tm":25,"Jl":11.331,"Jm":0.829,"V":690,"eta":88.1,"pf":0.65}` | `{"Pshaft":"0.6637362637","Pdes":"0.8628571429","Preq":"0.8628571429","Psel":"1.1","load":"60.33966034","loadd":"60.33966034","spare":"0.4362637363","Plow":"0.75","loadlow":"88.4981685","Nl":"966.6666667","Tl":"5.966663936","Tmr":"4.37118237","Tn":"7.244293961","Tst":"8.299063162","Tpk":"4.895724255","Tbdv":"16.08341924","rbd":"3.285197123","Tbrk":"3.396408702","rst":"2.443481892","Jt":"5.865","Tacc":"4.644899442","tacc":"191.7292266","Pin":"0.7533896297","Iop":"0.9698321193","Q":"0.8808100789"}` | `{"Pshaft":"0.6637362637","Pdes":"0.8628571429","Preq":"0.8628571429","Psel":"1.1","load":"60.33966034","loadd":"60.33966034","spare":"0.4362637363","Plow":"0.75","loadlow":"88.4981685","Nl":"966.6666667","Tl":"5.966663935","Tmr":"4.37118237","Tn":"7.244293961","Tst":"8.299063162","Tpk":"4.895724255","Tbdv":"16.08341924","rbd":"3.285197123","Tbrk":"3.396408702","rst":"2.443481892","Jt":"5.865","Tacc":"4.644899442","tacc":"191.7292266","Pin":"0.7533896297","Iop":"0.9698321193","Q":"0.8808100789"}` |
| `{"Pl":3.2,"gr":2,"etat":97,"mg":5,"der":1,"N":2900,"Tlr":2.4,"Tav":1.9,"Tbd":2.6,"Vst":100,"Vrun":100,"bk":30,"ld":33,"pk":1,"tm":25,"Jl":0,"Jm":0.004,"V":400,"eta":82,"pf":0.8}` | `{"Pshaft":"3.298969072","Pdes":"3.463917526","Preq":"3.463917526","Psel":"4","load":"82.4742268","loadd":"82.4742268","spare":"0.7010309278","Plow":"3","loadlow":"109.9656357","Nl":"1450","Tl":"21.07430971","Tmr":"10.86304624","Tn":"13.17144357","Tst":"31.61146456","Tpk":"10.86304624","Tbdv":"34.24575327","rbd":"3.1525","Tbrk":"3.258913872","rst":"9.7","Jt":"0.004","Tacc":"21.44093752","tacc":"0.05665559906","Pin":"4.023133015","Iop":"7.258615403","Q":"3.017349761"}` | `{"Pshaft":"3.298969072","Pdes":"3.463917526","Preq":"3.463917526","Psel":"4","load":"82.4742268","loadd":"82.4742268","spare":"0.7010309278","Plow":"3","loadlow":"109.9656357","Nl":"1450","Tl":"21.07430971","Tmr":"10.86304624","Tn":"13.17144357","Tst":"31.61146456","Tpk":"10.86304624","Tbdv":"34.24575327","rbd":"3.1525","Tbrk":"3.258913872","rst":"9.7","Jt":"0.004","Tacc":"21.44093752","tacc":"0.05665559906","Pin":"4.023133015","Iop":"7.258615403","Q":"3.017349761"}` |

## Limitations: what is not checked

- Any rule of a standard or a motor maker for selecting a motor: no sizing rule, service factor practice, duty-type (S1 to S10) derating or efficiency class of IEC 60034-1, IEC 60034-30-1 or NEMA MG 1 is applied; the margin, derating factor and torque margin are the user's figures and the size list is the preferred output series, not a catalogue.
- The enclosure, insulation class, temperature rise, ambient and altitude derating (the derating factor is entered), cooling, protection, starter, drive and cable that follow from the choice, motors on a variable-frequency drive, synchronous, single-phase and wound-rotor motors, and duty with frequent starts, braking or reversing (no thermal check of the starts per hour or of the locked-rotor withstand time).
- The full torque-speed and load-torque curves: the acceleration time uses one constant average torque for the motor and one for the load, the torque is taken as proportional to the voltage squared, the efficiency and power factor are the user's figures at the loading and are not changed with the size, and the rated speed and the torque ratios are taken as the same for the size chosen and its neighbours.

## Open evidence gaps

- None recorded.
