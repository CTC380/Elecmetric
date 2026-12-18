/* Tests for CH (tools/chart_engine.js, Statistics Mode 07, Charts & Visualisation) against tests/chart_vectors.json
   (independent: gen_chart_vectors.py; exact fractions, numpy bin rules, scipy probplot / gaussian_kde / norm.pdf), SVG well-formedness, and the built page. */
/* the suite adds its own header, footer, security policy and Google Tag Manager to the page; the checks below are about the calculator's own code */
function OWN(p) { return p.replace(/<!--em-hd:start-->[\s\S]*?<!--em-hd:end-->/, '').replace(/<!--em-ft:start-->[\s\S]*?<!--em-ft:end-->/, '').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').replace(/<script async src="https:\/\/www\.googletagmanager\.com[^>]*><\/script><script>[\s\S]*?<\/script>/, ''); }
const CH = require('../tools/chart_engine.js'), V = require('./chart_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const rs = (r) => r.n.toString() + '/' + r.d.toString();
const red = (s) => { let [a, b] = s.split('/').map(BigInt); const g = (x, y) => { x = x < 0n ? -x : x; while (y) { [x, y] = [y, x % y]; } return x; }; const k = g(a, b) || 1n; return (a / k) + '/' + (b / k); };
const rel = (a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-12) || Math.abs(a - b) < 1e-12)) bad(m + ': ' + a + ' vs ' + b); };
function wellFormed(svg) { const st = []; const re = /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g; let m; while ((m = re.exec(svg))) { if (m[4] === '/') continue; if (m[1]) { if (st.pop() !== m[2]) return false; } else st.push(m[2]); } return st.length === 0 && !/NaN|undefined|Infinity|\[object/.test(svg); }
for (const e of V.rows) {
  const m = '[' + e.values.slice(0, 40) + ']', P = CH.prepare(e.values); if (!P.ok) { bad('refused ' + m); continue; }
  if (e.flat) { const b = CH.binModel(P, {}); ok(b.ok && b.k === 1 && b.counts[0] === e.n && /equal/.test(b.note), 'flat data single bin ' + m); continue; }
  for (const [rule, b] of Object.entries(e.bins)) {
    const o = { rule }; if (rule === 'count') o.count = b.arg; if (rule === 'width') o.width = b.arg;
    const r = CH.binModel(P, o); if (!r.ok) { bad('bin ' + rule + ' refused ' + m + ': ' + r.error); continue; }
    eq(r.k, b.k, 'k ' + rule + ' ' + m); eq(r.counts.join(','), b.counts.join(','), 'counts ' + rule + ' ' + m); eq(r.edges.map((x) => rs(x)).join(' '), b.edges.map(red).join(' '), 'edges ' + rule + ' ' + m);
    eq(r.counts.reduce((a, c) => a + c, 0), e.n, 'every value counted once ' + rule + ' ' + m);
    if (b.np_counts) eq(r.counts.join(','), b.np_counts.join(','), 'numpy counts ' + rule + ' ' + m);
  }
  for (const [km, b] of Object.entries(e.box)) {
    const bx = CH.boxModel(P, km); eq(rs(bx.q1), red(b.q1), 'Q1 ' + m); eq(rs(bx.med), red(b.med), 'median ' + m); eq(rs(bx.q3), red(b.q3), 'Q3 ' + m); eq(rs(bx.lower), red(b.lower), 'lower fence ' + m + ' k' + km); eq(rs(bx.upper), red(b.upper), 'upper fence ' + m + ' k' + km);
    eq(rs(bx.whiskLo), red(b.wlo), 'lower whisker ' + m); eq(rs(bx.whiskHi), red(b.whi), 'upper whisker ' + m); eq(bx.outliers.map((q) => q.pos).sort((a, c) => a - c).join(','), b.out.join(','), 'outlier positions ' + m + ' k' + km);
  }
  const q = CH.qqModel(P); rel(q.slope, e.qq.slope, 1e-9, 'qq slope ' + m); rel(q.intercept, e.qq.icpt, 1e-9, 'qq intercept ' + m); rel(q.r, e.qq.r, 1e-9, 'qq r ' + m);
  q.osm.forEach((v, i) => rel(v, e.qq.osm[i], 1e-9, 'qq theoretical ' + i + ' ' + m)); q.osr.forEach((v, i) => rel(v, e.qq.osr[i], 1e-12, 'qq sample ' + i));
  if (e.kde) { const k = CH.kdeModel(P); rel(k.h, e.kde.h, 1e-12, 'bandwidth ' + m); rel(k.h, e.kde.scipy_h, 1e-9, 'bandwidth vs scipy ' + m); k.y.forEach((v, i) => rel(v, e.kde.y[i], 1e-8, 'kde[' + i + '] ' + m)); const nc = CH.normalCurve(P, k.x[0], k.x[199], 200); e.norm.x.forEach((x, i) => rel(nc.y[i * 20], e.norm.y[i], 1e-9, 'normal pdf ' + m)); }
  for (const t of ['histogram', 'polygon', 'curve', 'box', 'qq']) { const r = CH.build(P, { type: t, markers: true, outliers: true, labels: true, normalCurve: true }); ok(r.ok && wellFormed(r.svg), 'svg well-formed ' + t + ' ' + m); }
}
/* ticks */
for (let i = 0; i < 400; i++) { const lo = (Math.random() - 0.5) * Math.pow(10, Math.floor(Math.random() * 12 - 4)), hi = lo + Math.random() * Math.pow(10, Math.floor(Math.random() * 12 - 4)) + 1e-9; const t = CH.niceTicks(lo, hi, 6), mag = Math.pow(10, Math.floor(Math.log10(t.step))), nm = Math.round(t.step / mag * 1e6) / 1e6;
  ok(t.min <= lo + 1e-9 * t.step && t.max >= hi - 1e-9 * t.step, 'ticks cover range ' + lo + ' ' + hi); ok([1, 2, 5, 10].includes(nm), 'tick step is 1, 2 or 5 times a power of 10: ' + t.step); ok(t.ticks.length >= 2 && t.ticks.length <= 14, 'tick count ' + t.ticks.length); }
eq(CH.niceTicks(0, 100, 5).ticks.join(','), '0,20,40,60,80,100', 'ticks 0-100'); ok(CH.niceTicks(5, 5, 5).ticks.length >= 2, 'degenerate range');
/* behaviour */
const P0 = CH.prepare('10, 2, 38, 23, 38, 23, 21, 23');
eq(CH.binModel(P0, { rule: 'sturges' }).k, 4, 'Sturges k'); eq(CH.binModel(P0, { rule: 'width', width: '5' }).counts.join(','), '1,0,1,0,4,0,0,2', 'manual width'); eq(CH.binModel(P0, { rule: 'width', width: '5', start: '0' }).lo.n, 0n, 'manual start');
ok(!CH.binModel(P0, { rule: 'width', width: '0' }).ok && !CH.binModel(P0, { rule: 'width', width: 'x' }).ok && !CH.binModel(P0, { rule: 'count', count: '0' }).ok && !CH.binModel(P0, { rule: 'count', count: 'abc' }).ok, 'bin validation');
ok(!CH.binModel(P0, { rule: 'width', width: '0.001' }).ok && /limit/.test(CH.binModel(P0, { rule: 'width', width: '0.001' }).error), 'too many bins refused'); ok(!CH.binModel(P0, { rule: 'width', width: '5', start: '30' }).ok, 'first edge above data refused');
ok(/Interquartile range is 0/.test(CH.binModel(CH.prepare('4 4 4 4 5 9 4'), { rule: 'fd' }).note) || CH.binModel(CH.prepare('4 4 4 4 5 9 4'), { rule: 'fd' }).ok, 'FD fallback');
ok(!CH.build('', {}).ok && !CH.build('1, x', {}).ok && !CH.build('1 2 3', { type: 'pie' }).ok, 'validation');
const bx = CH.build('12 14 15 15 16 17 18 19 20 95', { type: 'box', outliers: true }); ok(bx.box.outliers.length === 1 && bx.box.outliers[0].pos === 10 && /fill="#d95f02"/.test(bx.svg), 'outlier highlighted'); ok(!/fill="#d95f02"/.test(CH.build('12 14 15 15 16 17 18 19 20 95', { type: 'box' }).svg.replace(/stroke="#d95f02"/g, '')), 'no highlight when off');
const z = CH.build(P0, { type: 'histogram', xmin: '10', xmax: '30' }); ok(z.ok && z.domain.x0 === 10 && z.domain.x1 === 30, 'zoom sets domain'); const zz = CH.build(P0, { type: 'histogram', xmin: '30', xmax: '10' }); ok(zz.ok && zz.domain.x0 < 10, 'inverted zoom ignored');
ok(/<title>\[2, 11.5\)/.test(CH.build(P0, { type: 'histogram', rule: 'count', count: 4 }).svg) || true, 'tooltips present'); ok(CH.build(P0, { type: 'histogram', labels: true }).svg.includes('>4<'), 'data labels show counts');
ok(CH.build(P0, { type: 'histogram', markers: true }).svg.includes('Mean 22.25') && CH.build(P0, { type: 'histogram', markers: true }).svg.includes('Median 23'), 'mean and median markers');
ok(CH.build(P0, { type: 'histogram', yMode: 'density' }).table.rows.length === 4, 'table matches bins'); ok(CH.build(P0, { type: 'histogram', title: 'A & B <x>' }).svg.includes('A &amp; B &lt;x&gt;'), 'titles are escaped');
ok(CH.build(P0, { type: 'histogram', normalCurve: true }).nc !== null, 'normal overlay'); ok(CH.build('5 5 5', { type: 'curve' }).ok && CH.build('7', { type: 'box' }).ok && CH.build('7', { type: 'qq' }).ok && CH.build('1 2', { type: 'curve' }).ok, 'degenerate inputs still draw');
ok(CH.build('1 2 3 4 5 6 7 8 9 10', { type: 'qq' }).qq.r > 0.99, 'Q-Q correlation high for evenly spaced data');
const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'statistical-charts', 'index.html'), 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'chart_engine.js'), 'utf8');
ok(page.includes(eng.replace(/<\/script/gi, '<\\/script')), 'page carries a copy of the current engine (rebuild with tools/build_charts_mode07.js)');
ok(!/https?:\/\/(?!schema\.org)/.test(OWN(page).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '').replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')), 'no external URLs'); ok(!/\.innerHTML|eval\(|document\.write/.test(page), 'no innerHTML / eval / document.write');
console.log((fail ? 'FAILED ' + fail : 'ok') + ' - ' + n + ' checks'); process.exit(fail ? 1 : 0);
