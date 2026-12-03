/* Tests for tools/sn_eng_engine.js (Scientific Notation Calculator, Mode 03, Engineering Notation Converter) against tests/sn_eng_vectors.json
   (independent: gen_sn_eng_vectors.py, Decimal and exact Fraction, which must agree before a vector is written), the CEO note's table (1,000 ... 0.000001) and its SI prefix
   table, quantity reading (4.7uF, 2.2 kohm, 5 MHz, 25 mA, 3 cm, unit box), errors, the prefix ladder, and (when built) the page calculators/engineering-notation-converter/index.html.
   Run: node tests/sn_eng_test.js */
const E = require('../tools/sn_eng_engine.js'), V = require('./sn_eng_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const R = (v, o) => E.run(Object.assign({ v }, o || {}));
const row = (r, k) => r.rows.find((x) => x.key === k);
const T = (r, k) => { const x = row(r, k); return x ? x.text : undefined; };
for (const [text, ubox, sig, target, eng, pref, sci, plain, tt] of V.cases) {
  const r = R(text, { unit: ubox, sig, target }), tag = '[' + text + (ubox ? ' | ' + ubox : '') + ' sig ' + sig + ' -> ' + target + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(T(r, 'engineering'), eng, 'engineering ' + tag); eq(T(r, 'prefix'), pref, 'prefix ' + tag); eq(T(r, 'scientific'), sci, 'scientific ' + tag); eq(T(r, 'decimal'), plain, 'plain ' + tag);
  eq(T(r, 'target') === undefined ? null : T(r, 'target'), tt, 'target ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag + ' ' + JSON.stringify(r.verify.filter((v) => !v.ok)));
  ok(r.steps.length >= 4 && r.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(r.ladder.length >= 9 && r.ladder.length <= 10 && r.ladder.filter((x) => x.eng).length === 1, 'ladder has exactly one engineering row ' + tag);
  const er = r.ladder.find((x) => x.eng); ok(er && er.exp === r.eng.exp, 'ladder engineering row is the engineering exponent ' + tag);
  ok(!/undefined|NaN|\[object|Infinity/.test(JSON.stringify([r.steps, r.rows.map((x) => [x.text === null ? '' : x.text, x.copy === null ? '' : x.copy]), r.ladder, r.summary, r.notes, r.verify])), 'no undefined or NaN text ' + tag);
}
// CEO note table: ordinary, scientific, engineering
for (const [v, sci, eng] of [['1000', '1 \u00d7 10^3', '1 \u00d7 10^3'], ['10000', '1 \u00d7 10^4', '10 \u00d7 10^3'], ['100000', '1 \u00d7 10^5', '100 \u00d7 10^3'], ['1000000', '1 \u00d7 10^6', '1 \u00d7 10^6'], ['0.001', '1 \u00d7 10^-3', '1 \u00d7 10^-3'], ['0.000001', '1 \u00d7 10^-6', '1 \u00d7 10^-6']]) { const r = R(v); eq(T(r, 'scientific'), sci, 'note sci ' + v); eq(T(r, 'engineering'), eng, 'note eng ' + v); }
// CEO note prefix table
for (const [p, name, sym] of [[3, 'kilo', 'k'], [6, 'mega', 'M'], [9, 'giga', 'G'], [12, 'tera', 'T'], [-3, 'milli', 'm'], [-6, 'micro', '\u00b5'], [-9, 'nano', 'n'], [-12, 'pico', 'p']]) { const r = R('1e' + p); eq(row(r, 'prefix').name, name, 'prefix name 1e' + p); eq(row(r, 'prefix').sym, sym, 'prefix symbol 1e' + p); }
// reading the quantity
const same = (a, b, m) => { eq(JSON.stringify(a.value), JSON.stringify(b.value), m + ' value'); eq(a.unit, b.unit, m + ' unit'); };
same(R('4.7uF'), R('4.7', { unit: 'uF' }), '4.7uF vs unit box'); same(R('4.7 \u00b5F'), R('4.7e-6 F'), '4.7 uF vs 4.7e-6 F'); same(R('2.2 kohm'), R('2200', { unit: '\u03a9' }), '2.2 kohm'); same(R('2.2 k\u03a9'), R('2.2', { unit: 'kohm' }), '2.2 kOhm symbol');
eq(R('2.2 kohm').unit, '\u03a9', 'ohm becomes the ohm sign'); eq(T(R('5 MHz'), 'prefix'), '5 MHz', '5 MHz'); eq(T(R('5 MHz'), 'decimal'), '5000000 Hz', '5 MHz plain'); eq(T(R('25 mA'), 'engineering'), '25 \u00d7 10^-3 A', '25 mA engineering'); eq(T(R('25 mA'), 'scientific'), '2.5 \u00d7 10^-2 A', '25 mA scientific');
eq(T(R('3 cm'), 'prefix'), '30 mm', '3 cm is 30 mm'); eq(T(R('3 cm'), 'decimal'), '0.03 m', '3 cm plain'); eq(T(R('2 hW'), 'decimal'), '200 W', 'hecto'); eq(T(R('2 daW'), 'decimal'), '20 W', 'deca'); eq(T(R('5 dm'), 'decimal'), '0.5 m', 'deci');
eq(T(R('4.7k'), 'prefix'), '4.7 k', 'bare k'); eq(T(R('100u'), 'decimal'), '0.0001', 'bare u'); eq(T(R('10m'), 'decimal'), '0.01', 'bare m is milli'); eq(T(R('5', { unit: 'm' }), 'decimal'), '5 m', 'unit box m is the metre'); eq(T(R('5', { unit: 'mm' }), 'decimal'), '0.005 m', 'unit box mm');
eq(T(R('4.7e3 Hz'), 'prefix'), '4.7 kHz', 'e-notation with unit'); eq(T(R('4.7 \u00d7 10^3 Hz'), 'prefix'), '4.7 kHz', 'times form with unit'); eq(T(R('-4.7uF'), 'engineering'), '-4.7 \u00d7 10^-6 F', 'negative');
eq(T(R('4700', { unit: 'rpm' }), 'prefix'), null, 'free unit gets no prefix'); eq(T(R('4700', { unit: 'rpm' }), 'engineering'), '4.7 \u00d7 10^3 rpm', 'free unit is kept'); eq(T(R('4700', { unit: 'rpm', target: 'k' }), 'target'), '4.7 krpm', 'free unit with a chosen prefix');
// target prefix
eq(T(R('0.0000047', { unit: 'F', target: 'n' }), 'target'), '4700 nF', 'to nano'); eq(T(R('0.0000047', { unit: 'F', target: 'p' }), 'target'), '4700000 pF', 'to pico'); eq(T(R('0.0025', { unit: 'A', target: '\u00b5' }), 'target'), '2500 \u00b5A', 'to micro'); eq(T(R('5 MHz', { target: 'k' }), 'target'), '5000 kHz', 'to kilo'); eq(T(R('1234.5', { unit: 'V', sig: '3', target: 'M' }), 'target'), '0.00123 MV', 'sig then target'); eq(T(R('4.7', { unit: 'V', target: 'base' }), 'target'), '4.7 V', 'to base');
// zero, size, rounding
const z = R('0', { unit: 'V' }); eq(T(z, 'engineering'), '0 V', 'zero'); eq(z.verifyOk, true, 'zero checks'); eq(T(R('1e33'), 'prefix'), null, 'no prefix beyond quetta'); eq(T(R('1e33'), 'engineering'), '1 \u00d7 10^33', 'engineering beyond quetta'); eq(T(R('999.5', { sig: '3' }), 'engineering'), '1 \u00d7 10^3'.replace('1 ', '1.00 '), 'carry into the next prefix');
eq(T(R('1.5', { sig: '4' }), 'engineering'), '1.500 \u00d7 10^0', 'padded'); ok(R('1234567', { sig: '2' }).notes.some((s) => /Rounded to 2/.test(s)), 'rounding note');
// ladder
const l = R('4.7uF'); eq(l.ladder.length, 9, 'common ladder has 9 rows'); eq(R('4.7uF', { range: 'all' }).ladder.length, 21, 'all ladder has 21 rows'); eq(l.ladder.find((x) => x.eng).sym, '\u00b5', 'engineering row is micro'); eq(l.ladder.find((x) => x.sym === 'n').text, '4700', 'nano row'); eq(l.ladder.find((x) => x.sym === '').text, '0.0000047', 'base row'); eq(l.ladder[0].sym, 'T', 'ladder runs from tera down');
// errors
for (const [v, o, what] of [['abc', {}, 'text'], ['4.7 xx', {}, 'unknown trailing text'], ['4.7 mF', { unit: 'A' }, 'unit conflict'], ['4.7 mF', { unit: 'kF' }, 'prefix twice'], ['4.7k', { unit: 'mA' }, 'prefix in both'], ['1', { unit: 'a'.repeat(13) }, 'unit too long'], ['1', { unit: '<b>' }, 'unit tag'], ['1', { sig: '0' }, 'sig 0'], ['1', { target: 'zz' }, 'bad target'], ['1e100001', {}, 'exponent limit'], ['', {}, 'empty']]) { let q; try { q = R(v, o); } catch (e) { bad('threw for ' + what); continue; } eq(q.ok, false, 'rejected ' + what); ok(typeof q.error === 'string' && q.error.length > 3, 'message ' + what); }
eq(R('').empty, true, 'empty flag'); eq(R('4.7 xx').errors.v !== undefined, true, 'error is attached to the number box'); eq(R('1', { unit: 'a'.repeat(13) }).errors.unit !== undefined, true, 'error is attached to the unit box');
// the built page, when present
const pg = path.join(__dirname, '..', 'calculators', 'engineering-notation-converter', 'index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>[^<]{20,70}<\/title>/.test(h), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(h); ok(d && d[1].length >= 80 && d[1].length <= 175, 'page description length');
  ok((h.match(/<h1[ >]/g) || []).length === 1, 'one h1'); ok(/id="faq"/.test(h), 'visible FAQ');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|region1\.google-analytics|analytics\.google|elecmetric\.com|schema\.org|www\.w3\.org)/.test(require('./approved_remote.js').stripApproved(h).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no external hosts');
  ok(!/undefined|NaN|\[object/.test(h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')), 'no undefined or NaN text on the page');
  for (const id of ['nu-v', 'nu-unit', 'nu-sig', 'nu-target', 'nu-range', 'nu-out', 'nu-ladder', 'nu-steps', 'nu-verify', 'nu-hist']) ok(h.indexOf('id="' + id + '"') >= 0, 'page has #' + id);
  ok(h.indexOf('SciNotation') >= 0 && h.indexOf('SciEng') >= 0, 'both engines inlined');
  for (const hr of [...h.matchAll(/href="(\.\.\/[^"#]+)"/g)].map((m) => m[1])) fs.existsSync(path.join(__dirname, '..', 'calculators', 'log-solver')) && ok(fs.existsSync(path.join(path.dirname(pg), hr, 'index.html')) || fs.existsSync(path.join(path.dirname(pg), hr)), 'link resolves ' + hr);
}
console.log(fail ? fail + ' of ' + n + ' checks failed' : 'sn_eng_test: ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
