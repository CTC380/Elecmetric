# Technical review process (v2.0)

This document describes the current evidence workflow used with the Technical Assurance Centre. External independent review is optional and is not a required step for any calculator or release.

## Core review stages

1. **Formula and method documentation:** record the calculation formula, assumptions, units, input limits, outputs and technical references.
2. **Automated and reference testing:** run built-in tests, independent reference vectors, boundary tests and regression checks.
3. **Second-person formula check, where required:** a suitably qualified person other than the author checks the derivation and records the result. Category C requires this check.
4. **Technical peer review, where required:** a qualified person other than the author reviews the implementation and records affiliation and relationship to Elecmetric. Categories B and C require this evidence.
5. **Standards/source verification:** identify applicable standards and editions. Where a compliance or Verified claim is made, use the applicable controlled edition and record the exact clauses, tables or a justified Not Applicable determination.
6. **Optional external independent review:** an independent external specialist may be engaged where additional assurance is useful. This is voluntary and never blocks classification or release.

## Recording rules

- Reviewers must not review their own authored calculations.
- Reviewer name, qualification, affiliation, relationship, date, fingerprint and supporting worksheet or report must be recorded for the corresponding status.
- A team-level designation is not an individual technical review.
- A material change to a formula, input range, assumption or default may make an earlier review stale.
- External independent review must only be claimed when a valid signed record, verified credential, independence declaration and supporting report are on file.

## Scope and limitations

A test pass does not establish that a formula is correct. A standard being listed does not establish compliance. A review does not establish suitability for every project, equipment configuration or site condition. Users remain responsible for applying project specifications, manufacturer data and competent engineering judgement.

The machine-readable rules and public calculator records are maintained in `tools/etaf/` and `docs/ecvr/`. Use `node tools/etaf_build.js --check` to validate the committed records and release gate.
