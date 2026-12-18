# ECVR: Boolean Logic Tool (Truth Table, Minterms, Prime Implicants and Minimal SOP / POS for 2 to 4 Variables)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | boolean-logic |
| Calculator version | 1.0.0 |
| Division | 23 Electronics |
| Public page | /calculators/boolean-logic/ |
| Risk category | A (Standard): Logic evaluation. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 95f9f499ccd04984 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Row r = A·2^(n−1) + … + last input (A is the most significant bit);  truth-table number = Σ F(r) · 2^r\nMinterms: rows with F = 1;  maxterms: rows with F = 0\nImplicant: a product of literals that is 1 only on rows where F = 1;  prime implicant: one that cannot drop a literal and stay an implicant\nMinimal SOP: fewest product terms, then fewest literals, chosen from the prime implicants;  minimal POS: the complement of the minimal SOP of F′ (De Morgan) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Truth-table row index is the binary input word; minterms/maxterms are rows with F=1/0; prime implicants and minimal SOP/POS come from Quine-McCluskey reduction. |
| Reference | Row r = A·2^(n−1) + … + last input (A is the most significant bit); truth-table number = Σ F(r) · 2^r\nMinterms: rows with F = 1; maxterms: rows with F = 0\nImplicant: a product of literals that is 1 only on rows where F = 1; prime implicant: one that cannot drop a literal and stay an implicant\nMinimal SOP: fewest product terms, then fewest literals, chosen from the prime implicants; minimal POS: the complement of the minimal SOP of F′ (De Morgan) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook Boolean algebra and two-level logic minimisation (truth table, minterms and maxterms, prime implicants by Quine-McCluskey, minimal sum of products and product of sums); no governing standard for the calculation (IEC 60617 and IEEE 91 give the graphic symbols for gates, not the algebra) |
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

- Complete truth table of 2, 3 or 4 inputs with every row defined; no don't-care rows are used, which can allow a simpler form in a real design
- Minimal means fewest terms, then fewest literals, in two-level AND-OR (SOP) or OR-AND (POS) form; the counts are exact, but when several forms tie only one is shown (a warning says so)
- A single input letter with a prime (A′) is the complement; a SOP of a constant 1 is written 1 and of a constant 0 is written 0, and the POS forms follow the same convention (a product of no sums is 1, a sum of no literals is 0)
- Ideal logic: gate delay, hazards (glitches), fan-in limits, multi-level and shared-gate minimisation are not considered

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Number of inputs (variables) | choice | 3 | one of 2, 3, 4 |
| fn | Function | choice | 0 | one of 0, 1, 2, 3, 4, 5, 6, 7 |
| tt | Truth-table number (Custom function only) | (none) | 232 | >= 0, no maximum; optional |
| xa | Input A | choice | 1 | one of 0, 1 |
| xb | Input B | choice | 0 | one of 0, 1 |
| xc | Input C (3 or 4 inputs) | choice | 1 | one of 0, 1 |
| xd | Input D (4 inputs) | choice | 0 | one of 0, 1 |

## Output units

- F: Output F at the chosen inputs (0 or 1)
- ones: Minterms (rows where F = 1)
- sopT: Minimal SOP: product terms
- sopL: Minimal SOP: literals
- posT: Minimal POS: sum terms
- posL: Minimal POS: literals
- pi: Prime implicants of F
- epi: Essential prime implicants of F
- zeros: Maxterms (rows where F = 0)
- dep: Inputs the function actually depends on
- kind: Kind: 0 depends on its inputs, 1 always 0, 2 always 1
- row: Row number of the chosen inputs (A is the most significant bit)
- ttn: Truth-table number of F (decimal)
- ttc: Truth-table number of the complement F′

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (14 reference, 0 unit, 1 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 48 of 48 passed |
| ETAF boundary, invalid and extreme tests | 5 of 5 passed (1 boundary, 1 extreme, 2 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 48)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":2,"fn":1,"tt":"","xa":1,"xb":1,"xc":0,"xd":1}` | `{"F":"1","row":"3","ttn":"8","ttc":"7","ones":"1","zeros":"3","pi":"1","epi":"1","sopT":"1","sopL":"2","posT":"2","posL":"2","dep":"2"}` | `{"F":"1","row":"3","ttn":"8","ttc":"7","ones":"1","zeros":"3","pi":"1","epi":"1","sopT":"1","sopL":"2","posT":"2","posL":"2","dep":"2"}` |
| `{"n":2,"fn":0,"tt":8,"xa":1,"xb":0,"xc":1,"xd":1}` | `{"row":"2","ttn":"8","ttc":"7","ones":"1","zeros":"3","pi":"1","epi":"1","sopT":"1","sopL":"2","posT":"2","posL":"2","dep":"2"}` | `{"row":"2","ttn":"8","ttc":"7","ones":"1","zeros":"3","pi":"1","epi":"1","sopT":"1","sopL":"2","posT":"2","posL":"2","dep":"2"}` |
| `{"n":4,"fn":0,"tt":18407,"xa":0,"xb":1,"xc":0,"xd":1}` | `{"F":"1","row":"5","ttn":"18407","ttc":"47128","ones":"10","zeros":"6","pi":"6","epi":"2","sopT":"3","sopL":"7","posT":"3","posL":"9","dep":"4"}` | `{"F":"1","row":"5","ttn":"18407","ttc":"47128","ones":"10","zeros":"6","pi":"6","epi":"2","sopT":"3","sopL":"7","posT":"3","posL":"9","dep":"4"}` |

## Limitations: what is not checked

- Don't-care rows: every row is defined, so a simpler form that a real design with unused input combinations would allow is not found.
- Anything beyond two-level AND-OR or OR-AND form: multi-level or shared-gate minimisation, gate fan-in limits, NAND-only or NOR-only mapping, and the gate count of a real circuit.
- Timing: gate delay, static and dynamic hazards (glitches), and sequential logic (latches, flip-flops and state machines).

## Open evidence gaps

- None recorded.
