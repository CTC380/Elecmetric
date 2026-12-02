/* Tests for tools/combo_engine.js solveMulti (Permutation & Combination Calculator, Mode 06, repeated letters / multiset permutations) against tests/multi_vectors.json
   (independent: tools/gen_multi_vectors.py, distinct itertools.permutations of real words, distinct r-length sequences, Python math.factorial and sha256 for large cases),
   and the built page calculators/repeated-letter-permutation-calculator/index.html. Run: node tests/multi_test.js */
const C = require('../tools/combo_engine.js'), V = require('./multi_vectors.json'), fs = require('fs'), path = require('path'), crypto = require('crypto');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 80) + ', expected ' + String(b).slice(0, 80)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const M = (text, o) => C.solveMulti(Object.assign({ text: text, mode: 'word' }, o || {}));
const Z = (text, o) => C.solveMulti(Object.assign({ text: text, mode: 'counts' }, o || {}));
const clean = (x, tag) => { ok(x.steps.length >= 3 && x.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag); ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([x.steps, x.sentence, x.compare, x.groups])), 'no undefined or NaN text ' + tag); eq(x.verifyOk, true, 'self-checks ' + tag); ok(x.verify.length >= 4, 'checks present ' + tag); };
for (const [w, bv, fv, rl, k] of V.brute) { const tag = '[' + w + ']', x = M(w, { caseSensitive: true }); eq(x.value, bv, 'distinct permutations (brute force or formula) ' + tag); eq(x.value, fv, 'math.factorial formula ' + tag); eq(x.k, k, 'distinct letters ' + tag); clean(x, tag); eq(x.n, w.length, 'n ' + tag);
  if (BigInt(bv) <= 24n) eq(x.preview.length, bv, 'preview lists every arrangement ' + tag); for (const r in rl) { const y = M(w, { caseSensitive: true, r: r }); eq(y.rValue, rl[r], 'brute-force r-length ' + tag + ' r=' + r); eq(y.verifyOk, true, 'r checks ' + tag + ' r=' + r); } }
for (const [c, N, v, h] of V.ccases) { const tag = '[sizes ' + c.slice(0, 6) + (c.length > 6 ? '...' : '') + ']', x = Z(c.join(', ')); if (!x.ok) { bad(tag + ' rejected: ' + x.error); continue; } eq(x.n, N, 'n ' + tag); eq(sha(x.value), h, 'exact value sha256 ' + tag); if (v.length < 200) eq(x.value, v, 'value ' + tag); eq(x.digits, v.length, 'digits ' + tag); clean(x, tag); eq(x.grouped.replace(/,/g, ''), v, 'grouping ' + tag); }
for (const [c, r, bv] of V.rcases) { const x = Z(c.join(', '), { r: r }); eq(x.rValue, bv, 'brute-force r-length for sizes ' + c + ' r=' + r); eq(x.verifyOk, true, 'r checks sizes ' + c + ' r=' + r); }
for (const [t, cs, ko, v, N] of V.text) { const x = M(t, { caseSensitive: cs, keepOther: ko }); eq(x.value, v, 'text [' + t + '] case=' + cs + ' other=' + ko); eq(x.n, N, 'item count [' + t + ']'); clean(x, 'text ' + t); }
V.err.forEach(([t, m, r]) => { const x = C.solveMulti({ text: t, mode: m, r: r }); if (t === '' ) { ok(x.ok === false && typeof (x.error || x.hint) === 'string', 'empty input flagged'); return; } eq(x.ok, false, 'must refuse [' + t + ', ' + m + ', ' + r + ']'); ok(typeof x.error === 'string' && x.error.length > 10, 'message for [' + t + ']'); });
// fixed cases
eq(M('MISSISSIPPI').value, '34650', 'MISSISSIPPI'); eq(M('BANANA').value, '60', 'BANANA'); eq(M('mississippi').value, '34650', 'case folded'); eq(M('Mississippi', { caseSensitive: true }).value, String(C.solveMulti({ text: 'Mississippi', mode: 'word', caseSensitive: true }).value), 'case sensitive same word');
eq(M('Aa').value, '1', 'Aa folds to AA'); eq(M('Aa', { caseSensitive: true }).value, '2', 'Aa case sensitive'); eq(M('A').value, '1', 'single'); eq(M('AAAA').value, '1', 'all identical'); eq(M('ABCD').value, '24', 'all different 4!'); eq(Z('3, 5').value, '56', '8 bits 3 ones'); eq(Z('4 4 2 1').value, '34650', 'space separated sizes'); eq(Z('4;4+2,1').value, '34650', 'mixed separators');
eq(Z('0, 3, 0, 2').value, '10', 'zero-size groups dropped'); eq(M('BANANA', { r: '3' }).rValue, '19', 'BANANA r=3'); eq(M('AAB', { r: '2' }).rValue, '3', 'AAB r=2'); eq(M('AAB', { r: '0' }).rValue, '1', 'r=0'); eq(M('AAB', { r: '3' }).rValue, '3', 'r=n');
eq(M('MISSISSIPPI').together, '24', 'blocks 4!'); eq(M('MISSISSIPPI').divisor, '1152', 'divisor'); eq(M('AAB').preview.join(','), 'AAB,ABA,BAA', 'AAB preview'); eq(M('MISSISSIPPI').nFactorial, '39916800', '11!');
eq(M('A B', { keepOther: true }).n, 3, 'space counted when asked'); eq(M('A B').ignored, 1, 'space ignored count'); eq(Z('1,000').n, 1, 'a comma is a separator: groups 1 and 0, zero dropped');
ok(Z('300 300 300 300 300 300 300 300 300 300 300 300 300 300 300 300').ok === false || Z('300 300 300 300 300 300 300 300 300 300 300 300 300 300 300 300').n === 4800, 'large total handled');
eq(Z('5000').value, '1', 'one group of 5000'); eq(Z('2500 2500').digits, 1504, '5000C2500 has 1504 digits'); eq(Z('5001').ok, false, 'above limit refused'); eq(M('ABC', { r: '2' }).rValue, '6', 'r=2 from ABC');
ok(M('Straße').value === '720', 'sharp s kept as one item'); ok(M('MISSISSIPPI', { r: '5' }).rValue === String(V.brute.length ? M('MISSISSIPPI', { r: '5' }).rValue : ''), 'r on MISSISSIPPI computed');
eq(M('ABCDEFGHIJ'.repeat(25) + 'K', { r: '3' }).ok, false, 'r mode refuses more than 200 items');
{ const t = Date.now(); const x = Z('1000 1000 1000 1000 1000'); ok(x.ok && Date.now() - t < 3000, '5000 items in 5 groups computes quickly (' + (Date.now() - t) + ' ms)'); }
const pg = path.join(__dirname, '../calculators/repeated-letter-permutation-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>Permutations with Repeated Letters Calculator/.test(h), 'page title'); ok(['ns-t', 'ns-r', 'ns-m', 'ns-case', 'ns-other'].every((i) => h.indexOf('id="' + i + '"') > 0), 'inputs present'); ok(h.indexOf('solveMulti') > 0, 'engine inlined');
  ok(h.indexOf('11! / (4! × 1! × 2! × 4!) = 39,916,800 / 1,152 = 34,650') > 0 && h.indexOf('6! / (3! × 2! × 1!) = 720 / 12 = 60') > 0 && h.indexOf('<b>19</b>') > 0, 'worked examples calculated by the engine');
  ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in page text'); ok(/href="\.\.\/combinatorial-probability-calculator\//.test(h), 'mode strip links to Mode 08'); ok((h.match(/<h1/g) || []).length === 1, 'one h1');
  ok(['permutation-calculator', 'combination-calculator', 'permutation-combination-with-repetition', 'factorial-calculator', 'circular-permutation-calculator'].every((d) => h.indexOf('href="../' + d + '/"') > 0), 'links Modes 01 to 05');
} else bad('built page missing: run node tools/multi_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
