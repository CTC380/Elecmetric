> **Historical record:** This document records the related-party review completed on 9 December 2026. The external independent-review prerequisite described in the original wording was superseded on 14 December 2026. External independent review is now optional and is not required for publication, classification or release.

# Related-party review record, 9 December 2026

**Status: author / related-party review. Not independent. No register entry changed. All 62 entries remain Not verified.**

The source workbook filename was changed on 10 December 2026 to `RELATED_PARTY_REVIEW_NOT_INDEPENDENT_Dr_Sumit_Sharma_2026-12-09.xlsx` to make its non-independent status explicit. The workbook content and review outcome were not changed.

Reviewer: Dr. Sumit Sharma (self-employed; PhD, academic degree only; no professional registration supplied; related to the owner). Source: `docs/RELATED_PARTY_REVIEW_NOT_INDEPENDENT_Dr_Sumit_Sharma_2026-12-09.xlsx`; machine-readable copy in `tools/related_party_review.json`. Outcome: 62 of 62 "Approved with conditions", re-review required on all 62.

Public wording stays "Independent technical review: none recorded" until a reviewer independent of Elecmetric, with a verifiable registration, signs a record under section 2 of the Brief for an Independent Reviewer.

## Findings and what was done (engine.js, regenerated pages)

| # | Finding | Action in this release | Still open |
|---|---|---|---|
| 1 | Power factor is lagging only | Input hint and assumptions in Voltage Drop, Cable Size for VD now say lagging; leading loads unsupported | Supporting leading pf is a feature, not done |
| 2 | Breaker Selection cable check | Assumption and a step line now say when no cable capacity was entered the cable was not checked; margin factor described as separate from the cable rule | Confirm tracker F-02 closure |
| 3 | No short-time limit on adiabatic method | Warning below 0.1 s added to Cable Short-Circuit Withstand, Busbar Sizing and Earthing Conductor Sizing; one new test | Confirm clause in IEC 60364-4-43 |
| 4 | Derating result text overstated the check | Result text and assumption now say 1.45 Iz is not tested | Compare temperature factors with the controlled table |
| 5 | Resistivity basis | Assumption now documents the 20 C + alpha basis and its values and warns that wiring-rule methods may use higher values | Verify against IEC 60364-5-52 Annex G |
| 6 | "Conservative" wording | Fault Types and Fault Loop state the direction (tripping vs breaking capacity) | none |
| 7 | 103/68 k reduction | Earthing note says to confirm the rule applies to protective conductors | Confirm against IEC 60364-5-54 |
| 8 | Defaults and hints | Busbar k hint, lamp-exponent hint and PV MPPT-window note were already in the source; no change | none |
| 9 | AGL sizes and step currents | No change | Confirm against the AC 150/5345-10 edition adopted |

Items still open need the controlled standards and belong with the independent reviewer.
