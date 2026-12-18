# ECVR: Contact Resistance Calculator (Constriction and Film Resistance, Voltage Drop and Spot Heating)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | contact-resistance |
| Calculator version | 1.0.0 |
| Division | 29 Industrial Electrical |
| Public page | /calculators/contact-resistance/ |
| Risk category | B (Engineering): Industrial load and thermal design. [rule: division 29] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | cf7035c280d4a991 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | A = F / H     a = √(A / (n π))     Rc = (ρ1 + ρ2) / (4 n a)     Rf = σf / A     R = Rc + Rf\nU = I R     P = I² R     Tmax² = Tb² + U² / (4 L)     L = 2.45e-8 V²/K²\nU at a temperature T = 2 √(L (T² − Tb²))     I at that temperature = U / R\nMode 2: R = Um / I     single-spot radius = (ρ1 + ρ2) / (4 R) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Contact area A=F/H from hardness; constriction resistance (ρ1+ρ2)/(4na); Wiedemann-Franz relation links voltage to maximum contact temperature. |
| Reference | A = F / H a = √(A / (n π)) Rc = (ρ1 + ρ2) / (4 n a) Rf = σf / A R = Rc + Rf\nU = I R P = I² R Tmax² = Tb² + U² / (4 L) L = 2.45e-8 V²/K²\nU at a temperature T = 2 √(L (T² − Tb²)) I at that temperature = U / R\nMode 2: R = Um / I single-spot radius = (ρ1 + ρ2) / (4 R) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook contact theory (Holm constriction resistance for a circular spot from contact force and hardness, film resistance per unit area, Kohlrausch relation between contact voltage and spot temperature); no standard sets the calculation. Connector and switchgear contact-resistance and temperature-rise test standards (for example the IEC 60512 series) and their acceptance limits are not applied, so this is a scope screen to confirm, not a clause review. |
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

- One clean circular spot between two flat metal surfaces has the constriction resistance (ρ1 + ρ2) / (4a) (Holm); n equal spots far enough apart not to interact give 1 / n of that at the same total area, so the figure is a lower bound when spots cluster
- The true contact area is the force divided by the hardness of the softer member (plastic contact, no elastic recovery); it is not the area of the visible contact face
- A surface film adds a resistance per unit area in series with the constriction and is spread over the whole true area; it is your own figure
- The spot temperature follows the Kohlrausch relation Tmax² = Tb² + U² / (4 L) with the Lorenz number L = 2.45e-8 V²/K² (Wiedemann-Franz law), both members of one metal or of metals with the same behaviour, steady heating
- Resistivity and hardness are taken as constants at the values entered; they change with temperature and with the cold working of the metal

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | What to calculate | choice | 1 | one of 1, 2 |
| rho1 | Resistivity of contact member 1 | Ω·m | 1.68e-8 | > 0, no maximum |
| rho2 | Resistivity of contact member 2 | Ω·m | 1.68e-8 | > 0, no maximum |
| F | Contact force (N) (mode 1) | (none) | 100 | > 0, no maximum |
| H | Hardness of the softer member (MPa) (mode 1) | (none) | 1000 | > 0, no maximum |
| n | Number of contact spots (mode 1) | (none) | 1 | >= 1, <= 100000 |
| sf | Film resistance per unit area (mΩ·mm²) (mode 1) | (none) | 0 | >= 0, no maximum |
| I | Current through the contact | A | 100 | > 0, no maximum |
| Um | Measured voltage drop across the contact (mode 2) | mV | 5 | > 0, no maximum |
| Tb | Temperature of the bulk metal beside the contact (°C) | (none) | 30 | >= -50, <= 500 |
| Ts | Softening temperature of the contact metal (°C) | (none) | 190 | >= 0, no maximum |
| Tm | Melting temperature of the contact metal (°C) | (none) | 1085 | >= 0, no maximum |
| Rl | Resistance limit to check against (µΩ, 0 to skip) | (none) | 0 | >= 0, no maximum |

## Output units

- A: True contact area A = F / H (mm²) (mm²)
- a: Radius of each contact spot (µm)
- Rc: Constriction resistance (µΩ)
- Rf: Film resistance (µΩ)
- R: Total contact resistance (µΩ)
- aeq: Radius of the single clean spot that gives this resistance (µm)
- U: Voltage drop across the contact (mV)
- P: Power lost in the contact (W)
- Tsp: Temperature of the hottest spot (°C)
- dT: Spot temperature above the bulk metal (K)
- Us: Contact voltage that brings the spot to the softening temperature (mV)
- Um: Contact voltage that brings the spot to the melting temperature (mV)
- Is: Current at which the spot reaches the softening temperature (A)
- Im: Current at which the spot reaches the melting temperature (A)
- ratio: Total resistance divided by the limit

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 42 of 42 passed (14 reference, 4 unit, 24 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 38 of 38 passed |
| ETAF boundary, invalid and extreme tests | 46 of 46 passed (10 boundary, 12 extreme, 23 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 38)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":1,"rho1":6.99e-8,"rho2":6.99e-8,"F":50,"H":1500,"n":1,"sf":0.01,"I":400,"Um":250,"Tb":20,"Ts":100,"Tm":660,"Rl":0}` | `{"A":"0.03333333333","a":"103.0064539","Rc":"339.2991282","Rf":"300","R":"639.2991282","aeq":"54.66924395","U":"255.7196513","P":"102.2878605","Tsp":"594.725417","dT":"574.725417","Us":"72.27580508","Um":"277.3328974","Is":"113.0547531","Im":"433.8077204"}` | `{"A":"0.03333333333","a":"103.0064539","Rc":"339.2991282","Rf":"300","R":"639.2991282","aeq":"54.66924395","U":"255.7196513","P":"102.2878605","Tsp":"594.725417","dT":"574.725417","Us":"72.27580508","Um":"277.3328974","Is":"113.0547531","Im":"433.8077204"}` |
| `{"mode":2,"rho1":2.65e-8,"rho2":2.65e-8,"F":100,"H":250,"n":1,"sf":0.01,"I":1,"Um":50,"Tb":75,"Ts":190,"Tm":1085,"Rl":50}` | `{"R":"50000","aeq":"0.265","U":"50","P":"0.05","Tsp":"109.888675","dT":"34.88867505","Us":"95.62087115","Um":"410.9617671","Is":"1.912417423","Im":"8.219235342","ratio":"1000"}` | `{"R":"50000","aeq":"0.265","U":"50","P":"0.05","Tsp":"109.888675","dT":"34.88867505","Us":"95.62087115","Um":"410.9617671","Is":"1.912417423","Im":"8.219235342","ratio":"1000"}` |
| `{"mode":1,"rho1":1.68e-8,"rho2":1.68e-8,"F":20,"H":1000,"n":1,"sf":0,"I":5000,"Um":5,"Tb":30,"Ts":190,"Tm":1085,"Rl":0}` | `{"A":"0.02","a":"79.78845608","Rc":"105.2783875","Rf":"0","R":"105.2783875","aeq":"79.78845608","U":"526.3919377","P":"2631.959688","Tsp":"1435.455663","dT":"1405.455663","Us":"109.6156193","Um":"414.4415604","Is":"1041.197741","Im":"3936.625267"}` | `{"A":"0.02","a":"79.78845608","Rc":"105.2783875","Rf":"0","R":"105.2783875","aeq":"79.78845608","U":"526.3919377","P":"2631.959688","Tsp":"1435.455663","dT":"1405.455663","Us":"109.6156193","Um":"414.4415604","Is":"1041.197741","Im":"3936.625267"}` |

## Limitations: what is not checked

- The pattern of real contact spots (their number, spacing, interaction and cluster effect), which are assumed equal and far apart so the figure is a lower bound for clean metal; surface roughness, waviness, plating thickness and layered contacts.
- Elastic contact, creep, stress relaxation, fretting, wear and the change of force with time and temperature, and the change of resistivity and hardness with temperature and cold work.
- The heating and temperature rise of the whole joint, connector or busbar, thermal runaway, AC effects such as skin and proximity effect, and any acceptance limit or test method from a standard: the limit is the figure you enter.

## Open evidence gaps

- None recorded.
