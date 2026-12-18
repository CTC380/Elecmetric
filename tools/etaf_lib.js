'use strict';
/* Elecmetric Technical Assurance Framework (ETAF): pure functions. No file writes here.
   Layer 1 formula documentation and checks, layer 2 automated tests, layer 3 technical peer review,
   and layer 4 standards identification.
   A public status is awarded only when the evidence for it exists and is current. */
const crypto = require('crypto');
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PLACEHOLDER = /^(full name|e\.g\.|tbd|todo|n\/a|name|\.\.\.|x+|_+)/i;
const txt = (v) => typeof v === 'string' && v.trim().length > 1 && !PLACEHOLDER.test(v.trim());
const dt = (v, today) => typeof v === 'string' && DATE.test(v) && !isNaN(Date.parse(v)) && v <= today;

const STATUS = [
  { key: 'formulaDocumented', label: 'Formula Documented', meaning: 'Formula and assumptions are documented in the calculator and its record.' },
  { key: 'formulaChecked', label: 'Formula Checked', meaning: 'A named person other than the author checked the derivation and recorded the result.' },
  { key: 'testsPassed', label: 'Tests Passed', meaning: 'The defined automated suite passed: built-in tests, independent reference vectors, ETAF boundary tests and the regression snapshot. This does not establish that the formula is technically correct.' },
  { key: 'peerReviewed', label: 'Technical Peer-Reviewed', meaning: 'Another qualified technical person checked the implementation and recorded the outcome. Affiliation is disclosed; an internal reviewer is not independent.' },
  { key: 'standardsReferenced', label: 'Standards Referenced', meaning: 'Applicable standards and editions are identified from public scope information. Listing a standard does not establish compliance with it.' }
];

function fingerprint(def) {
  const o = { id: def.id, version: def.version, formula: def.formula, assumptions: def.assumptions, inputs: def.inputs, outputs: def.outputs, compute: String(def.compute), check: def.check ? String(def.check) : '' };
  return crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
}

/* ---- Layer 0: risk category ---- */
function classify(tool, def, rules) {
  const ov = rules.overrides[tool.id] || (tool.source !== 'engine' ? rules.standalone_overrides[tool.id] : null);
  let cls, why, rule;
  if (ov) { cls = ov[0]; why = ov[1]; rule = 'override'; }
  else if (tool.source === 'engine') {
    const code = String(def.division).slice(0, 2), d = rules.division_defaults[code];
    if (!d) throw new Error('No ETAF division default for ' + tool.id + ' (division ' + def.division + ')');
    cls = d[0]; why = d[1]; rule = 'division ' + code;
  } else {
    const d = rules.standalone_l1_defaults[tool.l1Name];
    if (!d) throw new Error('No ETAF level-1 default for ' + tool.id + ' (' + tool.l1Name + ')');
    cls = d[0]; why = d[1]; rule = 'level-1 default';
  }
  const reg = rules.regulatory_update_process;
  const regulatory = reg.ids.indexOf(tool.id) >= 0 || reg.l1_names.indexOf(tool.l1Name) >= 0;
  const specialist = rules.specialist_discipline[tool.l1Name] || '';
  return { cls, why, rule, regulatory, specialist };
}

/* ---- Layer 2: automated tests ---- */
const close = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-300);
const sig = (v) => (typeof v === 'number' && isFinite(v)) ? Number(v.toPrecision(12)) : v;

function runVectors(E, id, vectors) {
  let n = 0, pass = 0; const fails = [];
  vectors.forEach((v, i) => {
    n++;
    const r = E.api(v.id, v.in);
    let ok = !!r.ok;
    if (ok) Object.keys(v.out).forEach((k) => { if (!r.outputs[k] || !close(r.outputs[k].value, v.out[k], v.tol)) ok = false; });
    if (ok) pass++; else fails.push(i);
  });
  return { n, pass, fails };
}

/* ETAF boundary, invalid-input and extreme-value tests, generated from each calculator's declared input limits. */
function runEtafTests(E, def) {
  const res = [], base = E.defaultsRaw(def);
  const add = (name, kind, pass) => res.push({ name, kind, pass: !!pass });
  const safe = (raw) => { try { return { r: E.calculate(def, raw) }; } catch (e) { return { threw: String(e && e.message || e) }; } };
  const cleanOut = (r) => r.ok && r.outputs.every((o) => o.value == null || typeof o.value === 'number' && (isFinite(o.value) || r.warnings.length > 0) || typeof o.value !== 'number');
  def.inputs.forEach((s) => {
    if (s.type === 'enum') return;
    const F = E.FACTOR[s.unit] || 1, put = (b) => Object.assign({}, base, { [s.key]: [b / F, s.unit] });
    /* non-numeric text */
    let o = safe(Object.assign({}, base, { [s.key]: 'abc' }));
    add(s.label + ': non-numeric text is rejected', 'invalid', o.r && !o.r.ok && o.r.errors.some((e) => e.key === s.key));
    /* below minimum / above maximum */
    if (s.max != null) {
      const bad = s.exMax ? s.max : s.max + Math.max(Math.abs(s.max) * 1e-6, 1e-9);
      o = safe(put(bad));
      add(s.label + ': above its maximum is rejected', 'boundary', o.r && !o.r.ok && o.r.errors.some((e) => e.key === s.key));
    }
    /* negative where the limit is non-negative */
    if (s.min != null && s.min >= 0) {
      o = safe(put(-1 * Math.max(Math.abs(s.min), 1)));
      add(s.label + ': a negative value is rejected', 'invalid', o.r && !o.r.ok && o.r.errors.some((e) => e.key === s.key));
    }
    /* exactly at an inclusive limit: never an exception, never a corrupt output */
    if (s.min != null && !s.exMin) { o = safe(put(s.min)); add(s.label + ': a value exactly at its minimum is handled', 'boundary', !o.threw && (!o.r.ok || cleanOut(o.r))); }
    if (s.max != null && !s.exMax) { o = safe(put(s.max)); add(s.label + ': a value exactly at its maximum is handled', 'boundary', !o.threw && (!o.r.ok || cleanOut(o.r))); }
    /* extreme magnitude */
    o = safe(put(1e300));
    add(s.label + ': an extreme value is handled without an error or a corrupt result', 'extreme', !o.threw && (!o.r.ok || cleanOut(o.r)));
  });
  /* default case is finite and repeatable (decimal precision / determinism) */
  const a = safe(base), b = safe(base);
  add('default inputs give a finite, repeatable result', 'precision', a.r && a.r.ok && b.r && b.r.ok && a.r.outputs.every((x, i) => x.value === b.r.outputs[i].value && (x.value == null || typeof x.value !== 'number' || isFinite(x.value))));
  return { results: res, total: res.length, passed: res.filter((x) => x.pass).length, failures: res.filter((x) => !x.pass) };
}

function goldenOf(E, def) {
  const r = E.calculate(def, E.defaultsRaw(def));
  if (!r.ok) return null;
  const g = {}; r.outputs.forEach((o) => { g[o.key] = sig(o.value); }); return g;
}
function sameGolden(a, b) {
  if (!a || !b) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => k in b && (a[k] === b[k] || (typeof a[k] === 'number' && typeof b[k] === 'number' && close(a[k], b[k], 1e-11))));
}

/* ---- Evidence records (layers 1, 3, 5) ---- */
const REQ = {
  formula_checks: ['checker', 'qualification', 'affiliation', 'relationship_to_elecmetric', 'date', 'outcome', 'fingerprint', 'worksheet_ref'],
  peer_reviews: ['reviewer', 'qualification', 'affiliation', 'relationship_to_elecmetric', 'date', 'next_review', 'outcome', 'fingerprint', 'worksheet_ref']
};
const OUTCOME = { formula_checks: 'checked', peer_reviews: 'approved' };
function validateRecords(kind, records, ids, today, authors) {
  const problems = [];
  Object.keys(records || {}).forEach((id) => {
    const r = records[id];
    if (ids.indexOf(id) < 0) { problems.push(kind + ' ' + id + ': not a registered calculator'); return; }
    REQ[kind].forEach((f) => { if (f === 'date' ? !dt(r && r.date, today) : !txt(r && r[f])) problems.push(kind + ' ' + id + ': ' + f + ' missing or a placeholder' + (f === 'date' ? ' (YYYY-MM-DD, not in the future)' : '')); });
    if (r && r.outcome && r.outcome !== OUTCOME[kind]) problems.push(kind + ' ' + id + ': outcome must be "' + OUTCOME[kind] + '" to count (got "' + r.outcome + '")');
    const who = (r && (r.checker || r.reviewer)) || '';
    if ((authors || []).some((a) => a && who.toLowerCase().indexOf(String(a).toLowerCase()) >= 0)) problems.push(kind + ' ' + id + ': the reviewer cannot be the calculation author');
    if (r && r.next_review != null && (!DATE.test(String(r.next_review)) || isNaN(Date.parse(r.next_review)) || (DATE.test(String(r.date)) && r.next_review <= r.date))) problems.push(kind + ' ' + id + ': next_review must be YYYY-MM-DD and after the review date');
  });
  return problems;
}
/* 'none' | 'valid' | 'stale' */
function recordState(records, id, fp, today) {
  const r = (records || {})[id];
  if (!r) return { state: 'none' };
  if (today && r.next_review && r.next_review < today) return { state: 'stale', rec: r };
  return r.fingerprint === fp ? { state: 'valid', rec: r } : { state: 'stale', rec: r };
}

/* ---- Status assembly ---- */
function statusFor(def, ctx) {
  const fp = fingerprint(def), id = def.id;
  const documented = !!(typeof def.formula === 'string' && def.formula.trim() && def.assumptions && def.assumptions.length);
  const fc = recordState(ctx.formulaChecks, id, fp), pr = recordState(ctx.peerReviews, id, fp, ctx.today);
  const t = ctx.tests;
  const testsOk = t.vectors.n > 0 && t.vectors.pass === t.vectors.n && t.builtin.passed === t.builtin.total && t.etaf.passed === t.etaf.total && t.golden;
  const std = (ctx.reviewRecords || {})[id] && ctx.reviewRecords[id].standard ? ctx.reviewRecords[id].standard : null;
  const stdNA = (ctx.stdNA || {})[id] || '';
  const flags = {
    formulaDocumented: documented,
    formulaChecked: fc.state === 'valid',
    testsPassed: !!testsOk,
    peerReviewed: pr.state === 'valid',
    standardsReferenced: !!(std && std.name && std.edition)
  };
  return { fingerprint: fp, flags, labels: STATUS.filter((s) => flags[s.key]).map((s) => s.label), stale: { formulaChecked: fc.state === 'stale', peerReviewed: pr.state === 'stale' }, records: { formulaChecked: fc.rec || null, peerReviewed: pr.rec || null }, std, stdNA };
}

/* Human-review requirements for one calculator. */
function requirements(id, cls, standardsDependent, rules) {
  const req = Object.assign({}, rules.review_requirements[cls]);
  delete req.external_review;
  delete req.exception;
  return req;
}

/* Open evidence gaps, in the order a reviewer would close them. */
function gaps(cls, st, t, req) {
  const g = [];
  if (!st.flags.formulaDocumented) g.push('Formula and assumptions are not documented.');
  if (!st.flags.testsPassed) g.push(t.vectors.n === 0 ? 'No independent reference vectors.' : 'Automated suite has a failure.');
  if (t.vectors.n > 0 && t.vectors.n < req.min_vectors) g.push('Category ' + cls + ' needs at least ' + req.min_vectors + ' independent reference vectors (has ' + t.vectors.n + ').');
  if (req.formula_check && !st.flags.formulaChecked) g.push(st.stale.formulaChecked ? 'Formula check is stale: the formula, inputs or code changed after it was recorded.' : 'Formula and derivation not yet checked by a second person.');
  if (req.peer_review && !st.flags.peerReviewed) g.push(st.stale.peerReviewed ? 'Peer review is stale: the formula, inputs or code changed, or the next review date has passed.' : 'No internal technical peer review recorded.');
  if (!st.flags.standardsReferenced && !st.stdNA) g.push('Applicable standard not yet identified (and no Not applicable reason on file).');
  return g;
}

module.exports = { STATUS, fingerprint, classify, runVectors, runEtafTests, goldenOf, sameGolden, requirements, validateRecords, recordState, statusFor, gaps, txt, dt, sig };
