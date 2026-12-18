#!/usr/bin/env node
'use strict';
/* Elecmetric Technical Assurance Framework (ETAF) generator and release gate.
     node tools/etaf_build.js                 regenerate every ETAF record and page
     node tools/etaf_build.js --check         verify the committed records are current and the gate rules hold (exit 1 on a problem)
     node tools/etaf_build.js --update-golden accept the current default-input outputs as the new regression snapshot (do this only with a changelog entry)
   Writes: tools/etaf/{risk_register,ecvr,golden,pages_manifest}.json, docs/ecvr/*.md, docs/etaf/*.csv, assurance/**, sitemap.xml entries. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
const L = require('./etaf_lib.js');
const argv = process.argv.slice(2), CHECK = argv.includes('--check'), UPDATE_GOLDEN = argv.includes('--update-golden');
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const rules = rd('tools/etaf/risk_rules.json'), meta = rd('tools/etaf/meta.json'), revisions = rd('tools/etaf/revisions.json');
const arch = rd('tools/master_architecture.json'), vectors = rd('tests/reference_vectors.json');
const reviewRecs = rd('tools/review_records.json').records || {}, stdNA = rd('tools/standard_applicability.json').not_applicable || {};
const basis = rd('tools/verification_register.json'), scope = rd('tools/calc_scope.json'), siteInfo = rd('tools/site_info.json');
const related = rd('tools/related_party_review.json');
const formulaChecks = rd('tools/etaf/formula_checks.json').records, peerReviews = rd('tools/etaf/peer_reviews.json').records;
const modules = rd('tools/etaf/modules.json').modules;
const goldenPath = path.join(ROOT, 'tools/etaf/golden.json');
const goldenOld = fs.existsSync(goldenPath) ? JSON.parse(fs.readFileSync(goldenPath, 'utf8')) : {};
const TODAY = meta.generated, BASE = 'https://elecmetric.com';
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (v) => typeof v === 'number' ? (isFinite(v) ? String(Number(v.toPrecision(10))) : String(v)) : String(v);
const problems = [], notes = [];

/* ---------- 1. Evidence records must be valid ---------- */
const ids = E.CALCS.map((c) => c.id), author = siteInfo.calculation_author || 'Elecmetric project (author)';
const authors = ['Elecmetric project', 'Elecmetric'];
['formula_checks', 'peer_reviews'].forEach((k) => {
  const recs = { formula_checks: formulaChecks, peer_reviews: peerReviews }[k];
  L.validateRecords(k, recs, ids, TODAY, authors).forEach((p) => problems.push(p));
});

/* ---------- 2. Risk register for every listed tool ---------- */
const vecBy = {}; vectors.forEach((v) => { (vecBy[v.id] = vecBy[v.id] || []).push(v); });
const tools = arch.tools.slice().sort((a, b) => a.toolId < b.toolId ? -1 : 1);
const risk = tools.map((t) => {
  const def = t.source === 'engine' ? E.BY_ID[t.id] : null;
  if (t.source === 'engine' && !def) { problems.push('tool ' + t.id + ' is marked engine but is not in the registry'); return null; }
  let c; try { c = L.classify(t, def, rules); } catch (e) { problems.push(String(e.message)); return null; }
  return { toolId: t.toolId, id: t.id, name: t.name, url: t.url, source: t.source, l1: t.l1Name, l2: t.l2Name, cls: c.cls, rule: c.rule, basis: c.why, regulatory: c.regulatory, specialist: c.specialist };
}).filter(Boolean);
Object.keys(rules.overrides).forEach((id) => { if (!E.BY_ID[id]) problems.push('risk override for unknown calculator ' + id); });
const riskBy = {}; risk.forEach((r) => { riskBy[r.id] = r; });
E.CALCS.forEach((d) => { if (!riskBy[d.id]) problems.push('registry calculator ' + d.id + ' has no risk category'); });

/* ---------- 3. Tests, statuses and records for each registry calculator ---------- */
const golden = {}, entries = [];
E.CALCS.forEach((d) => {
  const rk = riskBy[d.id]; if (!rk) return;
  const bi = E.runTests(d), vc = L.runVectors(E, d.id, vecBy[d.id] || []), et = L.runEtafTests(E, d);
  const g = L.goldenOf(E, d); golden[d.id] = g;
  const gOld = goldenOld[d.id];
  const goldenOk = UPDATE_GOLDEN ? true : (gOld === undefined ? !CHECK : L.sameGolden(g, gOld));
  if (!UPDATE_GOLDEN && gOld === undefined && CHECK) problems.push(d.id + ': no regression snapshot in tools/etaf/golden.json (run node tools/etaf_build.js)');
  if (!UPDATE_GOLDEN && gOld !== undefined && !goldenOk) problems.push(d.id + ': default-input outputs changed since the regression snapshot. If intended, record it in tools/etaf/revisions.json and run node tools/etaf_build.js --update-golden');
  const tests = { builtin: { total: bi.total, passed: bi.passed, groups: { reference: bi.groups.reference.length, units: bi.groups.units.length, invalid: bi.groups.invalid.length } }, vectors: { n: vc.n, pass: vc.pass }, etaf: { total: et.total, passed: et.passed, kinds: et.results.reduce((a, x) => { a[x.kind] = (a[x.kind] || 0) + 1; return a; }, {}) }, golden: goldenOk };
  if (bi.failures.length) problems.push(d.id + ': built-in test failed: ' + bi.failures[0].name);
  if (vc.fails.length) problems.push(d.id + ': ' + vc.fails.length + ' reference vector(s) failed');
  if (et.failures.length) problems.push(d.id + ': ETAF test failed: ' + et.failures[0].name);
  const st = L.statusFor(d, { formulaChecks, peerReviews, reviewRecords: reviewRecs, stdNA, tests, today: TODAY });
    const b = basis.simplified[d.id] ? ['simplified', basis.simplified[d.id]] : basis.standard_method[d.id] ? ['standard-method', basis.standard_method[d.id]] : ['textbook', ''];
  const req = L.requirements(d.id, rk.cls, !!(st.std && b[0] === 'standard-method'), rules);
  const gp = L.gaps(rk.cls, st, tests, req);
  const mod = modules.find((m) => (m.ids || []).indexOf(d.id) >= 0) || modules.find((m) => (m.divisions || []).indexOf(String(d.division).slice(0, 2)) >= 0);
  const sc = scope.calculators[d.id] || scope.defaults[b[0]];
  entries.push({ requirements: req, module: mod ? mod.id + ' ' + mod.name : null, id: d.id, title: d.title, version: d.version, division: d.division, url: (tools.find((t) => t.id === d.id) || {}).url || ('/calculators/' + d.id + '/'), cls: rk.cls, clsBasis: rk.basis, clsRule: rk.rule, regulatory: rk.regulatory, fingerprint: st.fingerprint, labels: st.labels, flags: st.flags, stale: st.stale, tests, gaps: gp, methodBasis: b[0], methodNote: b[1], std: st.std ? { name: st.std.name, edition: st.std.edition, status: st.std.review_status || 'scope_screened', note: st.std.scope_note || '' } : null, stdNA: st.stdNA, reference: (reviewRecs[d.id] && reviewRecs[d.id].reference) || null, notChecked: sc.notChecked, checked: sc.checked, records: st.records, def: d });
});

/* ---------- 4. Gate rules (policy) ---------- */
entries.forEach((e) => {
  if (e.flags.peerReviewed && !e.records.peerReviewed) problems.push(e.id + ': peer-review status without a record');
  if (e.cls === 'C' && e.tests.vectors.n < 3) notes.push(e.id + ' (Category C) has fewer than 3 reference vectors');
});

/* ---------- 5. Aggregates ---------- */
const count = (f) => entries.filter(f).length;
const stat = {};
L.STATUS.forEach((s) => { stat[s.key] = count((e) => e.flags[s.key]); });
const byCls = { A: 0, B: 0, C: 0 }; risk.forEach((r) => { byCls[r.cls]++; });
const byClsEngine = { A: 0, B: 0, C: 0 }; entries.forEach((e) => { byClsEngine[e.cls]++; });
const totals = { tools: risk.length, registry: entries.length, standalone: risk.length - entries.length, vectors: entries.reduce((a, e) => a + e.tests.vectors.n, 0), builtin: entries.reduce((a, e) => a + e.tests.builtin.total, 0), etaf: entries.reduce((a, e) => a + e.tests.etaf.total, 0), regulatory: risk.filter((r) => r.regulatory).length, stdNA: count((e) => e.stdNA && !e.std), stdScreened: count((e) => e.std) };

/* ---------- 6. Output writers ---------- */
const outputs = {}; /* relative path -> content */
const put = (rel, content) => { outputs[rel] = content; };
const csvCell = (v) => { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
const csv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';

put('tools/etaf/golden.json', JSON.stringify(UPDATE_GOLDEN ? golden : Object.assign({}, golden, goldenOld), null, 1) + '\n');
put('tools/etaf/risk_register.json', JSON.stringify({ _readme: 'ETAF risk register. Generated by tools/etaf_build.js from tools/etaf/risk_rules.json. Do not edit by hand.', generated: TODAY, counts: byCls, tools: risk }, null, 1) + '\n');
put('tools/etaf/ecvr.json', JSON.stringify({ _readme: 'Machine-readable ECVR summary for every registry calculator. Generated by tools/etaf_build.js. Do not edit by hand.', generated: TODAY, release: meta.release, status_counts: stat, entries: entries.map((e) => { const o = Object.assign({}, e); delete o.def; delete o.records; return o; }) }, null, 1) + '\n');
put('docs/etaf/ETAF_Risk_Register.csv', csv([['Tool ID', 'Registry id', 'Tool', 'URL', 'Source', 'Level 1', 'Level 2', 'Category', 'Category rule', 'Basis (consequence of an incorrect result)', 'Regulatory-update process', 'Specialist discipline']].concat(risk.map((r) => [r.toolId, r.id, r.name, r.url, r.source, r.l1, r.l2, r.cls, r.rule, r.basis, r.regulatory ? 'Yes' : 'No', r.specialist]))));
const order = { C: 0, B: 1, A: 2 };
put('docs/etaf/ETAF_Internal_Review_Queue.csv', csv([['Order', 'Calculator id', 'Calculator', 'Division', 'Category', 'ECVR', 'Fingerprint to review', 'Open gaps', 'Reviewer name', 'Qualification', 'Affiliation', 'Relationship to Elecmetric', 'Review date', 'Outcome', 'Worksheet reference']].concat(entries.slice().sort((a, b) => order[a.cls] - order[b.cls] || (a.division < b.division ? -1 : a.division > b.division ? 1 : a.id < b.id ? -1 : 1)).map((e, i) => [i + 1, e.id, e.title, e.division, e.cls, 'docs/ecvr/' + e.id + '.md', e.fingerprint, e.gaps.join(' | '), '', '', '', '', '', '', ''])))); 

const DERIV = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/etaf/derivations.json'), 'utf8')); } catch (x) { return {}; } })();
function reqText(e) { const q = e.requirements; return [q.formula_check ? 'formula check' : '', q.peer_review ? 'technical peer review' : ''].filter(Boolean).join(', ') || 'None (automated evidence only)'; }
put('docs/etaf/ETAF_Source_Verification_Worklist.csv', csv([['Calculator id', 'Category', 'Module', 'Drafted source (unverified)', 'Verified source title', 'Edition', 'Year', 'Page / section / equation', 'Checked by', 'Date']].concat(entries.filter((e) => e.cls !== 'A').sort((a, b) => (a.cls < b.cls ? 1 : a.cls > b.cls ? -1 : String(a.module).localeCompare(String(b.module)))).map((e) => [e.id, e.cls, e.module || '', (DERIV[e.id] || {}).source || '', '', '', '', '', '', '']))));
function statusRows(e) { return L.STATUS.map((s) => [s.label, e.flags[s.key] ? 'Yes' : (e.stale[s.key] ? 'Stale' : 'No')]); }
function inputRows(d) { return d.inputs.map((s) => s.type === 'enum' ? { k: s.key, label: s.label, unit: 'choice', def: String(s.def), lim: 'one of ' + s.options.join(', ') } : { k: s.key, label: s.label, unit: s.unit || '(none)', def: num(s.def), lim: [s.min != null ? (s.exMin ? '> ' : '>= ') + num(s.min / (E.FACTOR[s.unit] || 1)) : 'no minimum', s.max != null ? (s.exMax ? '< ' : '<= ') + num(s.max / (E.FACTOR[s.unit] || 1)) : 'no maximum'].join(', ') + (s.optional ? '; optional' : '') }); }
function examples(e) {
  const v = vecBy[e.id] || []; if (!v.length) return [];
  const pick = Array.from(new Set([0, Math.floor(v.length / 2), v.length - 1])).map((i) => v[i]);
  return pick.map((x) => { const r = E.api(x.id, x.in); return { in: x.in, exp: x.out, act: Object.keys(x.out).reduce((a, k) => { a[k] = r.ok && r.outputs[k] ? r.outputs[k].value : null; return a; }, {}), tol: x.tol }; });
}
const AIDRAFT = 'AI-drafted, unreviewed (no named person has checked it; no status is awarded): ';
const refText = (e) => e.reference ? [e.reference.formula_source, e.reference.exact].filter(Boolean).join(': ') : (e.methodBasis === 'textbook' ? 'Standard textbook formula or definition (exact chapter and equation not yet recorded)' : e.methodNote + ' (exact clause not yet recorded)');
const stdText = (e) => e.std ? e.std.name + ', ' + e.std.edition + ' (' + (e.std.status === 'clause_reviewed' ? 'clause reviewed' : 'public scope screened; licensed clause review pending') + ')' : (e.stdNA ? 'Not applicable: ' + e.stdNA : 'Not yet identified');
const reviewerText = (e) => e.records.peerReviewed ? e.records.peerReviewed.reviewer + ', ' + e.records.peerReviewed.qualification + ' (' + e.records.peerReviewed.affiliation + '; ' + e.records.peerReviewed.relationship_to_elecmetric + ')' : 'None recorded';

function ecvrMd(e) {
  const d = e.def, T = e.tests, ex = examples(e), L2 = [];
  L2.push('# ECVR: ' + e.title, '', '**Elecmetric Calculation Verification Record.** Generated ' + TODAY + ' by `tools/etaf_build.js` for release ' + meta.release + '. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.', '');
  L2.push('| Field | Record |', '|---|---|');
  const row = (k, v) => L2.push('| ' + k + ' | ' + String(v).replace(/\|/g, '\\|').replace(/\n/g, ' ') + ' |');
  row('Calculator ID', e.id); row('Calculator version', e.version); row('Division', e.division); row('Public page', e.url);
  row('Risk category', e.cls + ' (' + rules.classes[e.cls].name + '): ' + e.clsBasis + ' [rule: ' + e.clsRule + ']');
  row('Required verification for this category', rules.classes[e.cls].required);
  row('Human review required for this calculator', reqText(e)); row('Calculation module', e.module || 'None');
  row('Regulatory-update process', e.regulatory ? 'Required (rates, slabs or tax rules change by order)' : 'Not applicable');
  row('Fingerprint', e.fingerprint + ' (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale)');
  row('Formula', d.formula.replace(/\n/g, '; '));
  const dv = DERIV[e.id];
  row('Formula derivation', (e.reference ? 'See reference. ' : '') + (dv ? AIDRAFT + dv.derivation : (e.reference ? '' : 'Not recorded. A derivation or exact equation reference is needed before Formula Checked can be awarded.')));
  row('Reference', e.reference || !dv ? refText(e) : AIDRAFT + dv.source + ' (chapter, section and equation number not recorded; the checker must supply them)'); row('Method basis', e.methodBasis + (e.methodNote ? ': ' + e.methodNote : ''));
  row('Standard and edition', stdText(e));
  row('Calculation author', author);
  row('Technical reviewer', reviewerText(e)); row('Review date', e.records.peerReviewed ? e.records.peerReviewed.date : 'Not recorded'); row('Next review date', e.records.peerReviewed && e.records.peerReviewed.next_review ? e.records.peerReviewed.next_review : 'Not recorded');
  row('Test status', e.flags.testsPassed ? 'Pass' : 'Not passed');
  L2.push('', '## Public statuses', '', '| Status | Awarded |', '|---|---|'); statusRows(e).forEach((r) => L2.push('| ' + r[0] + ' | ' + r[1] + ' |'));
  L2.push('', '## Assumptions', ''); d.assumptions.forEach((a) => L2.push('- ' + a));
  L2.push('', '## Inputs and validation', '', '| Key | Input | Unit | Default | Limits |', '|---|---|---|---|---|'); inputRows(d).forEach((r) => L2.push('| ' + r.k + ' | ' + r.label.replace(/\|/g, '/') + ' | ' + r.unit + ' | ' + r.def + ' | ' + r.lim + ' |'));
  L2.push('', '## Output units', ''); d.outputs.forEach((o) => L2.push('- ' + o.key + ': ' + o.label + (o.unit ? ' (' + o.unit + ')' : '')));
  L2.push('', '## Test cases and results', '', '| Suite | Result |', '|---|---|', '| Built-in tests (reference, unit-switch, invalid input) | ' + T.builtin.passed + ' of ' + T.builtin.total + ' passed (' + T.builtin.groups.reference + ' reference, ' + T.builtin.groups.units + ' unit, ' + T.builtin.groups.invalid + ' invalid) |', '| Independent reference vectors (`tests/reference_vectors.json`) | ' + T.vectors.pass + ' of ' + T.vectors.n + ' passed |', '| ETAF boundary, invalid and extreme tests | ' + T.etaf.passed + ' of ' + T.etaf.total + ' passed (' + Object.keys(T.etaf.kinds).sort().map((k) => T.etaf.kinds[k] + ' ' + k).join(', ') + ') |', '| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | ' + (T.golden ? 'Matches' : 'Differs or missing') + ' |');
  L2.push('', 'A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.', '');
  if (ex.length) { L2.push('## Worked reference examples (first, middle and last of ' + T.vectors.n + ')', '', '| Inputs | Expected (independent) | Actual (calculator) |', '|---|---|---|'); ex.forEach((x) => L2.push('| `' + JSON.stringify(x.in) + '` | `' + JSON.stringify(Object.keys(x.exp).reduce((a, k) => { a[k] = num(x.exp[k]); return a; }, {})) + '` | `' + JSON.stringify(Object.keys(x.act).reduce((a, k) => { a[k] = num(x.act[k]); return a; }, {})) + '` |')); L2.push(''); }
  L2.push('## Limitations: what is not checked', ''); e.notChecked.forEach((a) => L2.push('- ' + a));
  L2.push('', '## Open evidence gaps', ''); (e.gaps.length ? e.gaps : ['None recorded.']).forEach((g) => L2.push('- ' + g));
  return L2.join('\n') + '\n';
}
entries.forEach((e) => put('docs/ecvr/' + e.id + '.md', ecvrMd(e)));
put('docs/ecvr/README.md', ['# Calculation Verification Records (ECVR)', '', 'One record per registry calculator, generated by `node tools/etaf_build.js`. Each record is stored beside the source it describes. Do not edit by hand: add formula-check or peer-review evidence in `tools/etaf/`.', '', '| Calculator | Category | Statuses awarded |', '|---|---|---|'].concat(entries.map((e) => '| [' + e.title.replace(/\|/g, '/') + '](' + e.id + '.md) | ' + e.cls + ' | ' + (e.labels.join(', ') || 'None') + ' |')).join('\n') + '\n');

module.exports = { entries, risk, stat, totals, byCls, byClsEngine, peerReviews, put, outputs, esc, num, inputRows, examples, refText, stdText, reviewerText, reqText, meta, rules, revisions, related, TODAY, BASE, problems, notes, CHECK, ROOT, vecBy, tools };
if (require.main === module) require('./etaf_pages.js');
