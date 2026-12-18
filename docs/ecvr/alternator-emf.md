# ECVR: Alternator EMF and Voltage Regulation Calculator (Synchronous Generator)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | alternator-emf |
| Calculator version | 1.0.0 |
| Division | 14 Generators |
| Public page | /calculators/alternator-emf/ |
| Risk category | B (Engineering): Generator and alternator sizing. [rule: division 14] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 296bc71e5b616498 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Frequency f = P n / 120     Slot angle γ = 180° / (3 q)     Chording angle α = (3q − span) γ\nPitch factor Kp = cos (α / 2)     Distribution factor Kd = sin (q γ / 2) / (q sin (γ / 2))     Winding factor Kw = Kp Kd\nEMF per phase E = 4.44 Kp Kd f Φ T (exactly √2 π Kw f Φ T)     Star: EL = √3 E     Delta: EL = E\nRegulation: E0 = \|V + Ia (cos φ ∓ j sin φ)(Ra + j Xs)\|     Regulation = (E0 − V) / V × 100     (− lagging, + leading)     Star: V = VL / √3, Ia = IL     Delta: V = VL, Ia = IL / √3 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): EMF per phase is E=4.44 Kw f Φ Tph with winding factor Kw=Kp·Kd; pitch factor cos(α/2) and distribution factor sin(qγ/2)/(q sin(γ/2)) come from summing phasor EMFs of coil sides. Regulation compares no-load EMF with terminal voltage. |
| Reference | Frequency f = P n / 120 Slot angle γ = 180° / (3 q) Chording angle α = (3q − span) γ\nPitch factor Kp = cos (α / 2) Distribution factor Kd = sin (q γ / 2) / (q sin (γ / 2)) Winding factor Kw = Kp Kd\nEMF per phase E = 4.44 Kp Kd f Φ T (exactly √2 π Kw f Φ T) Star: EL = √3 E Delta: EL = E\nRegulation: E0 = \|V + Ia (cos φ ∓ j sin φ)(Ra + j Xs)\| Regulation = (E0 − V) / V × 100 (− lagging, + leading) Star: V = VL / √3, Ia = IL Delta: V = VL, Ia = IL / √3 |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook synchronous-machine theory (EMF equation with pitch and distribution factors; regulation by the synchronous impedance method); no governing standard for the calculation. IEC 60034-4 covers how the machine quantities are tested and is not applied here |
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

- A three-phase alternator with a sinusoidal flux in space, so the EMF is a sine wave; the 4.44 in the textbooks is the rounded value of √2 π = 4.4429 (4 times the form factor 1.11) and the exact value is used here, so a hand answer with 4.44 comes out about 0.06% lower
- The number of slots per pole per phase is a whole number, so every phase group has the same coils; a fractional-slot winding is not covered. With a short-pitched coil, the coil span is counted in slots and the short pitch is a whole number of slots
- The distribution and pitch factors apply to the fundamental only: harmonics are not calculated, and a skewed slot or a salient pole shape changes the factors slightly and is not included
- Regulation by the synchronous impedance (EMF) method: a constant Xs and Ra per phase, no saturation, and the same field current at no load as is needed on load, so the result for a machine with saturation is usually higher than the true regulation (the method is pessimistic); the MMF and the Potier methods are not included
- The regulation is the rise of the terminal voltage when the load is thrown off at the same field current and speed; it is negative for a leading load with a large enough capacitive component, which means the voltage falls when the load is removed
- The no-load EMF in the second choice comes from the load values and is not linked to the winding EMF of the first choice, which has its own inputs

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | What to find | choice | 1 | one of 1, 2 |
| poles | Number of poles (first choice) | (none) | 4 | >= 2, <= 200 |
| N | Rotor speed (first choice) | rpm | 1500 | > 0, no maximum |
| phi | Flux per pole Φ in mWb (first choice) | (none) | 50 | > 0, <= 1000000 |
| q | Slots per pole per phase (first choice) | (none) | 3 | >= 1, <= 24 |
| span | Coil span in slots (first choice) | (none) | 8 | >= 1, no maximum |
| T | Series turns per phase T (first choice) | (none) | 48 | >= 1, <= 1000000 |
| conn | Winding connection | choice | 1 | one of 1, 2 |
| VL | Rated terminal line voltage (second choice) | V | 6600 | > 0, no maximum |
| IL | Load line current (second choice) | A | 100 | > 0, no maximum |
| pf | Load power factor (second choice) | (none) | 0.8 | > 0, <= 1 |
| lead | Load power factor type | choice | 0 | one of 0, 1 |
| Ra | Armature resistance Ra per phase (second choice) | Ω | 1 | >= 0, no maximum |
| Xs | Synchronous reactance Xs per phase (second choice) | Ω | 20 | > 0, no maximum |

## Output units

- f: Frequency f = poles × speed / 120 (Hz)
- Ns: Total slots on the stator
- gam: Slot angle γ (electrical degrees)
- al: Short-pitch (chording) angle α (electrical degrees)
- Kp: Pitch factor Kp = cos (α / 2)
- Kd: Distribution factor Kd = sin (q γ / 2) / (q sin (γ / 2))
- Kw: Winding factor Kp × Kd
- Ei: EMF per phase with Kp = Kd = 1: 4.44 f Φ T (V)
- Eph: Generated EMF per phase E = 4.44 Kp Kd f Φ T (V)
- El: Generated EMF, line to line (V)
- Vph: Terminal voltage per phase (V)
- Iph: Armature current per phase (A)
- dR: Resistance drop Ia Ra per phase (V)
- dX: Reactance drop Ia Xs per phase (V)
- E0: No-load EMF per phase E0 (V)
- E0l: No-load EMF, line to line (V)
- reg: Voltage regulation (E0 − V) / V (%)
- dl: Angle of E0 ahead of the terminal voltage (degrees)
- S: Output apparent power (kVA)
- P: Output real power (kW)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 43 of 43 passed (17 reference, 4 unit, 22 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 46 of 46 passed |
| ETAF boundary, invalid and extreme tests | 49 of 49 passed (15 boundary, 11 extreme, 22 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 46)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":1,"poles":4,"N":500,"phi":87.5,"q":2,"span":2,"T":24,"conn":1,"VL":6600,"IL":100,"pf":0.8,"lead":0,"Ra":1,"Xs":20}` | `{"f":"16.66666667","Ns":"24","gam":"30","al":"120","Kp":"0.5","Kd":"0.9659258263","Kw":"0.4829629131","Ei":"155.5009028","Eph":"75.10116903","El":"130.0790405"}` | `{"f":"16.66666667","Ns":"24","gam":"30","al":"120","Kp":"0.5","Kd":"0.9659258263","Kw":"0.4829629131","Ei":"155.5009028","Eph":"75.10116903","El":"130.0790405"}` |
| `{"mode":2,"poles":4,"N":1500,"phi":50,"q":3,"span":8,"T":48,"conn":1,"VL":11000,"IL":2107.8,"pf":0.68,"lead":0,"Ra":0.472,"Xs":15.963}` | `{"Vph":"6350.852961","Iph":"2107.8","dR":"994.8816","dX":"33646.8114","E0":"38670.12086","E0l":"66978.61407","reg":"508.8964915","dl":"34.94594006","S":"40158.98361","P":"27308.10886"}` | `{"Vph":"6350.852961","Iph":"2107.8","dR":"994.8816","dX":"33646.8114","E0":"38670.12086","E0l":"66978.61407","reg":"508.8964915","dl":"34.94594006","S":"40158.98361","P":"27308.10886"}` |
| `{"mode":2,"poles":4,"N":1500,"phi":50,"q":3,"span":8,"T":48,"conn":1,"VL":415,"IL":40,"pf":0.9,"lead":0,"Ra":0,"Xs":2.5}` | `{"Vph":"239.6003617","Iph":"40","dX":"100","E0":"297.1467796","E0l":"514.6733195","reg":"24.01766735","dl":"17.63070211","S":"28.75204341","P":"25.87683907"}` | `{"Vph":"239.6003617","Iph":"40","dX":"100","E0":"297.1467796","E0l":"514.6733195","reg":"24.01766735","dl":"17.63070211","S":"28.75204341","P":"25.87683907"}` |

## Limitations: what is not checked

- The flux per pole, turns, slot layout, Ra and Xs themselves: they decide the result and come from your design or from the open- and short-circuit tests.
- Fractional-slot windings, harmonics, skew, saturation and salient-pole (two-reaction) effects; the synchronous impedance method is pessimistic for a saturated machine.
- Test methods and tolerances in IEC 60034-4 and the grid-code requirements for voltage and frequency, which are not applied here.

## Open evidence gaps

- None recorded.
