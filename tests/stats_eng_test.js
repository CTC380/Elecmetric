/* Tests for EA (tools/stats_eng_engine.js, Statistics Mode 08, Engineering Statistical Analysis) against tests/stats_eng_vectors.json
   (independent: gen_stats_eng_vectors.py; exact fractions plus scipy.stats for t, F and chi-square quantities), SVG well-formedness, behaviour, and the built page. */
/* the suite adds its own header, footer, security policy and Google Tag Manager to the page; the checks below are about the calculator's own code */
function OWN(p) { return p.replace(/<!--em-hd:start-->[\s\S]*?<!--em-hd:end-->/, '').replace(/<!--em-ft:start-->[\s\S]*?<!--em-ft:end-->/, '').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').replace(/<script async src="https:\/\/www\.googletagmanager\.com[^>]*><\/script><script>[\s\S]*?<\/script>/, ''); }
const EA = require('../tools/stats_eng_engine.js'), V = require('./stats_eng_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const rel = (a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-300) || Math.abs(a - b) < 1e-14)) bad(m + ': ' + a + ' vs ' + b); };
const rs = (r) => r.n.toString() + '/' + r.d.toString();
const red = (s) => { let [a, b] = s.split('/').map(BigInt); const g = (x, y) => { x = x < 0n ? -x : x; while (y) { [x, y] = [y, x % y]; } return x; }; const k = g(a, b) || 1n; return (a / k) + '/' + (b / k); };
const fl = (s) => { const [a, b] = s.split('/'); return Number(BigInt(a)) / Number(BigInt(b)); };
const near = (got, ref, m) => { n++; if (!(Math.abs(parseFloat(got) - ref) <= 5.01e-13 + 1e-12 * Math.abs(ref))) bad(m + ': ' + got + ' vs ' + ref); };
function wellFormed(svg) { const st = []; const re = /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g; let m; while ((m = re.exec(svg))) { if (m[4] === '/') continue; if (m[1]) { if (st.pop() !== m[2]) return false; } else st.push(m[2]); } return st.length === 0 && !/NaN|undefined|Infinity|\[object/.test(svg); }
/* distribution functions */
for (const d of V.dist) {
  rel(EA.dist.tTwo(d.t, d.df), d.tTwo, 1e-9, 'tTwo t=' + d.t + ' df=' + d.df); rel(EA.dist.tInvUpper(d.q > 0.5 ? 1 - d.q : d.q, d.df), d.q > 0.5 ? -d.tInv : d.tInv, 1e-9, 'tInv q=' + d.q + ' df=' + d.df);
  rel(EA.dist.fUpper(d.x, d.d1, d.d2), d.fUp, 1e-9, 'fUpper'); rel(EA.dist.chi2Cdf(d.x, d.d1), d.chi, 1e-9, 'chi2Cdf'); rel(EA.dist.chi2Inv(1 - d.q, d.d1), d.chiInv, 1e-9, 'chi2Inv upper'); rel(EA.dist.chi2Inv(d.q, d.d1), d.chiInv2, 1e-9, 'chi2Inv lower');
}
/* repeated readings */
for (const e of V.readings) {
  const r = EA.readings({ values: e.values, level: e.level, reference: e.ref || '', decimals: 12 }), m = '[' + e.values.slice(0, 40) + ' L' + e.level + ']'; if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  const S = r.raw.S; eq(rs(S.mean), red(e.mean), 'mean ' + m);
  if (e.var) { eq(rs(S.varS), red(e.var), 'variance ' + m); eq(rs(r.raw.se2), red(e.se2), 'SE^2 ' + m); rel(r.raw.tc, e.tc, 1e-9, 't crit ' + m); rel(r.raw.moe, e.moe, 1e-9, 'margin ' + m);
    const lo = r.rows.find((x) => /standard deviation: lower/.test(x.label)).value, hi = r.rows.find((x) => /standard deviation: upper/.test(x.label)).value; near(lo, e.sd_lo, 'SD CI lower ' + m); near(hi, e.sd_hi, 'SD CI upper ' + m);
    if (e.cv2) eq(rs(r.raw.cv.r2), red(e.cv2), 'CV^2 ' + m); if (e.t !== undefined) { rel(r.raw.ref.t, e.t, 1e-9, 't vs reference ' + m); rel(r.raw.ref.p, e.p, 1e-8, 'p vs reference ' + m); }
    if (e.grubbs) { rel(r.raw.grubbs.G, e.grubbs.G, 1e-12, 'Grubbs G ' + m); rel(r.raw.grubbs.crit, e.grubbs.crit, 1e-9, 'Grubbs crit ' + m); } else ok(!r.raw.grubbs, 'no Grubbs ' + m);
    if (e.trend) { rel(r.raw.trend.p, e.trend.p, 1e-7, 'trend p ' + m); rel(fl(rs(r.raw.trend.slope)), e.trend.slope, 1e-9, 'slope ' + m); } if (e.slope_exact) eq(r.raw.trend ? rs(r.raw.trend.slope) : red(e.slope_exact), red(e.slope_exact), 'exact slope ' + m);
  }
  eq(r.n, e.n, 'n ' + m);
}
/* batches */
for (const e of V.batches) {
  const r = EA.batches({ text: e.text, level: e.level, decimals: 12 }), m = '[' + e.k + ' batches N=' + e.N + ']'; if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  eq(r.k, e.k, 'k ' + m); eq(r.N, e.N, 'N ' + m);
  e.per.forEach((d, i) => { const b = r.per[i]; eq(b.n, d.n, 'batch n'); eq(rs(b.mean), red(d.mean), 'batch mean ' + m); if (d.var) { eq(rs(b.varS), red(d.var), 'batch var ' + m); rel(b.ciHi - b.meanF, d.moe, 1e-9, 'batch CI margin ' + m); } else ok(b.varS === null, 'single value batch has no variance ' + m); });
  if (e.ssb !== undefined) { const A = r.raw.A; eq(rs(A.ssb), red(e.ssb), 'SSB ' + m); eq(rs(A.ssw), red(e.ssw), 'SSW ' + m); if (e.F !== undefined) { rel(toF(A.F), e.F, 1e-10, 'ANOVA F ' + m); rel(A.p, e.p, 1e-8, 'ANOVA p ' + m); eq(rs(r.raw.comp.within), red(e.within_var), 'within variance ' + m); eq(rs(r.raw.comp.between), red(e.between_var), 'between variance ' + m); if (e.bf) { ok(!!r.raw.bf && !!r.raw.bf.F, 'BF computed ' + m); if (r.raw.bf && r.raw.bf.F) { rel(toF(r.raw.bf.F), e.bf[0], 1e-9, 'BF W ' + m); rel(r.raw.bf.p, e.bf[1], 1e-7, 'BF p ' + m); } } } }
}
function toF(r) { return Number(r.n) / Number(r.d); }
/* two datasets */
for (const e of V.compare) {
  const r = EA.compare({ a: e.a, b: e.b, method: e.method, level: e.level, decimals: 12 }), m = '[' + e.method + ' ' + e.a.slice(0, 20) + ']'; if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  eq(rs(r.raw.diff), red(e.diff), 'difference ' + m);
  if (e.t !== undefined) { rel(r.raw.p, e.p, 1e-8, 'p ' + m); rel(r.raw.df, e.df, 1e-9, 'df ' + m); rel(r.raw.ci[0], e.ci[0], 1e-8, 'CI low ' + m); rel(r.raw.ci[1], e.ci[1], 1e-8, 'CI high ' + m); rel(Math.sqrt(Number(r.raw.t2.n) / Number(r.raw.t2.d)), Math.abs(e.t), 1e-9, '|t| ' + m); }
  if (e.F) { eq(rs(r.raw.F), red(e.F), 'variance ratio ' + m); rel(r.raw.pF, e.pF, 1e-8, 'F p ' + m); }
}
/* behaviour */
const E = (v, x) => EA.readings(Object.assign({ values: v, decimals: 6 }, x || {}));
const row = (r, l) => (r.rows.find((x) => x.label === l) || r.rows.find((x) => x.label.indexOf(l) === 0) || {}).value;
let r = E('10.02 10.01 9.99 10.03 10.00 10.02 10.04 9.98', { reference: '10', tolMode: 'abs', tol: '0.05' });
eq(row(r, 'Mean'), '10.011250', 'mean'); eq(row(r, 'Sample standard deviation (s)'), '0.020310', 'SD'); eq(row(r, 'Critical t (95%, 7 df)'), '2.364624', 't crit'); eq(row(r, 'Readings outside the limits'), '0 of 8 (0.0 %)', 'tolerance count'); eq(row(r, 'Mean within the limits?'), 'Yes', 'mean in tolerance');
r = E('199.31 199.53 200.19 200.82 201.92 201.95 202.18 245.57'); ok(r.raw.grubbs.flag && r.raw.grubbs.pos === 8, 'Grubbs flags the NIST example outlier'); rel(r.raw.grubbs.G, 2.4688, 1e-3, 'NIST example G'); ok(r.warnings.some((w) => /Reading 8/.test(w)), 'outlier warning');
r = E('10.1 9.9 10.0', { lsl: '9.95', usl: '10.05' }); eq(row(r, 'Readings below the lower limit'), '1', 'below'); eq(row(r, 'Readings above the upper limit'), '1', 'above'); eq(row(r, 'Readings outside the limits'), '2 of 3 (66.7 %)', 'outside count');
r = E('5'); ok(r.ok && /Not defined/.test(row(r, 'Sample standard deviation (s)')) && /Not defined/.test(row(r, 'Grubbs test')), 'n = 1'); r = E('5 5 5 5'); ok(r.ok && /equal/.test(row(r, 'Grubbs test')) && row(r, 'Slope per reading') === '0', 'equal readings'); r = E('-1 1 -1 1'); ok(/mean is 0/.test(row(r, 'Coefficient of variation (CV = s / |mean|)')), 'CV with zero mean');
r = E('1 2 3 4 5 6 7 8 9 10', { alpha: '0.05' }); ok(r.warnings.some((w) => /trend|straight line/.test(w)), 'drift warning for a steady ramp'); r = E('1 2.1 2.9 4.2 4.9 6.1 7.0 8.2 8.9 10.1'); ok(r.warnings.some((w) => /trend/.test(w)), 'drift warning for a noisy ramp'); r = E('10 10.01 9.99 10 10.01 9.99 10 10.01'); ok(!r.warnings.some((w) => /trend/.test(w)), 'no drift warning for flat readings');
ok(!E('').ok && !E('1 x').ok && !E('1 2 3', { reference: 'q' }).ok && !E('1 2 3', { tolMode: 'abs', tol: '1' }).ok && !E('1 2 3', { tolMode: 'abs', tol: '-1', reference: '2' }).ok && !E('1 2 3', { lsl: '5', usl: '1' }).ok, 'validation');
ok(E('1 2 3').rows.every((x) => !/Cpk|Cp\b|Ppk/.test(x.label)), 'no capability indices are reported'); ok(E('1 2 3').steps.some((s) => /does not compute Cp/.test(s.text)), 'states what it does not do');
let b = EA.batches({ text: 'A: 10.1 10.2 10.0\nB: 10.5 10.6 10.4\nC: 10.0 10.1 9.9', decimals: 6, lsl: '10.0', usl: '10.5' }); ok(b.ok && b.per.length === 3 && row(b, 'p-value') !== undefined, 'batches'); ok(b.rows.some((x) => /outside the limits/.test(x.label)), 'batch limits row'); ok(b.rows.every((x) => !/Cpk|Ppk/.test(x.label)), 'no capability indices in batches');
ok(!EA.batches({ text: 'only one batch: 1 2 3' }).ok && !EA.batches({ text: '' }).ok && !EA.batches({ text: 'A: 1 2\nB: x y' }).ok && !EA.batches({ text: 'A: 1 2\nB: 3 4', lsl: '5', usl: '1' }).ok, 'batch validation');
b = EA.batches({ text: 'A: 5\nB: 6' }); ok(b.ok === false || b.warnings.some((w) => /ANOVA/.test(w)), 'two single-value batches cannot be ANOVA-tested'); b = EA.batches({ text: '10 10.1 9.9\n10.2 10.3 10.1' }); ok(b.ok && b.per[0].name === 'Batch 1', 'unnamed batches');
b = EA.batches({ text: 'A: 4 4 4\nB: 4 4 4' }); ok(b.ok && b.warnings.some((w) => /zero spread/.test(w)), 'zero-spread batches'); ok(b.raw.A === null || b.raw.A.F === null, 'ANOVA not defined without any spread');
let c = EA.compare({ a: '10.1 10.2 9.9 10.0', b: '10.4 10.5 10.3 10.6', method: 'welch' }); ok(c.ok && c.raw.p < 0.05, 'Welch detects an obvious difference'); ok(!EA.compare({ a: '1 2 3', b: '1 2', method: 'paired' }).ok && !EA.compare({ a: '1', b: '1 2', method: 'welch' }).ok && !EA.compare({ a: '', b: '1 2' }).ok, 'compare validation');
c = EA.compare({ a: '4 4 4', b: '5 5 5', method: 'welch' }); ok(c.ok && c.rows.some((x) => /no spread/.test(x.value)), 'no-spread datasets handled');
/* SVG */
const ch1 = EA.chartReadings(E('10.02 10.01 9.99 10.03 10.00 10.02 10.04 9.98 12', { reference: '10', tolMode: 'abs', tol: '0.05' })), ch2 = EA.chartBatches(EA.batches({ text: 'A: 10.1 10.2 10.0\nB: 10.5 10.6 10.4\nC: 9.9', lsl: '9.8', usl: '10.7' }));
ok(wellFormed(ch1) && wellFormed(ch2) && wellFormed(EA.chartReadings(E('5 5'), EA.DARK)) && wellFormed(EA.chartReadings(E('7'))), 'charts are well-formed SVG'); ok(/A &amp; B|Readings in order/.test(ch1), 'chart title'); ok(EA.chartReadings(E('1 2 3'), null, { title: 'a & <b>' }).includes('a &amp; &lt;b&gt;'), 'titles are escaped');
const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'engineering-statistics', 'index.html'), 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'stats_eng_engine.js'), 'utf8');
ok(page.includes(eng.replace(/<\/script/gi, '<\\/script')), 'page carries a copy of the current engine (rebuild with tools/build_stats_eng_mode08.js)');
ok(!/https?:\/\/(?!schema\.org)/.test(OWN(page).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '').replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')), 'no external URLs'); ok(!/\.innerHTML|eval\(|document\.write/.test(page), 'no innerHTML / eval / document.write');
console.log((fail ? 'FAILED ' + fail : 'ok') + ' - ' + n + ' checks'); process.exit(fail ? 1 : 0);
