# ECVR: Inductance Calculator (Self and Mutual Inductance, Coupling Coefficient, Series and Parallel Coupled Coils)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | coupled-inductance |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/coupled-inductance/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | fe76f9aa74959a0e (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | M = k √(L1 L2)     k = M / √(L1 L2) ≤ 1     La = L1 + L2 + 2M     Lo = L1 + L2 − 2M     M = (La − Lo) / 4     Lp(aiding) = (L1 L2 − M²) / (L1 + L2 − 2M)     Lp(opposing) = (L1 L2 − M²) / (L1 + L2 + 2M)     L = N² / ℜ     ℜ = lc / (μ₀ μr Ac)     W = ½ L1 i1² + ½ L2 i2² + M i1 i2     e2 = M di1/dt |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): M=k√(L1L2); aiding series adds 2M, opposing subtracts; parallel combinations follow from the coupled-coil equations. |
| Reference | M = k √(L1 L2) k = M / √(L1 L2) ≤ 1 La = L1 + L2 + 2M Lo = L1 + L2 − 2M M = (La − Lo) / 4 Lp(aiding) = (L1 L2 − M²) / (L1 + L2 − 2M) Lp(opposing) = (L1 L2 − M²) / (L1 + L2 + 2M) L = N² / ℜ ℜ = lc / (μ₀ μr Ac) W = ½ L1 i1² + ½ L2 i2² + M i1 i2 e2 = M di1/dt |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook coupled-inductor relations (self and mutual inductance, the coupling coefficient k = M / sqrt(L1 L2), series and parallel connection of coupled coils, leakage inductance, the T-equivalent circuit, stored energy of two coils, and L = N^2 / reluctance for coils on a core) on linear coils whose inductances are the user's data or follow from a constant core permeability; no standard sets the calculation. IEC 60076 (power transformers) and IEC 61558 (transformers and power supply units) govern transformers as products, and IEC 62024 (high-frequency inductive components) the inductor ratings, not this arithmetic, so this is a scope screen to confirm, not a clause review |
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

- Two linear coils with constant inductances, so M is the same both ways (M12 = M21) and the results hold at one frequency and current level
- M is entered and shown as a positive size. Aiding means the two fluxes add (both currents entering the dotted ends, or the coils connected so the current passes through both in the same sense); opposing means one coil is reversed
- k = 1 is perfect coupling, with no leakage flux, and M cannot exceed √(L1 L2): a larger value is rejected. For two coils on one core, L1 L2 = (N1 N2 / ℜ)², so the largest possible M is N1 N2 / ℜ
- With Turns on a common core the core is closed and of one constant relative permeability, μ₀ is taken as 4π × 10⁻⁷ H/m, and the coupling is the k you enter (k = 1 would be no leakage at all); a warning is given above 1.6 T, where iron saturates and the constant μr no longer holds
- The series-reading method gives M = (La − Lo) / 4 and needs no knowledge of the turns. If L1 and L2 are also known, (La + Lo) / 2 should equal L1 + L2; a warning is given when they differ by more than 5%
- Parallel aiding with k = 1 and L1 = L2 is 0 / 0 in the formula; its limit, L1 (1 + k) / 2, is used
- Stored energy and flux linkage use the instantaneous currents entered, with i2 signed. The induced voltages are for the rate of change entered, with coil 2 open; resistance, winding capacitance and core loss are not modelled

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| src | Self-inductances L1 and L2 come from | choice | 0 | one of 0, 1 |
| L1 | Coil 1 self-inductance L1 (used with Entered values) | mH | 100 | > 0, no maximum |
| L2 | Coil 2 self-inductance L2 (used with Entered values) | mH | 25 | > 0, no maximum |
| N1 | Coil 1 turns N1 (used with Turns on a common core) | (none) | 500 | > 0, <= 1000000 |
| N2 | Coil 2 turns N2 (used with Turns on a common core) | (none) | 250 | > 0, <= 1000000 |
| Ac | Core cross-section area Ac (used with Turns on a common core) | cm² | 4 | > 0, no maximum |
| lc | Core mean path length lc (used with Turns on a common core) | cm | 30 | > 0, no maximum |
| mur | Core relative permeability μr (used with Turns on a common core) | (none) | 2000 | >= 1, <= 10000000 |
| cpl | Coupling is given as | choice | 0 | one of 0, 1, 2 |
| k | Coupling coefficient k (0 to 1) | (none) | 0.9 | >= 0, <= 1 |
| M | Mutual inductance M (used with Mutual inductance) | mH | 45 | >= 0, no maximum |
| La | Series-aiding inductance La (used with Series readings) | mH | 215 | > 0, no maximum |
| Lo | Series-opposing inductance Lo (used with Series readings) | mH | 35 | >= 0, no maximum |
| f | Frequency f (for the reactances) | Hz | 50 | > 0, no maximum |
| i1 | Coil 1 current i1 (for the stored energy and flux linkage) | A | 2 | no minimum, no maximum |
| i2 | Coil 2 current i2 (for the stored energy and flux linkage) | A | 1 | no minimum, no maximum |
| di1dt | Rate of change of coil 1 current di1/dt (A/s) | (none) | 100 | no minimum, no maximum |

## Output units

- L1: Self-inductance of coil 1, L1 (mH)
- L2: Self-inductance of coil 2, L2 (mH)
- M: Mutual inductance M (mH)
- k: Coupling coefficient k = M / √(L1 L2)
- a: Turns-ratio equivalent √(L1 / L2)
- Lsa: Series aiding L1 + L2 + 2M (mH)
- Lso: Series opposing L1 + L2 − 2M (mH)
- Lpa: Parallel aiding (L1 L2 − M²) / (L1 + L2 − 2M) (mH)
- Lpo: Parallel opposing (L1 L2 − M²) / (L1 + L2 + 2M) (mH)
- Lsc1: Leakage seen at coil 1 with coil 2 shorted, L1 (1 − k²) (mH)
- Lsc2: Leakage seen at coil 2 with coil 1 shorted, L2 (1 − k²) (mH)
- Ta: T-equivalent arm L1 − M (the shunt arm is M) (mH)
- Tb: T-equivalent arm L2 − M (mH)
- lam1: Flux linkage of coil 1, L1 i1 + M i2 (Wb-turns)
- lam2: Flux linkage of coil 2, L2 i2 + M i1 (Wb-turns)
- W: Stored energy ½ L1 i1² + ½ L2 i2² + M i1 i2 (J)
- Wm: Of which the mutual term M i1 i2 (J)
- XL1: Reactance of coil 1, ω L1 (Ω)
- XL2: Reactance of coil 2, ω L2 (Ω)
- XM: Mutual reactance, ω M (Ω)
- e1: Voltage induced in coil 1 by its own current, L1 di1/dt (V)
- e2: Voltage induced in coil 2 (open circuit), M di1/dt (V)
- Rel: Core reluctance ℜ = lc / (μ₀ μr Ac) (A/Wb), turns on a core only
- Bc: Core flux density (N1 i1 + N2 i2) μ₀ μr / lc (T), turns on a core only

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 54 of 54 passed (17 reference, 10 unit, 27 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 55 of 55 passed (12 boundary, 15 extreme, 27 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"src":0,"L1":0.8362,"L2":90.5083,"N1":481,"N2":800,"Ac":7.006,"lc":59.23,"mur":350.5,"cpl":1,"k":0.5501,"M":4.785451,"La":215,"Lo":35,"f":60,"i1":-1.696,"i2":2.2388,"di1dt":-270.781}` | `{"L1":"0.8362","L2":"90.5083","M":"4.785451","k":"0.5500771289","a":"0.09611936162","Lsa":"100.915402","Lso":"81.773598","Lpa":"0.6454711603","Lpo":"0.5230370998","Lsc1":"0.5831785503","Lsc2":"63.12185983","Ta":"-3.949251","Tb":"85.722849","lam1":"0.009295472499","lam2":"0.1945138571","W":"0.209856251","Wm":"-0.01817038042","XL1":"0.3152399732","XL2":"34.12082524","XM":"1.804072525","e1":"-0.2264270722","e2":"-1.295809207"}` | `{"L1":"0.8362","L2":"90.5083","M":"4.785451","k":"0.5500771289","a":"0.09611936162","Lsa":"100.915402","Lso":"81.773598","Lpa":"0.6454711603","Lpo":"0.5230370998","Lsc1":"0.5831785503","Lsc2":"63.12185983","Ta":"-3.949251","Tb":"85.722849","lam1":"0.009295472499","lam2":"0.1945138571","W":"0.209856251","Wm":"-0.01817038042","XL1":"0.3152399732","XL2":"34.12082524","XM":"1.804072525","e1":"-0.2264270722","e2":"-1.295809207"}` |
| `{"src":0,"L1":270.1205,"L2":2.9742,"N1":425,"N2":1349,"Ac":3.465,"lc":77.81,"mur":100,"cpl":2,"k":0.0413,"M":45,"La":278.307323,"Lo":265.107086,"f":50,"i1":2.1522,"i2":2.5081,"di1dt":-203.759}` | `{"L1":"270.1205","L2":"2.9742","M":"3.30005925","k":"0.1164281188","a":"9.530017274","Lsa":"279.6948185","Lso":"266.4945815","Lpa":"2.973801552","Lpo":"2.833452562","Lsc1":"266.4588797","Lsc2":"2.933883212","Ta":"266.8204407","Tb":"-0.32585925","lam1":"0.5896302187","lam2":"0.01456197854","W":"0.6527625275","Wm":"0.01781349813","XL1":"84.86085784","XL2":"0.934372487","XM":"1.03674419","e1":"-55.03948296","e2":"-0.6724167727"}` | `{"L1":"270.1205","L2":"2.9742","M":"3.30005925","k":"0.1164281188","a":"9.530017274","Lsa":"279.6948185","Lso":"266.4945815","Lpa":"2.973801552","Lpo":"2.833452562","Lsc1":"266.4588797","Lsc2":"2.933883212","Ta":"266.8204407","Tb":"-0.32585925","lam1":"0.5896302187","lam2":"0.01456197854","W":"0.6527625275","Wm":"0.01781349813","XL1":"84.86085784","XL2":"0.934372487","XM":"1.03674419","e1":"-55.03948296","e2":"-0.6724167727"}` |
| `{"src":1,"L1":100,"L2":25,"N1":200,"N2":100,"Ac":3,"lc":15,"mur":1,"cpl":1,"k":0.9,"M":0.03,"La":215,"Lo":35,"f":1000,"i1":1,"i2":0.5,"di1dt":2000}` | `{"L1":"0.1005309649","L2":"0.02513274123","M":"0.03","k":"0.5968310366","a":"2","Lsa":"0.1856637061","Lso":"0.06566370614","Lpa":"0.02477196038","Lpo":"0.00876110232","Lsc1":"0.06472110272","Lsc2":"0.01618027568","Ta":"0.07053096491","Tb":"-0.004867258771","lam1":"0.0001155309649","lam2":"0.00004256637061","W":"0.00006840707511","Wm":"0.000015","XL1":"0.6316546817","XL2":"0.1579136704","XM":"0.1884955592","e1":"0.2010619298","e2":"0.06","Bc":"0.002094395102","Rel":"397887357.7"}` | `{"L1":"0.1005309649","L2":"0.02513274123","M":"0.03","k":"0.5968310366","a":"2","Lsa":"0.1856637061","Lso":"0.06566370614","Lpa":"0.02477196038","Lpo":"0.00876110232","Lsc1":"0.06472110272","Lsc2":"0.01618027568","Ta":"0.07053096491","Tb":"-0.004867258771","lam1":"0.0001155309649","lam2":"0.00004256637061","W":"0.00006840707511","Wm":"0.000015","XL1":"0.6316546817","XL2":"0.1579136704","XM":"0.1884955592","e1":"0.2010619298","e2":"0.06","Bc":"0.002094395102","Rel":"397887357.7"}` |

## Limitations: what is not checked

- Winding resistance, turn-to-turn and inter-winding capacitance, self-resonance, skin and proximity effect and core loss: the coils are ideal inductances and the results are not valid near or above the self-resonant frequency of a real coil.
- The prediction of k or M from the geometry of air-core coils (coil spacing, diameters, alignment), the Nagaoka correction for a finite solenoid, an air gap, a core of several limbs and the saturation curve of the iron: with turns on a core the coupling is the k you enter, and a constant relative permeability is assumed.
- Non-linear or frequency-dependent inductance, the sign of M for a particular winding direction and dot marking (M is taken as a positive size, and aiding and opposing are named for the connections), and the measurement uncertainty of an LCR meter: a result found from the series readings carries the errors of those readings.

## Open evidence gaps

- None recorded.
