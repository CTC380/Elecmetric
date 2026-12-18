# ECVR: VFD Frequency and Motor Speed Calculator (V/f Control)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | vfd-speed |
| Calculator version | 1.0.0 |
| Division | 12 Motors |
| Public page | /calculators/vfd-speed/ |
| Risk category | B (Engineering): Motor sizing, starting and efficiency. [rule: division 12] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 4ec4cb8569ad8ccc (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Synchronous speed Ns = 120 × f / p     Rated slip speed Δn = 120 × fb / p − Nr (held constant)     Shaft speed N = Ns − Δn     Frequency for a speed f = p × (N + Δn) / 120; Voltage V = Vb × f / fb up to fb, then V = Vb     Flux = (V / f) ÷ (Vb / fb); Rated torque Tr = 60 × Pr / (2π × Nr)     Up to fb: T = Tr     Above fb: P = Pr, T = 60 × P / (2π × N) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Ns=120f/p; constant V/f gives flux constant below base frequency. |
| Reference | Synchronous speed Ns = 120 × f / p Rated slip speed Δn = 120 × fb / p − Nr (held constant) Shaft speed N = Ns − Δn Frequency for a speed f = p × (N + Δn) / 120 Voltage V = Vb × f / fb up to fb, then V = Vb Flux = (V / f) ÷ (Vb / fb) Rated torque Tr = 60 × Pr / (2π × Nr) Up to fb: T = Tr Above fb: P = Pr, T = 60 × P / (2π × N) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook induction-motor relations (synchronous speed, slip, V/f voltage control, and the constant torque and constant power regions of a motor on a variable frequency drive); the standards for converter-fed motors and adjustable speed drives are not implemented, and no limit or clause from them is checked, so this is a scope screen to confirm. |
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

- The drive runs under open-loop V/f control: the voltage rises in proportion to the frequency up to the base frequency and stays at the rated voltage above it
- The slip speed (synchronous minus shaft speed) is held at its rated value, which is the usual approximation for a motor at constant flux and the same torque; the real slip changes a little with load, and a given load torque gives a different speed
- Below the base frequency the torque is the rated torque (constant flux, constant torque); above it the motor is in field weakening at the rated power, so the torque falls as the speed rises
- The motor is taken at its rated current in those regions; torque at light load or a low-frequency voltage boost is not modelled
- Cooling of a self-ventilated motor at low speed, the drive current limit, the motor pull-out torque and the maximum mechanical speed are not checked

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| fb | Motor rated (base) frequency | Hz | 50 | > 0, no maximum |
| Vb | Motor rated voltage | V | 415 | > 0, no maximum |
| poles | Number of poles | (none) | 4 | >= 2, <= 48 |
| Nr | Rated shaft speed (nameplate) | rpm | 1470 | > 0, no maximum |
| Pr | Rated shaft power | kW | 11 | > 0, no maximum |
| mode | What to find | choice | 1 | one of 1, 2 |
| fx | Drive output frequency (used for the first choice) | Hz | 40 | > 0, no maximum |
| Nx | Target shaft speed (used for the second choice) | rpm | 900 | > 0, no maximum |

## Output units

- f: Drive output frequency (Hz)
- Ns: Synchronous speed at that frequency (rpm)
- N: Shaft speed (rpm)
- pct: Shaft speed as a percentage of rated speed
- dn: Slip speed (held at its rated value) (rpm)
- slip: Slip at this frequency (%)
- V: Drive output voltage (V/f control) (V)
- vhz: Volts per hertz
- flux: Motor flux as a percentage of rated
- T: Torque the motor can deliver (N·m)
- P: Shaft power at that torque and speed (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 27 of 27 passed (9 reference, 4 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 41 of 41 passed |
| ETAF boundary, invalid and extreme tests | 25 of 25 passed (3 boundary, 7 extreme, 14 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 41)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"fb":50,"Vb":415,"poles":4,"Nr":1441,"Pr":53.57,"mode":1,"fx":37.96,"Nx":900}` | `{"f":"37.96","Ns":"1138.8","N":"1079.8","pct":"74.93407356","dn":"59","slip":"5.180892167","V":"315.068","vhz":"8.3","flux":"100","T":"355.0005677","P":"40.14218321"}` | `{"f":"37.96","Ns":"1138.8","N":"1079.8","pct":"74.93407356","dn":"59","slip":"5.180892167","V":"315.068","vhz":"8.3","flux":"100","T":"355.0005677","P":"40.14218321"}` |
| `{"fb":60,"Vb":400,"poles":6,"Nr":1165,"Pr":313.13,"mode":2,"fx":40,"Nx":1744.1}` | `{"f":"88.955","Ns":"1779.1","N":"1744.1","pct":"149.7081545","dn":"35","slip":"1.96728683","V":"400","vhz":"4.496655612","flux":"67.44983419","T":"1714.449424","P":"313.13"}` | `{"f":"88.955","Ns":"1779.1","N":"1744.1","pct":"149.7081545","dn":"35","slip":"1.96728683","V":"400","vhz":"4.496655612","flux":"67.44983419","T":"1714.449424","P":"313.13"}` |
| `{"fb":50,"Vb":690,"poles":6,"Nr":985,"Pr":90,"mode":1,"fx":100,"Nx":900}` | `{"f":"100","Ns":"2000","N":"1985","pct":"201.5228426","dn":"15","slip":"0.75","V":"690","vhz":"6.9","flux":"50","T":"432.9655883","P":"90"}` | `{"f":"100","Ns":"2000","N":"1985","pct":"201.5228426","dn":"15","slip":"0.75","V":"690","vhz":"6.9","flux":"50","T":"432.9655883","P":"90"}` |

## Limitations: what is not checked

- The real slip at your load, which changes the speed a little; use a tachometer or the drive feedback where the speed must be exact.
- Low-frequency voltage boost, motor cooling at low speed, the drive current limit, the pull-out torque and the maximum mechanical speed of the motor.
- The motor and drive data sheet limits, and the standards for converter-fed motors.

## Open evidence gaps

- None recorded.
