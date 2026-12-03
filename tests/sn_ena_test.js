/* Tests for tools/sn_ena_engine.js (Scientific Notation Calculator, Mode 05, Engineering Numerical Analysis) against tests/sn_ena_vectors.json
   (independent: gen_sn_ena_vectors.py; pi by Machin's formula; Decimal and exact Fraction, which must agree for every vector), the CEO note's quantity table and capacitor example,
   quantity reading (units, prefixes, V/m, Wh), the unit ladders, the eleven specialist quantities, the engineering calculations, errors, and (when built) the page
   calculators/engineering-numerical-analysis/index.html.   Run: node tests/sn_ena_test.js */
const E = require('../tools/sn_ena_engine.js'), V = require('./sn_ena_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const X = (t) => String(t).replace(/\u00d7/g, 'x');
const A = (v, o) => E.analyse(Object.assign({ v }, o || {})), C = (fn, values, sig) => E.calculate({ fn, values, sig });
const row = (r, k) => r.rows.find((x) => x.key === k).text;
// calculation vectors
for (const [fn, typed, sci, exact] of V.calc) {
  const r = C(fn, typed), tag = '[' + fn + ' ' + JSON.stringify(typed) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(X(row(r, 'scientific')).replace(/ [^\dx^\-. ]+(\/m)?$/, '').replace(/ (V|A|W|s|J|C|F|H|Hz|\u03a9|V\/m)$/, ''), X(sci), 'result ' + tag); eq(r.exact, exact, 'exact flag ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag + ' ' + JSON.stringify(r.verify.filter((v) => !v.ok)));
  ok(r.steps.length >= 3 && r.steps.every((s) => typeof s === 'string' && s.length > 6), 'working ' + tag);
  ok(!/undefined|NaN|\[object|Infinity|null/.test(JSON.stringify([r.steps, r.rows.map((x) => [x.text === null ? '' : x.text, x.copy === null ? '' : x.copy]), r.summary, r.notes, r.verify, r.ladder.map((l) => l.full)])), 'no undefined or NaN text ' + tag);
}
// analysis vectors
for (const [typed, dim, ladder] of V.analysis) {
  const r = A(typed), tag = '[' + typed + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.quantity, dim, 'quantity ' + tag); eq(r.ladder.length, ladder.length, 'ladder length ' + tag); eq(r.verifyOk, true, 'checks ' + tag + ' ' + JSON.stringify(r.verify.filter((v) => !v.ok)));
  ladder.forEach(([u, sci, exact], i) => { const l = r.ladder[i]; eq(l.unit, u, 'ladder unit ' + i + ' ' + tag); eq(X(l.sci), X(sci), 'ladder value ' + u + ' ' + tag); eq(l.exact, exact, 'ladder exact flag ' + u + ' ' + tag); });
  ok(!/undefined|NaN|\[object|Infinity|null/.test(JSON.stringify([r.steps, r.rows.map((x) => [x.text === null ? '' : x.text, x.copy === null ? '' : x.copy]), r.summary, r.notes, r.ladder.map((l) => l.full)])), 'no undefined or NaN text ' + tag);
}
// CEO note: the capacitor table
let r = A('4.7e-6 F');
eq(row(r, 'scientific'), '4.7 \u00d7 10^-6 F', 'capacitor scientific'); r = A('4.7e-6', { unit: 'F' }); eq(row(r, 'scientific'), '4.7 \u00d7 10^-6 F', 'capacitor scientific'); eq(row(r, 'e'), '4.7E-6 F', 'capacitor E-notation'); eq(r.rows.map((x) => x.key).slice(0, 5).join(','), 'engineering,prefix,scientific,e,decimal', 'five forms of the brief'); eq(row(r, 'engineering'), '4.7 \u00d7 10^-6 F', 'capacitor engineering'); eq(row(r, 'prefix'), '4.7 \u00b5F', 'capacitor SI prefix'); eq(row(r, 'decimal'), '0.0000047 F', 'capacitor decimal');
// CEO note: the quantity table (typed as an engineer writes them)
for (const [t, dim, sci] of [['4.7 kohm', 'resistance', '4.7 \u00d7 10^3 \u03a9'], ['4.7 \u00b5F', 'capacitance', '4.7 \u00d7 10^-6 F'], ['2.2 mH', 'inductance', '2.2 \u00d7 10^-3 H'], ['2.5 mA', 'current', '2.5 \u00d7 10^-3 A'], ['5.0 MHz', 'frequency', '5.0 \u00d7 10^6 Hz'], ['1.5 kW', 'power', '1.5 \u00d7 10^3 W'], ['3.6 MJ', 'energy', '3.6 \u00d7 10^6 J'], ['1.6e-19 C', 'charge', '1.6 \u00d7 10^-19 C']]) { const q = A(t); eq(q.quantity, dim, 'quantity of ' + t); eq(row(q, 'scientific'), sci.replace('5.0', '5').replace(/\.0 /, ' '), 'brief table ' + t); }
// specialist converters of the brief: the ladders
const lad = (t) => A(t).ladder.map((l) => l.unit).join(',');
eq(lad('4.7 kohm'), 'G\u03a9,M\u03a9,k\u03a9,\u03a9,m\u03a9', 'resistance: ohm, kilo, mega, giga'); eq(lad('4.7 uF'), 'F,mF,\u00b5F,nF,pF', 'capacitance: F, mF, uF, nF, pF'); eq(lad('2.2 mH'), 'H,mH,\u00b5H,nH', 'inductance'); eq(lad('5 MHz'), 'GHz,MHz,kHz,Hz', 'frequency'); eq(lad('1.5 kW'), 'GW,MW,kW,W,mW', 'power');
eq(lad('3.6 MJ'), 'MJ,kJ,J,mJ,MWh,kWh,Wh,mWh', 'energy: J, kJ, MJ, Wh, kWh'); eq(lad('2.5 mA'), 'kA,A,mA,\u00b5A,nA', 'current'); eq(lad('3 mC'), 'kC,C,mC,\u00b5C,nC,Ah,mAh', 'charge'); eq(lad('5 kV/m'), 'MV/m,kV/m,V/m,mV/m', 'electric field: V/m, kV/m');
// values: exact energy conversions
r = A('3.6 MJ'); eq(r.ladder.find((l) => l.unit === 'kWh').text, '1', '3.6 MJ is 1 kWh'); eq(r.ladder.find((l) => l.unit === 'Wh').text, '1000', '3.6 MJ is 1000 Wh'); eq(A('1 kWh').ladder.find((l) => l.unit === 'MJ').text, '3.6', '1 kWh is 3.6 MJ'); eq(A('1 kWh').ladder.find((l) => l.unit === 'J').text, '3600000', '1 kWh in J');
eq(A('1 J').ladder.find((l) => l.unit === 'Wh').exact, false, '1 J in Wh does not terminate'); eq(A('1 J').ladder.find((l) => l.unit === 'Wh').sci, '2.77777777777778 \u00d7 10^-4', '1 J in Wh to 15 figures'); eq(A('1 Ah').ladder.find((l) => l.unit === 'C').text, '3600', '1 Ah is 3600 C');
eq(A('4.7 uF').ladder.find((l) => l.unit === 'nF').text, '4700', '4.7 uF in nF'); eq(A('4.7 uF').ladder.find((l) => l.unit === 'pF').text, '4700000', '4.7 uF in pF'); eq(A('1.6e-19 C').ladder.find((l) => l.unit === 'nC').sci, '1.6 \u00d7 10^-10', 'electron charge in nC'); eq(A('1.6e-19 C').quantity, 'charge', 'electron charge');
// quantity chosen by the user
eq(A('4700', { quantity: 'resistance' }).unit, '\u03a9', 'quantity gives the unit'); eq(A('4.7k', { quantity: 'resistance' }).ladder.find((l) => l.unit === 'k\u03a9').text, '4.7', 'bare prefix with a chosen quantity'); eq(A('4.7 uF', { quantity: 'capacitance' }).ok, true, 'matching quantity');
eq(A('4.7 uF', { quantity: 'resistance' }).ok, false, 'wrong quantity refused'); eq(A('4700').ladder.length, 0, 'no unit, no ladder'); ok(A('4700').notes.some((s) => /No unit/.test(s)), 'note about no unit'); eq(A('4700', { unit: 'rpm' }).ladder.length, 0, 'unknown unit, no ladder'); ok(A('4700', { unit: 'rpm' }).notes.some((s) => /not one of the quantities/.test(s)), 'unknown unit note');
eq(A('0', { unit: 'A' }).ok, true, 'zero'); eq(A('0', { unit: 'A' }).ladder.every((l) => l.text === '0'), true, 'zero ladder'); eq(A('0', { unit: 'A' }).verifyOk, true, 'zero checks'); eq(A('1e-30 F').ok, true, 'extreme small'); eq(A('1e30 Hz').ok, true, 'extreme large'); eq(row(A('1e-24 C'), 'prefix'), '1 yC', 'yocto-coulomb'); eq(A('1e-30 F').verifyOk, true, 'extreme small checks');
// calculations from the CEO note's quantities
eq(row(C('ohm-v', { i: '25 mA', r: '4.7 kohm' }), 'prefix'), '117.5 V', 'V = I R'); eq(C('ohm-v', { i: '25 mA', r: '4.7 kohm' }).exact, true, 'V = I R exact'); eq(row(C('rc', { r: '4.7 kohm', c: '2.2 uF' }), 'prefix'), '10.34 ms', 'RC'); eq(row(C('energy', { p: '1.5 kW', t: '3600 s' }), 'prefix'), '5.4 MJ', 'E = P t'); eq(C('energy', { p: '1.5 kW', t: '3600 s' }).ladder.find((l) => l.unit === 'kWh').text, '1.5', 'E = P t in kWh');
eq(row(C('xc', { f: '1 kHz', c: '100 nF' }), 'scientific'), '1.59154943091895 \u00d7 10^3 \u03a9', 'Xc at 1 kHz, 100 nF'); eq(C('xc', { f: '1 kHz', c: '100 nF' }).exact, false, 'Xc is rounded'); eq(row(C('f0', { l: '10 mH', c: '100 nF' }), 'scientific'), '5.03292121044870 \u00d7 10^3 Hz', 'resonance'); eq(row(C('rpar', { a: '1 kohm', b: '2.2 kohm' }), 'scientific'), '6.875 \u00d7 10^2 \u03a9', 'parallel'); eq(row(C('efield', { v: '5 kV', d: '2 mm' }), 'prefix'), '2.5 MV/m', 'E = V / d');
eq(row(C('p-i2r', { i: '2 mA', r: '1k' }), 'prefix'), '4 mW', 'P = I^2 R'); eq(C('xl', { f: '1 MHz', l: '10 uH' }).exact, false, 'X_L involves pi, so it is rounded'); eq(row(C('xl', { f: '1 MHz', l: '10 uH' }, '6'), 'scientific'), '6.28319 \u00d7 10^1 \u03a9', 'sig figs on a result');
eq(C('ohm-i', { v: '12', r: '3k' }).ladder.map((l) => l.unit).join(','), 'kA,A,mA,\u00b5A,nA', 'result ladder'); ok(C('ohm-i', { v: '1', r: '3' }).notes.some((s) => /does not terminate/.test(s)), 'rounded note');
// errors
for (const [fn, vals, what, field] of [['ohm-r', { v: '5', i: '0' }, 'division by zero', 'i'], ['xc', { f: '0', c: '1u' }, 'zero frequency', 'f'], ['xc', { f: '1k', c: '0' }, 'zero capacitance', ''], ['rpar', { a: '1k', b: '-1k' }, 'zero sum', 'b'], ['ohm-v', { i: '25 F', r: '1' }, 'wrong unit', 'i'], ['ohm-v', { i: '25', r: '' }, 'missing input', 'r'], ['ohm-v', { i: 'abc', r: '1' }, 'not a number', 'i'], ['ohm-v', { i: '1 xx', r: '1' }, 'unknown unit', 'i'], ['efield', { v: '5', d: '0 m' }, 'zero distance', 'd'], ['efield', { v: '5 kV', d: '2 s' }, 'wrong unit for distance', 'd'], ['nope', {}, 'bad formula', 'fn']]) {
  let q; try { q = C(fn, vals); } catch (e) { bad('threw for ' + what); continue; } eq(q.ok, false, 'rejected ' + what); ok(typeof q.error === 'string' && q.error.length > 3, 'message ' + what); if (field) ok(q.errors && q.errors[field] !== undefined, 'error attached to ' + field + ' for ' + what);
}
eq(C('ohm-v', { i: '', r: '' }).empty, true, 'all empty is empty'); eq(C('ohm-v', { i: '1', r: '1' }, '0').ok, false, 'sig 0 refused');
eq(C('ohm-v', { i: '2', r: '2 m' }).ok, true, 'bare m after a resistance is milli'); eq(E.FN.length, 17, 'seventeen calculations'); ok(E.FN.every((f) => f.inputs.length >= 2 && f.formula && f.out), 'every calculation is described');
// the built page, when present
const pg = path.join(__dirname, '..', 'calculators', 'engineering-numerical-analysis', 'index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>[^<]{20,70}<\/title>/.test(h), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(h); ok(d && d[1].length >= 80 && d[1].length <= 175, 'page description length');
  ok((h.match(/<h1[ >]/g) || []).length === 1, 'one h1'); ok(/id="faq"/.test(h), 'visible FAQ');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|region1\.google-analytics|analytics\.google|elecmetric\.com|schema\.org|www\.w3\.org)/.test(require('./approved_remote.js').stripApproved(h).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no external hosts');
  ok(!/undefined|NaN|\[object/.test(h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')), 'no undefined or NaN text on the page');
  for (const id of ['nu-v', 'nu-unit', 'nu-quantity', 'nu-sig', 'nu-fn', 'nu-in1', 'nu-in2', 'nu-in3', 'nu-fsig', 'nu-out', 'nu-ladder', 'nu-steps', 'nu-verify', 'nu-hist']) ok(h.indexOf('id="' + id + '"') >= 0, 'page has #' + id);
  ok(['SciNotation', 'SciArith', 'SciEng', 'SciEna'].every((k) => h.indexOf(k) >= 0), 'all four engines inlined');
  for (const hr of [...h.matchAll(/href="(\.\.\/[^"#]+)"/g)].map((m) => m[1])) fs.existsSync(path.join(__dirname, '..', 'calculators', 'log-solver')) && ok(fs.existsSync(path.join(path.dirname(pg), hr, 'index.html')) || fs.existsSync(path.join(path.dirname(pg), hr)), 'link resolves ' + hr);
}
console.log(fail ? fail + ' of ' + n + ' checks failed' : 'sn_ena_test: ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
