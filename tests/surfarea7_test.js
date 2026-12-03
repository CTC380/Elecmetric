/* Tests for Surface Area Calculator Mode 07 (Surface Area Unit Converter): independent vectors (gen_surfarea7_vectors.py: exact Fractions, factors derived from the length definitions),
   the conversion table of the Surface Area CEO decision, exactness and round-trip laws, the squared-length rule, the pasted-line reader, and the built page. */
const U = require('../tools/surfarea7_engine.js'), V = require('./surfarea7_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const conv = (v, f, t, o) => { const x = U.parse(v); return x === null ? null : U.format(U.convert(x, f, t), o); };
for (const c of V.cases) { const got = conv(c.value, c.from, c.to, { mode: c.mode, digits: c.digits, group: c.group }); ok(got === c.expect, c.value + ' ' + c.from + ' -> ' + c.to + ' ' + c.mode + ' ' + c.digits + ' ' + c.group + ': got ' + got + ', expected ' + c.expect); }
for (const c of V.lines) { const r = U.parseLine(c.line); ok(r && r.text === c.text && r.unit === c.unit, 'line "' + c.line + '" -> ' + JSON.stringify(r)); }
for (const l of V.nolines) ok(U.parseLine(l) === null, 'no area in "' + l + '" -> ' + JSON.stringify(U.parseLine(l)));
for (const b of V.badValues) ok(U.parse(b) === null, 'bad value accepted: "' + b + '"');
/* the table in section 10 */
const T = [['1', 'm2', 'ft2', 4, '10.7639'], ['1', 'm2', 'in2', 4, '1,550.0031'], ['1', 'm2', 'yd2', 4, '1.1960'], ['1', 'm2', 'cm2', 0, '10,000'], ['1', 'm2', 'mm2', 0, '1,000,000'], ['1', 'ha', 'm2', 0, '10,000'], ['1', 'acre', 'm2', 4, '4,046.8564']];
T.forEach(([v, f, t, d, e]) => ok(conv(v, f, t, { digits: d }) === e, 'CEO table ' + f + ' -> ' + t + ': ' + conv(v, f, t, { digits: d }) + ' vs ' + e));
/* exactness: the factors are exact, so no rounding noise anywhere */
ok(conv('1', 'acre', 'm2', { digits: 10 }) === '4,046.8564224000', 'acre is exactly 4046.8564224 m2'); ok(conv('1', 'acre', 'ft2', { digits: 0 }) === '43,560', 'acre = 43,560 ft2'); ok(conv('1', 'mi2', 'acre', { digits: 6 }) === '640.000000', 'square mile = 640 acres'); ok(conv('1', 'yd2', 'ft2', { digits: 9 }) === '9.000000000', 'yd2 = 9 ft2'); ok(conv('1', 'ft2', 'in2', { digits: 9 }) === '144.000000000', 'ft2 = 144 in2');
ok(conv('1', 'ha', 'acre', { digits: 8 }) === '2.47105381', 'ha to acre'); ok(conv('0.1', 'm2', 'cm2', { digits: 10 }) === '1,000.0000000000', 'no 0.1 floating error'); ok(conv('1', 'ha', 'km2', { digits: 2 }) === '0.01', 'ha to km2');
/* squared length factor: each area factor is its length factor squared */
for (const [id, name, ln, ld] of U.LENGTHS) { const a = U.UB[id + '2']; if (!a) continue; ok(a.num * ld * ld === ln * ln * a.den, 'area factor of ' + id + ' is the length factor squared'); }
function B(x) { return BigInt(x); }
{ const a = U.factor('acre', 'ft2'); ok(a.n === a.d * B(43560), 'acre = 43,560 ft2 exactly'); const c = U.factor('mi2', 'm2'); ok(c.n * B(1000000) === B('2589988110336') * c.d, 'square mile = 1609.344 m squared'); }
/* round trips are exact for every pair */
for (const a of U.UNITS) for (const b of U.UNITS) { const x = U.parse('123.456'), y = U.convert(U.convert(x, a.id, b.id), b.id, a.id); ok(y.n * x.d === x.n * y.d, 'exact round trip ' + a.id + ' -> ' + b.id + ' -> ' + a.id); }
/* ordering sanity and signs */
ok(conv('5', 'm2', 'm2', { digits: 2 }) === '5.00', 'same unit'); ok(conv('-3.5', 'm2', 'm2', { digits: 1 }) === '-3.5', 'a negative value keeps its sign in the engine'); ok(conv('1,234.5', 'm2', 'm2', { digits: 1 }) === '1,234.5', 'grouped input'); ok(conv('1234567.891', 'm2', 'm2', { digits: 2, group: 'none' }) === '1234567.89', 'no grouping'); ok(conv('.5', 'm2', 'm2', { digits: 1 }) === '0.5', 'leading dot');
ok(U.UNITS.length === 10, 'ten units'); ['m2', 'cm2', 'mm2', 'in2', 'ft2', 'yd2', 'acre', 'ha'].forEach((id) => ok(!!U.UB[id], 'spec unit ' + id));
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'surface-area-unit-converter', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['uc-value', 'uc-from', 'uc-to', 'uc-mode', 'uc-digits', 'uc-group', 'uc-err', 'uc-out', 'uc-table', 'uc-batch', 'uc-batchout', 'uc-length', 'uc-note2'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 07 · Surface Area Unit Converter/.test(html) && /href="\.\.\/surface-coating-material-calculator\/">Mode 06/.test(html), 'mode strip');
  ok(require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && require('./approved_remote.js').stripChrome(html).indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq'); ok(/10\.7639/.test(txt) && /1,550\.0031/.test(txt) && /4,046\.8564224/.test(txt), 'conversion table on the page');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('surface area Mode 07: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
