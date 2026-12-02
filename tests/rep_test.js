/* Tests for tools/combo_engine.js solveRep (Permutation & Combination Calculator, Mode 03, with repetition) against tests/rep_vectors.json
   (independent: tools/gen_rep_vectors.py, Python n ** r, math.comb and itertools.product / combinations_with_replacement), the CEO note's fixed cases and the built page
   calculators/permutation-combination-with-repetition/index.html. Run: node tests/rep_test.js */
const C = require('../tools/combo_engine.js'), V = require('./rep_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 80) + ', expected ' + String(b).slice(0, 80)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (a, b, w) => C.solveRep({ n: String(a), r: String(b), which: w });
for (const [N, R, p, c] of V.cases) {
  const tag = '[n=' + N + ', r=' + R + ']', x = S(N, R);
  if (!x.ok) { bad(tag + ' rejected: ' + x.error); continue; }
  eq(x.perm, p, 'n^r ' + tag); eq(x.comb, c, 'C(n+r-1,r) ' + tag); eq(x.permDigits, p.length, 'perm digits ' + tag); eq(x.combDigits, c.length, 'comb digits ' + tag);
  eq(x.compare[2][2], p, 'compare n^r ' + tag); eq(x.compare[3][2], c, 'compare crep ' + tag); eq(x.verifyOk, true, 'self-checks ' + tag);
  eq(x.permGrouped.replace(/,/g, ''), p, 'grouping ' + tag);
  ok(x.steps.length >= 3 && x.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([x.steps, x.sentence, x.compare])), 'no undefined or NaN text ' + tag);
  eq(S(N, R, 'perm').comb, c, 'which=perm still exact ' + tag);
}
for (const [N, R, p, c] of V.brute) { const x = S(N, R); eq(x.perm, p, 'itertools.product ' + N + ',' + R); eq(x.comb, c, 'combinations_with_replacement ' + N + ',' + R); if (c > 0 && c <= 24) eq(x.previewComb.length, c, 'every multiset listed ' + N + ',' + R); if (p > 0 && p <= 24) eq(x.previewPerm.length, p, 'every word listed ' + N + ',' + R); }
V.err.forEach(([a, b]) => { const r = S(a, b); eq(r.ok, false, 'must refuse [' + a + ', ' + b + ']'); ok(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, 'message for [' + a + ', ' + b + ']'); });
V.empty.forEach(([a, b]) => { const r = S(a, b); ok(r.ok === false && typeof (r.error || r.hint) === 'string', 'empty input flagged [' + a + ', ' + b + ']'); });
// CEO note: 5^3 = 125, C(7,3) = 35; n = 10, r = 3: 1,000 and 220
eq(S(5, 3).perm, '125', '5^3'); eq(S(5, 3).comb, '35', 'C(7,3)'); eq(S(10, 3).perm, '1000', '10^3'); eq(S(10, 3).comb, '220', 'C(12,3)');
eq(S(10, 3).compare.map((c) => c[2]).join(','), '720,120,1000,220', 'four-way table for n = 10, r = 3');
eq(S(2, 32).perm, '4294967296', '2^32'); eq(S(0, 0).perm, '1', '0^0 = 1 (empty pick)'); eq(S(0, 5).comb, '0', 'no item types'); eq(S(3, 0).comb, '1', 'r = 0'); eq(S('1,0', '2').ok, true, 'thousand-style separators accepted');
eq(S(3, 5).compare[0][2], '0', 'no-repetition count is 0 when r > n'); eq(S(5, 3, 'comb').steps.some((s) => /n\^r|Ordered picks/.test(s)), false, 'comb-only working omits ordered text'); eq(S(5, 3, 'perm').sentence, '5^3 = 125', 'perm-only sentence'); eq(S(5, 3).sentence, '5^3 = 125 · C(7, 3) = 35', 'both sentence');
eq(S(2, 3).previewPerm.join(','), 'AAA,AAB,ABA,ABB,BAA,BAB,BBA,BBB', '2^3 words'); eq(S(3, 2).previewComb.join(','), 'AA,AB,AC,BB,BC,CC', 'multisets of 2 from 3'); eq(S(100, 20).previewPerm, null, 'no preview for huge counts');
ok(S(5, 3).verify.length >= 6 && S(5, 3).verify.every((c) => c[1] === true), 'at least six checks, all passing');
const pg = path.join(__dirname, '../calculators/permutation-combination-with-repetition/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>Permutation &amp; Combination With Repetition/.test(h), 'page title'); ok(h.indexOf('id="ns-n"') > 0 && h.indexOf('id="ns-r"') > 0 && h.indexOf('id="ns-w"') > 0, 'inputs present'); ok(h.indexOf('solveRep') > 0, 'engine inlined');
  ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in page text'); ok(/href="\.\.\/combinatorial-probability-calculator\//.test(h), 'mode strip links to Mode 08');
  ok((h.match(/<h1/g) || []).length === 1, 'one h1'); ok(h.indexOf('href="../permutation-calculator/"') > 0 && h.indexOf('href="../combination-calculator/"') > 0, 'links Modes 01 and 02'); ok(h.indexOf('5^3 = <b>125</b>') > 0 && h.indexOf('C(7, 3) = <b>35</b>') > 0, 'worked examples calculated by the engine');
} else bad('built page missing: run node tools/rep_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
