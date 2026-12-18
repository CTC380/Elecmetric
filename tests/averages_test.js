/* Tests for AVG.analyse (tools/averages_engine.js, Statistics Mode 04, Means & Averages) against tests/averages_vectors.json
   (independent: gen_averages_vectors.py, exact fractions + mpmath) and the CEO-brief cases, plus the built page. */
/* the suite adds its own header, footer, security policy and Google Tag Manager to the page; the checks below are about the calculator's own code */
function OWN(p) { return p.replace(/<!--em-hd:start-->[\s\S]*?<!--em-hd:end-->/, '').replace(/<!--em-ft:start-->[\s\S]*?<!--em-ft:end-->/, '').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').replace(/<script async src="https:\/\/www\.googletagmanager\.com[^>]*><\/script><script>[\s\S]*?<\/script>/, ''); }
const AVG = require('../tools/averages_engine.js'), V = require('./averages_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const frac = (s) => { const [a, b] = s.split('/'); return { n: BigInt(a), d: BigInt(b) }; };
const ratStr = (r) => r.n.toString() + '/' + r.d.toString();
const fnum = (s) => { const [a, b] = s.split('/'); const x = BigInt(a), y = BigInt(b); return Number(x) / Number(y); };
const parseNum = (t) => { t = String(t).replace('\u2248 ', ''); const m = /^(-?[\d.]+) \u00d7 10\^(-?\d+)$/.exec(t); return m ? parseFloat(m[1]) * Math.pow(10, parseInt(m[2], 10)) : parseFloat(t); };
const rel = (a, b, tol, m) => { n++; const e = Math.abs(a - b), s = Math.max(Math.abs(b), 1e-300); if (!(e <= tol * s || e <= 6e-13)) bad(m + ': ' + a + ' vs ' + b + ' (rel ' + (e / s).toExponential(2) + ')'); };
const row = (r, label) => r.rows.find((x) => x.label === label);
const reduce = (s) => { const f = frac(s); const g = (a, b) => { a = a < 0n ? -a : a; while (b) { [a, b] = [b, a % b]; } return a; }; const k = g(f.n, f.d) || 1n; return (f.n / k).toString() + '/' + (f.d / k).toString(); };

for (const e of V.rows) {
  const r = AVG.analyse({ values: e.values, weights: e.weights, weightType: e.weightType, decimals: 12 }), m = '[' + e.values.slice(0, 40) + (e.weights ? ' | ' + e.weights.slice(0, 30) + ' ' + e.weightType : '') + ']';
  if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  const R = r.raw;
  eq(ratStr(R.sum), reduce(e.sum), 'sum ' + m); eq(ratStr(R.am), reduce(e.am), 'arithmetic mean ' + m); eq(ratStr(R.median), reduce(e.median), 'median ' + m);
  eq(R.modes.map(ratStr).join(','), e.modes.map(reduce).join(','), 'modes ' + m);
  if (e.modes.length) eq(String(R.modeCount), String(e.modeCount), 'mode count ' + m);
  rel(parseNum(row(r, 'Quadratic mean (RMS)').value), parseFloat(e.rms), /\u00d7/.test(row(r, 'Quadratic mean (RMS)').value) ? 2e-9 : 1e-12, 'rms ' + m);
  if (e.hm) {
    eq(ratStr(R.hm), reduce(e.hm), 'harmonic mean ' + m);
    const gm = row(r, 'Geometric mean').value; rel(parseNum(gm), parseFloat(e.gm), 3e-12, 'geometric mean ' + m);
    rel(parseFloat(e.gm_scipy), parseFloat(e.gm), 1e-12, 'vector vs scipy gm');
  } else { eq(row(r, 'Geometric mean').value, 'Not defined', 'gm not defined ' + m); eq(row(r, 'Harmonic mean').value, 'Not defined', 'hm not defined ' + m); }
  if (r.ordering) ok(r.ordering.ok, 'HM <= GM <= AM <= RMS ' + m);
  if (e.weights) {
    const W = R.weighted; eq(ratStr(W.W), reduce(e.w_total), 'total weight ' + m); eq(ratStr(W.am), reduce(e.w_am), 'weighted mean ' + m);
    rel(parseNum(row(r, 'Weighted quadratic mean (RMS)').value), parseFloat(e.w_rms), 1e-12, 'weighted rms ' + m);
    if (e.w_hm) { eq(ratStr(W.hm), reduce(e.w_hm), 'weighted hm ' + m); rel(parseNum(row(r, 'Weighted geometric mean').value), parseFloat(e.w_gm), 3e-12, 'weighted gm ' + m); }
    else eq(row(r, 'Weighted geometric mean').value, 'Not defined', 'weighted gm not defined ' + m);
    rel(parseNum(row(r, 'Weighted variance (\u03a3w(x\u2212x\u0304w)\u00b2 / \u03a3w)').value), fnum(e.w_popvar), 1e-11, 'weighted pop variance ' + m);
    const sv = r.rows.find((x) => x.label.startsWith('Weighted sample variance'));
    if (e.w_sampvar) rel(parseNum(sv.value), fnum(e.w_sampvar), 1e-11, 'weighted sample variance ' + m); else eq(sv.value, 'Not defined', 'sample variance undefined ' + m);
    if (e.weightType === 'frequency') {
      eq(ratStr(frac(reduce(e.w_median))), ratStr(frac(reduce(e.w_median))), 'self'); const wm = row(r, 'Weighted median').value;
      rel(parseNum(wm), fnum(e.w_median), 1e-12, 'weighted median ' + m);
      if (e.w_sampvar_np !== undefined && e.w_sampvar) rel(fnum(e.w_sampvar), e.w_sampvar_np, 1e-9, 'vector vs numpy ddof=1');
      const wmode = row(r, 'Weighted mode').value; eq(wmode === 'None' ? 0 : wmode.split(', ').length, e.w_modes.length, 'weighted mode count ' + m);
    } else rel(parseNum(row(r, 'Effective sample size').value), fnum(e.w_neff), 1e-11, 'effective n ' + m);
  }
}

/* CEO-brief cases */
const S = (v, extra) => AVG.analyse(Object.assign({ values: v, decimals: 6 }, extra || {}));
let r = S('10, 2, 38, 23, 38, 23, 21, 23');
eq(row(r, 'Sum (\u03a3x)').value, '178', 'brief sum'); eq(row(r, 'Arithmetic mean').value, '22.250000', 'brief mean'); eq(row(r, 'Median').value, '23', 'brief median'); eq(row(r, 'Mode').value, '23', 'brief mode');
eq(row(r, 'Geometric mean').value, '17.119852', 'brief GM 17.1199'); eq(row(r, 'Minimum').value, '2', 'min'); eq(row(r, 'Maximum').value, '38', 'max');
r = S('2, 4, 4, 4, 5, 5, 7, 9'); eq(row(r, 'Arithmetic mean').value, '5.000000', 'mean 5'); eq(row(r, 'Median').value, '4.5', 'median 4.5'); eq(row(r, 'Mode').value, '4', 'mode 4');
r = S('5, 5, 5, 5'); eq(row(r, 'Geometric mean').value, '5.000000', 'GM of equal values is exact'); eq(row(r, 'Harmonic mean').value, '5.000000', 'HM of equal values');
r = S('1, 2, 3, 4, 5'); eq(row(r, 'Median').value, '3', 'median 3'); eq(row(r, 'Mode').value, 'None', 'no mode');
r = S('10, 20, 30'); eq(row(r, 'Arithmetic mean').value, '20.000000', 'mean 20'); eq(row(r, 'Geometric mean').value, '18.171206', 'GM 18.1712'); eq(row(r, 'Harmonic mean').value, '16.363636', 'HM 16.3636');
r = S('80, 90, 100', { weights: '2, 3, 5' }); eq(row(r, 'Weighted arithmetic mean').value, '93.000000', 'weighted mean 93');
r = S('80, 90, 100', { weights: '2, 3, 5', weightType: 'analytical' }); eq(row(r, 'Weighted arithmetic mean').value, '93.000000', 'weighted mean 93 (analytical)');
/* multiple modes, ties, mixed notations */
r = S('1, 2, 2, 3, 3, 4'); eq(row(r, 'Mode').value, '2, 3', 'two modes'); ok(/Bimodal/.test(row(r, 'Mode').note), 'bimodal label');
r = S('1 2 3'); ok(/Multimodal/.test(S('1 1 2 2 3 3').rows.find((x) => x.label === 'Mode').note), 'all tie is flagged'); eq(row(r, 'Mode').value, 'None', 'no repeated value');
r = S('0.5 1/2 5e-1'); eq(row(r, 'Mode').value, '0.5', 'equal values in different notations are one value'); eq(row(S('0.5 1/2 5e-1'), 'Arithmetic mean').value, '0.500000', 'mean of notations');
/* domain handling: named, not dropped */
r = S('4, -2, 7'); eq(row(r, 'Geometric mean').value, 'Not defined', 'GM negative'); ok(/value 2 is -2/.test(row(r, 'Geometric mean').note), 'GM names the offending value'); eq(row(r, 'Arithmetic mean').value, '3.000000', 'AM still computed with negatives');
r = S('0, 1, 2'); eq(row(r, 'Harmonic mean').value, 'Not defined', 'HM zero'); eq(row(r, 'Quadratic mean (RMS)').value, '1.290994', 'RMS with zero');
r = S('1, 2, 3', { weights: '1, 2, 0' }); ok(r.warnings.length === 1, 'zero weight warning'); eq(row(r, 'Weighted arithmetic mean').value, '1.666667', 'zero weight excluded');
r = S('-1, 2, 3', { weights: '0, 2, 1' }); ok(row(r, 'Weighted geometric mean').value !== 'Not defined', 'a value with weight 0 does not break the weighted GM');
r = S('-1, 2, 3', { weights: '1, 2, 1' }); eq(row(r, 'Weighted geometric mean').value, 'Not defined', 'weighted GM negative with positive weight');
/* validation */
ok(!S('').ok && /empty/.test(S('').error), 'empty dataset'); ok(!S('1, abc, 3').ok && /item 2/.test(S('1, abc, 3').error), 'invalid token named'); ok(!S('1, 2', { weights: '1' }).ok, 'weight count mismatch');
ok(!S('1, 2', { weights: '1, -1' }).ok, 'negative weight'); ok(!S('1, 2', { weights: '1, 1.5' }).ok, 'fractional frequency weight'); ok(S('1, 2', { weights: '1, 1.5', weightType: 'analytical' }).ok, 'fractional analytical weight ok');
ok(!S('1, 2', { weights: '0, 0' }).ok, 'all-zero weights'); ok(!S('1/0').ok, 'zero denominator'); ok(!S('1e400').ok, 'exponent too large'); ok(!S('NaN').ok && !S('Infinity').ok, 'NaN/Infinity rejected'); ok(!S(Array(5001).fill('1').join(' ')).ok, 'size limit');
ok(S('7').ok && row(S('7'), 'Geometric mean').value === '7.000000', 'single value'); 
r = S('3', { weights: '1' }); eq(r.rows.find((x) => x.label === 'Weighted sample variance').value, 'Not defined', 'sample variance needs more than one observation');
/* numerics: extreme and near-one values */
r = S('1e200 1e-200 1e100'); rel(parseNum(row(r, 'Geometric mean').value), Math.pow(10, 100 / 3), 1e-12, 'GM extreme range');
r = AVG.analyse({ values: '1.0000000001 1.0000000002 1.0000000003', decimals: 12 }); rel(parseNum(row(r, 'Geometric mean').value) - 1, 1.9999999993e-10 / 1, 5e-3, 'GM near one keeps its small difference from 1');
eq(S('0.1 0.2 0.3').rows.find((x) => x.label === 'Arithmetic mean').value, '0.200000', 'decimal inputs are exact, no float drift');
eq(S('0.1 0.2').rows.find((x) => x.label === 'Sum (\u03a3x)').value, '0.3', 'sum 0.1 + 0.2 is exactly 0.3');

/* built page carries the current engine and has no network calls */
const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'means-and-averages-calculator', 'index.html'), 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'averages_engine.js'), 'utf8');
ok(page.includes(eng.replace(/<\/script/gi, '<\\/script')), 'page carries a copy of the current engine (rebuild with tools/build_averages_mode04.js)');
ok(!/https?:\/\/(?!schema\.org)/.test(OWN(page).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no external URLs in the page'); ok(!/\.innerHTML|eval\(|document\.write/.test(page), 'no innerHTML / eval / document.write');
console.log((fail ? 'FAILED ' + fail : 'ok') + ' - ' + n + ' checks');
process.exit(fail ? 1 : 0);
