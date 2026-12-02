/* Tests for tools/combo_engine.js (Mode 08, combinatorial probability) against tests/prob_vectors.json
   (independent: tools/gen_prob_vectors.py, Python fractions.Fraction, math.comb, itertools brute force, convolution)
   and the built page calculators/combinatorial-probability-calculator/index.html. Run: node tests/prob_test.js */
const C = require('../tools/combo_engine.js'), V = require('./prob_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 80) + ', expected ' + String(b).slice(0, 80)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const num = (s) => { const m = /^([\d.]+) × 10\^(-?\d+)$/.exec(s); return m ? parseFloat(m[1]) * Math.pow(10, +m[2]) : parseFloat(s); };
for (const c of V.cases) {
  const tag = '[' + JSON.stringify(c.in).slice(0, 70) + ']', x = C.solveProb(c.in);
  if (!x.ok) { bad(tag + ' rejected: ' + x.error); continue; }
  ok(BigInt(x.num) * BigInt(c.den) === BigInt(c.num) * BigInt(x.den), 'exact fraction ' + tag);
  if (x.reducedFrac) { eq(x.num, c.num, 'reduced numerator ' + tag); eq(x.den, c.den, 'reduced denominator ' + tag); }
  const dv = num(x.decimal); ok(Math.abs(dv - c.f) <= Math.abs(c.f) * 1e-10 + 1e-300, 'decimal ' + tag + ' ' + x.decimal + ' vs ' + c.f);
  const pv = parseFloat(x.percent); ok(Math.abs(pv - c.f * 100) <= Math.abs(c.f * 100) * 1e-6 + 1e-12 || /×/.test(x.percent), 'percent ' + tag + ' ' + x.percent);
  eq(x.verifyOk, true, 'self-checks ' + tag + ' ' + JSON.stringify(x.verify.filter((v) => !v[1]).map((v) => v[0])));
  ok(x.steps.length >= 3 && x.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([x.steps, x.sentence, x.fraction, x.decimal, x.percent, x.oneIn, x.oddsFor, x.complement])), 'no undefined text ' + tag);
  ok(BigInt(x.eventCount) <= BigInt(x.totalCount), 'event count within total ' + tag);
  if (x.dist) { ok(x.dist.length >= 1 && x.dist.length <= C.ROWS_SHOWN, 'rows shown ' + tag); if (x.distTotalRows <= C.ROWS_SHOWN) { let t = 0n, h = 0n; x.dist.forEach((r) => { t += BigInt(r.count); if (r.hit) h += BigInt(r.count); }); eq(t, x.totalCount, 'listed counts sum to total ' + tag); eq(h, x.eventCount, 'highlighted counts sum to event ' + tag); } }
}
for (const d of Object.keys(V.thresholds)) eq(C.solveProb({ kind: 'birthday', a: '5000', b: d }).threshold, V.thresholds[d], 'birthday 50% threshold for ' + d + ' days');
for (const [m, f, s, c, t] of V.brute) { const x = C.solveProb({ kind: 'dice', a: String(m), b: String(f), c: String(s), ev: 'eq' }); eq(x.eventCount, c, 'dice itertools ' + m + 'd' + f + ' sum ' + s); eq(x.totalCount, t, 'dice total'); }
for (const [N, K, nn, k, c, t] of V.hbrute) { const x = C.solveProb({ kind: 'hyper', a: String(N), b: String(K), c: String(nn), d: String(k), ev: 'eq' }); eq(x.eventCount, c, 'hyper itertools ' + [N, K, nn, k]); eq(x.totalCount, t, 'hyper total'); }
V.err.forEach(([q]) => { const r = C.solveProb(q); eq(r.ok, false, 'must refuse ' + JSON.stringify(q)); ok(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, 'message for ' + JSON.stringify(q)); });
V.empty.forEach((q) => { const r = C.solveProb(q); ok(r.ok === false && r.empty === true && (r.hint || '').length > 20, 'hint for empty ' + JSON.stringify(q)); });
// formatting
eq(C.fmtDec(1n, 3n, 12), '0.333333333333', 'fmtDec 1/3'); eq(C.fmtDec(1n, 1n, 12), '1', 'fmtDec 1'); eq(C.fmtDec(0n, 5n, 12), '0', 'fmtDec 0'); eq(C.fmtDec(1n, 13983816n, 6), '7.15112 × 10^-8', 'fmtDec tiny'); eq(C.fmtDec(2n, 3n, 4), '0.6667', 'fmtDec rounding'); eq(C.fmtDec(999n, 1000n, 2), '1', 'fmtDec carry'); eq(C.fmtPct(1n, 8n), '12.5%', 'percent');
eq(C.solveProb({ kind: 'ratio', a: '4', b: '52' }).fraction, '1 / 13', 'ratio reduced'); eq(C.solveProb({ kind: 'hyper', a: '49', b: '6', c: '6', d: '6' }).den, '13983816', 'lottery denominator');
eq(C.solveProb({ kind: 'binom', a: '10', b: '25%', c: '2' }).fraction, C.solveProb({ kind: 'binom', a: '10', b: '1/4', c: '2' }).fraction, 'percent equals fraction'); eq(C.solveProb({ kind: 'dice', a: '2', b: '6', c: '7' }).fraction, '1 / 6', 'two dice sum 7');
ok(C.solveProb({ kind: 'dice', a: '2', b: '6', c: '7', ev: 'ge' }).dist.filter((r) => r.hit).length === 6, 'ge highlights sums 7..12'); eq(C.solveProb({ kind: 'birthday', a: '23', b: '' }).params.days, 365, 'default 365 days');
const pg = path.join(__dirname, '../calculators/combinatorial-probability-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>Combinatorial Probability Calculator<\/title>/.test(h), 'page title'); ok(['ns-kind', 'ns-a', 'ns-b', 'ns-c', 'ns-d', 'ns-ev'].every((i) => h.indexOf('id="' + i + '"') > 0), 'inputs present'); ok(h.indexOf('COMBO') > 0, 'engine inlined');
  ok(h.indexOf('18,472 / 54,145') > 0, 'worked example calculated by the engine'); ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in page text');
  ok(!/\(coming\)/.test(h), 'no coming-soon mode left in the strip'); ok((h.match(/<h1/g) || []).length === 1, 'one h1'); ok((h.match(/class="chip(?: on)?" href="\.\.\//g) || []).length >= 8, 'all eight modes linked');
} else bad('built page missing');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
