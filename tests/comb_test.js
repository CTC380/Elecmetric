/* Tests for tools/combo_engine.js solveComb (Permutation & Combination Calculator, Mode 02, nCr) against tests/perm_vectors.json
   (independent: tools/gen_perm_vectors.py, Python math.comb and an itertools.combinations brute-force count), the CEO note's fixed cases and the built page
   calculators/combination-calculator/index.html. Run: node tests/comb_test.js */
const C = require('../tools/combo_engine.js'), V = require('./perm_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 80) + ', expected ' + String(b).slice(0, 80)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (a, b) => C.solveComb({ n: String(a), r: String(b) });
for (const [N, R, nPr, dg, nCr, rep, crep] of V.cases) {
  const tag = '[' + N + 'C' + R + ']', x = S(N, R);
  if (!x.ok) { bad(tag + ' rejected: ' + x.error); continue; }
  eq(x.value, nCr, 'nCr ' + tag); eq(x.digits, nCr.length, 'digits ' + tag); eq(x.permutation, nPr, 'nPr ' + tag); eq(x.compare[0][2], nPr, 'compare nPr ' + tag);
  eq(x.compare[2][2], rep, 'compare n^r ' + tag); eq(x.compare[3][2], crep, 'compare C(n+r-1,r) ' + tag); eq(x.verifyOk, true, 'self-checks ' + tag);
  eq(x.sentence, N + 'C' + R + ' = ' + x.grouped, 'sentence ' + tag); eq(x.grouped.replace(/,/g, ''), nCr, 'grouping ' + tag);
  eq(S(N, N - R).value, nCr, 'symmetry ' + tag);
  ok(x.steps.length >= 3 && x.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([x.steps, x.sentence, x.compare, x.symmetry, x.ratioNote])), 'no undefined or NaN text ' + tag);
}
for (const [N, R, c] of V.brutec) { eq(S(N, R).value, c, 'brute force itertools ' + N + 'C' + R); if (c > 0 && c <= 24) eq(S(N, R).preview.length, c, 'preview lists every selection ' + N + 'C' + R); }
V.err.forEach(([a, b]) => { const r = S(a, b); eq(r.ok, false, 'must refuse [' + a + ', ' + b + ']'); ok(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, 'message for [' + a + ', ' + b + ']'); });
V.empty.forEach(([a, b]) => { const r = S(a, b); ok(r.ok === false && typeof (r.error || r.hint) === 'string', 'empty input flagged [' + a + ', ' + b + ']'); });
[[10, 3, '120'], [11, 2, '55'], [5, 3, '10'], [10, 0, '1'], [10, 10, '1'], [10, 7, '120'], [52, 5, '2598960']].forEach(([a, b, v]) => eq(S(a, b).value, v, 'CEO note ' + a + 'C' + b));
eq(S(5, 3).compare[2][2], '125', '5^3'); eq(S(5, 3).compare[3][2], '35', '5C3 with repetition'); eq(S(0, 0).value, '1', '0C0'); eq(S(1, 1).value, '1', '1C1');
eq(S(100, 50).value, '100891344545564193334812497256', '100C50 exact above 2^53'); eq(S('1,000', '3').value, '166167000', 'thousands separators'); eq(S(5000, 2500).digits, 1504, '5000C2500 digits');
eq(S(10, 3).symmetry, '10C3 = 10C7 = 120', 'symmetry line'); eq(S(5, 2).preview.join(','), 'AB,AC,AD,AE,BC,BD,BE,CD,CE,DE', '5C2 preview'); eq(S(100, 50).preview, null, 'no preview for huge counts');
ok(S(12, 5).verify.length >= 6 && S(12, 5).verify.every((c) => c[1] === true), 'at least six checks, all passing');
const pg = path.join(__dirname, '../calculators/combination-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>Combination Calculator nCr/.test(h), 'page title'); ok(h.indexOf('id="ns-n"') > 0 && h.indexOf('id="ns-r"') > 0, 'inputs present'); ok(h.indexOf('solveComb') > 0, 'engine inlined');
  ok(h.indexOf('10C3 = 10! / (3! × 7!) = (10 × 9 × 8) / (3 × 2 × 1) = 120') > 0, 'worked example text'); ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in page text');
  ok(/href="\.\.\/combinatorial-probability-calculator\//.test(h), 'mode strip links to Mode 08'); ok((h.match(/<h1/g) || []).length === 1, 'one h1'); ok(h.indexOf('href="../permutation-calculator/"') > 0, 'links Mode 01');
} else bad('built page missing: run node tools/comb_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
