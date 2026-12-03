/* Tests for tools/sn_conv_engine.js (Scientific Notation Calculator, Mode 01, Scientific Notation Converter) against tests/sn_conv_vectors.json
   (independent: gen_sn_conv_vectors.py, Python Decimal and exact Fraction, which must agree before a vector is written), the worked examples of the
   CEO decision note (1,500,000, 0.0000047, 1,234,567 to 2 to 6 significant figures, the engineering table, the capacitor 4.7 x 10^-6 F), the
   round trip of every printed form, input forms, errors, and (when built) the page calculators/scientific-notation-calculator/index.html.
   Run: node tests/sn_conv_test.js */
const S = require('../tools/sn_conv_engine.js'), V = require('./sn_conv_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const R = (v, sig, unit) => S.run({ v, sig: sig === undefined ? 'full' : sig, unit: unit || '' });
const row = (r, k) => r.rows.find((x) => x.key === k);
// ASCII text of a row: the engine's own text uses x and ^ and a minus sign hyphen
const X = (t) => t === null ? null : String(t).replace(/\u00d7/g, 'x'), T = (r, k) => X(row(r, k).text);

for (const [text, sig, unit, sciV, eV, engV, plain, pref] of V.cases) {
  const sci = X(sciV), e = X(eV), eng = X(engV);
  const r = R(text, sig, unit), tag = '[' + text.slice(0, 40) + ' sig ' + sig + (unit ? ' ' + unit : '') + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(T(r, 'scientific'), sci, 'scientific ' + tag); eq(T(r, 'e'), e, 'E-notation ' + tag); eq(T(r, 'engineering'), eng, 'engineering ' + tag);
  eq(T(r, 'decimal'), plain, 'decimal ' + tag); eq(T(r, 'prefix'), pref, 'prefix ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); ok(r.verify.length >= 6, 'number of checks ' + tag);
  ok(Array.isArray(r.steps) && r.steps.length >= 5 && r.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.rows.map((x) => [x.text === null ? '' : x.text, x.copy === null ? '' : x.copy]), r.summary, r.notes, r.verify])), 'no undefined or NaN text ' + tag);
  // idempotence: the scientific form typed back at the same significant figures changes nothing
  const r2 = R(T(r, 'scientific').replace(/ [^\dx^\-.eE ]+$/, '').replace(/ (F|Hz|V|\u03a9|A|W|C|m\/s)$/, ''), sig, unit);
  eq(T(r2, 'scientific'), sci, 'idempotent ' + tag);
}

// the worked examples of the CEO decision note
let r = R('1500000');
eq(T(r, 'decimal'), '1500000', 'note: decimal'); eq(r.rows.find((x) => x.key === 'decimal').grouped, '1,500,000', 'note: grouped'); eq(T(r, 'scientific'), '1.5 x 10^6', 'note: scientific'); eq(T(r, 'e'), '1.5E6', 'note: E'); eq(T(r, 'engineering'), '1.5 x 10^6', 'note: engineering'); eq(T(r, 'prefix'), '1.5 M', 'note: prefix mega');
r = R('0.0000047');
eq(T(r, 'scientific'), '4.7 x 10^-6', 'note: 4.7e-6'); eq(T(r, 'e'), '4.7E-6', 'note: E-6'); eq(T(r, 'prefix'), '4.7 \u00b5', 'note: micro');
r = R('0.0000047', 'full', 'F');
eq(T(r, 'scientific'), '4.7 x 10^-6 F', 'capacitor: sci'); eq(T(r, 'e'), '4.7E-6 F', 'capacitor: E'); eq(T(r, 'prefix'), '4.7 \u00b5F', 'capacitor: 4.7 uF'); eq(T(r, 'decimal'), '0.0000047 F', 'capacitor: decimal');
for (const [sg, exp] of [['2', '1.2 x 10^6'], ['3', '1.23 x 10^6'], ['4', '1.235 x 10^6'], ['5', '1.2346 x 10^6'], ['6', '1.23457 x 10^6']]) eq(T(R('1234567', sg), 'scientific'), exp, 'note: 1234567 to ' + sg + ' figures');
for (const [v, sci, eng] of [['1000', '1 x 10^3', '1 x 10^3'], ['10000', '1 x 10^4', '10 x 10^3'], ['100000', '1 x 10^5', '100 x 10^3'], ['1000000', '1 x 10^6', '1 x 10^6'], ['0.001', '1 x 10^-3', '1 x 10^-3'], ['0.000001', '1 x 10^-6', '1 x 10^-6']]) { const q = R(v); eq(T(q, 'scientific'), sci, 'note table sci ' + v); eq(T(q, 'engineering'), eng, 'note table eng ' + v); }
for (const [e, name, sym] of [[3, 'kilo', 'k'], [6, 'mega', 'M'], [9, 'giga', 'G'], [12, 'tera', 'T'], [-3, 'milli', 'm'], [-6, 'micro', '\u00b5'], [-9, 'nano', 'n'], [-12, 'pico', 'p']]) { const q = R('1e' + e); eq(row(q, 'prefix').name, name, 'prefix name 1e' + e); eq(row(q, 'prefix').sym, sym, 'prefix symbol 1e' + e); }
// calculator.net inputs from the note: 3672.2, 2.3e11, 3.5 x 10^-12 (with the superscript form)
eq(T(R('3672.2'), 'scientific'), '3.6722 x 10^3', 'calculator.net 3672.2'); eq(T(R('2.3e11'), 'decimal'), '230000000000', 'calculator.net 2.3e11'); eq(T(R('3.5 \u00d7 10\u207b\u00b9\u00b2'), 'e'), '3.5E-12', 'superscript form');

// input forms all read the same number
for (const f of ['4700', '4,700', '4.7e3', '4.7E3', '4.7e+3', '4.7 x 10^3', '4.7 * 10^3', '4.7 \u00d7 10^3', '4.7\u00d710\u00b3', '0.47e4', '47 x 10^2', '4.7k', '4.7 k', '4700.0']) eq(T(R(f), 'scientific'), '4.7 x 10^3', 'form ' + f);
eq(T(R('100u'), 'decimal'), '0.0001', 'form 100u'); eq(T(R('100\u00b5'), 'decimal'), '0.0001', 'form 100 micro sign'); eq(T(R('10m'), 'decimal'), '0.01', 'form 10m milli'); eq(T(R('10M'), 'decimal'), '10000000', 'form 10M mega'); eq(T(R('10^3'), 'decimal'), '1000', 'form 10^3'); eq(T(R('-10^-3'), 'decimal'), '-0.001', 'form -10^-3');
eq(T(R('+5'), 'scientific'), '5 x 10^0', 'plus sign');

// normalisation notes and significant figures as typed
ok(R('12.5 x 10^3').notes.some((s) => /not normalised/.test(s)), 'unnormalised note'); ok(!R('1.25 x 10^4').notes.some((s) => /not normalised/.test(s)), 'no note when normalised');
eq(R('1.500e3').facts.sigTyped, 4, 'typed sig 1.500e3'); eq(R('1500').facts.sigTyped, 2, 'typed sig 1500'); eq(R('1500').facts.ambiguousSig, true, 'ambiguous 1500'); eq(R('0.00470').facts.sigTyped, 3, 'typed sig 0.00470'); eq(R('0.0047').facts.sigTyped, 2, 'typed sig 0.0047');
// zero, sign, size
r = R('0'); eq(T(r, 'scientific'), '0', 'zero sci'); eq(T(r, 'prefix'), '0', 'zero prefix'); eq(r.verifyOk, true, 'zero checks'); eq(R('-0').facts.negative, false, 'minus zero is zero'); eq(T(R('-0.000'), 'scientific'), '0', 'zero with zeros');
eq(T(R('-4.7e-6'), 'scientific'), '-4.7 x 10^-6', 'negative'); eq(T(R('1e30'), 'prefix'), '1 Q', 'quetta'); eq(T(R('1e33'), 'prefix'), null, 'no prefix beyond quetta'); eq(T(R('1e33'), 'engineering'), '1 x 10^33', 'engineering beyond quetta'); eq(T(R('1e-33'), 'prefix'), null, 'no prefix below quecto');
r = R('1e100000'); eq(T(r, 'decimal'), null, 'plain is not printed above 400 characters'); eq(T(r, 'scientific'), '1 x 10^100000', 'huge exponent'); eq(R('1e100001').ok, false, 'exponent over the limit');
const big = '1234567890'.repeat(100); eq(R(big).ok, true, '1000 digits accepted'); eq(R(big + '1').ok, false, '1001 digits refused'); eq(R(big).exact.digits, big.replace(/0+$/, ''), 'exact digits kept');
eq(T(R('0.1'), 'scientific'), '1 x 10^-1', '0.1'); eq(R('0.1').value.digits, '1', '0.1 held exactly');
// rounding: half-up, carry, padding
eq(T(R('9.995', '3'), 'scientific'), '1.00 x 10^1', 'carry 9.995'); eq(T(R('0.9995', '3'), 'decimal'), '1.00', 'carry to plain'); eq(T(R('2.5', '1'), 'scientific'), '3 x 10^0', 'half-up 2.5'); eq(T(R('-2.5', '1'), 'scientific'), '-3 x 10^0', 'half-up away from zero -2.5'); eq(T(R('1.5', '4'), 'scientific'), '1.500 x 10^0', 'padded to 4');
eq(T(R('1.5e6', '4'), 'engineering'), '1.500 x 10^6', 'padded engineering'); eq(T(R('15e3', '1'), 'engineering'), '20 x 10^3', 'engineering with 1 figure'); eq(R('1234567', '4').rounded, true, 'rounded flag'); eq(R('1.5', '4').rounded, false, 'not rounded when padded');
// units
eq(T(R('2200', 'full', '\u03a9'), 'prefix'), '2.2 k\u03a9', 'kilo-ohm'); eq(T(R('2.2e-3', 'full', 'H'), 'prefix'), '2.2 mH', 'milli-henry'); eq(T(R('5e6', 'full', 'Hz'), 'prefix'), '5 MHz', 'MHz'); eq(T(R('1.6e-19', 'full', 'C'), 'scientific'), '1.6 x 10^-19 C', 'electron charge'); eq(T(R('36.5', 'full', 'V'), 'prefix'), '36.5 V', 'no prefix with unit');
// errors are returned, never thrown
for (const [v, sig, unit, what] of [['abc', 'full', '', 'text'], ['1.2.3', 'full', '', 'two points'], ['1e', 'full', '', 'bare e'], ['', 'full', '', 'empty'], ['1,00', 'full', '', 'bad comma'], ['5 x', 'full', '', 'bare x'], ['1', '0', '', 'sig 0'], ['1', '2.5', '', 'sig fraction'], ['1', '101', '', 'sig 101'], ['1', 'full', 'a'.repeat(13), 'unit too long'], ['1', 'full', '<b>', 'unit tag']]) { let q; try { q = R(v, sig, unit); } catch (e) { bad('threw for ' + what); continue; } eq(q.ok, false, 'rejected ' + what); ok(typeof q.error === 'string' && q.error.length > 3, 'message ' + what); }
eq(R('').empty, true, 'empty flag');
// every row copy text is plain text safe to paste
r = R('4.7e-6', 'full', 'F'); ok(row(r, 'scientific').copy === '4.7 \u00d7 10\u207b\u2076 F', 'copy uses superscripts and a minus sign: ' + row(r, 'scientific').copy); ok(/\u00d7|E/.test(r.summary), 'summary has the forms');
// property: for random numbers every form read back equals the number (the engine checks it too)
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let i = 0; i < 400; i++) { const nd = 1 + Math.floor(rnd() * 12); let ds = ''; for (let j = 0; j < nd; j++) ds += Math.floor(rnd() * 10); const k = Math.floor(rnd() * 80) - 40, sig = ['full', '3', '5'][Math.floor(rnd() * 3)], q = R((rnd() < .5 ? '-' : '') + ds.replace(/^0+/, '1') + 'e' + k, sig); eq(q.ok && q.verifyOk, true, 'property round trip #' + i); }

// the built page, when present
const pg = path.join(__dirname, '..', 'calculators', 'scientific-notation-calculator', 'index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>[^<]{20,70}<\/title>/.test(h), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(h); ok(d && d[1].length >= 80 && d[1].length <= 175, 'page description length');
  ok((h.match(/<h1[ >]/g) || []).length === 1, 'one h1'); ok(/id="faq"/.test(h) && /FAQPage|<h3>/.test(h), 'visible FAQ'); ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|region1\.google-analytics|analytics\.google|elecmetric\.com|schema\.org|www\.w3\.org)/.test(require('./approved_remote.js').stripApproved(h).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no external hosts');
  ok(!/undefined|NaN|\[object/.test(h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')), 'no undefined or NaN text on the page');
  for (const id of ['nu-v', 'nu-unit', 'nu-sig', 'nu-out', 'nu-steps', 'nu-verify', 'nu-hist']) ok(h.indexOf('id="' + id + '"') >= 0, 'page has #' + id);
  ok(h.indexOf('SciNotation') >= 0, 'engine inlined');
  const hrefs = [...h.matchAll(/href="(\.\.\/[^"#]+)"/g)].map((m) => m[1]); for (const hr of hrefs) fs.existsSync(path.join(__dirname, '..', 'calculators', 'log-solver')) && ok(fs.existsSync(path.join(path.dirname(pg), hr, 'index.html')) || fs.existsSync(path.join(path.dirname(pg), hr)), 'link resolves ' + hr);
}
console.log(fail ? fail + ' of ' + n + ' checks failed' : 'sn_conv_test: ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
