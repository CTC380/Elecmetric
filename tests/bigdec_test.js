/* Tests for tools/bigdec_engine.js (Big Number Calculator, Mode 02, Big Decimal Calculator) against tests/bigdec_vectors.json (independent: gen_bigdec_vectors.py, Python Fraction and decimal),
   the fixed cases from the Big Number Calculator CEO decision note, the input parser, the documented limits, and the built page calculators/big-decimal-calculator/index.html. */
const B = require('../tools/bigdec_engine.js'), V = require('./bigdec_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 90) + ', expected ' + String(b).slice(0, 90)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (a, op, b, places, mode, zeros) => B.solve({ a, op, b, places, mode, zeros });
const clean = (r) => !/NaN|\[object|\bnull\b|\bundefined\b/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.headline, r.notes, r.csv]));
const tg = (a, op, b, p, m) => '[' + (a.length > 24 ? a.slice(0, 10) + '..(' + a.length + ')' : a) + ' ' + op + ' ' + (b.length > 24 ? b.slice(0, 10) + '..(' + b.length + ')' : b) + (op === 'div' ? ' p' + p + ' ' + m : '') + ']';
for (const [t, plain, sc] of V.parse) { const p = B.parseDecimal(t, 'Number A'); ok(p.ok === true, 'parse accepts [' + t + ']'); eq(p.text, plain, 'parse text [' + t + ']'); eq(p.s, sc, 'parse scale [' + t + ']'); }
for (const [a, op, b, places, mode, trim, keep, exact, an, ef, order, diff] of V.solve) {
  const tag = tg(a, op, b, places, mode), r = S(a, op, b, places, mode, 'trim'), rk = S(a, op, b, places, mode, 'keep');
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  if (op === 'cmp') { eq(r.order, order, 'order ' + tag); eq(r.difference, diff, 'difference ' + tag); eq(r.result, order < 0 ? 'A < B' : order > 0 ? 'A > B' : 'A = B', 'order text ' + tag); }
  else { eq(r.result, trim, 'result trimmed ' + tag); eq(rk.result, keep, 'result kept ' + tag); eq(r.exact, exact, 'exact flag ' + tag); eq(r.rounded, !exact, 'rounded flag ' + tag); }
  if (op === 'div') eq(r.exactFraction, ef, 'exact fraction ' + tag);
  const x = r.analysis; eq(x.digits, an.digits, 'digits ' + tag); eq(x.intDigits, an.int, 'integer digits ' + tag); eq(x.fracDigits, an.frac, 'fraction digits ' + tag); eq(x.sigDigits, an.sig, 'significant digits ' + tag); eq(x.sign, an.sign, 'sign ' + tag); eq(x.sci, an.sci, 'scientific ' + tag); eq(x.eng, an.eng, 'engineering ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); if (!r.verifyOk) console.log(r.verify.filter((v) => !v[1]).map((v) => v[0]));
  ok(r.verify.length >= 3, 'number of checks ' + tag); ok(Array.isArray(r.steps) && r.steps.length >= 3 && r.steps.every((s) => typeof s.title === 'string' && s.lines.length >= 1), 'working ' + tag); ok(clean(r), 'clean text ' + tag);
  ok(r.csv.indexOf('"Quantity","Value"') === 0 && r.csv.split('\r\n').length >= 7, 'csv ' + tag);
  if (op !== 'cmp') ok(r.summary.indexOf((op === 'div' ? 'Quotient = ' : 'Result = ') + trim) >= 0, 'summary holds the digits ' + tag);
}
for (const [a, op, b, p, sub] of V.err) { const r = S(a, op, b, p); const tag = '[' + String(a).slice(0, 12) + ' ' + op + ' ' + String(b).slice(0, 12) + ' ' + p + ']'; ok(r.ok === false && !r.empty, 'refused ' + tag); ok(r.error && r.error.indexOf(sub) >= 0, 'message contains "' + sub + '" ' + tag + ' got ' + r.error); }
for (const [a, op, b] of V.empty) { const r = S(a, op, b); ok(r.ok === false && r.empty === true && r.hint && r.hint.length > 10, 'empty hint [' + a + '|' + b + ']'); }
// CEO note
let r = S('0.1', 'add', '0.2'); eq(r.result, '0.3', '0.1 + 0.2 is exactly 0.3'); eq(r.exact, true, '0.1 + 0.2 exact'); eq(r.floatText, '0.30000000000000004', 'floating point shows 0.30000000000000004'); eq(r.floatDiffers, true, 'floating point differs');
eq(S('1', 'div', '7', 20).result, '0.14285714285714285714', '1/7 at 20 places'); eq(S('1', 'div', '7', 20).exact, false, '1/7 is rounded'); eq(S('1', 'div', '7', 20).expansion.text, '0.(142857)', '1/7 repeating form'); eq(S('1', 'div', '7', 20).expansion.period, 6, 'period of 1/7');
eq(S('1', 'div', '8', 3).exact, true, '1/8 at 3 places is exact'); eq(S('1', 'div', '8', 2).exact, false, '1/8 at 2 places is rounded'); eq(S('1', 'div', '8', 2).expansion.places, 3, '1/8 terminates after 3 places');
eq(S('1', 'div', '6').expansion.text, '0.1(6)', '1/6 repeating form'); eq(S('1', 'div', '3').expansion.text, '0.(3)', '1/3 repeating form'); eq(S('-1', 'div', '6').expansion.text, '-0.1(6)', '-1/6 repeating form');
eq(S('100', 'div', '4', 0).result, '25', '100/4 exact whole number'); eq(S('100', 'div', '4', 0).exact, true, '100/4 exact flag');
eq(S('999999999999999999', 'add', '1').result, '1000000000000000000', 'note 999999999999999999 + 1'); eq(S('123456789', 'mul', '987654321').result, '121932631112635269', 'note product'); eq(S('1e50', 'mul', '1e25').result, '1' + '0'.repeat(75), 'note 10^75');
eq(S('1.50', 'add', '2.50', 0, 'half-up', 'keep').result, '4.00', 'keep zeros'); eq(S('1.50', 'add', '2.50').result, '4', 'trim zeros'); eq(S('1.5', 'mul', '2.0', 0, 'half-up', 'keep').result, '3.00', 'keep zeros of a product');
eq(S('1', 'div', '8', 5, 'half-up', 'keep').result, '0.12500', 'division keeps the chosen places'); eq(S('1', 'div', '8', 5).result, '0.125', 'division trims'); eq(S('0.1', 'sub', '0.1').result, '0', '0.1 - 0.1'); eq(S('-0.001', 'div', '1', 1).result, '0', 'negative that rounds to zero has no sign'); ok(/rounds to 0/.test(S('-0.001', 'div', '1', 1).notes.join(' ')), 'rounds-to-zero note');
eq(S('2.5', 'div', '1', 0, 'half-even').result, '2', 'half even 2.5'); eq(S('3.5', 'div', '1', 0, 'half-even').result, '4', 'half even 3.5'); eq(S('2.5', 'div', '1', 0, 'half-up').result, '3', 'half up 2.5'); eq(S('-2.5', 'div', '1', 0, 'half-up').result, '-3', 'half up -2.5'); eq(S('-2.5', 'div', '1', 0, 'half-down').result, '-2', 'half down -2.5'); eq(S('-2.5', 'div', '1', 0, 'floor').result, '-3', 'floor -2.5'); eq(S('-2.5', 'div', '1', 0, 'ceil').result, '-2', 'ceiling -2.5'); eq(S('2.1', 'div', '1', 0, 'up').result, '3', 'up 2.1'); eq(S('-2.9', 'div', '1', 0, 'down').result, '-2', 'down -2.9');
eq(S('0.10', 'cmp', '0.1').order, 0, '0.10 equals 0.1'); eq(S('0.3', 'cmp', '0.30000000000000004').order, -1, '0.3 < 0.30000000000000004'); eq(S('5', 'div', '0').ok, false, 'division by zero error'); eq(S('3', 'frob', '4').ok, false, 'unknown operation'); eq(S('1', 'div', '3', 5, 'nonsense').result, '0.33333', 'unknown mode falls back to half up'); eq(S('2', 'div', '3', 5, 'half-up', 'junk').result, '0.66667', 'unknown zeros option falls back to trim');
eq(S('1', 'div', '3', '').result, '0.33333333333333333333', 'blank places defaults to 20'); eq(S('1', 'add', '2', 'x').result, '3', 'places ignored for addition'); eq(S('1', 'div', '3', 2000).analysis.fracDigits, 2000, '2000 places'); eq(S('1', 'div', '3', 2001).ok, false, '2001 places refused');
eq(S('1,234.5', 'add', '0.5').result, '1235', 'grouped input'); eq(S('9007199254740993', 'add', '0.5').result, '9007199254740993.5', 'above 2^53 is exact'); eq(S('9007199254740993', 'add', '0').floatDiffers, true, 'floating point loses 2^53 + 1'); eq(S('1e21', 'add', '0').floatDiffers, false, 'floating point agrees for 1e21');
eq(S('0.1', 'add', '0.2').notes.length, 0, 'no note for plain inputs'); eq(S('1e-3', 'add', '1').notes.length, 1, 'E-notation note'); eq(S('1e-3', 'add', '1').result, '1.001', '1e-3 + 1');
// limits and speed
eq(S('9'.repeat(5000), 'add', '1').ok, true, '5000 digits accepted'); eq(S('9'.repeat(5001), 'add', '1').ok, false, '5001 digits refused'); eq(S('1e-4999', 'add', '1').ok, true, '1e-4999 accepted'); eq(S('1e-5000', 'add', '1').ok, false, '1e-5000 refused');
let t0 = Date.now(); const big = S('7'.repeat(2500) + '.' + '3'.repeat(2500), 'mul', '3'.repeat(2500) + '.' + '1'.repeat(2500)); ok(big.ok && big.verifyOk && Date.now() - t0 < 3000, '5000 x 5000 digit decimal product finishes in time');
t0 = Date.now(); const bd = S('7'.repeat(2500) + '.' + '3'.repeat(2500), 'div', '9'.repeat(2000) + '.5', 2000, 'half-even'); ok(bd.ok && bd.verifyOk && Date.now() - t0 < 3000, 'a 5000-digit division to 2000 places finishes in time');
t0 = Date.now(); const bp = S('1', 'div', '9'.repeat(25), 100); ok(bp.ok && bp.verifyOk && Date.now() - t0 < 3000, 'a long period is bounded'); ok(bp.expansion.period === null || bp.expansion.period > 0, 'period of 1/(10^25 - 1) is handled');
t0 = Date.now(); const pw = S('1', 'div', String(2n ** 4000n), 2000); ok(pw.ok && pw.verifyOk && Date.now() - t0 < 3000, '1 / 2^4000 finishes in time'); eq(pw.expansion.places, 4000, '1/2^4000 terminates after 4000 places'); eq(pw.exact, false, '1/2^4000 is rounded at 2000 places');
// the working
const w1 = S('0.1', 'add', '0.2'); ok(w1.steps[0].table && w1.steps[0].table.rows[0].join('|') === 'A|0.1|1' && w1.steps[0].table.rows[1].join('|') === 'B|0.2|2', 'alignment table of 0.1 + 0.2');
const w2 = S('1', 'div', '7', 6); const ld = w2.steps.find((s) => s.table); eq(ld.table.rows.map((x) => x[3]).join(''), '01428571', 'long division digits of 1 / 7 (with the rounding digit)'); eq(ld.table.rows[ld.table.rows.length - 1][4], '3', 'final remainder of 1/7');
ok(w2.steps.some((s) => /less than half|more than half|exactly half/.test(s.lines.join(' '))), 'rounding step'); ok(S('1', 'div', '8', 3).steps.some((s) => /exact/.test(s.lines.join(' '))), 'exact step');
// the built page
const base = path.join(__dirname, '..', 'calculators'), hp = path.join(base, 'big-decimal-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,60}<\/title>/.test(html), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'meta description length');
  eq((html.match(/<h1>/g) || []).length, 1, 'one h1'); ok(/id="ns-a"/.test(html) && /id="ns-b"/.test(html) && /id="ns-ops"/.test(html) && /id="ns-out"/.test(html) && /id="ns-steps"/.test(html) && /id="ns-verify"/.test(html) && /id="ns-places"/.test(html) && /id="ns-mode"/.test(html) && /id="ns-zeros"/.test(html), 'tool markup');
  ['add', 'sub', 'mul', 'div', 'cmp'].forEach((o) => ok(html.indexOf('data-op="' + o + '"') >= 0, 'operation button ' + o));
  ok(!/NaN|\[object/.test(txt) && !/undefined/.test(txt.replace(/(is |says |>)undefined/g, '')), 'no undefined or NaN in the page text');
  ok(/<nav class="fmodes"/.test(html) && /aria-current="page">Mode 02 · Big Decimal/.test(html) && /href="\.\.\/big-number-calculator\/"/.test(html), 'mode strip with Mode 02 current and a link to Mode 01');
  ok(/href="\.\.\/big-power-factorial-calculator\/">Mode 03 · Power, Root &amp; Factorial/.test(html) && /href="\.\.\/big-number-theory-calculator\/">Mode 04 · Number Theory/.test(html) && /href="\.\.\/big-number-analysis-calculator\/">Mode 05 · Numerical Analysis/.test(html) && !/\(coming\)/.test(html), 'Modes 03 to 05 are links and none is left as coming');
  ['big-number-calculator', 'scientific-notation-calculator', 'rounding-calculator', 'significant-figures-calculator', 'decimal-fraction-converter', 'fraction-calculator', 'percentage-calculator', 'scientific-calculator'].forEach((s) => ok(html.indexOf('href="../' + s + '/"') >= 0 && fs.existsSync(path.join(base, s, 'index.html')), 'related link resolves: ' + s));
  ok(txt.indexOf('0.30000000000000004') >= 0 && txt.indexOf('0.14285714285714285714') >= 0 && txt.indexOf('0.(142857)') >= 0, 'page shows 0.1 + 0.2 in floating point, 1/7 and its repeating form');
  ok(/Exact or rounded/.test(txt) && /Rounding modes/.test(txt) && /Limits and how results are checked/.test(txt), 'exactness, rounding and limits sections');
  ok(/window\.BIGD|root\.BIGD/.test(html) && /elecmetric\.bigdec\.history/.test(html), 'engine and client are inlined');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved((/<main[\s\S]*?<\/main>/.exec(txt) || [txt])[0]).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts in the page');
}
console.log('big decimal engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
