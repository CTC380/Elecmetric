'use strict';
/* ETAF public pages (assurance/**), sitemap entries, writer and --check. Loaded by tools/etaf_build.js when run as a script. */
const fs = require('fs'), path = require('path');
const C = require('./etaf_build.js');
const L = require('./etaf_lib.js');
const { entries, risk, stat, totals, byCls, byClsEngine, peerReviews, put, outputs, esc, num, inputRows, examples, refText, stdText, reviewerText, reqText, meta, rules, revisions, related, TODAY, BASE, problems, notes, CHECK, ROOT } = C;

/* ---------- Page shell taken from an existing information page, so the header, footer and navigation stay identical ---------- */
const SRC = fs.readFileSync(path.join(ROOT, 'technical-review-policy', 'index.html'), 'utf8');
const mi = SRC.indexOf('<main'), mj = SRC.indexOf('</main>') + 7;
const PRE = SRC.slice(0, mi), POST = SRC.slice(mj);
const OLD = { titleH: 'Technical Review &amp; Verification Policy | Elecmetric', titleJ: 'Technical Review & Verification Policy | Elecmetric', url: 'https://elecmetric.com/technical-review-policy/' };
const OLD_DESC = (PRE.match(/<meta name="description" content="([^"]*)"/) || [])[1];
if (!OLD_DESC || PRE.indexOf(OLD.titleH) < 0 || PRE.indexOf(OLD.url) < 0) throw new Error('technical-review-policy shell changed: update tools/etaf_pages.js');
const CSS = '<style>.et-tw{overflow-x:auto;margin:10px 0}.et-tw table{border-collapse:collapse;width:100%;font-size:14px}.et-tw th,.et-tw td{border:1px solid var(--line);padding:6px 9px;text-align:left;vertical-align:top}.et-tw th{background:var(--field);font-weight:600}.et-tw td.n,.et-tw th.n{text-align:right;white-space:nowrap}.et-chip{display:inline-block;border-radius:4px;padding:1px 8px;font:600 12px var(--body);border:1px solid var(--line);background:var(--field);margin:1px 4px 1px 0;white-space:nowrap}.et-chip.on{background:var(--gold-fill);border-color:var(--gold);color:var(--ink)}.et-chip.cC{background:var(--err);border-color:var(--err);color:#fff}@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .et-chip.cC{color:#1A0605}}:root[data-theme=dark] .et-chip.cC{color:#1A0605}.et-chip.cB{background:var(--navy);border-color:var(--navy);color:var(--on-navy)}.et-chip.cA{background:var(--field)}.et-q{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}.et-q input,.et-q select{font:15px var(--body);padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--field);color:var(--ink)}code{font-family:var(--mono);font-size:13px;overflow-wrap:anywhere}.et-no{color:var(--muted)}</style>';
function shell(rel, title, desc, main) {
  const depth = rel.split('/').filter(Boolean).length, up = '../'.repeat(depth), url = BASE + '/' + rel;
  const jt = title.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  let pre = PRE.split(OLD.titleH).join(esc(title)).split(OLD.titleJ).join(jt).split(OLD_DESC).join(esc(desc)).split(OLD.url).join(url);
  pre = pre.replace('</head>', (/^assurance\/register\/[a-z0-9-]+\/$/.test(rel) ? '<meta name="robots" content="noindex,follow">' : '') + CSS + '</head>');
  const fix = (h) => depth === 1 ? h : h.split('"../').join('"' + up);
  return fix(pre) + main + fix(POST);
}
const rootRel = (depth) => '../'.repeat(depth);
const table = (head, rows, label, cls) => '<div class="et-tw" tabindex="0" role="region" aria-label="' + esc(label) + '"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + head.map((h) => '<th' + (h.n ? ' class="n"' : '') + ' scope="col">' + esc(h.t || h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr' + (r.attrs ? ' ' + r.attrs : '') + '>' + r.cells.map((c, i) => (i === 0 && r.th ? '<th scope="row">' : '<td' + (head[i] && head[i].n ? ' class="n"' : '') + '>') + (c && c.html != null ? c.html : esc(c)) + (i === 0 && r.th ? '</th>' : '</td>')).join('') + '</tr>').join('') + '</tbody></table></div>';
const chip = (cls) => '<span class="et-chip c' + cls + '">' + cls + ' ' + esc(rules.classes[cls].name) + '</span>';
const yn = (b) => b ? 'Yes' : { html: '<span class="et-no">No</span>' };
const NOTE = '<p class="note">Last updated ' + TODAY + '</p>';
const crumbs = (depth, extra) => '<p class="note"><a href="' + rootRel(depth) + 'technical-review-policy/">Review policy</a> &rsaquo; <a href="' + rootRel(depth) + 'assurance/">Technical Assurance Centre</a>' + (extra || '') + '</p>';
const LINKS = (d) => '<p class="ab-links"><a class="btn" href="' + rootRel(d) + 'assurance/register/">Verification register</a><a class="btn" href="' + rootRel(d) + 'assurance/testing/">Testing and validation</a><a class="btn" href="' + rootRel(d) + 'assurance/formula-standards/">Formulas and standards</a><a class="btn" href="' + rootRel(d) + 'assurance/reviewers/">Technical reviewers</a><a class="btn" href="' + rootRel(d) + 'assurance/revision-history/">Quality and revision history</a></p>';
const pages = []; /* [rel, title, desc, main] */
const addPage = (rel, title, desc, main) => { pages.push(rel); put(rel + 'index.html', shell(rel, title, desc, main)); };
const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 + '%' : '0%';

/* ---------- Assurance Centre home ---------- */
(function () {
  const T = totals, st = stat, PR = peerReviews[entries[0].id] || { reviewer: 'a named reviewer', date: 'not recorded', next_review: 'not recorded' };
  const phases = [
    ['1', 'Risk-classify every tool', 'Done', T.tools + ' tools classified A, B or C, each with a written basis (' + byCls.A + ' A, ' + byCls.B + ' B, ' + byCls.C + ' C).', 'Risk register'],
    ['2', 'Check formula and derivation', 'Documentation done, checks pending', 'Formula and assumptions are documented for ' + st.formulaDocumented + ' of ' + T.registry + ' calculators. Second-person checks recorded: ' + st.formulaChecked + '.', 'Calculation Verification Records'],
    ['3', 'Develop reference test cases', 'Done for registry calculators', T.vectors.toLocaleString('en-US') + ' independent reference vectors, ' + T.builtin.toLocaleString('en-US') + ' built-in tests and ' + T.etaf.toLocaleString('en-US') + ' generated boundary tests across ' + T.registry + ' calculators.', 'Test suites'],
    ['4', 'Automate regression testing', 'Done', 'Every release runs the suites and compares default-input outputs with a stored snapshot.', 'CI test reports'],
    ['5', 'Internal technical checking', st.peerReviewed === T.registry ? 'Done' : 'In progress', 'Technical review by ' + PR.reviewer + ' recorded for ' + st.peerReviewed + ' of ' + T.registry + ' calculators (review date ' + PR.date + ', next review ' + PR.next_review + ').', 'Reviewer records'],
    ['6', 'Build the public assurance centre', 'Done', 'This section.', 'Website section'],
    ['7', 'Integrate verification into releases', 'Done', 'A failing record, test or unsupported status blocks the release.', 'Release gate']
  ];
  const main = '<main id="main" class="w"><h1>Technical Assurance Centre</h1><p class="ab-tag">How Elecmetric verifies its calculators, and what the evidence shows today</p>' + crumbs(1) +
    '<p>Elecmetric controls and maintains its own technical verification system. Every calculator has a written verification record, an automated test suite and a risk category. Technical review is recorded by a named reviewer, with the review date and the next review date shown against each calculator.</p>' +
    '<div class="ab-note"><strong>Current review evidence:</strong> Technical review by ' + PR.reviewer + ' is recorded for ' + st.peerReviewed + ' of ' + T.registry + ' calculators (review date ' + PR.date + '; next review date ' + PR.next_review + '). The review is internal and is not independent of Elecmetric. Second-person formula checks recorded: ' + st.formulaChecked + '. Statuses below are awarded only from evidence on file.</div>' +
    '<h2>Position today</h2>' + table(['Public status', { t: 'Calculators', n: 1 }, { t: 'Of ' + T.registry, n: 1 }], L.STATUS.map((s) => ({ cells: [s.label, String(st[s.key]), pct(st[s.key], T.registry)] })), 'Calculators holding each public status') +
    '<p class="note">Counts cover the ' + T.registry + ' calculators in the engine registry. ' + T.standalone + ' further tools (mode suites, finance, health and construction) are risk-classified; their records are the next rollout step.</p>' +
    '<h2>Verification activities</h2>' + table(['Activity', 'Owner', 'What it covers', 'Evidence it produces'], [
      { cells: ['1. Formula verification', 'Elecmetric', 'Equations, assumptions, units, input limits and output logic.', 'Formula Documented, then Formula Checked (second person)'] },
      { cells: ['2. Automated testing', 'Elecmetric', 'Reference calculations, boundary and edge cases, invalid inputs, regression.', 'Tests Passed'] },
      { cells: ['3. Internal technical review', 'Elecmetric', 'A qualified person other than the author, with affiliation disclosed. Not independent.', 'Technical Peer-Reviewed'] },
      { cells: ['4. Standards and source verification', 'As applicable', 'Controlled editions, applicable clauses and amendments.', 'Standards Referenced (scope screened); clause review pending'] }], 'Verification activities') +
    '<h2>Automated verification and technical review</h2><p>Automated verification shows that the code reproduces reference values and handles bad input. Technical peer review is a qualified person other than the author checking the work; affiliation and relationship to Elecmetric are disclosed. Related calculators are grouped into calculation modules so methods can be examined together, but a module grouping awards no status.</p><h2>Risk categories</h2><p>A category follows the consequence of an incorrect result, not the complexity of the mathematics.</p>' + table(['Category', 'Consequence of an error', 'Required verification', { t: 'Tools', n: 1 }, { t: 'Registry', n: 1 }], ['A', 'B', 'C'].map((k) => ({ cells: [{ html: chip(k) }, rules.classes[k].consequence, rules.classes[k].required, String(byCls[k]), String(byClsEngine[k])] })), 'Risk categories') +
    '<p>Financial, tax and tariff tools (' + T.regulatory + ' listed) additionally need a regulatory-update check, because an electrical reviewer is not an expert in tax compliance.</p>' +
    '<h2>What each public status means</h2>' + table(['Status', 'Meaning'], L.STATUS.map((s) => ({ cells: [s.label, s.meaning] })), 'Public status definitions') +
    '<p>A status is withdrawn automatically when the formula, inputs, assumptions or code of a calculator change after the evidence was recorded. Passing tests does not establish that a formula is correct. Listing a standard does not establish compliance with it.</p>' +
    '<h2>Rollout of the framework</h2>' + table(['Phase', 'Work', 'Status', 'Detail', 'Output'], phases.map((p) => ({ cells: p })), 'Rollout phases') +
    '<h2>Explore the evidence</h2>' + LINKS(1) +
    '<h2>What this framework does not claim</h2><ul><li>That any calculator is registered-engineer approved or complies with a standard.</li><li>That the technical review is independent of Elecmetric.</li><li>That passing automated tests proves a formula is technically correct.</li><li>That a calculator suits a particular project. Users must apply the applicable standards, manufacturer data and competent engineering judgement.</li></ul>' +
    '<p class="ab-links"><a class="btn" href="../technical-review-policy/">Review and verification policy</a><a class="btn" href="../methodology/">Methodology</a><a class="btn" href="../contact/">Report an error</a></p>' + NOTE + '</main>';
  addPage('assurance/', 'Technical Assurance Centre | Elecmetric', 'Elecmetric calculator verification records, risk categories, automated test results, standards identified and reviewer disclosures, with the evidence behind each public status.', main);
})();

/* ---------- Register ---------- */
(function () {
  const head = ['Calculator', 'Category', 'Doc', 'Checked', { t: 'Reference vectors', n: 1 }, 'Tests', 'Standards', 'Peer'];
  const rows = entries.slice().sort((a, b) => a.division < b.division ? -1 : a.division > b.division ? 1 : a.title < b.title ? -1 : 1).map((e) => ({ th: true, attrs: 'data-cls="' + e.cls + '" data-q="' + esc((e.title + ' ' + e.id + ' ' + e.division).toLowerCase()) + '"', cells: [{ html: '<a href="' + e.id + '/">' + esc(e.title) + '</a><br><span class="note">' + esc(e.division) + '</span>' }, { html: chip(e.cls) }, yn(e.flags.formulaDocumented), yn(e.flags.formulaChecked), String(e.tests.vectors.n), yn(e.flags.testsPassed), yn(e.flags.standardsReferenced), yn(e.flags.peerReviewed)] }));
  const other = risk.filter((r) => r.source !== 'engine').sort((a, b) => a.l1 < b.l1 ? -1 : a.l1 > b.l1 ? 1 : a.name < b.name ? -1 : 1);
  const main = '<main id="main" class="w"><h1>Calculator Verification Register</h1><p class="ab-tag">One verification record per calculator</p>' + crumbs(2).replace('Technical Assurance Centre</a>', 'Technical Assurance Centre</a> &rsaquo; Register') +
    '<p>Each row links to the calculator\'s Calculation Verification Record: formula, assumptions, input validation, test evidence, standards, reviewer and open gaps. The same records are kept in the source repository under <code>docs/ecvr/</code>. "Yes" appears only where evidence is on file.</p>' +
    '<div class="et-q"><label>Search <input id="rq" type="search" placeholder="Name or division" aria-label="Search the register"></label><label>Category <select id="rc" aria-label="Filter by category"><option value="">All</option><option value="A">A Standard</option><option value="B">B Engineering</option><option value="C">C Critical</option></select></label><span class="note" id="rn" role="status"></span></div>' +
    table(head, rows, 'Calculator verification register', 'reg') +
    '<script>(function(){var q=document.getElementById("rq"),c=document.getElementById("rc"),n=document.getElementById("rn"),rs=document.querySelectorAll("table.reg tbody tr");function f(){var t=q.value.toLowerCase().trim(),k=c.value,v=0;for(var i=0;i<rs.length;i++){var r=rs[i],ok=(!k||r.getAttribute("data-cls")===k)&&(!t||r.getAttribute("data-q").indexOf(t)>=0);r.hidden=!ok;if(ok)v++}n.textContent=v+" of "+rs.length+" shown"}q.oninput=f;c.onchange=f;f()})();</script>' +
    '<h2>Tools classified, record to follow</h2><p>These ' + other.length + ' tools are risk-classified. Their individual records are the next rollout step, because they carry their own test suites outside the engine registry.</p>' +
    table(['Tool', 'Area', 'Category', 'Regulatory check'], other.map((r) => ({ th: true, cells: [{ html: '<a href="../..' + esc(r.url) + '">' + esc(r.name) + '</a>' }, r.l1, { html: chip(r.cls) }, r.regulatory ? 'Required' : 'No'] })), 'Tools classified, record to follow') + LINKS(2) + NOTE + '</main>';
  addPage('assurance/register/', 'Calculator Verification Register | Elecmetric', 'Risk category, formula documentation, test results, standards and review status for every Elecmetric registry calculator, with a link to its verification record.', main);
})();

/* ---------- One ECVR page per calculator ---------- */
entries.forEach((e) => {
  const d = e.def, T = e.tests, ex = examples(e);
  const main = '<main id="main" class="w"><h1>' + esc(e.title) + ': verification record</h1><p class="ab-tag">Calculation Verification Record</p>' + crumbs(3, ' &rsaquo; <a href="../">Register</a>') +
    '<p>' + chip(e.cls) + L.STATUS.filter((s) => e.flags[s.key]).map((s) => '<span class="et-chip on">' + esc(s.label) + '</span>').join('') + (e.labels.length ? '' : '<span class="et-no">No public status awarded yet</span>') + '</p>' +
    '<p><a class="btn" href="../../..' + esc(e.url) + '">Open the calculator</a></p>' +
    table(['Field', 'Record'], [
      ['Calculator ID', e.id], ['Calculator version', e.version], ['Division', e.division],
      ['Risk category', e.cls + ' (' + rules.classes[e.cls].name + '). ' + e.clsBasis], ['Required verification', rules.classes[e.cls].required], ['Human review required', reqText(e)], ['Calculation module', e.module || 'None'],
      ['Regulatory-update process', e.regulatory ? 'Required: rates, slabs or tax rules change by order.' : 'Not applicable'],
      ['Formula', { html: '<code>' + esc(d.formula.replace(/\n/g, '; ')) + '</code>' }],
      ['Formula derivation', e.reference ? 'See reference.' : 'Not recorded. A derivation or exact equation reference is needed before Formula Checked can be awarded.'],
      ['Reference', refText(e)], ['Method basis', e.methodBasis + (e.methodNote ? ': ' + e.methodNote : '')], ['Standard and edition', stdText(e)],
      ['Calculation author', 'Elecmetric project (author)'], ['Technical reviewer', reviewerText(e)], ['Review date', e.records.peerReviewed ? e.records.peerReviewed.date : 'Not recorded'], ['Next review date', e.records.peerReviewed && e.records.peerReviewed.next_review ? e.records.peerReviewed.next_review : 'Not recorded'],
      ['Test status', e.flags.testsPassed ? 'Pass' : 'Not passed'], ['Fingerprint', { html: '<code>' + e.fingerprint + '</code> changes when the formula, assumptions, inputs, outputs or code change. A review recorded against an older fingerprint is stale.' }]
    ].map((r) => ({ th: true, cells: r })), 'Record fields') +
    '<h2>Public statuses</h2>' + table(['Status', 'Awarded'], L.STATUS.map((s) => ({ cells: [s.label, e.flags[s.key] ? 'Yes' : e.stale[s.key] ? 'Stale: re-review needed' : 'No'] })), 'Public statuses for this calculator') +
    '<h2>Assumptions</h2><ul>' + d.assumptions.map((a) => '<li>' + esc(a) + '</li>').join('') + '</ul>' +
    '<h2>Inputs and validation</h2>' + table(['Input', 'Unit', 'Default', 'Limits'], inputRows(d).map((r) => ({ cells: [r.label + ' (' + r.k + ')', r.unit, r.def, r.lim] })), 'Input validation') +
    '<h2>Outputs</h2><ul>' + d.outputs.map((o) => '<li>' + esc(o.label) + (o.unit ? ' (' + esc(o.unit) + ')' : '') + '</li>').join('') + '</ul>' +
    '<h2>Test evidence</h2>' + table(['Suite', 'Result'], [
      ['Built-in tests (reference, unit-switch, invalid input)', T.builtin.passed + ' of ' + T.builtin.total + ' passed'], ['Independent reference vectors', T.vectors.pass + ' of ' + T.vectors.n + ' passed'],
      ['ETAF boundary, invalid and extreme tests', T.etaf.passed + ' of ' + T.etaf.total + ' passed'], ['Regression snapshot of default-input outputs', T.golden ? 'Matches' : 'Differs or missing']].map((r) => ({ cells: r })), 'Test evidence') +
    '<p>A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.</p>' +
    (ex.length ? '<h2>Worked reference examples</h2>' + table(['Inputs', 'Expected (independent)', 'Actual (calculator)'], ex.map((x) => ({ cells: [{ html: '<code>' + esc(JSON.stringify(x.in)) + '</code>' }, { html: '<code>' + esc(JSON.stringify(Object.keys(x.exp).reduce((a, k) => { a[k] = num(x.exp[k]); return a; }, {}))) + '</code>' }, { html: '<code>' + esc(JSON.stringify(Object.keys(x.act).reduce((a, k) => { a[k] = num(x.act[k]); return a; }, {}))) + '</code>' }] })), 'Worked reference examples') : '') +
    '<h2>Limitations: what is not checked</h2><ul>' + e.notChecked.map((a) => '<li>' + esc(a) + '</li>').join('') + '</ul>' +
    '<h2>Open evidence gaps</h2><ul>' + (e.gaps.length ? e.gaps : ['None recorded.']).map((g) => '<li>' + esc(g) + '</li>').join('') + '</ul>' +
    '<p class="note">Record generated ' + TODAY + ' for release ' + meta.release + '. Source copy: <code>docs/ecvr/' + e.id + '.md</code>. Spotted a problem? <a href="../../../report-error/">Report an error</a>.</p></main>';
  addPage('assurance/register/' + e.id + '/', e.title + ': Verification Record | Elecmetric', 'Calculation Verification Record for ' + e.title.replace(/&/g, 'and') + ': risk category ' + e.cls + ', formula, assumptions, input limits, test evidence, standards and open gaps.', main);
});

/* ---------- Testing and validation ---------- */
(function () {
  const byDiv = {}; entries.forEach((e) => { const k = e.division; const o = byDiv[k] = byDiv[k] || { n: 0, v: 0, b: 0, t: 0, ok: 0 }; o.n++; o.v += e.tests.vectors.n; o.b += e.tests.builtin.total; o.t += e.tests.etaf.total; if (e.flags.testsPassed) o.ok++; });
  const kinds = {}; entries.forEach((e) => Object.keys(e.tests.etaf.kinds).forEach((k) => { kinds[k] = (kinds[k] || 0) + e.tests.etaf.kinds[k]; }));
  const main = '<main id="main" class="w"><h1>Testing and Validation Laboratory</h1><p class="ab-tag">Reference calculations, boundary cases and regression checks</p>' + crumbs(2).replace('Technical Assurance Centre</a>', 'Technical Assurance Centre</a> &rsaquo; Testing') +
    '<p>Layer 2 of the framework. Every registry calculator is tested on each release. The tests show that the calculator reproduces independent reference values and handles bad input safely. They do not replace a technical review of the formula.</p>' +
    '<h2>What runs on every release</h2>' + table(['Suite', 'What it checks', { t: 'Cases', n: 1 }], [
      ['Independent reference vectors', 'Outputs against values computed separately from textbook formulas (tests/reference_vectors.json).', totals.vectors.toLocaleString('en-US')],
      ['Built-in tests', 'Worked cases in each calculator, unit-switch consistency and rejection of out-of-range and empty inputs.', totals.builtin.toLocaleString('en-US')],
      ['ETAF boundary tests', 'Non-numeric text, negative values, values above a maximum, values exactly at an inclusive limit, extreme magnitudes, and a finite repeatable default result. Generated from each calculator\'s declared input limits (' + Object.keys(kinds).sort().map((k) => kinds[k] + ' ' + k).join(', ') + ').', totals.etaf.toLocaleString('en-US')],
      ['Regression snapshot', 'Default-input outputs of every calculator against a stored snapshot, so an unintended change to a result blocks the release.', String(entries.length)],
      ['Property tests', 'Round trips, monotonicity, unit invariance and scaling laws across related calculators (tests/run_tests.js, section 3).', 'Suite-level']].map((r) => ({ cells: r })), 'Test suites run on every release') +
    '<h2>Results by division</h2>' + table(['Division', { t: 'Calculators', n: 1 }, { t: 'Reference vectors', n: 1 }, { t: 'Built-in tests', n: 1 }, { t: 'ETAF tests', n: 1 }, { t: 'Tests Passed', n: 1 }], Object.keys(byDiv).sort().map((k) => ({ th: true, cells: [k, String(byDiv[k].n), String(byDiv[k].v), String(byDiv[k].b), String(byDiv[k].t), byDiv[k].ok + ' of ' + byDiv[k].n] })), 'Test results by division') +
    '<h2>Defects found by the framework</h2><p>The first run of the boundary tests found two real defects, both fixed in release 1.99.155:</p><ul><li>Electricity Cost Planner accepted a slab limit of zero and then failed when it passed the value on. The limits now require a value above zero.</li><li>Point-by-Point Lighting stopped with an error when the mounting height was extremely large. It now returns the dash and out-of-range warning that other calculators use.</li></ul>' +
    '<h2>Run it yourself</h2><pre><code>node tools/etaf_build.js --check   # records, risk categories and status gate\nnode tests/run_tests.js            # full engine suite\nnode tests/etaf_test.js            # framework tests</code></pre>' +
    '<h2>Limits of testing</h2><ul><li>A test compares a result with a reference value. If the reference formula is wrong, the test is wrong with it. That is why a second-person formula check is a separate status.</li><li>Tests cannot show that an input suits a real installation.</li></ul>' + LINKS(2) + NOTE + '</main>';
  addPage('assurance/testing/', 'Testing and Validation Laboratory | Elecmetric', 'Automated reference, boundary and regression test results for every Elecmetric registry calculator, what each suite checks and what testing cannot establish.', main);
})();

/* ---------- Formula and standards library ---------- */
(function () {
  const rows = entries.slice().sort((a, b) => a.division < b.division ? -1 : a.division > b.division ? 1 : a.title < b.title ? -1 : 1).map((e) => ({ th: true, cells: [{ html: '<a href="../register/' + e.id + '/">' + esc(e.title) + '</a>' }, { html: '<code>' + esc(e.def.formula.replace(/\n/g, '; ').slice(0, 220)) + '</code>' }, refText(e), stdText(e)] }));
  const main = '<main id="main" class="w"><h1>Formula and Standards Library</h1><p class="ab-tag">Where each formula comes from and which standard applies</p>' + crumbs(2).replace('Technical Assurance Centre</a>', 'Technical Assurance Centre</a> &rsaquo; Formulas and standards') +
    '<p>Layer 4 of the framework. ' + totals.stdScreened + ' calculators have a standard and edition identified from public scope information. ' + totals.stdNA + ' are justified as Not applicable because they implement a textbook identity, conversion or user-defined calculation. <strong>Clause-by-clause review against controlled editions: 0 completed.</strong> Where a reference reads "not yet recorded", the exact chapter, equation or clause still has to be added.</p>' +
    table(['Calculator', 'Formula', 'Source', 'Standard and edition'], rows, 'Formulas, sources and standards') + LINKS(2) + NOTE + '</main>';
  addPage('assurance/formula-standards/', 'Formula and Standards Library | Elecmetric', 'Formula, source reference, standard and edition for every Elecmetric registry calculator, with the status of standards review and what remains unchecked.', main);
})();

/* ---------- Reviewers ---------- */
(function () {
  const rp = related, PRV = peerReviews[entries[0].id] || { reviewer: 'None recorded', qualification: '', relationship_to_elecmetric: '', date: 'not recorded', next_review: 'not recorded' };
  const main = '<main id="main" class="w"><h1>Technical Reviewers</h1><p class="ab-tag">Who has checked what, and how they relate to Elecmetric</p>' + crumbs(2).replace('Technical Assurance Centre</a>', 'Technical Assurance Centre</a> &rsaquo; Reviewers') +
    '<p>This page lists authors and reviewers with their affiliation. A reviewer appears against a calculator only after a record is on file. An internal reviewer is described as internal, never as independent.</p>' +
    '<h2>Authors</h2><p>Calculators are authored by the Elecmetric project.</p>' +
    '<h2>Internal technical reviewers</h2><p><strong>' + esc(PRV.reviewer) + '</strong>, ' + esc(PRV.qualification) + '. ' + esc(PRV.relationship_to_elecmetric) + '. Technical Peer-Reviewed holds for ' + stat.peerReviewed + ' of ' + totals.registry + ' calculators. Review date ' + esc(PRV.date) + '; next review date ' + esc(PRV.next_review) + '.</p>' +
    '<h2>Related-party review, disclosed</h2><p>On ' + esc(rp.date) + ' one review was completed by a person related to the owner, who holds an academic degree and supplied no professional registration. It covered 62 entries and returned "approved with conditions", with re-review required on all 62. It is <strong>not independent</strong>, it changed no status, and it is not counted as peer review. Its findings were applied to the calculator wording and warnings where they did not need controlled standards; the open items are listed in the repository record.</p>' +
    '<h2>How a reviewer is recorded</h2><ul><li>Name, qualification, affiliation and relationship to Elecmetric.</li><li>The calculator and its fingerprint, so the review stays tied to the exact formula and code reviewed.</li><li>Date and outcome. "Approved with conditions" does not award a status.</li></ul>' + LINKS(2) + NOTE + '</main>';
  addPage('assurance/reviewers/', 'Technical Reviewers | Elecmetric', 'Authors and internal technical reviewers for Elecmetric calculators, with affiliation and relationship disclosed, review dates, and how a review is recorded.', main);
})();

/* ---------- Revision history ---------- */
(function () {
  const main = '<main id="main" class="w"><h1>Quality and Revision History</h1><p class="ab-tag">Verification-relevant changes, corrections and reported errors</p>' + crumbs(2).replace('Technical Assurance Centre</a>', 'Technical Assurance Centre</a> &rsaquo; Revision history') +
    '<p>Every change that affects verification evidence is recorded here: a corrected calculator, a reported error, a new test layer or a status change. Release-level changes are in the <a href="../../changelog/">changelog</a>. To report a suspected error use <a href="../../report-error/">Report an error</a>.</p>' +
    table(['Date', 'Type', 'Change'], revisions.entries.map((r) => ({ cells: [r.date, r.type, { html: '<strong>' + esc(r.title) + '.</strong> ' + esc(r.detail) }] })), 'Revision history') +
    '<p>Release 1.99.155 also corrected two defects found by the new boundary tests (Electricity Cost Planner and Point-by-Point Lighting). See <a href="../testing/">Testing and validation</a>.</p>' + LINKS(2) + NOTE + '</main>';
  addPage('assurance/revision-history/', 'Quality and Revision History | Elecmetric', 'Verification-relevant changes to Elecmetric calculators: corrections, reported errors, new test layers and status changes, newest first.', main);
})();

/* ---------- Sitemap and manifest ---------- */
/* The 245 per-calculator verification records are for users, not search: they are noindex and kept out of the sitemap (search audit 11 Dec 2026, finding 4). */
const isRecord = (p) => /^assurance\/register\/[a-z0-9-]+\/$/.test(p);
const manifest = pages.filter((p) => !isRecord(p)).map((p) => BASE + '/' + p);
put('tools/etaf/pages_manifest.json', JSON.stringify({ _readme: 'Public URLs written by tools/etaf_build.js. tools/build_pages.js adds them to the sitemap.', urls: manifest, noindexRecords: pages.filter(isRecord).map((p) => BASE + '/' + p) }, null, 1) + '\n');
const smPath = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(smPath)) {
  let sm = fs.readFileSync(smPath, 'utf8');
  const lines = sm.split('\n').filter((l) => l.indexOf('<loc>' + BASE + '/assurance/') < 0);
  const at = lines.findIndex((l) => l.indexOf('<loc>' + BASE + '/technical-review-policy/</loc>') >= 0);
  if (at >= 0) { lines.splice(at + 1, 0, ...manifest.map((u) => '  <url><loc>' + u + '</loc></url>')); put('sitemap.xml', lines.join('\n')); }
  else notes.push('sitemap.xml has no technical-review-policy entry; assurance URLs not added');
}

/* ---------- Write or check ---------- */
const stale = [];
Object.keys(outputs).forEach((rel) => { const f = path.join(ROOT, rel); const cur = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; if (cur !== outputs[rel]) stale.push(rel); });
const listDir = (rel, re) => { const d = path.join(ROOT, rel); return fs.existsSync(d) ? fs.readdirSync(d).filter((n) => re.test(n)).map((n) => rel + '/' + n) : []; };
const orphans = listDir('docs/ecvr', /\.md$/).filter((r) => !outputs[r]).concat(listDir('assurance/register', /^[a-z0-9-]+$/).filter((r) => !outputs[r + '/index.html']));
if (CHECK) {
  stale.forEach((r) => problems.push('stale generated file (run node tools/etaf_build.js): ' + r));
  orphans.forEach((r) => problems.push('orphan generated file for a calculator that no longer exists: ' + r));
} else if (!problems.length) {
  stale.forEach((rel) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, outputs[rel]); });
  orphans.forEach((r) => fs.rmSync(path.join(ROOT, r), { recursive: true, force: true }));
}
notes.forEach((n) => console.log('NOTE ' + n));
if (problems.length) { console.error('ETAF ' + (CHECK ? 'check' : 'build') + ' FAILED: ' + problems.length + ' problem(s)'); problems.slice(0, 40).forEach((p) => console.error('  ' + p)); process.exit(1); }
console.log('ETAF ' + (CHECK ? 'check passed' : 'build done') + ': ' + totals.tools + ' tools classified (' + byCls.A + ' A, ' + byCls.B + ' B, ' + byCls.C + ' C); ' + entries.length + ' records; statuses ' + L.STATUS.map((s) => s.label + ' ' + stat[s.key]).join(', ') + (CHECK ? '' : '; ' + stale.length + ' files written'));
