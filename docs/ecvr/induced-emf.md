# ECVR: Induced EMF Calculator (Faraday's Law: Moving Conductor, Changing Flux, Rotating Coil)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | induced-emf |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/induced-emf/ |
| Risk category | B (Engineering): Circuit analysis feeding design work. [rule: division 04] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | f8a748196d023d43 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Moving conductor: e = B l v sin θ     I = e / R     F = B I l     P = e I = I² R; Changing flux: e = −N ΔΦ / Δt, ΔΦ = (B2 − B1) A     (the size of the average EMF is shown; the minus sign is Lenz's law); Rotating coil: ω = 2π n / 60     Em = N B A ω     e = Em sin α     Erms = Em / √2     f = n / 60 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Moving conductor e=Blv sinθ; changing flux e=−N dΦ/dt; rotating coil e=NBAω sinωt; I=e/R. |
| Reference | Moving conductor: e = B l v sin θ I = e / R F = B I l P = e I = I² R Changing flux: e = −N ΔΦ / Δt, ΔΦ = (B2 − B1) A (the size of the average EMF is shown; the minus sign is Lenz's law) Rotating coil: ω = 2π n / 60 Em = N B A ω e = Em sin α Erms = Em / √2 f = n / 60 |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook electromagnetic induction (Faraday's law, Lenz's law, motional EMF, flux linkage of a rotating coil); no governing standard for the calculation. Machine and winding standards set ratings and tests, not this identity |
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

- Faraday's law: the EMF is the rate at which flux linkage changes. The minus sign is Lenz's law: the induced EMF drives a current whose own field opposes the change that caused it, so the sign shown in the steps is the direction of opposition and the size is what the figures give
- Moving conductor: a straight conductor of active length l, a uniform field, the field, the length and the velocity at the angle θ stated, and a closed circuit of total resistance R with no inductance; the EMF is the open-circuit value and the circuit voltage at the conductor terminals is lower by I times its own resistance
- Changing flux: the field is uniform over the coil, at right angles to its plane, and the same flux links every turn; the result is the average EMF over the interval, and the EMF at any instant can be larger or smaller if the flux does not change at a constant rate
- Rotating coil: one coil in a uniform two-pole field turning at constant speed, so the EMF is a pure sine wave at the rotation frequency; the number of poles is not an input, so for a machine with more poles the frequency is poles / 2 times higher and the EMF per turn is set by the flux per pole
- No saturation, no leakage flux, no skin effect and no self-induction in the circuit; the flux density is a value you supply, not found from a magnetic circuit
- The coil angle is measured from the neutral plane, where the coil plane is at right angles to the field and the EMF is zero

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | Case to solve | choice | 1 | one of 1, 2, 3 |
| Bm | Flux density B (conductor and rotating coil) | (none) | 0.5 | > 0, <= 100 |
| l | Active conductor length l (first case) | m | 0.4 | > 0, no maximum |
| v | Conductor speed v (first case) | m/s | 10 | > 0, <= 1000000 |
| th | Angle θ between velocity and field (first case) | (none) | 90 | no minimum, no maximum |
| R | Circuit resistance R (first case) | Ω | 2 | > 0, no maximum |
| N | Coil turns N (second and third case) | (none) | 100 | >= 1, <= 1000000 |
| B1 | Initial flux density B1 (second case) | (none) | 0 | no minimum, no maximum |
| B2 | Final flux density B2 (second case) | (none) | 0.8 | no minimum, no maximum |
| A | Coil area A (second and third case) | cm² | 50 | > 0, no maximum |
| dt | Time interval Δt (second case) | ms | 20 | > 0, no maximum |
| rpm | Rotation speed (third case) | rpm | 1500 | > 0, no maximum |
| al | Coil angle from the neutral plane (third case) | (none) | 90 | no minimum, no maximum |

## Output units

- e: Induced EMF (V): moving conductor, average of the interval, or instantaneous at the coil angle (V)
- I: Circuit current (first case) (A)
- F: Force on the conductor, B I l (N)
- Pm: Power taken from the mover, e × I (W)
- dphi: Flux change ΔΦ (Wb)
- rate: Rate of change of flux ΔΦ / Δt (Wb/s)
- w: Angular speed ω (rad/s)
- f: Frequency of the EMF (Hz)
- Em: Peak EMF Em = N B A ω (V)
- Erms: RMS EMF = Em / √2 (V)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 36 of 36 passed (11 reference, 5 unit, 20 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 45 of 45 passed |
| ETAF boundary, invalid and extreme tests | 40 of 40 passed (7 boundary, 12 extreme, 20 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 45)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":1,"Bm":0.361,"l":1.875,"v":21.38,"th":45,"R":13.48,"N":100,"B1":0,"B2":0.8,"A":50,"dt":20,"rpm":1500,"al":90}` | `{"e":"10.23295766","I":"0.7591214878","F":"0.5138303571","Pm":"7.76805804"}` | `{"e":"10.23295766","I":"0.7591214878","F":"0.5138303571","Pm":"7.76805804"}` |
| `{"mode":2,"Bm":0.5,"l":0.4,"v":10,"th":90,"R":2,"N":50,"B1":0.79,"B2":-0.895,"A":193.7,"dt":27.41,"rpm":1500,"al":90}` | `{"e":"59.53748632","dphi":"-0.03263845","rate":"-1.190749726"}` | `{"e":"59.53748632","dphi":"-0.03263845","rate":"-1.190749726"}` |
| `{"mode":3,"Bm":1.2,"l":0.4,"v":10,"th":90,"R":2,"N":500,"B1":0,"B2":0.8,"A":200,"dt":20,"rpm":3000,"al":45}` | `{"w":"314.1592654","f":"50","Em":"3769.911184","Erms":"2665.729763","e":"2665.729763"}` | `{"w":"314.1592654","f":"50","Em":"3769.911184","Erms":"2665.729763","e":"2665.729763"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
