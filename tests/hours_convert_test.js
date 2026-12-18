/* Tests for tools/hours_engine.js solveConvert (Hours Calculator, Mode 05) against tests/hours_convert_vectors.json
   (independent: tools/gen_hours_convert_vectors.py, Python fractions + decimal), the CEO note's conversion table and the built page. Run: node tests/hours_convert_test.js */
const H = require('../tools/hours_engine.js'), V = require('./hours_convert_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 110) + ', expected ' + String(b).slice(0, 110)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
V.cases.forEach((c, i) => {
  const tag = '[' + i + ' ' + c.value + ' ' + c.unit + ' p' + c.places + ']', e = c.e, r = H.solveConvert({ value: c.value, unit: c.unit, places: c.places });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  r.rows.forEach((x) => { eq(x.value, e.rows[x.key][0], x.key + ' value ' + tag); eq(x.exact, e.rows[x.key][1], x.key + ' exact ' + tag); eq(x.isExact, e.rows[x.key][2], x.key + ' terminating flag ' + tag); });
  eq(r.rows.length, 6, 'six units ' + tag); eq(r.words, e.words, 'words ' + tag); eq(r.hms, e.hms, 'hms ' + tag); eq(r.hmsFull, e.hmsFull, 'hmsFull ' + tag); eq(r.decimal, e.dec, 'decimal ' + tag); eq(r.decimalExact, e.decExact, 'decimal exact ' + tag); eq(r.minutes, e.minutes, 'minutes ' + tag); eq(r.seconds, e.seconds, 'seconds ' + tag);
  eq(r.verifyOk, true, 'self-checks ' + tag + ' ' + JSON.stringify(r.verify.filter((v) => !v[1]))); ok(r.steps.length >= 6, 'working ' + tag); ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.sentence])), 'no undefined or NaN text ' + tag);
});
V.bad.forEach(([v, u]) => { const r = H.solveConvert({ value: v, unit: u, places: 2 }); eq(r.ok, false, 'must refuse ' + v.slice(0, 20) + ' ' + u); ok(typeof r.error === 'string' && r.error.length > 8, 'message for ' + v.slice(0, 20) + ' ' + u); });
const C = (v, u, p) => H.solveConvert({ value: v, unit: u, places: p === undefined ? 2 : p }), R = (x, k) => x.rows.find((r) => r.key === k).exact;
// CEO note section 8 table
eq(R(C('3', 'h'), 'min'), '180', 'hours to minutes'); eq(R(C('3', 'h'), 's'), '10800', 'hours to seconds'); eq(R(C('150', 'min'), 'h'), '2.5', 'minutes to hours'); eq(R(C('5', 'min'), 's'), '300', 'minutes to seconds'); eq(R(C('120', 's'), 'min'), '2', 'seconds to minutes'); eq(R(C('7200', 's'), 'h'), '2', 'seconds to hours'); eq(R(C('2', 'd'), 'h'), '48', 'days to hours');
eq(C('8.75', 'h').hms, '8:45', 'decimal hours to H:MM'); eq(C('8:45', 'hms').decimalExact, '8.75', 'H:MM to decimal'); eq(C('150', 'min').decimal, '2.50', 'minutes to decimal hours (CEO)'); eq(C('7200', 's').decimal, '2.00', 'seconds to decimal hours (CEO)'); eq(C('30:00', 'hms').words, '30 hours', '30:00 is 30 hours');
eq(R(C('1', 'min'), 'h'), '0.016667', 'repeating shown rounded (max of places and 6 digits)'); eq(C('1', 'min').rows.find((r) => r.key === 'h').isExact, false, 'repeating flagged'); eq(C('1', 'wk').rows.find((r) => r.key === 'ms').exact, '604800000', 'week in ms'); eq(R(C('0.1', 'h'), 'min'), '6', '0.1 h = 6 min');
eq(C(' 86,400,000 ', 'ms').words, '24 hours', 'thousands separators and spaces'); eq(C('0', 's').words, '0 hours', 'zero');
const pg = path.join(__dirname, '../calculators/hours-minutes-seconds-converter/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8'), vis = h.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>Hours Minutes Seconds Converter/.test(h), 'page title'); ok(['ns-value', 'ns-unit', 'ns-places'].every((id) => h.indexOf('id="' + id + '"') > 0), 'inputs present'); ok(h.indexOf('solveConvert') > 0, 'engine inlined');
  ok(vis.indexOf('2.5 h × 60 = 150 min') > 0 && vis.indexOf('1 week × 7 = 7 days') > 0, 'formula table calculated by the engine'); ok(!/undefined|NaN|\[object Object\]/.test(vis), 'no undefined or NaN in page text'); ok((h.match(/<h1/g) || []).length === 1, 'one h1');
  require('../tools/hours_modes.js').LIST.forEach((m) => ok((h.indexOf('<a class="chip' + (m[0] === 'convert' ? ' on' : '') + '" href="../' + m[1] + '/"') > 0) === m[4], 'mode strip link for Mode ' + m[2] + ' matches its built flag'));
} else bad('built page missing: run node tools/hours_convert_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
