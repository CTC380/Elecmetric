/* Tests for QP.analyse (tools/quantile_engine.js, Statistics Mode 05) against tests/quantile_vectors.json
   (independent: gen_quantile_vectors.py, exact fractions + numpy cross-check) and known textbook cases, plus the built page. */
/* the suite adds its own header, footer, security policy and Google Tag Manager to the page; the checks below are about the calculator's own code */
function OWN(p) { return p.replace(/<!--em-hd:start-->[\s\S]*?<!--em-hd:end-->/, '').replace(/<!--em-ft:start-->[\s\S]*?<!--em-ft:end-->/, '').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').replace(/<script async src="https:\/\/www\.googletagmanager\.com[^>]*><\/script><script>[\s\S]*?<\/script>/, ''); }
const QP = require('../tools/quantile_engine.js'), V = require('./quantile_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const rs = (r) => r.n.toString() + '/' + r.d.toString();
const red = (s) => { let [a, b] = s.split('/').map(BigInt); const g = (x, y) => { x = x < 0n ? -x : x; while (y) { [x, y] = [y, x % y]; } return x; }; const k = g(a, b) || 1n; return (a / k) + '/' + (b / k); };
const fl = (r) => Number(r.n) / Number(r.d);
for (const e of V.rows) {
  const r = QP.analyse({ values: e.values, method: e.method, k: e.k, custom: e.custom, decimals: 12 }), m = '[' + e.values.slice(0, 40) + ' ' + e.method + ' k=' + e.k + ']';
  if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  const R = r.raw, cmpq = (got, exp, l) => eq(got ? rs(got) : null, exp ? red(exp) : null, l + ' ' + m);
  const defined = e.q1 !== null && e.q2 !== null && e.q3 !== null;
  cmpq(R.q1 || null, e.q1, 'Q1'); cmpq(R.q2 || null, e.q2, 'Q2'); cmpq(R.q3 || null, e.q3, 'Q3');
  if (defined) { cmpq(R.iqr, e.iqr, 'IQR'); cmpq(R.lower, e.lower, 'lower fence'); cmpq(R.upper, e.upper, 'upper fence'); eq(R.flagged.join(','), e.flagged.join(','), 'flagged positions ' + m); }
  else ok(r.fences === null && r.flagged.length === 0, 'no fences when quartiles are undefined ' + m);
  for (const [lab, exp] of Object.entries(e.perc)) { const got = R.perc[lab]; if (got === undefined) { bad('missing ' + lab + ' ' + m); continue; } eq(got ? rs(got) : null, exp ? red(exp) : null, lab + ' ' + m); }
  if (e.custom !== undefined) { const got = R.perc['P' + e.custom]; eq(got ? rs(got) : null, e.perc['P' + e.custom] ? red(e.perc['P' + e.custom]) : null, 'custom P' + e.custom + ' ' + m); }
  if (e.np) for (const [p, v] of Object.entries(e.np)) { const lab = 'P' + p; if (R.perc[lab]) { n++; if (Math.abs(fl(R.perc[lab]) - v) > 1e-9 * Math.max(1, Math.abs(v))) bad('numpy ' + lab + ' ' + m + ': ' + fl(R.perc[lab]) + ' vs ' + v); } }
  /* the comparison table agrees with the single-method results */
  const c = r.compare.filter((z) => z.id === e.method)[0]; ok(c.ok === defined, 'compare ok flag ' + m); if (defined) eq(rs(c.raw.q1), rs(R.q1), 'compare Q1 ' + m);
  /* outliers are only flagged, never removed or altered */
  eq(r.sorted.length, e.n, 'no value removed ' + m);
}
const A = (v, extra) => QP.analyse(Object.assign({ values: v, decimals: 6 }, extra || {}));
const row = (r, l) => r.rows.find((x) => x.label === l);
/* textbook / brief cases */
let r = A('10, 2, 38, 23, 38, 23, 21, 23'); eq(row(r, 'Q1 (25th percentile)').value, '18.250000', 'linear Q1'); eq(row(r, 'Q3 (75th percentile)').value, '26.750000', 'linear Q3'); eq(row(r, 'Interquartile range (IQR = Q3 \u2212 Q1)').value, '8.500000', 'IQR');
r = A('1 2 3 4 5 6 7 8 9'); eq(row(r, 'Q1 (25th percentile)').value, '3.000000', 'INC Q1 of 1..9'); r = A('1 2 3 4 5 6 7 8 9', { method: 'excel-exc' }); eq(row(r, 'Q1 (25th percentile)').value, '2.500000', 'EXC Q1 of 1..9');
r = A('1 2 3 4 5 6 7 8 9', { method: 'halves-excl' }); eq(row(r, 'Q1 (25th percentile)').value, '2.500000', 'halves excl Q1 of 1..9'); r = A('1 2 3 4 5 6 7 8 9', { method: 'halves-incl' }); eq(row(r, 'Q1 (25th percentile)').value, '3.000000', 'Tukey hinge Q1 of 1..9');
r = A('3 7 8 12', { method: 'excel-exc' }); eq(row(r, 'Q1 (25th percentile)').value, '4.000000', 'EXC small sample'); r = A('5 9', { method: 'excel-exc' }); eq(row(r, 'Q1 (25th percentile)').value, 'Not defined', 'EXC undefined for n=2'); ok(/EXC cannot/.test(row(r, 'Q1 (25th percentile)').note), 'EXC explains why'); ok(r.warnings.length > 0, 'warning when quartiles undefined');
r = A('5 9', { method: 'nist' }); eq(row(r, 'Q1 (25th percentile)').value, '5.000000', 'NIST clamps to minimum');
r = A('5', { method: 'halves-excl' }); eq(row(r, 'Q1 (25th percentile)').value, 'Not defined', 'halves excl n=1');
r = A('5', {}); eq(row(r, 'Median (Q2)').value, '5.000000', 'n=1 linear');
r = A('12 14 15 15 16 17 18 19 20 95'); eq(r.flagged.length, 1, 'one outlier'); eq(r.flagged[0].pos, 10, 'outlier position'); eq(r.flagged[0].value, '95', 'outlier value'); ok(r.flagged[0].extreme, 'far out tag'); eq(r.sorted.length, 10, 'outlier kept');
r = A('12 14 15 15 16 17 18 19 20 95', { k: '3' }); eq(r.flagged.length, 1, 'k=3 still flags 95');
r = A('4 4 4 4 9'); ok(r.warnings.some((w) => /IQR is 0/.test(w)), 'IQR zero warning'); eq(r.flagged[0].value, '9', 'zero-IQR flag');
r = A('1/2 0.5 5e-1 0.5'); eq(row(r, 'Median (Q2)').value, '0.500000', 'notations'); 
r = A('1 2 3 4 5', { custom: '50' }); eq(row(r, 'P50').value, '3.000000', 'custom P50'); 
ok(!A('1 2 3', { custom: '101' }).ok && !A('1 2 3', { custom: 'x' }).ok && !A('1 2 3', { custom: '-1' }).ok, 'bad custom percentile'); ok(!A('1 2 3', { k: '0' }).ok && !A('1 2 3', { k: '-1' }).ok && !A('1 2 3', { k: 'abc' }).ok, 'bad k'); ok(!A('1 2 3', { method: 'nope' }).ok, 'bad method');
ok(!A('').ok && !A('1, abc').ok && !A(Array(5001).fill('1').join(' ')).ok, 'validation');
r = A('1 2 3 4 5', { method: 'halves-excl', custom: '10' }); ok(row(r, 'P10').value === 'Not defined' && /quartiles only/.test(row(r, 'P10').note), 'halves methods do not invent percentiles');
eq(A('0.1 0.2 0.3 0.4').rows.find((x) => x.label === 'Median (Q2)').value, '0.250000', 'exact decimals');
/* built page */
const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'quartile-percentile-outlier-calculator', 'index.html'), 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'quantile_engine.js'), 'utf8');
ok(page.includes(eng.replace(/<\/script/gi, '<\\/script')), 'page carries a copy of the current engine (rebuild with tools/build_quantile_mode05.js)');
ok(!/https?:\/\/(?!schema\.org)/.test(OWN(page).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no external URLs'); ok(!/\.innerHTML|eval\(|document\.write/.test(page), 'no innerHTML / eval / document.write');
console.log((fail ? 'FAILED ' + fail : 'ok') + ' - ' + n + ' checks'); process.exit(fail ? 1 : 0);
