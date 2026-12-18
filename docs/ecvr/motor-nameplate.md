# ECVR: Motor Nameplate Calculator (Read and Check the Ratings of a Three-Phase Induction Motor)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | motor-nameplate |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/motor-nameplate/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | fdf9ab33aa614267 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ns = 120 f / p     s = (Ns − N) / Ns     fr = s f     T = P / ω = 60 P / (2π N)     Pin = P / η     S = √3 V In     Q = S sin φ     Ical = P / (√3 V η cos φ)     Delta: Vw = V, Iw = In / √3     Star: Vw = V / √3, Iw = In     ILR = klr In     Pmax = SF P     I(Vs) = In V / Vs (constant output) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ns=120f/p; slip s=(Ns−N)/Ns; power and current relations. |
| Reference | Ns = 120 f / p s = (Ns − N) / Ns fr = s f T = P / ω = 60 P / (2π N) Pin = P / η S = √3 V In Q = S sin φ Ical = P / (√3 V η cos φ) Delta: Vw = V, Iw = In / √3 Star: Vw = V / √3, Iw = In ILR = klr In Pmax = SF P I(Vs) = In V / Vs (constant output) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook induction-motor relations on the figures the user reads from a plate (synchronous speed 120 f / p, slip, torque P / omega, input power P / eta, S = sqrt(3) V I, the star and delta winding quantities, service factor as a multiplier on output, and volts per hertz); no standard sets the arithmetic and every rating is the user's own plate value. IEC 60034-1 (rotating electrical machines, rating and performance, including the marking of the rating plate), IEC 60034-30-1 (efficiency classes) and NEMA MG 1 (motor and generator standards, service factor and locked-rotor code letters) govern how a motor is rated, marked and classed, not this arithmetic, and none of their tables or limits is applied, so this is a scope screen to confirm, not a clause review |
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

- A three-phase induction motor on a balanced sinusoidal supply, and the nameplate values are those at rated output, rated voltage and rated frequency
- The poles are the total number of poles (an even whole number) and the rated speed is the full-load rotor speed, below the synchronous speed
- The nameplate current, power factor and efficiency should satisfy P = √3 V In cos φ η; a spread of a few per cent is normal because plates round their figures, so a spread above 5% is flagged
- The winding voltage and current follow from the connection chosen: a delta winding carries the line voltage and In / √3, a star winding V / √3 and In
- The service factor only scales the output (SF P); the current, temperature rise, efficiency and power factor at that output are not on the plate and are not calculated
- At a supply voltage other than rated the current for the same output is taken as In V / Vs (constant power), a rough guide only because the power factor and efficiency also change
- The loading estimate Im / In is a current ratio, not a power ratio: a lightly loaded motor draws far more than its load share of the rated current (the magnetising current), so the estimate overstates the load at light load

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Rated shaft output P (nameplate kW or HP) | kW | 15 | > 0, no maximum |
| V | Rated line voltage V | V | 415 | > 0, no maximum |
| f | Rated frequency f | Hz | 50 | > 0, no maximum |
| poles | Number of poles | (none) | 4 | >= 2, <= 48 |
| N | Rated speed N | rpm | 1460 | > 0, no maximum |
| In | Rated current In | A | 27.3 | > 0, no maximum |
| pf | Rated power factor cos φ | (none) | 0.85 | > 0, <= 1 |
| eta | Rated efficiency η (%) | (none) | 90 | > 0, <= 100 |
| SF | Service factor SF | (none) | 1 | >= 1, <= 1.5 |
| klr | Locked-rotor current ratio ILR / In | (none) | 7 | >= 1, <= 15 |
| conn | Winding connection at this voltage | choice | 0 | one of 0, 1 |
| Vs | Supply line voltage you have, Vs | V | 400 | > 0, no maximum |
| fs | Supply frequency you have, fs | Hz | 50 | > 0, no maximum |
| Im | Measured running current Im (0 if not measured) | A | 0 | >= 0, no maximum |

## Output units

- Ns: Synchronous speed Ns = 120 f / p (rpm)
- slip: Rated slip s = (Ns − N) / Ns (%)
- Nsl: Slip speed Ns − N (rpm)
- fr: Rotor current frequency s f (Hz)
- T: Rated shaft torque T = P / ω (N·m)
- Pin: Rated input power P / η (kW)
- Ploss: Rated losses P / η − P (kW)
- S: Rated apparent power √3 V In (kVA)
- Q: Rated reactive power √3 V In sin φ (kvar)
- Ical: Current from P, V, cos φ and η (A)
- Idiff: Nameplate current against that value (%)
- etaI: Efficiency implied by the plate current P / (√3 V In cos φ) (%)
- Vw: Voltage across each winding (V)
- Iw: Current in each winding (A)
- Ilr: Locked-rotor current ILR = klr In (A)
- Pmax: Continuous output at the service factor, SF P (kW)
- Tsf: Torque at the service-factor output, at the rated speed (N·m)
- Vdev: Supply voltage against rated (%)
- fdev: Supply frequency against rated (%)
- vf: Volts per hertz against rated (%)
- Ns2: Synchronous speed at the supply frequency (rpm)
- Iat: Current for the rated output at the supply voltage, In V / Vs (A)
- load: Loading by current, Im / In (%), rough

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 46 of 46 passed (13 reference, 7 unit, 26 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 54 of 54 passed (14 boundary, 13 extreme, 26 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":315,"V":3300,"f":400,"poles":6,"N":7807.63,"In":66.5524,"pf":0.939,"eta":91.68,"SF":1.15,"klr":5.67,"conn":0,"Vs":3135,"fs":480,"Im":0}` | `{"Ns":"8000","slip":"2.404625","Nsl":"192.37","fr":"9.6185","T":"385.2677989","Pin":"343.5863874","Ploss":"28.58638743","S":"380.3980559","Q":"130.8254119","Ical":"64.01706951","Idiff":"3.960397617","etaI":"88.18742723","Vw":"3300","Iw":"38.42404606","Ilr":"377.352108","Pmax":"362.25","Tsf":"443.0579687","Vdev":"-5","fdev":"20","vf":"79.16666667","Ns2":"9600","Iat":"70.05515789"}` | `{"Ns":"8000","slip":"2.404625","Nsl":"192.37","fr":"9.6185","T":"385.2677989","Pin":"343.5863874","Ploss":"28.58638743","S":"380.3980559","Q":"130.8254119","Ical":"64.0170695","Idiff":"3.960397617","etaI":"88.18742723","Vw":"3300","Iw":"38.42404606","Ilr":"377.352108","Pmax":"362.25","Tsf":"443.0579687","Vdev":"-5","fdev":"20","vf":"79.16666667","Ns2":"9600","Iat":"70.05515789"}` |
| `{"P":7.5,"V":415,"f":50,"poles":16,"N":355.11,"In":25.9183,"pf":0.563,"eta":73.92,"SF":1.1,"klr":4.37,"conn":0,"Vs":394.25,"fs":40,"Im":0}` | `{"Ns":"375","slip":"5.304","Nsl":"19.89","fr":"2.652","T":"201.6832091","Pin":"10.1461039","Ploss":"2.646103896","S":"18.63010217","Q":"15.3969764","Ical":"25.07160785","Idiff":"3.377095546","etaI":"71.50520104","Vw":"415","Iw":"14.96393748","Ilr":"113.262971","Pmax":"8.25","Tsf":"221.85153","Vdev":"-5","fdev":"-20","vf":"118.75","Ns2":"300","Iat":"27.28242105"}` | `{"Ns":"375","slip":"5.304","Nsl":"19.89","fr":"2.652","T":"201.6832091","Pin":"10.1461039","Ploss":"2.646103896","S":"18.63010217","Q":"15.3969764","Ical":"25.07160785","Idiff":"3.377095546","etaI":"71.50520104","Vw":"415","Iw":"14.96393748","Ilr":"113.262971","Pmax":"8.25","Tsf":"221.85153","Vdev":"-5","fdev":"-20","vf":"118.75","Ns2":"300","Iat":"27.28242105"}` |
| `{"P":5.5,"V":400,"f":50,"poles":4,"N":1440,"In":11.4,"pf":0.82,"eta":86,"SF":1.15,"klr":7,"conn":0,"Vs":400,"fs":62,"Im":0}` | `{"Ns":"1500","slip":"4","Nsl":"60","fr":"2","T":"36.47300779","Pin":"6.395348837","Ploss":"0.8953488372","S":"7.898151683","Q":"4.520613905","Ical":"11.25718406","Idiff":"1.268664846","etaI":"84.92261662","Vw":"400","Iw":"6.581793069","Ilr":"79.8","Pmax":"6.325","Tsf":"41.94395896","fdev":"24","vf":"80.64516129","Ns2":"1860","Iat":"11.4"}` | `{"Ns":"1500","slip":"4","Nsl":"60","fr":"2","T":"36.47300779","Pin":"6.395348837","Ploss":"0.8953488372","S":"7.898151683","Q":"4.520613905","Ical":"11.25718406","Idiff":"1.268664846","etaI":"84.92261662","Vw":"400","Iw":"6.581793069","Ilr":"79.8","Pmax":"6.325","Tsf":"41.94395896","fdev":"24","vf":"80.64516129","Ns2":"1860","Iat":"11.4"}` |

## Limitations: what is not checked

- The insulation class, temperature rise, ambient and altitude derating, enclosure and IP rating, duty type, efficiency class and the other items printed on a plate that are set by IEC 60034 or NEMA MG 1: no standard table or clause is applied, and the locked-rotor ratio is entered, not decoded from a code letter or a kVA per horsepower table.
- Single-phase, synchronous, DC and wound-rotor motors, a motor on a variable-frequency drive (use the VFD speed calculator), and a dual-voltage or dual-speed plate with more than one rating: enter one rating at a time.
- The efficiency, power factor and temperature rise at the service-factor output and at part load, the effect of voltage or frequency variation on torque, slip and efficiency beyond the constant-output current estimate, voltage and current unbalance, harmonics, and the starting duty, the motor protection settings and the cable sizing that follow from the plate.

## Open evidence gaps

- None recorded.
