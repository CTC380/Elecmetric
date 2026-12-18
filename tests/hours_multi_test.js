/* Tests for tools/hours_engine.js solveMulti (Hours Calculator, Mode 06) against tests/hours_multi_vectors.json
   (independent: tools/gen_hours_multi_vectors.py, Python fractions / datetime), the CEO note's fixed cases and the built page. Run: node tests/hours_multi_test.js */
const H = require('../tools/hours_engine.js'), V = require('./hours_multi_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 110) + ', expected ' + String(b).slice(0, 110)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
V.cases.forEach((c, i) => {
  const tag = '[' + i + ' ' + c.rows.length + ' rows]', r = H.solveMulti({ rows: c.rows.map((x) => Object.assign({ sAp: 'am', eAp: 'am' }, x)), fmt: '24', places: c.places });
  if (!c.e) { ok(r.ok === false || r.empty === true || r.rows.every((x) => x.blank || x.error), 'no valid rows ' + tag); eq(r.errors.length, c.errs, 'errors ' + tag); return; }
  eq(r.errors.length, c.errs, 'error count ' + tag); eq(r.ok, c.errs === 0, 'ok flag ' + tag); eq(r.partial, c.errs > 0, 'partial flag ' + tag);
  const e = c.e; eq(r.count, e.count, 'count ' + tag); eq(r.total.hms, e.hms, 'total hms ' + tag); eq(r.total.hmsFull, e.hmsFull, 'total hmsFull ' + tag); eq(r.total.words, e.words, 'total words ' + tag); eq(r.total.decimal, e.dec, 'total decimal ' + tag); eq(r.total.minutes, e.minutes, 'total minutes ' + tag); eq(r.total.seconds, e.seconds, 'total seconds ' + tag);
  eq(r.average.hms, e.avgHms, 'average hms ' + tag); eq(r.average.decimal, e.avgDec, 'average decimal ' + tag); eq(r.longest.label, e.longest, 'longest ' + tag); eq(r.shortest.label, e.shortest, 'shortest ' + tag);
  const okRows = r.rows.filter((x) => x.sec); eq(okRows.map((x) => x.hms).join(','), e.rowsHms.join(','), 'row durations ' + tag); eq(okRows.map((x) => x.decimal).join(','), e.rowsDec.join(','), 'row decimals ' + tag);
  eq(r.verifyOk, true, 'self-checks ' + tag + ' ' + JSON.stringify(r.verify.filter((v) => !v[1]))); ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([r.sentence, r.errors, okRows.map((x) => [x.label, x.detail, x.hms])])), 'no undefined or NaN text ' + tag);
});
V.bad.forEach((row, i) => { const r = H.solveMulti({ rows: [Object.assign({ sAp: 'am', eAp: 'am' }, row)], fmt: '24', places: 2 }); eq(r.ok, false, 'must refuse ' + JSON.stringify(row)); ok(r.errors.length === 1 && r.errors[0].length > 10, 'message for ' + JSON.stringify(row)); });
// CEO note section 9
const D = (arr) => H.solveMulti({ rows: arr.map((d) => ({ type: 'dur', dur: d })), fmt: '24', places: 2 });
eq(D(['02:30', '03:45', '01:15', '02:00']).total.hms, '9:30', 'CEO example total 09:30'); eq(D(['02:30', '03:45']).total.words, '6 hours 15 minutes', 'CEO verification 02:30 + 03:45'); eq(D(['02:30', '03:45', '01:15', '02:00']).total.decimal, '9.50', 'decimal hours');
eq(D(['2:30', '3:45', '1:15', '2:00']).rows.map((x) => x.hms).join(' '), '2:30 3:45 1:15 2:00', 'individual durations');
eq(D(['100:00', '100:30']).total.hms, '200:30', 'beyond 24 hours is not wrapped'); eq(D(['0:59:59', '0:00:01']).total.hms, '1:00', 'seconds carry'); eq(D(['1.5h', '45 min', '30s']).total.hmsFull, '2:15:30', 'mixed units'); eq(D(['0:30', '']).count, 1, 'blank row ignored'); eq(D(['', '']).empty, true, 'all blank = empty'); eq(D(['0:10', 'x']).partial, true, 'bad row does not block the others'); eq(D(['0:10', 'x']).total.hms, '0:10', 'bad row not counted');
eq(D(['0.1h', '0.2h']).total.hms, '0:18', 'exact fractions (0.1 h + 0.2 h = 18 min)');
const S = (o) => H.solveMulti({ rows: [Object.assign({ type: 'span', sAp: 'am', eAp: 'am' }, o)], fmt: o.fmt || '24', places: 2 });
eq(S({ start: '22:00', end: '06:00', next: true }).total.hms, '8:00', 'overnight row'); eq(S({ start: '22:00', end: '06:00', next: false }).ok, false, 'overnight row without next day refused'); ok(/ends next day/.test(S({ start: '22:00', end: '06:00', next: false }).error), 'message mentions next day');
eq(S({ start: '9:30', end: '6:15', fmt: '12' }).ok, false, '12-hour row without AM/PM refused'); ok(/add AM or PM/.test(S({ start: '9:30', end: '6:15', fmt: '12' }).error), 'asks for AM/PM'); eq(S({ start: '9:30 AM', end: '6:15 PM', fmt: '12' }).total.words, '8 hours 45 minutes', '12-hour row with suffixes'); eq(S({ start: '10:00', end: '10:00', next: false }).total.hms, '0:00', 'same time zero');
eq(H.solveMulti({ rows: [{ type: 'dur', dur: '1:00' }, { type: 'dur', dur: '2:00', label: 'B' }], fmt: '24' }).rows[0].label, 'Row 1', 'default label'); eq(H.solveMulti({ rows: [], fmt: '24' }).empty, true, 'no rows'); eq(H.solveMulti({ rows: Array.from({ length: 500 }, () => ({ type: 'dur', dur: '1:15' })), fmt: '24' }).total.hms, '625:00', '500 rows');
const pg = path.join(__dirname, '../calculators/multiple-duration-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8'), vis = h.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>Multiple Duration Calculator/.test(h), 'page title'); ok(['ns-rows', 'ns-fmt', 'ns-places'].every((id) => h.indexOf('id="' + id + '"') > 0), 'inputs present'); ok(h.indexOf('solveMulti') > 0, 'engine inlined');
  ok(vis.indexOf('9:30') > 0 && vis.indexOf('2:30 + 3:45 = 6:15') > 0, 'worked example calculated by the engine'); ok(!/undefined|NaN|\[object Object\]/.test(vis), 'no undefined or NaN in page text'); ok((h.match(/<h1/g) || []).length === 1, 'one h1');
  require('../tools/hours_modes.js').LIST.forEach((m) => ok((h.indexOf('<a class="chip' + (m[0] === 'multi' ? ' on' : '') + '" href="../' + m[1] + '/"') > 0) === m[4], 'mode strip link for Mode ' + m[2] + ' matches its built flag'));
} else bad('built page missing: run node tools/hours_multi_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
