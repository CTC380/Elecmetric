/* Tests for tools/combo_engine.js solveCirc (Permutation & Combination Calculator, Mode 05, circular permutations) against tests/circ_vectors.json
   (independent: tools/gen_circ_vectors.py, itertools brute force of distinct arrangements up to rotation and reflection, and a brute-force "k items adjacent in the circle" count,
   plus Python integer formulas for larger cases), and the built page calculators/circular-permutation-calculator/index.html. Run: node tests/circ_test.js */
const C = require('../tools/combo_engine.js'), V = require('./circ_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 80) + ', expected ' + String(b).slice(0, 80)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (a, r, k, t) => C.solveCirc({ n: String(a), r: r === undefined || r === '' ? '' : String(r), k: k === undefined || k === '' ? '' : String(k), type: t });
const clean = (x, tag) => { ok(x.steps.length >= 3 && x.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag); ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([x.steps, x.sentence, x.compare])), 'no undefined or NaN text ' + tag); eq(x.verifyOk, true, 'self-checks ' + tag); ok(x.verify.length >= 1, 'checks present ' + tag); };
for (const [N, R, c, b] of V.brute) { const tag = '[n=' + N + ', r=' + R + ']', x = S(N, R), y = S(N, R, '', 'bracelet'); eq(x.value, c, 'brute-force circular ' + tag); eq(y.value, b, 'brute-force bracelet ' + tag); clean(x, tag); clean(y, tag + ' bracelet');
  if (R >= 1 && BigInt(c) <= 24n) eq(x.preview.length, c, 'preview lists every circular arrangement ' + tag); if (R >= 1 && BigInt(b) <= 24n) eq(y.preview.length, b, 'preview lists every bracelet ' + tag); }
for (const [N, K, c, b] of V.tbrute) { const tag = '[n=' + N + ', k=' + K + ']'; eq(S(N, '', K).value, c, 'brute-force together ' + tag); eq(S(N, '', K, 'bracelet').value, b, 'brute-force together bracelet ' + tag); clean(S(N, '', K), tag); }
for (const [N, R, c, b] of V.cases) { const tag = '[n=' + N + ', r=' + R + ']', x = S(N, R), y = S(N, R, '', 'bracelet'); eq(x.value, c, 'circular ' + tag); eq(y.value, b, 'bracelet ' + tag); eq(x.digits, c.length, 'digits ' + tag); eq(x.grouped.replace(/,/g, ''), c, 'grouping ' + tag); clean(x, tag); clean(y, tag + ' bracelet'); }
for (const [N, K, c, b] of V.tcases) { const tag = '[n=' + N + ', k=' + K + ']'; eq(S(N, '', K).value, c, 'together ' + tag); eq(S(N, '', K, 'bracelet').value, b, 'together bracelet ' + tag); clean(S(N, '', K), tag); }
V.err.forEach(([a, r, k, t]) => { const x = S(a, r, k, t); eq(x.ok, false, 'must refuse [' + [a, r, k] + ']'); ok(typeof x.error === 'string' && x.error.length > 10 && x.empty !== true, 'message for [' + [a, r, k] + ']'); });
{ const x = S('', '', ''); ok(x.ok === false && typeof (x.error || x.hint) === 'string', 'empty input flagged'); }
ok(S(6).verify.length >= 4 && S(8, '', 3).verify.length >= 3, 'ordinary cases run at least four (circular) or three (together) checks');
// fixed cases
[[5, '24'], [6, '120'], [4, '6'], [3, '2'], [2, '1'], [1, '1'], [0, '1'], [8, '5040']].forEach(([a, v]) => eq(S(a).value, v, '(n-1)! for ' + a));
eq(S(6, '', '', 'bracelet').value, '60', '6 bracelet'); eq(S(10, 4).value, '1260', '10 choose 4 in a circle'); eq(S(10, 4, '', 'bracelet').value, '630', '10,4 bracelet'); eq(S(8, '', 3).value, '720', '8 with 3 together'); eq(S(8, '', 2).value, '1440', '8 with 2 together');
eq(S(8, '', 8).value, '5040', 'k = n is (n-1)!'); eq(S(8, '', 1).value, '5040', 'k = 1 is (n-1)!'); eq(S(4, 2).value, '6', '4,2'); eq(S(3, 1).value, '3', 'r = 1 gives n'); eq(S(3, 2).value, '3', '3,2');
eq(S(3, '', '', 'bracelet').value, '1', 'n=3 bracelet'); eq(S(2, '', '', 'bracelet').value, '1', 'n=2 bracelet not halved'); eq(S(1, '', '', 'bracelet').value, '1', 'n=1 bracelet');
eq(S('1,000', '5').value, String(C.perm(1000, 5) / 5n), 'thousands separators'); eq(S(5000).digits, 16322, '4999! digits'); eq(S(' 6 ').value, '120', 'spaces trimmed');
eq(S(4).preview.join(','), 'ABCD,ABDC,ACBD,ACDB,ADBC,ADCB', '4 items circular preview'); eq(S(4, '', '', 'bracelet').preview.join(','), 'ABCD,ABDC,ACBD', '4 items bracelet preview'); eq(S(8, '', 3).preview, null, 'no preview with together');
eq(S(100).preview, null, 'no preview for huge counts'); eq(S(5, 2, 2).ok, false, 'together needs everyone seated'); eq(S(5, '', 0).ok, false, 'k = 0 refused'); eq(S(5, '', 6).ok, false, 'k > n refused');
eq(S(6).compare.map((c) => c[2]).join(','), '720,120,60', 'comparison row for 6 (third row is always the bracelet count)'); eq(S(6, '', '', 'bracelet').compare.map((c) => c[2]).join(','), '720,120,60', 'comparison row for 6 bracelet');
const pg = path.join(__dirname, '../calculators/circular-permutation-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>Circular Permutation Calculator/.test(h), 'page title'); ok(['ns-n', 'ns-r', 'ns-k', 'ns-w'].every((i) => h.indexOf('id="' + i + '"') > 0), 'inputs present'); ok(h.indexOf('solveCirc') > 0, 'engine inlined');
  ok(h.indexOf('(6 − 1)! = 5! = 120') > 0 && h.indexOf('<b>60</b> distinct bracelets') > 0 && h.indexOf('<b>1,260</b>') > 0 && h.indexOf('<b>1,440</b>') > 0, 'worked examples calculated by the engine');
  ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in page text'); ok(/href="\.\.\/combinatorial-probability-calculator\//.test(h), 'mode strip links to Mode 08'); ok((h.match(/<h1/g) || []).length === 1, 'one h1');
  ok(['permutation-calculator', 'combination-calculator', 'permutation-combination-with-repetition', 'factorial-calculator'].every((d) => h.indexOf('href="../' + d + '/"') > 0), 'links Modes 01 to 04');
} else bad('built page missing: run node tools/circ_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
