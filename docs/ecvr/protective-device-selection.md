# ECVR: Protective Device Selection Tool (Choose a Fuse, MCB, MCCB or ACB Rating and Check It Against the Cable and the Fault)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | protective-device-selection |
| Calculator version | 1.0.0 |
| Division | 16 Protection |
| Public page | /calculators/protective-device-selection/ |
| Risk category | C (Critical): Protective devices and settings decide whether a fault is cleared safely. [rule: division 16] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 415d9f90ef7cc468 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | In ≥ Ib     In ≤ Iz     k2 In ≤ 1.45 Iz  (so In ≤ Imax = min(Iz, 1.45 Iz / k2))     Icu ≥ Isc     Imin ≥ m In     I²t ≤ k² S² |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): In chosen ≥ Ib, ≤ Iz, with breaking capacity ≥ prospective fault current. |
| Reference | In ≥ Ib In ≤ Iz k2 In ≤ 1.45 Iz (so In ≤ Imax = min(Iz, 1.45 Iz / k2)) Icu ≥ Isc Imin ≥ m In I²t ≤ k² S² |
| Method basis | textbook |
| Standard and edition | IEC 60364-4-43; IEC 60947-2, IEC 60364-4-43:2023 Ed 4.0; IEC 60947-2:2024 Ed 6.0 (public scope screened; licensed clause review pending) |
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

- A single circuit with one protective device against overload and short circuit; the rating is chosen from common catalogue steps for the kind of device (miniature: 6 to 125 A; moulded-case: 16 to 1,600 A; air circuit-breaker: 630 to 6,300 A; gG fuse: 2 to 1,250 A), which differ between makers and must be confirmed against the range you will buy
- The overload rule is the usual two-part condition: the rating is at least the design current and not above the cable capacity, and the current that makes the device operate in the conventional time does not exceed 1.45 times the cable capacity; the operating factor k2 is your figure from the data sheet
- The breaking capacity step list (3 to 150 kA) is a set of common catalogue values; the rating of the device you plan to use and the prospective fault current are your figures and the check is rated capacity at or above the fault current
- The instantaneous trip check compares the smallest end-of-circuit fault current with the highest setting of the trip band (a margin you want on top is not added); it is not made for a fuse
- The cable withstand uses the adiabatic energy k² S² against the let-through I²t you read from the device curve, for one conductor and one fault, with the constant k that you enter

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| dev | Kind of protective device | choice | 2 | one of 1, 2, 3, 4 |
| Ib | Design current of the circuit, Ib | A | 85 | > 0, no maximum |
| Iz | Current-carrying capacity of the cable, Iz | A | 105 | > 0, no maximum |
| k2 | Conventional operating factor of the device, k2 | (none) | 1.3 | >= 1, <= 3 |
| Isc | Prospective short-circuit current at the device, Isc | kA | 12 | > 0, no maximum |
| Icu | Rated breaking capacity of the device you plan to use | kA | 25 | > 0, no maximum |
| Imin | Smallest fault current at the far end of the circuit | A | 1800 | >= 0, no maximum |
| m | Instantaneous trip, highest setting (multiples of the rating) | (none) | 10 | > 0, <= 100 |
| I2t | Let-through energy of the device at the fault, I²t (A²s) | (none) | 400000 | >= 0, no maximum |
| S | Cable conductor area, S (mm²) | (none) | 25 | >= 0, no maximum |
| ks | Adiabatic constant of the cable, k | (none) | 115 | >= 0, no maximum |

## Output units

- Imax: Highest rating the cable allows, smaller of Iz and 1.45 Iz / k2 (A)
- Insel: Smallest standard rating at or above Ib (A)
- Ilarg: Largest standard rating the cable allows (A)
- load: Load on the rating, Ib / In (%)
- I2: Conventional operating current, k2 In (A)
- r2: Conventional operating current / Iz (the limit is 1.45)
- Icun: Smallest standard breaking capacity at or above Isc (kA)
- rcu: Breaking capacity of your device / Isc
- Itrip: Instantaneous trip, highest setting m × In (A)
- rtr: Smallest fault current / highest trip setting
- Wc: Cable withstand, k² S² (A²s)
- rw: Cable withstand / let-through energy
- chk: Number of checks not met

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 40 of 40 passed (15 reference, 5 unit, 20 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 42 of 42 passed |
| ETAF boundary, invalid and extreme tests | 40 of 40 passed (9 boundary, 10 extreme, 20 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 42)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"dev":2,"Ib":49,"Iz":75.2,"k2":1.13,"Isc":1.22,"Icu":15,"Imin":0,"m":8,"I2t":611903,"S":150,"ks":143}` | `{"Imax":"75.2","Insel":"50","load":"98","I2":"56.5","r2":"0.7513297872","Ilarg":"63","Icun":"3","rcu":"12.29508197","Wc":"460102500","rw":"751.9206476","chk":"0"}` | `{"Imax":"75.2","Insel":"50","load":"98","I2":"56.5","r2":"0.7513297872","Ilarg":"63","Icun":"3","rcu":"12.29508197","Wc":"460102500","rw":"751.9206476","chk":"0"}` |
| `{"dev":1,"Ib":30.5,"Iz":39.7,"k2":1.6,"Isc":1.62,"Icu":15,"Imin":12530,"m":12,"I2t":70839,"S":35,"ks":115}` | `{"Imax":"35.978125","Insel":"32","load":"95.3125","I2":"51.2","r2":"1.289672544","Ilarg":"32","Icun":"3","rcu":"9.259259259","Itrip":"384","rtr":"32.63020833","Wc":"16200625","rw":"228.6964102","chk":"0"}` | `{"Imax":"35.978125","Insel":"32","load":"95.3125","I2":"51.2","r2":"1.289672544","Ilarg":"32","Icun":"3","rcu":"9.259259259","Itrip":"384","rtr":"32.63020833","Wc":"16200625","rw":"228.6964102","chk":"0"}` |
| `{"dev":2,"Ib":63,"Iz":63,"k2":1.3,"Isc":10,"Icu":25,"Imin":0,"m":10,"I2t":0,"S":0,"ks":0}` | `{"Imax":"63","Insel":"63","load":"100","I2":"81.9","r2":"1.3","Ilarg":"63","Icun":"10","rcu":"2.5","chk":"0"}` | `{"Imax":"63","Insel":"63","load":"100","I2":"81.9","r2":"1.3","Ilarg":"63","Icun":"10","rcu":"2.5","chk":"0"}` |

## Limitations: what is not checked

- Any rule of an installation code or product standard beyond the textbook two-part condition: the 1.45 and k2 figures, the rating lists, the breaking capacity steps, the instantaneous trip bands and the adiabatic constant are conventions or the user's data-sheet figures and are not drawn from a licensed edition of IEC 60364-4-43, IEC 60898-1, IEC 60947-2 or IEC 60269.
- Discrimination (selectivity) and back-up protection between devices in series, the voltage and pole rating, ambient temperature derating of the device, motor starting and transformer inrush, earth-fault loop impedance and the disconnection time on a time-current curve, arc-flash energy, and the energy let-through curve itself (the I²t is entered, not looked up).
- Circuits with several devices, adjustable thermal and long-time settings, electronic trip units and short-time delay, direct current, and fuse time-current curves: the check is one rating and one set of fault figures.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
