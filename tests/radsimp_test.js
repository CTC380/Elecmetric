/* Tests for tools/radsimp_engine.js (Root Calculator, Mode 04, Root Simplification) against tests/radsimp_vectors.json (independent: gen_radsimp_vectors.py puts the whole
   expression under one root, W = |c|^k |x|, and simplifies W from sympy.factorint, the opposite route to the engine's; decimals from mpmath and Python decimal)
   and the fixed cases from the Root Calculator CEO decision note. */
const E = require('../tools/radsimp_engine.js'), V = require('./radsimp_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const S = (coeff, radicand, index, places) => E.solve({ coeff, radicand, index, places });
const clean = (r) => !/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.verify, r.title, r.exact, r.decimal, r.warnings, r.notes, r.entire || '']));
for (const [ct, xt, k, p, exact, perfect, decimal, entire, radicand, red, cf] of V.solve) {
  const tag = '[' + (ct || '1') + ' * k' + k + ' of ' + xt.slice(0, 30) + ' @' + p + ']', r = S(ct, xt, k, p);
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.exact, exact, 'exact ' + tag); eq(r.perfect, perfect, 'perfect ' + tag); eq(r.irrational, !perfect, 'irrational flag ' + tag); eq(r.decimal, decimal, 'decimal ' + tag);
  eq(r.entire === null ? '' : r.entire, entire, 'entire radical ' + tag); eq(r.radicand, radicand, 'radicand ' + tag); eq(r.coeff, cf, 'coefficient ' + tag); eq(r.index, k, 'index ' + tag);
  if (!perfect) eq(r.reduced, red !== '', 'index reduced flag ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length >= 4 && r.verify.every((v) => v[1] === true), true, 'every check passed ' + tag);
  eq(Array.isArray(r.steps) && r.steps.length >= 3 && r.steps.every((s) => typeof s === 'string' && s.length > 8), true, 'working ' + tag); eq(clean(r), true, 'no undefined or NaN text ' + tag);
  eq(r.valueText, exact, 'headline ' + tag); eq(r.rows.some((v) => v[0] === 'Power-back'), true, 'power-back row ' + tag);
  if (!perfect) eq(r.decimalExact, false, 'irrational decimal never exact ' + tag);
  eq(/^-/.test(exact), /[1-9]/.test(decimal) && decimal.charAt(0) === '-', 'sign of exact and decimal agree ' + tag);
  eq(r.rows.find((v) => v[0] === 'Decimal')[1].indexOf('≈') === 0, !r.decimalExact, 'approximate marker ' + tag);
  // the result raised to the index equals c^k * x, re-derived from the exact text with BigInt
  const RX = /^(-?)(\d*)·?(?:([√∛])|([⁰¹²³⁴⁵⁶⁷⁸⁹]+)√)(\d+)(?:\/(\d+))?$/, SUPM = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
  const cq = cf.split('/').map(BigInt), xq = radicand.split('/').map(BigInt), K = BigInt(k), m = RX.exec(exact), cn = cq[0], cd = cq[1] || 1n, xn = xq[0], xd = xq[1] || 1n;
  if (m) {
    const sg = m[1] ? -1n : 1n, a = BigInt(m[2] || '1'), j = m[3] === '√' ? 2 : m[3] === '∛' ? 3 : Number([...m[4]].map((c) => SUPM[c]).join('')), rad = BigInt(m[5]), den = BigInt(m[6] || '1');
    eq(k % j, 0, 'radical index divides the index ' + tag);
    eq(sg ** K * a ** K * rad ** BigInt(k / j) * cd ** K * xd === cn ** K * xn * den ** K, true, 'radical raised to the index is c^k x ' + tag);
  } else { const [en, ed] = exact.split('/').map(BigInt); eq(en ** K * cd ** K * xd === cn ** K * xn * (ed || 1n) ** K, true, 'rational result raised to the index is c^k x ' + tag); }
}
for (const [xt, ks, e, base] of V.powers) {
  const r = S('', xt, 2 + 0, 8), tag = '[' + xt + ']';
  // the powers table is independent of the index: use an odd index so negative radicands are accepted
  const q = S('', xt, 3, 8); if (!q.ok) { bad(tag + ' rejected: ' + q.error); continue; }
  const got = q.powers.filter((p) => p.perfect).map((p) => [p.k, p.root]);
  eq(JSON.stringify(got), JSON.stringify(ks), 'perfect-power indices ' + tag);
  if (/^-/.test(xt)) { eq(q.powers.filter((p) => p.k % 2 === 0).every((p) => p.noReal === true && !p.perfect), true, 'even indices have no real root for a negative radicand ' + tag); }
  if (q.basePower === null) bad(tag + ' base power not found'); else if (e === -1) eq(q.basePower.one, true, 'one is every power ' + tag); else if (e === 0) eq(q.basePower.e, 1, 'no perfect-power form ' + tag); else { eq(q.basePower.e, e, 'largest exponent ' + tag); eq(q.basePower.base, base, 'base ' + tag); }
}
V.noreal.forEach(([ct, xt, k]) => { const r = S(ct, xt, k, 8); eq(r.ok, false, 'even root of a negative has no real result [' + ct + ' ' + xt + ' k=' + k + ']'); eq(r.noReal, true, 'noReal flag'); eq(/no real result/.test(r.error), true, 'message says no real result'); });
V.badcoeff.forEach((t) => { const r = S(t, '72', 2, 8); eq(r.ok, false, 'must refuse coefficient [' + t + ']'); eq(r.badCoeff, true, 'badCoeff flag [' + t + ']'); eq(/^Coefficient:/.test(r.error) && r.empty !== true, true, 'message names the coefficient [' + t + ']'); });
V.empty.forEach((t) => { const r = S('', t, 2, 8); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 5, true, 'blank radicand flagged [' + JSON.stringify(t) + ']'); });
['', '  ', undefined, null].forEach((t) => { const r = S('', '72', t, 8); eq(r.ok === false && r.empty === true && /index/.test(r.hint), true, 'blank index flagged [' + JSON.stringify(t) + ']'); });
eq(S('', undefined, 2).empty, true, 'undefined radicand blank'); eq(S(undefined, '72', 2).ok, true, 'undefined coefficient means 1'); eq(S(null, '72', 2).exact, '6√2', 'null coefficient means 1');
eq(/undefined/.test(S('', '25', 0).error), true, 'index 0 undefined'); eq(S('', '25', 0).badIndex, true, 'index 0 badIndex'); eq(/reciprocal/.test(S('', '25', -2).error), true, 'negative index explained'); eq(/Exponents Calculator/.test(S('', '25', '2.5').error), true, 'fractional index explained'); eq(S('', '25', 1001).ok, false, 'index above the limit');
eq(S('', '1', 1000).exact, '1', 'index 1000 accepted'); eq(S('2,5', '4', 2).exact, '50', 'a comma in the coefficient is ignored: 25 x 2 = 50');
// the CEO note, by exact text
[['144', 2, '12'], ['81', 2, '9'], ['27', 3, '3'], ['-27', 3, '-3'], ['81', 4, '3'], ['32', 5, '2'], ['64', 6, '2'], ['128', 7, '2'], ['256', 8, '2'], ['1024', 10, '2'], ['48', 4, '2·⁴√3'], ['72', 2, '6√2'], ['0.125', 3, '1/2'], ['25', 1, '25'], ['-8', 3, '-2']].forEach(([t, k, e]) => eq(S('', t, k).exact, e, 'note case ' + k + '-th root of ' + t));
eq(S('', '2', 2).decimal, '1.41421356', '√2'); eq(S('', '72', 2).decimal, '8.48528137', '√72'); eq(S('', '25', 0).ok, false, 'index 0 is an error'); eq(S('', '-9', 2).ok, false, '√(−9) has no real result');
eq(S('', '-9', 2).complex, '3 i', 'principal complex root of √(−9) is named'); eq(S('3', '-9', 2).title, '3·√(−9)', 'title of a refused expression keeps the coefficient');
// coefficient behaviour
eq(S('-2', '-96', 5).title, '−2·⁵√(−96)', 'title keeps a negative coefficient'); eq(S('-1', '72', 2).title, '−√72', 'title of -1 times a root'); eq(S('-2', '-9', 2).title, '−2·√(−9)', 'refused title keeps a negative coefficient'); eq(S('3', '72', 2).exact, '18√2', '3√72 = 18√2'); eq(S('3', '72', 2).entire, '√648', '3√72 as one radical'); eq(S('-3', '12', 2).exact, '-6√3', 'negative coefficient'); eq(S('0', '5', 3).exact, '0', 'zero coefficient');
eq(S('-1', '-8', 3).exact, '2', 'two minus signs cancel'); eq(S('-2', '-96', 5).exact, '4·⁵√3', 'two minus signs cancel under an odd root'); eq(S('1/2', '8', 2).exact, '√2', 'fractional coefficient'); eq(S('2', '8', 6).exact, '2·√2'.replace('·', ''), 'index lowered then coefficient');
eq(S('2', '8', 6).reduced, true, 'index reduced flag'); eq(S('2', '8', 6).radIndex, 2, 'reduced index');
eq(S('-0', '5', 2).negative, false, '−0 is not negative'); eq(S('', '0', 7).exact, '0', 'zero radicand');
// a coefficient of one is the same as a blank one and the same result as the Mode 03 engine
const Nr = require('../tools/nthroot_engine.js'); for (const [x, k] of [['72', 2], ['48', 4], ['-243', 5], ['3/4', 4], ['0.0625', 4], ['1e6', 6], ['9', 4]]) { const a = S('', x, k), b = S('1', x, k), c = Nr.solve({ radicand: x, index: k, places: 8 }); eq(a.exact, b.exact, 'blank = 1 ' + x); eq(a.exact, c.exact, 'agrees with Mode 03 exact ' + x + ' k=' + k); eq(a.decimal, c.decimal, 'agrees with Mode 03 decimal ' + x + ' k=' + k); }
// a coefficient that makes the exponent too large is refused, not hung
eq(S('9999999999999999999999', '2', 1000).ok, false, 'huge coefficient to a huge index is refused'); eq(S('9999999999999999999999', '2', 1000).badCoeff, true, 'huge coefficient flagged');
// places
eq(S('', '2', 2, 0).decimal, '1', '0 places'); eq(S('2', '2', 2, 50).decimal.length, 52, '50 places'); eq(S('', '2', 2, 51).ok, false, '51 places refused'); eq(S('', '2', 2, 'abc').ok, false, 'text places refused');
// the built page
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'calculators');
const html = fs.readFileSync(path.join(dir, 'radical-simplifier', 'index.html'), 'utf8');
['<h1>Radical Simplifier</h1>', 'id="ns-c"', 'id="ns-r"', 'id="ns-k"', 'id="ns-pl"', 'id="ns-disp"', 'Mode 04', 'href="../square-root-calculator/"', 'href="../cube-root-calculator/"', 'href="../nth-root-calculator/"', 'href="../engineering-root-calculator/"', 'aria-current="page"', 'Radical Simplifier | Simplify Roots'].forEach((x) => eq(html.indexOf(x) >= 0, true, 'page has ' + x));
eq(/\(coming\)/.test(html), false, 'every mode in the strip is built'); eq((html.match(/<h1/g) || []).length, 1, 'one h1');
eq(html.indexOf('6√2') >= 0 && html.indexOf('2·⁴√3') >= 0 && html.indexOf('18√2') >= 0 && html.indexOf('√648') >= 0 && html.indexOf('50 Ω') >= 0 && html.indexOf('10√2') >= 0, true, 'page examples computed by the engine');
eq(/undefined|NaN|\[object/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), false, 'no undefined or NaN text in the visible page');
['square-root-calculator', 'cube-root-calculator', 'nth-root-calculator'].forEach((d) => { const h = fs.readFileSync(path.join(dir, d, 'index.html'), 'utf8'); eq(h.indexOf('href="../radical-simplifier/"') >= 0 && h.indexOf('Root Simplification (coming)') < 0, true, d + ' links to Mode 04'); });
const reg = require('../tools/site_pages.json').pages.find((q) => q.id === 'radical-simplifier'); eq(!!reg && reg.url === '/calculators/radical-simplifier/', true, 'registered in site_pages.json');
eq(/res\.ok/.test(fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8')), true, 'cached by the service worker when first visited (not precached since v1.99.127)');
console.log('radsimp_test: ' + n + ' checks, ' + fail + ' failures'); process.exit(fail ? 1 : 0);
