/* Tests for NORM (tools/normal_engine.js) and ZS.solve (tools/zscore_engine.js, Z-Score Calculator Mode 01) against tests/zscore_vectors.json (independent: gen_zscore_vectors.py, mpmath + scipy) and fixed cases from the CEO note. */
const N = require('../tools/normal_engine.js'), Z = require('../tools/zscore_engine.js'), V = require('./zscore_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const rel = (a, b, tol, m) => { n++; const e = Math.abs(a - b), s = Math.max(Math.abs(b), 1e-300); if (!(e <= tol * s || e < 1e-300)) bad(m + ': ' + a + ' vs ' + b + ' (rel ' + (e / s).toExponential(2) + ')'); };

/* --- shared engine: cdf / sf / central / pdf at 1e-13 relative --- */
for (const [z, left, right, central, pdf] of V.cdf) {
  const tol = 1e-13;
  rel(N.cdf(z), Number(left), tol, 'cdf ' + z); rel(N.sf(z), Number(right), tol, 'sf ' + z);
  rel(N.central(z), Number(central), z === 0 ? 1 : (Math.abs(z) < 1e-6 ? 1e-9 : tol), 'central ' + z);
  rel(N.pdf(z), Number(pdf), 1e-14, 'pdf ' + z);
  rel(N.twoTail(z), 2 * Number(z < 0 ? left : right), 1e-12, 'twoTail ' + z);
}
for (const [z, l10] of V.logTail) rel(N.logTail10(z), Number(l10), 1e-12, 'logTail10 ' + z);
for (const [a, b, p] of V.between) rel(N.between(a, b), Number(p), 1e-11, 'between ' + a + ',' + b);
/* inverse: relative to the reference quantile, and a round trip */
for (const [p, z] of V.inv) {
  const pn = Number(p), zr = Number(z), g = N.invCdf(pn);
  rel(g, zr, 2e-13, 'invCdf ' + p);
  if (pn <= 0.5 && pn > 1e-300) rel(N.cdf(g), pn, 1e-12, 'cdf(invCdf(' + p + '))');
  if (pn < 1) rel(N.invSf(pn), -zr, 2e-13, 'invSf ' + p);
}
/* anchor values from the CEO note and NIST */
rel(N.cdf(1.5), 0.933193, 1e-6, 'Phi(1.5)'); rel(N.sf(1.5), 0.066807, 1e-5, 'Q(1.5)'); rel(N.twoTail(1.5), 0.133614, 1e-5, 'two-tail 1.5'); eq(N.cdf(0), 0.5, 'Phi(0)');
rel(N.cdf(1.96), 0.975002, 1e-6, 'Phi(1.96)'); rel(N.invCdf(0.95), 1.644854, 1e-6, 'z(0.95)'); rel(N.invCdf(0.975), 1.959964, 1e-6, 'z(0.975)');
rel(N.between(-1, 1), 0.682689, 1e-6, 'P(-1<Z<1)'); rel(N.between(1, 2), 0.135905, 1e-5, 'P(1<Z<2)'); rel(N.areaZeroTo(1.12), 0.36864, 1e-4, 'z-table 1.12');
eq(N.invCdf(0.5), 0, 'z(0.5)'); eq(N.invCdf(0), -Infinity, 'z(0)'); eq(N.invCdf(1), Infinity, 'z(1)'); ok(isNaN(N.invCdf(-0.1)) && isNaN(N.invCdf(1.1)) && isNaN(N.invCdf(NaN)), 'invCdf outside [0,1] is NaN');
ok(N.cdf(-8) > 0 && N.cdf(-37) > 0 && N.cdf(-39) === 0 || N.cdf(-39) < 1e-300, 'deep tail is not zeroed early'); ok(N.cdf(40) === 1 && N.sf(40) > 0 || N.sf(40) === 0, 'upper limit');
for (let z = -6; z <= 6; z += 0.37) rel(N.cdf(z) + N.sf(z), 1, 1e-15, 'cdf + sf = 1 at ' + z.toFixed(2)); /* tails sum to one */
for (let z = -6; z <= 6; z += 0.37) rel(N.cdf(z), N.sf(-z), 1e-15, 'symmetry ' + z.toFixed(2));

/* --- Mode 01 against the exact-rational vectors --- */
for (const e of V.solve) {
  const r = Z.solve({ x: e.x, mean: e.mean, sd: e.sd, kind: e.kind, decimals: e.dec }), m = [e.x, e.mean, e.sd, e.dec].join(' | ');
  if (!r.ok) { bad('solve refused ' + m + ': ' + r.error); continue; }
  const want = e.z.replace(/^-/, '\u2212'); const got = r.zSigned.replace(/^\+/, '');
  eq(got, (/^[-]?0(\.0*)?$/.test(e.z) ? e.z.replace('-', '') : want), 'z text ' + m);
  rel(r.z, Number(e.zfloat), 1e-15, 'z value ' + m); eq(r.zFraction, e.frac, 'fraction ' + m);
  if (e.left !== undefined && r.finite) { rel(r.probabilities.left.value, Number(e.left), 1e-12, 'left ' + m); rel(r.probabilities.right.value, Number(e.right), 1e-12, 'right ' + m); rel(r.probabilities.within.value, Number(e.within), 1e-12, 'within ' + m); }
}
/* --- fixed cases from the CEO note --- */
const S = (x, m, s, k, d) => Z.solve({ x: x, mean: m, sd: s, kind: k, decimals: d });
let r = S('85', '70', '10'); eq(r.zSigned, '+1.5000', 'z = 1.5'); eq(r.relation, 'above', 'above the mean'); eq(r.difference, '15', 'difference'); eq(r.probabilities.left.pct, '93.3193%', 'left %'); eq(r.probabilities.right.pct, '6.6807%', 'right %');
eq(r.probabilities.zeroTo.pct, '43.3193%', 'between 0 and z'); eq(r.probabilities.within.pct, '86.6386%', 'within'); eq(r.probabilities.outside.pct, '13.3614%', 'outside'); eq(r.probabilities.percentile.text, '93.3193rd percentile', 'percentile');
eq(r.probabilities.left.dec, '0.933193', 'left decimal'); eq(r.probabilities.right.dec, '0.066807', 'right decimal');
r = S('60', '70', '10'); eq(r.zSigned, '\u22121.0000', 'z = -1'); eq(r.relation, 'below', 'below the mean'); r = S('70', '70', '10'); eq(r.zSigned, '0.0000', 'z = 0'); eq(r.relation, 'at', 'at the mean'); eq(r.probabilities.left.pct, '50.0000%', 'z = 0 left');
r = S('0.3', '0.1', '0.1'); eq(r.zSigned, '+2.0000', '(0.3 - 0.1) / 0.1 is exactly 2'); eq(r.z, 2, 'exact double 2');
r = S('1', '0', '3'); eq(r.zFraction, '1/3', 'fraction 1/3'); eq(r.zSigned, '+0.3333', '1/3 rounds'); r = S('2', '0', '3'); eq(r.zSigned, '+0.6667', '2/3 rounds up');
r = S('0.00001', '0', '1', 'population', 2); eq(r.zSigned, '0.00', 'tiny positive z shows no sign'); ok(r.z > 0, 'tiny z kept');
r = S('1', '0', '1', 'sample'); eq(r.symbols.s, 's', 'sample symbol'); ok(r.notes.some((t) => /t-distribution/.test(t)), 'sample note'); r = S('1', '0', '1'); eq(r.symbols.s, '\u03c3', 'population symbol');
eq(S('85', '70', '0').ok, false, 'sd = 0 refused'); ok(/zero/.test(S('85', '70', '0').error), 'sd = 0 message'); eq(S('85', '70', '-10').ok, false, 'negative sd refused'); eq(S('85', '70', '').empty, true, 'missing sd is a hint');
for (const [x, m, s] of V.errs) { const q = S(x, m, s); eq(q.ok, false, 'refused ' + [x, m, s].join('|')); }
eq(S('85', '70', '10', 'population', 13).ok, false, 'decimals out of range'); eq(S('1,000', '900', '50').zSigned, '+2.0000', 'digit grouping'); eq(S('1,00,000', '90,000', '2,500').zSigned, '+4.0000', 'lakh grouping');
eq(S('1 1/2', '1/2', '1/2').zSigned, '+2.0000', 'mixed numbers'); eq(S('-3/4', '-1/4', '1/2').zSigned, '\u22121.0000', 'negative fractions'); eq(S('\u22125', '0', '1').zSigned, '\u22125.0000', 'unicode minus');
r = S('-200', '0', '1'); ok(r.ok && r.probabilities.left.dec.indexOf('10^-') > 0, 'extreme tail reported as a power of ten'); ok(r.probabilities.left.log10 < -8000, 'extreme log10');
r = S('1e200', '0', '1'); ok(r.ok && r.finite === false, 'astronomical z is flagged');

/* --- the built page, if present --- */
const pg = path.join(__dirname, '..', 'z-score-calculator.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>Z-Score Calculator/.test(h), 'page title'); ok(/Raw Score to Z-Score/.test(h), 'page mode name'); ok(h.indexOf('window.NORM') > 0 || h.indexOf('root.NORM') > 0, 'normal engine inlined'); ok(h.indexOf('root.ZS') > 0, 'z-score engine inlined');
  ok(!/https?:\/\/(?!www\.w3\.org|schema\.org)/.test(h.replace(/<a [^>]*>/g, '')), 'no external requests'); ok(/application\/ld\+json/.test(h), 'structured data');
}
console.log(fail ? fail + ' of ' + n + ' checks FAILED' : 'zscore_test: all ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
