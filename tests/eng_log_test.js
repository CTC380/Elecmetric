/* Tests for tools/eng_log_engine.js (Log Calculator, Mode 05, Engineering Logarithmic) against tests/eng_log_vectors.json
   (independent: gen_eng_log_vectors.py, mpmath 60 digits from the definitions), the CEO note's test cases, domain errors, the checks each result returns, and the built page. */
const E = require('../tools/eng_log_engine.js'), V = require('./eng_log_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const close = (a, b, m, tol) => { n++; const e = Math.abs(a - b), t = (tol || 1e-11) * Math.max(1, Math.abs(Number(b))); if (!(e <= t)) bad(m + ': got ' + a + ', expected ' + b); };
const run = (i) => E.run(i);
const good = (r, m) => { ok(r.ok, m + ' rejected: ' + r.error); return r.ok; };

for (const [i, x] of V.db) {
  const r = run(i), t = '[' + JSON.stringify(i) + ']'; if (!good(r, t)) continue;
  close(r.gainDb, +x.db, 'dB ' + t); close(r.powerRatio, +x.pr, 'power ratio ' + t, 1e-10); close(r.voltageRatio, +x.vr, 'voltage ratio ' + t, 1e-10); close(r.currentRatio, +x.ir, 'current ratio ' + t, 1e-10); close(r.nepers, +x.np, 'nepers ' + t, 1e-10);
  eq(r.verifyOk, true, 'checks ' + t); ok(r.steps.length >= 3 && r.rows.length >= 6 && /dB/.test(r.summary), 'working and summary ' + t);
}
for (const [i, x] of V.level) {
  const r = run(i), t = '[' + JSON.stringify(i) + ']'; if (!good(r, t)) continue;
  close(r.powerW, +x.P, 'power ' + t, 1e-10); close(r.volts, +x.V, 'volts ' + t, 1e-10);
  for (const k of ['dBW', 'dBm', 'dBV', 'dBmV', 'dBuV']) close(r[k], +x[k], k + ' ' + t, 1e-10);
  eq(r.verifyOk, true, 'checks ' + t);
}
for (const [i, x] of V.filter) {
  const r = run(i), t = '[' + JSON.stringify(i) + ']'; if (!good(r, t)) continue;
  close(r.fc, +x.fc, 'fc ' + t, 1e-10); close(r.gainDb, +x.db, 'gain ' + t, 1e-9); close(r.ratio, +x.ratio, 'ratio ' + t, 1e-10); close(r.phase, +x.phase, 'phase ' + t, 1e-9); close(r.tau, +x.tau, 'tau ' + t, 1e-10);
  eq(r.verifyOk, true, 'checks ' + t); eq(r.plot.length, 81, 'plot points ' + t); ok(r.tables[0].rows.length === 8, 'sweep rows ' + t);
}
for (const [i, x] of V.chain) {
  const r = run(i), t = '[' + JSON.stringify(i) + ']'; if (!good(r, t)) continue;
  close(r.totalDb, +x.total, 'total ' + t, 1e-11); close(r.outDbm, +x.outDbm, 'output dBm ' + t, 1e-11); close(r.outW, +x.outW, 'output W ' + t, 1e-9);
  eq(r.verifyOk, true, 'checks ' + t);
}

/* the CEO note's independent test cases */
const db = (kind, v1, v2) => run({ mode: 'db', kind, known: 'values', v1, v2 });
close(db('power', '1', '100').gainDb, 20, 'note: 10 log10(100) = 20 dB');
close(db('voltage', '1', '10').gainDb, 20, 'note: 20 log10(10) = 20 dB');
close(db('current', '2', '4').gainDb, 20 * Math.log10(2), 'note: current gain');
close(run({ mode: 'db', kind: 'power', known: 'db', db: '3' }).powerRatio, 1.9952623149688795, 'note: +3 dB is a power ratio of 1.995');
close(run({ mode: 'db', kind: 'power', known: 'db', db: '-3' }).powerRatio, 0.5011872336272722, 'note: -3 dB');
eq(run({ mode: 'db', kind: 'power', known: 'db', db: '0' }).headline[1], 'unity (no change)', 'zero dB is unity');
eq(run({ mode: 'db', kind: 'power', known: 'db', db: '-6' }).headline[1], 'attenuation', 'negative dB is attenuation');
eq(run({ mode: 'db', kind: 'power', known: 'ratio', ratio: '100' }).headline[0], '20 dB', 'ratio 100 reads 20 dB exactly');
eq(run({ mode: 'db', kind: 'power', known: 'ratio', ratio: '1000' }).headline[0], '30 dB', 'ratio 1000 reads 30 dB');
eq(run({ mode: 'db', kind: 'power', known: 'ratio', ratio: '0.001' }).headline[0], '\u221230 dB'.replace('\u2212', '-'), 'ratio 0.001 reads -30 dB');
/* impedance: 20 log is not the power gain when the impedances differ */
const u = run({ mode: 'db', kind: 'voltage', known: 'values', v1: '1', v2: '10', z1: '50', z2: '75' });
close(u.gainDb, 20 - 10 * Math.log10(1.5), 'unequal impedances: 20 log(Vr) + 10 log(Z1/Z2)'); ok(u.unequal && /not the power gain/.test(u.steps.join(' ')), 'unequal impedance warning');
/* an impedance entered on one side only is refused */
eq(run({ mode: 'db', kind: 'voltage', known: 'values', v1: '1', v2: '10', z1: '50' }).ok, false, 'one impedance only');
/* dBm and dBW */
close(run({ mode: 'level', kind: 'power', unit: 'W', value: '1' }).dBm, 30, '1 W = 30 dBm'); close(run({ mode: 'level', kind: 'power', unit: 'mW', value: '1' }).dBm, 0, '1 mW = 0 dBm');
close(run({ mode: 'level', kind: 'power', unit: 'dBm', value: '0' }).powerW, 0.001, '0 dBm = 1 mW'); close(run({ mode: 'level', kind: 'power', unit: 'dBW', value: '0' }).dBm, 30, '0 dBW = 30 dBm');
close(run({ mode: 'level', kind: 'power', unit: 'dBm', value: '-30' }).powerW, 1e-6, '-30 dBm = 1 uW', 1e-12); close(run({ mode: 'level', kind: 'power', unit: 'dBm', value: '43' }).powerW, 19.952623149688797, '43 dBm = 20 W');
close(run({ mode: 'level', kind: 'voltage', unit: 'V', value: '1' }).dBuV, 120, '1 V = 120 dBuV'); close(run({ mode: 'level', kind: 'voltage', unit: 'dBuV', value: '0', z: '50' }).dBm, 10 * Math.log10(2e-11), '0 dBuV across 50 ohm is -106.99 dBm');
close(run({ mode: 'level', kind: 'voltage', unit: 'dBuV', value: '107', z: '50' }).dBm, 107 - 106.98970004336019, '107 dBuV is 0.0103 dBm', 1e-9);
close(run({ mode: 'level', kind: 'voltage', unit: 'V', value: '0.7745966692414834', z: '600' }).dBm, 0, '0.7746 V across 600 ohm is 0 dBm', 1e-9);
eq(run({ mode: 'level', kind: 'power', unit: 'dBm', value: '10', z: '' }).z, 50, 'impedance defaults to 50 ohm');
/* filters */
const rc = run({ mode: 'filter', ftype: 'rc', resp: 'lp', r: '1', ru: 'kohm', c: '0.1', cu: 'uF', f: '1', fu: 'kHz' });
close(rc.fc, 1 / (2 * Math.PI * 1000 * 1e-7), 'RC fc'); close(rc.tau, 1e-4, 'RC tau');
const at = run({ mode: 'filter', ftype: 'fc', resp: 'lp', fc: '1', fcu: 'kHz', f: '1', fu: 'kHz' }); close(at.gainDb, -3.010299956639812, 'fc gain -3.0103 dB'); close(at.phase, -45, 'fc phase -45'); close(at.ratio, Math.SQRT1_2, 'fc ratio 0.7071');
const dec = run({ mode: 'filter', ftype: 'fc', resp: 'lp', fc: '1', fcu: 'kHz', f: '10', fu: 'kHz' }); close(dec.gainDb, -10 * Math.log10(101), 'one decade above fc: -20.04 dB');
const hp = run({ mode: 'filter', ftype: 'fc', resp: 'hp', fc: '1', fcu: 'kHz', f: '100', fu: 'Hz' }); close(hp.gainDb, -10 * Math.log10(101), 'high-pass one decade below fc'); close(hp.phase, Math.atan(10) * 180 / Math.PI, 'high-pass phase leads');
const tiny = run({ mode: 'filter', ftype: 'fc', resp: 'lp', fc: '1e9', fcu: 'Hz', f: '1', fu: 'Hz' }); ok(tiny.gainDb < 0 && tiny.gainDb > -1e-15, 'tiny x keeps its precision: ' + tiny.gainDb);
const huge = run({ mode: 'filter', ftype: 'fc', resp: 'lp', fc: '1', fcu: 'Hz', f: '1e200', fu: 'Hz' }); close(huge.gainDb, -4000, 'huge x');
const rl = run({ mode: 'filter', ftype: 'rl', resp: 'hp', r: '100', ru: 'ohm', l: '10', lu: 'mH', f: '1', fu: 'kHz' }); close(rl.fc, 100 / (2 * Math.PI * 0.01), 'RL fc');
for (let k = 1; k < rc.plot.length; k++) ok(rc.plot[k].db <= rc.plot[k - 1].db + 1e-12, 'low-pass plot never rises');
/* chain */
const ch = run({ mode: 'chain', unit: 'dBm', value: '0', stages: '+20, -3, -1.5, +12' }); close(ch.totalDb, 27.5, 'chain total'); close(ch.outDbm, 27.5, 'chain out'); eq(ch.tables[0].rows.length, 5, 'chain rows');
close(run({ mode: 'chain', unit: 'W', value: '1', stages: '-10 dB, -10 dB' }).outDbm, 10, 'chain from 1 W (30 dBm) minus 20 dB');
close(run({ mode: 'chain', unit: 'mW', value: '1', stages: '3' }).outDbm, 3, 'chain from 1 mW');

/* domain and input handling */
const errs = (i, m) => { const r = run(i); eq(r.ok, false, m + ' must be rejected'); ok(r.empty === true || (typeof r.error === 'string' && r.error.length > 8), m + ' message'); return r; };
for (const e of V.err.ratio) errs({ mode: 'db', kind: 'power', known: 'ratio', ratio: e }, 'ratio [' + e + ']');
for (const e of V.err.db) errs({ mode: 'db', kind: 'power', known: 'db', db: e }, 'dB [' + e + ']');
ok(/undefined/.test(errs({ mode: 'db', kind: 'power', known: 'values', v1: '0', v2: '5' }, 'P1 = 0').error), 'log of zero is undefined');
ok(/negative/.test(errs({ mode: 'db', kind: 'power', known: 'values', v1: '5', v2: '-5' }, 'P2 < 0').error), 'no real result for a negative');
eq(run({ mode: 'db', kind: 'power', known: 'values', v1: '', v2: '' }).empty, true, 'empty fields are not an error');
errs({ mode: 'level', kind: 'power', unit: 'W', value: '0' }, '0 W'); errs({ mode: 'level', kind: 'power', unit: 'W', value: '5', z: '0' }, 'zero impedance');
errs({ mode: 'filter', ftype: 'rc', resp: 'lp', r: '0', c: '1', f: '1' }, 'R = 0'); errs({ mode: 'chain', unit: 'dBm', value: '0', stages: '3, x' }, 'bad stage'); errs({ mode: 'chain', unit: 'dBm', value: '0', stages: '5000' }, 'stage too large');
eq(run({ mode: 'db', kind: 'power', known: 'values', v1: '1,000', v2: '10,000' }).headline[0], '10 dB', 'commas are ignored');
eq(run({ mode: 'db', kind: 'power', known: 'db', db: '\u22123' }).gainDb, -3, 'unicode minus accepted');
errs({ mode: 'db', kind: 'power', known: 'values', v1: '1e-300', v2: '1e300' }, 'ratio beyond double range');
ok(Math.abs(run({ mode: 'db', kind: 'power', known: 'values', v1: '1e-150', v2: '1e150' }).gainDb - 3000) < 1e-6, 'numerical extremes in a ratio');
eq(run({ mode: 'db', kind: 'power', known: 'db', db: '1e-9' }).headline[1], 'gain', 'a tiny gain is still a gain');

/* the built page, when present */
const pg = path.join(__dirname, '..', 'calculators', 'engineering-logarithm', 'index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/Engineering Logarithmic/.test(h) && /id="nu"/.test(h), 'page has the tool'); ok((h.match(/<h1>/g) || []).length === 1, 'one h1'); ok(!/localStorage\.setItem\([^)]*\)[^;]*password/i.test(h), 'no secrets');
  ok(/EngLog/.test(h) && !/Quad\.|LogRules/.test(h.split('<script>').pop().slice(0, 400)), 'engine is inlined');
  ['../logarithm/', '../antilog-calculator/', '../log-solver/', '../log-rules/'].forEach((l) => ok(h.indexOf('href="' + l + '"') > 0, 'mode strip links ' + l));
  ok(!/\(coming\)/.test(h.replace(/<nav class="fmodes"[\s\S]*?<\/nav>/, '')), 'no coming-soon text outside the strip');
}
console.log((fail ? 'FAILED ' : 'PASS ') + (n - fail) + '/' + n + ' checks');
process.exit(fail ? 1 : 0);
