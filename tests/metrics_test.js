/* Tests for tools/metrics_engine.js (Distance Platform, Mode 06, Advanced Distance Metrics) against tests/metrics_vectors.json
   (independent: gen_metrics_vectors.py, fractions, sympy.factorint, mpmath at 120 digits) and the example in the Distance Calculator CEO decision note. */
const M = require('../tools/metrics_engine.js'), V = require('./metrics_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const C = (a, b, p, k) => M.calc({ a: a, b: b, p: p, precision: k });
const radText = (a, b, q) => { if (a === '0') return '0'; if (b === '1') return q === '1' ? a : a + '/' + q; const core = (a === '1' ? '' : a) + '\u221a' + b; return q === '1' ? core : '(' + core + ')/' + q; };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.notes, r.warnings, r.summary, r.verify.map((v) => v[0])]));
for (const c of V.cases) {
  const t = '[' + c.a + ' | ' + c.b + ' p=' + c.p + ' k=' + c.k + ']'.slice(0, 120), r = C(c.a, c.b, c.p, c.k);
  if (!r.ok) { bad(t + ' rejected: ' + r.error); continue; }
  eq(r.raw.q, c.rawQ, 'sum of squares ' + t); eq(r.raw.man, c.rawMan, 'Manhattan exact ' + t); eq(r.raw.che, c.rawChe, 'Chebyshev exact ' + t);
  eq(r.eu.rad.a + ',' + r.eu.rad.b + ',' + r.eu.rad.q, c.rad.join(), 'Euclidean radical ' + t); eq(r.eu.exact.replace(/\u2212/g, '-'), radText(...c.rad), 'radical text ' + t); eq(r.eu.dec, c.eu, 'Euclidean decimal ' + t); eq(r.eu.rational, c.euRational, 'Euclidean exactness ' + t);
  eq(r.man.dec, c.man, 'Manhattan decimal ' + t); eq(r.che.dec, c.che, 'Chebyshev decimal ' + t); eq(r.mink.dec, c.mink, 'Minkowski decimal ' + t); eq(r.mink.isExact, c.minkExact, 'Minkowski exactness ' + t);
  if (c.rawS !== undefined) eq(r.raw.S, c.rawS, 'Minkowski sum ' + t);
  eq(r.verifyOk, true, 'checks ' + t); eq(clean(r), true, 'no undefined or NaN text ' + t); eq(r.metrics.length, 4, 'four metrics'); eq(r.convergence.length, 11, 'convergence table');
  eq(r.convergence[0].dec, c.man, 'p = 1 row is Manhattan ' + t); eq(r.convergence[10].dec, c.che, 'p = \u221e row is Chebyshev ' + t); eq(r.steps.length >= 5, true, 'working ' + t);
}
for (const [a, b, p, f] of V.err) { const r = C(a, b, p, 4); const t = '[' + a.slice(0, 20) + ' | ' + b.slice(0, 20) + ' p=' + p + ']'; eq(r.ok, false, 'must refuse ' + t); eq(r.field, f, 'field ' + t); eq(typeof r.error === 'string' && r.error.length > 8, true, 'message ' + t); eq(r.empty === undefined, true, 'not an empty hint ' + t); }
eq(M.calc({ a: '', b: '', p: '3' }).empty, true, 'blank is an empty hint'); for (const k of V.bad_prec) eq(C('1,2', '3,4', '3', k).ok, false, 'bad precision ' + k);
/* the CEO note: P1 = (1, 2), P2 = (4, 6) */
let r = C('1, 2', '4, 6', '3', 4); eq(r.metrics[0].dec, '5', 'Euclidean 5'); eq(r.metrics[1].dec, '7', 'Manhattan 7'); eq(r.metrics[2].dec, '4', 'Chebyshev 4'); eq(r.metrics[3].dec, '4.4979', 'Minkowski p = 3 is 4.4979'); eq(r.metrics[3].exact, '\u221b(91)', 'exact radicand 91'); eq(r.metrics[0].exact, '5', 'Euclidean exact'); eq(r.metrics[3].name, 'Minkowski, p = 3', 'name');
eq(r.convergence.map((c) => c.p + ':' + c.dec).join(' '), '1:7 1.5:5.5843 2:5 3:4.4979 4:4.2846 5:4.1740 10:4.0220 20:4.0006 50:4.0000 100:4.0000 \u221e:4', 'convergence of Minkowski towards Chebyshev');
r = C('0,0', '3,4', 'inf', 4); eq(r.metrics[3].dec, '4', 'p = infinity'); eq(r.metrics[3].name, 'Minkowski, p = \u221e', 'infinity label'); r = C('0,0', '3,4', '0.5', 4); eq(r.warnings.length, 1, 'p below 1 warns'); eq(r.pBelowOne, true, 'flag'); eq(r.verifyOk, true, 'p below 1 still verified'); eq(C('0,0', '3,4', '3', 4).warnings.length, 0, 'no warning for p = 3');
r = C('(1, 2)', '[4; 6]', '3', 4); eq(r.ok && r.metrics[3].dec, '4.4979', 'brackets and semicolons are accepted'); r = C('1 2 3', '4 6 8', '2', 4); eq(r.n, 3, 'space separated 3D'); r = C('5', '2', '3', 4); eq(r.n, 1, 'one dimension'); eq(r.metrics.map((m) => m.dec).join(), '3,3,3,3', 'all metrics equal in 1D');
r = C('0, 0', '0, 0', '3', 4); eq(r.same, true, 'identical points'); eq(r.metrics.map((m) => m.dec).join(), '0,0,0,0', 'all zero'); eq(r.verifyOk, true, 'identical verified');
r = C('0, 0', '1e300, 1e300', '3', 4); eq(r.ok && r.verifyOk, true, 'huge coordinates'); r = C('0, 0', '1e-300, 2e-300', '3', 4); eq(r.ok && r.verifyOk, true, 'tiny coordinates');
r = C('0,0', '3,4', '', 4); eq(r.ok, false, 'blank p refused'); eq(M.calc({ a: '0,0', b: '3,4', precision: 4 }).metrics[3].name, 'Minkowski, p = 3', 'default p is 3');
/* properties: ordering, homogeneity, symmetry, translation, scaling */
let seed = 17; const rnd = (m) => { seed = (seed * 48271) % 2147483647; return seed % m; };
for (let i = 0; i < 250; i++) {
  const dim = 1 + rnd(6), a = Array.from({ length: dim }, () => rnd(401) - 200), b = Array.from({ length: dim }, () => rnd(401) - 200), p = ['1', '2', '3', '5', '7', '1.5', '2.5'][rnd(7)], base = C(a.join(','), b.join(','), p, 8), sw = C(b.join(','), a.join(','), p, 8), tr = C(a.map((x) => x + 13).join(','), b.map((x) => x + 13).join(','), p, 8), sc = C(a.map((x) => x * 3).join(','), b.map((x) => x * 3).join(','), p, 8);
  eq(sw.mink.dec, base.mink.dec, 'symmetry'); eq(tr.mink.dec, base.mink.dec, 'translation invariance'); eq(base.verifyOk && sw.verifyOk && sc.verifyOk, true, 'checks hold');
  if (!base.same) { const cn = Number(base.che.dec), mn = Number(base.man.dec), eu = Number(base.eu.dec), mk = Number(base.mink.dec); eq(cn <= eu + 1e-7 && eu <= mn + 1e-7, true, 'Chebyshev \u2264 Euclidean \u2264 Manhattan'); eq(mk >= cn - 1e-7 && mk <= mn + 1e-7, true, 'Minkowski between Chebyshev and Manhattan'); const ratio = Number(sc.mink.dec) / mk; eq(Math.abs(ratio - 3) < 1e-6, true, 'homogeneity: scaling the points by 3 scales the distance by 3'); }
}
const t0 = Date.now(); C(Array(20).fill('0').join(','), Array.from({ length: 20 }, (_, i) => String(i + 1.5)).join(','), '7/3', 12); eq(Date.now() - t0 < 1500, true, '20 dimensions with a fractional p finish in time');
console.log(fail ? fail + ' FAILED of ' + n : 'metrics: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
