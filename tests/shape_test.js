/* Tests for SH.analyse (tools/shape_engine.js, Statistics Mode 06, Distribution Shape) against tests/shape_vectors.json
   (independent: gen_shape_vectors.py; exact fractions + mpmath for moment statistics and z-scores, scipy for normality tests) and known cases, plus the built page. */
/* the suite adds its own header, footer, security policy and Google Tag Manager to the page; the checks below are about the calculator's own code */
function OWN(p) { return p.replace(/<!--em-hd:start-->[\s\S]*?<!--em-hd:end-->/, '').replace(/<!--em-ft:start-->[\s\S]*?<!--em-ft:end-->/, '').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').replace(/<script async src="https:\/\/www\.googletagmanager\.com[^>]*><\/script><script>[\s\S]*?<\/script>/, ''); }
const SH = require('../tools/shape_engine.js'), V = require('./shape_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
/* engine shows dp = 12 decimals, correctly rounded: compare with the 40-digit reference within half a unit of the 12th decimal */
const near = (got, ref, m) => { n++; const g = parseFloat(got), r = parseFloat(ref); if (!(Math.abs(g - r) <= 5.01e-13)) bad(m + ': ' + got + ' vs ' + ref); };
const rel = (a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-12) || Math.abs(a - b) < 1e-12)) bad(m + ': ' + a + ' vs ' + b); };
const row = (r, l) => (r.rows.find((x) => x.label === l) || {}).value;
for (const e of V.rows) {
  const r = SH.analyse({ values: e.values, convention: e.convention, decimals: 12 }), m = '[' + e.values.slice(0, 40) + ' n=' + e.n + ' ' + e.convention + ']';
  if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  if (e.flat) { ok(r.flat && r.warnings.length > 0 && row(r, 'Population skewness g1 (moment coefficient)') === 'Not defined', 'flat data not defined ' + m); continue; }
  near(row(r, 'Mean'), e.mean, 'mean ' + m); near(row(r, 'Population skewness g1 (moment coefficient)'), e.g1, 'g1 ' + m); near(row(r, 'Population excess kurtosis g2'), e.g2, 'g2 ' + m);
  rel(parseFloat(e.g1), e.scipy_g1, 1e-12, 'ref g1 vs scipy'); rel(parseFloat(e.g2), e.scipy_g2, 1e-12, 'ref g2 vs scipy');
  if (e.G1 !== undefined) { near(row(r, 'Sample skewness G1 (adjusted; Excel SKEW)'), e.G1, 'G1 ' + m); rel(parseFloat(e.G1), e.scipy_G1, 1e-12, 'ref G1 vs scipy'); near(row(r, 'Standard error of skewness (SES)'), e.SES, 'SES ' + m); near(row(r, 'Skewness z (G1 / SES)'), e.zS, 'zS ' + m); }
  else ok(/needs n/.test(row(r, 'Sample skewness G1 (adjusted; Excel SKEW)')), 'G1 needs n>=3 ' + m);
  if (e.G2 !== undefined) { near(row(r, 'Sample excess kurtosis G2 (adjusted; Excel KURT)'), e.G2, 'G2 ' + m); rel(parseFloat(e.G2), e.scipy_G2, 1e-12, 'ref G2 vs scipy'); near(row(r, 'Standard error of kurtosis (SEK)'), e.SEK, 'SEK ' + m); near(row(r, 'Kurtosis z (G2 / SEK)'), e.zK, 'zK ' + m); }
  else ok(/needs n/.test(row(r, 'Sample excess kurtosis G2 (adjusted; Excel KURT)')), 'G2 needs n>=4 ' + m);
  if (e.z) { eq(r.zrows.length, e.n, 'z rows ' + m); e.z.forEach((z, i) => near(r.zrows[i].z, z, 'z[' + i + '] ' + m)); eq(row(r, 'Observations with |z| > 2'), e.z2, 'count |z|>2 ' + m); eq(row(r, 'Observations with |z| > 3'), e.z3, 'count |z|>3 ' + m); near(row(r, e.convention === 'sample' ? 'Standard deviation (sample, n \u2212 1)' : 'Standard deviation (population, n)'), e.sd, 'sd ' + m); }
  const T = (nm) => r.tests.find((t) => t.name.indexOf(nm) === 0);
  if (e.sw) { const t = r.raw.sw; ok(!!t, 'SW computed ' + m); if (t) { rel(t.w, e.sw[0], 1e-7, 'SW W ' + m); rel(t.p, e.sw[1], 2e-5, 'SW p ' + m); } }
  if (e.jb) { rel(r.raw.jb.stat, e.jb[0], 1e-10, 'JB ' + m); rel(r.raw.jb.p, e.jb[1], 1e-9, 'JB p ' + m); } else ok(T('Jarque').p === null, 'JB n/a for n<4 ' + m);
  if (e.k2) { rel(r.raw.k2.stat, e.k2[0], 1e-7, 'K2 ' + m); rel(r.raw.k2.p, e.k2[1], 1e-6, 'K2 p ' + m); } else ok(T('D').p === null, 'K2 n/a for n<20 ' + m);
}
const A = (v, x) => SH.analyse(Object.assign({ values: v, decimals: 6 }, x || {}));
let r = A('10, 2, 38, 23, 38, 23, 21, 23'); eq(row(r, 'Sample skewness G1 (adjusted; Excel SKEW)'), '-0.238210', 'brief-style G1'); eq(row(r, 'Population excess kurtosis g2'), '-0.764047', 'g2');
r = A('1 2 3 4 5'); eq(row(r, 'Population skewness g1 (moment coefficient)'), '0.000000', 'symmetric data have skew 0'); eq(row(r, 'Population excess kurtosis g2'), '-1.300000', 'uniform-like kurtosis'); eq(r.headline.skew, '0.000000', 'headline skew');
r = A('1 1 1 2 10'); ok(/right tail/.test(r.interp[0]), 'positive skew is described as a right tail'); r = A('-10 -2 -1 -1 -1'); ok(/left tail/.test(r.interp[0]), 'negative skew is described as a left tail');
r = A('4 4 4 4'); ok(r.flat && r.warnings.length === 1 && r.zrows.length === 0, 'equal values handled'); ok(A('7').ok && A('7').flat, 'single value');
r = A('1 2'); ok(r.ok && /needs n/.test(row(r, 'Sample skewness G1 (adjusted; Excel SKEW)')) && r.zrows.length === 2, 'n=2 handled'); r = A('1 2', { convention: 'population' }); ok(r.zrows.length === 2, 'n=2 population z');
r = A('1 2 3 4 5 6 7 8 9 40'); ok(r.zrows[9].beyond2 && !r.zrows[0].beyond2, 'z flag'); eq(r.zrows.length, 10, 'no value removed');
r = A('3 5 7', { convention: 'sample' }); eq(r.zrows[0].z, '-1.000000', 'z with sample sd'); r = A('3 5 7', { convention: 'population' }); eq(r.zrows[0].z, '-1.224745', 'z with population sd');
ok(!A('').ok && !A('1, abc').ok && !A(Array(5001).fill('1').join(' ')).ok, 'validation'); ok(A('1 2 3 4 5 6', { alpha: '0.01' }).alpha === 0.01 && A('1 2 3', { alpha: 'x' }).alpha === 0.05, 'alpha handling');
ok(A('1 2 3').tests[0].p !== null && A('1 2 3').raw.sw.w > 0.99, 'Shapiro-Wilk with n = 3');
eq(A('0.1 0.2 0.3 0.4 0.6').rows.find((x) => x.label === 'Mean').value, '0.320000', 'exact decimals');
const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'distribution-shape-calculator', 'index.html'), 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'shape_engine.js'), 'utf8');
ok(page.includes(eng.replace(/<\/script/gi, '<\\/script')), 'page carries a copy of the current engine (rebuild with tools/build_shape_mode06.js)');
ok(!/https?:\/\/(?!schema\.org)/.test(OWN(page).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no external URLs'); ok(!/\.innerHTML|eval\(|document\.write/.test(page), 'no innerHTML / eval / document.write');
console.log((fail ? 'FAILED ' + fail : 'ok') + ' - ' + n + ' checks'); process.exit(fail ? 1 : 0);
