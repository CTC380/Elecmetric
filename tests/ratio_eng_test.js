/* Tests for tools/ratio_eng_engine.js (Ratio Calculator, Mode 05, Engineering Ratio Analysis) against tests/ratio_eng_vectors.json (independent: gen_ratio_eng_vectors.py),
   the fixed CT, transformer-ratio and ratio-versus-percentage cases of the Ratio Calculator CEO decision note, bad-input handling and the built page. */
const En = require('../tools/ratio_eng_engine.js'), V = require('./ratio_eng_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, m) => { n++; if (!(Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(b)))) bad(m + ': got ' + a + ', expected ' + b); }; /* the engine shows 6 significant digits, so parsed text is good to 1e-5 */
const A = (o) => En.analyse(o);
const num = (t) => Number(String(t).replace(/[^0-9eE+.\-]/g, ' ').trim().split(/\s+/)[0].replace(/^-?$/, 'NaN'));
const row = (r, label) => { const x = r.rows.find((y) => y[0].indexOf(label) === 0); return x ? x[1] : undefined; };
const run = (tool, c) => { const r = A(Object.assign({ tool }, c.in)); if (!r.ok) { bad(tool + ' ' + JSON.stringify(c.in) + ' rejected: ' + r.error); return null; } eq(r.verifyOk, true, tool + ' own checks ' + JSON.stringify(c.in)); return r; };
for (const c of V.ct) { const r = run('ct', c); if (!r) continue; eq(r.pair.text, c.ratio, 'CT ratio ' + JSON.stringify(c.in)); near(num(row(r, 'Ratio factor')), c.k, 'CT factor'); near(num(row(r, c.in.side === 'primary' ? 'Expected secondary' : 'Primary value')), c.out, 'CT converted current ' + JSON.stringify(c.in)); }
for (const c of V.pt) { const r = run('pt', c); if (!r) continue; eq(r.pair.text, c.ratio, 'PT ratio'); near(num(row(r, 'Expected secondary')), c.out, 'PT secondary ' + JSON.stringify(c.in)); }
for (const c of V.turns) { const r = run('turns', c); if (!r) continue; eq(r.pair.text, c.ratio, 'turns ratio'); near(num(row(r, 'Ratio a')), c.a, 'a'); near(num(row(r, 'Secondary voltage')), c.vs, 'Vs'); near(num(row(r, 'Secondary current')), c.is, 'Is'); }
for (const c of V.vdiv) { const r = run('vdiv', c); if (!r) continue; eq(r.pair.text, c.ratio, 'R1:R2'); near(num(row(r, 'Output voltage (no load)')), c.vout, 'Vout'); near(num(row(r, 'Divider current')), c.i, 'I'); if (c.voutL !== undefined) near(num(row(r, 'Output voltage with the load')), c.voutL, 'Vout loaded ' + JSON.stringify(c.in)); }
for (const c of V.idiv) { const r = run('idiv', c); if (!r) continue; eq(row(r, 'Branch current ratio'), c.ratio, 'current ratio ' + JSON.stringify(c.in)); c.i.forEach((x, j) => near(num(row(r, 'Branch ' + (j + 1) + ' (')), x, 'branch ' + (j + 1) + ' ' + JSON.stringify(c.in))); near(num(row(r, 'Equivalent resistance')), c.req, 'Req'); }
for (const c of V.power) { const r = run('power', c); if (!r) continue; eq(r.pair.text, c.ratio, 'power ratio'); near(num(row(r, 'Ratio in decibels')), c.db, 'dB ' + JSON.stringify(c.in)); if (c.eta <= 100) near(num(row(r, 'Efficiency')), c.eta, 'eta'); }
for (const c of V.impedance) { const r = run('impedance', c); if (!r) continue; eq(r.pair.text, c.ratio, 'Z ratio'); near(num(row(r, 'Turns ratio that matches')), c.match, 'matching a'); near(num(row(r, 'Reflection coefficient')), c.gamma, 'gamma ' + JSON.stringify(c.in)); near(num(row(r, 'VSWR')), c.vswr, 'VSWR'); }
for (const c of V.gear) { const r = run('gear', c); if (!r) continue; eq(row(r, c.in.t3 === '' ? 'Gear ratio' : 'Overall ratio'), c.ratio, 'gear ratio ' + JSON.stringify(c.in)); near(num(row(r, 'Output speed')), c.speed, 'speed'); near(num(row(r, 'Output torque')), c.torque, 'torque'); }
for (const c of V.scale) { const r = run('scale', c); if (!r) continue; eq(r.pair.text, c.ratio, 'scale ratio'); near(num(row(r, c.in.dir === 'real' ? 'Real length' : 'Drawing length')), c.res, 'scaled length ' + JSON.stringify(c.in)); near(num(row(r, 'Area scale').split(':')[1]), c.area, 'area'); near(num(row(r, 'Volume scale').split(':')[1]), c.vol, 'volume'); }
// fixed cases from the CEO note
const ct = A({ tool: 'ct', ip: '400', is: '5', side: 'primary', meas: '240' });
eq(ct.pair.text, '80 : 1', 'CT 400:5 = 80:1'); eq(row(ct, 'Ratio factor'), '80', 'ratio factor 80'); eq(row(ct, 'Expected secondary'), '3 A', 'secondary at 240 A primary is 3 A');
eq(ct.repr.map((x) => x[1]).join('|').indexOf('80 : 1') === 0, true, 'ratio panel starts with the ratio');
const two = A({ tool: 'power', pin: '3', pout: '2' });
eq(two.pair.text, '2 : 3', 'Pout:Pin 2:3'); eq(two.repr.find((x) => x[0] === 'Fraction A/B')[1], '2/3', '2:3 fraction A/B'); eq(two.repr.find((x) => x[0] === 'A as a share of the total')[1], '40%', '2:3 A is 40% of the total');
eq(two.repr.find((x) => x[0] === 'B as a share of the total')[1], '60%', '2:3 B is 60% of the total'); eq(two.repr.find((x) => x[0] === 'A as a percentage of B')[1], '\u2248 66.666667%', '2:3 A as a percentage of B (not 40%)');
eq(A({ tool: 'turns', basis: 'turns', p: '2000', s: '100', vin: '11000', iin: '5' }).pair.text, '20 : 1', 'turns 2000:100');
eq(A({ tool: 'vdiv', vin: '12', r1: '10000', r2: '5000', rl: '' }).headline.indexOf('Vout = 4 V'), 0, 'divider 12 V, 10k and 5k gives 4 V');
eq(A({ tool: 'power', pin: '1000', pout: '930' }).headline.indexOf('η = 93 %'), 0, 'efficiency 93 %');
eq(A({ tool: 'gear', t1: '20', t2: '60', t3: '', t4: '', rpm: '1500', tq: '10', eff: '98' }).rows.find((x) => x[0] === 'Output speed')[1], '500 rpm', 'gear 3:1 gives 500 rpm');
eq(A({ tool: 'scale', scale: '1:50', dir: 'real', len: '25' }).rows.find((x) => x[0] === 'Real length')[1], '1250', 'scale 1:50, 25 -> 1250');
// warnings
eq(A({ tool: 'ct', ip: '100', is: '5', side: 'primary', meas: '150' }).warnings.length, 1, 'CT above rated primary warns');
eq(A({ tool: 'power', pin: '1', pout: '2' }).warnings.length, 1, 'output above input warns');
eq(A({ tool: 'vdiv', vin: '12', r1: '10000', r2: '10000', rl: '1000' }).warnings.length, 1, 'heavy divider load warns');
eq(A({ tool: 'ct', ip: '100', is: '2', side: 'primary', meas: '' }).notes.join(' ').indexOf('1 A and 5 A') >= 0, true, 'non-standard CT secondary noted');
// bad input
const refuse = [{ tool: 'ct', ip: '0', is: '5' }, { tool: 'ct', ip: '-100', is: '5' }, { tool: 'ct', ip: 'abc', is: '5' }, { tool: 'ct', ip: '100', is: '5', meas: '-1' }, { tool: 'pt', vp: '11000', vs: '0' }, { tool: 'turns', p: '0', s: '5' }, { tool: 'vdiv', vin: '12', r1: '0', r2: '5' }, { tool: 'vdiv', vin: '12', r1: '5', r2: '5', rl: '0' },
  { tool: 'idiv', it: '10', r: '5, 0' }, { tool: 'idiv', it: '10', r: '5, -2' }, { tool: 'idiv', it: '10', r: '1,2,3,4,5,6,7,8,9' }, { tool: 'power', pin: '0', pout: '5' }, { tool: 'power', pin: '5', pout: '-1' }, { tool: 'impedance', z1: '0', z2: '5' },
  { tool: 'gear', t1: '20', t2: '60', t3: '10', t4: '', eff: '98' }, { tool: 'gear', t1: '20', t2: '60', eff: '120' }, { tool: 'gear', t1: '0', t2: '60', eff: '98' }, { tool: 'scale', scale: '1:0', dir: 'real', len: '5' }, { tool: 'scale', scale: '1', dir: 'real', len: '5' }, { tool: 'scale', scale: '1:2:3', dir: 'real', len: '5' }, { tool: 'nonsense' }, {}];
for (const o of refuse) { const r = A(o); eq(r.ok, false, 'must refuse ' + JSON.stringify(o)); eq(typeof r.error === 'string' && r.error.length > 5, true, 'message ' + JSON.stringify(o)); }
for (const o of [{ tool: 'ct', ip: '', is: '' }, { tool: 'idiv', it: '5', r: '' }, { tool: 'scale', scale: '', dir: 'real', len: '1' }]) { const r = A(o); eq(r.ok === false && r.empty === true && typeof r.hint === 'string', true, 'empty input flagged ' + JSON.stringify(o)); }
for (const t of En.ORDER) { const d = En.TOOLS[t]; eq(typeof d.name === 'string' && d.fields.length >= 2 && d.examples.length >= 3, true, 'definition ' + t); for (const ex of d.examples) { const r = A(Object.assign({ tool: t }, Object.fromEntries(d.fields.map((f) => [f[0], f[2]])), ex[1])); eq(r.ok && r.verifyOk, true, 'example ' + t + ': ' + ex[0]); eq(/undefined|NaN|\[object|null/.test(JSON.stringify([r.rows, r.steps, r.headline, r.summary])), false, 'no undefined text in example ' + t + ': ' + ex[0]); } }
// the built page
const html = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'engineering-ratio-analysis', 'index.html'), 'utf8');
['<h1>Engineering Ratio Analysis Calculator</h1>', 'id="ns-tool"', 'id="ns-fields"', 'Mode 05', 'href="../ratio-distribution-calculator/"', 'href="../ratio-calculator/"', 'href="../transformer-turns-ratio/"', 'href="../pt-ratio/"', 'id="related"'].forEach((s) => eq(html.indexOf(s) >= 0, true, 'page has ' + s));
eq(html.indexOf('(coming)'), -1, 'no coming-soon chips on Mode 05');
console.log('ratio_eng_test: ' + n + ' checks, ' + fail + ' failures'); process.exit(fail ? 1 : 0);
