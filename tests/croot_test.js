/* Tests for tools/croot_engine.js (Root Calculator, Mode 06, Complex Root Calculator) against tests/croot_vectors.json (independent: tools/gen_croot_vectors.py, Python cmath
   polar roots), exact hand-checked square roots (all verified by squaring), refusals, hints and the built page. */
const E = require('../tools/croot_engine.js'), V = require('./croot_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const clean = (r) => !/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.verify, r.title, r.valueText, r.valueSub, r.notes, r.warnings]));
const toNum = (s) => s === 'i' ? [0, 1] : null;
V.forEach(([a, b, k, roots]) => {
  const r = E.solve({ re: a, im: b, index: String(k), places: 8 }), tag = '[' + a + ' + ' + b + 'i, n=' + k + ']';
  eq(r.ok, true, 'accepted ' + tag); if (!r.ok) return;
  eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.every((v) => v[1] === true), true, 'every check passed ' + tag);
  eq(r.roots.length, roots.length, 'number of roots ' + tag); eq(clean(r), true, 'no undefined text ' + tag);
  r.roots.forEach((w, i) => { const ref = roots[i], sc = Math.max(1, Math.hypot(ref[0], ref[1])); eq(Math.abs(w.re - ref[0]) <= 1e-9 * sc && Math.abs(w.im - ref[1]) <= 1e-9 * sc, true, 'root ' + i + ' ' + tag + ' got ' + w.re + ',' + w.im + ' expected ' + ref); });
  eq(r.rows.filter((x) => /^Root k = /.test(x[0])).length, roots.length, 'one row per root ' + tag);
});
// exact principal square roots
[['3', '4', '2 + i'], ['3', '-4', '2 − i'], ['-3', '4', '1 + 2i'], ['-5', '-12', '2 − 3i'], ['5', '12', '3 + 2i'], ['8', '-6', '3 − i'], ['-9', '0', '3i'], ['-2', '0', '√2 i'], ['0', '1', '√2/2 + (√2/2) i'], ['0', '-1', '√2/2 − (√2/2) i'], ['4', '0', '2'], ['1/4', '0', '1/2'], ['0', '2', '1 + i'], ['-16', '0', '4i']].forEach(([a, b, ex]) => { const r = E.solve({ re: a, im: b, index: '2' }), tag = '[exact sqrt ' + a + ',' + b + ']'; eq(r.ok, true, 'accepted ' + tag); if (!r.ok) return; eq(r.valueText, ex, 'exact ' + tag); eq(r.verifyOk, true, 'checks ' + tag); eq(r.roots.length, 2, 'two roots ' + tag); eq(Math.abs(r.roots[0].re + r.roots[1].re) < 1e-12 && Math.abs(r.roots[0].im + r.roots[1].im) < 1e-12, true, 'second root is the negative ' + tag); });
eq(E.solve({ re: '8', index: '3' }).valueText, '2', 'cube root of 8 is exact'); eq(E.solve({ re: '2', index: '4' }).valueText, '⁴√2', 'fourth root of 2 is a radical'); eq(E.solve({ re: '3', im: '-4', index: '1' }).valueText, '3 − 4i', 'index 1 returns z');
eq(E.solve({ re: '0', im: '0', index: '5' }).valueText, '0', 'root of zero'); eq(E.solve({ re: '0', im: '0', index: '5' }).roots.length, 1, 'zero has one root');
eq(E.solve({ re: '-16', index: '4' }).warnings.length, 1, 'even root of a negative number is explained'); eq(E.solve({ re: '-1', index: '4' }).rows.find((x) => x[0] === 'Root k = 1')[1], '≈ −0.707107 + 0.707107i', 'rows use the true minus sign');
eq(E.solve({ re: '1', index: '100' }).roots.length, 100, 'index 100 lists 100 roots');
// refusals and hints
eq(E.solve({ re: '5', index: '0' }).badIndex, true, 'index 0'); ['-2', '1.5', '1/2', 'abc', '101', '1e3'].forEach((t) => eq(E.solve({ re: '5', index: t }).ok, false, 'bad index ' + t));
[['', '', '2'], ['5', '', '']].forEach(([a, b, i]) => { const r = E.solve({ re: a, im: b, index: i }); eq(r.ok === false && r.empty === true && typeof r.hint === 'string', true, 'blank is a hint ' + a + '|' + b + '|' + i); });
['abc', '1/0', '2^3'].forEach((t) => { eq(E.solve({ re: t, im: '1', index: '2' }).ok, false, 'bad real part ' + t); eq(E.solve({ re: '1', im: t, index: '2' }).ok, false, 'bad imaginary part ' + t); });
eq(E.solve({ re: '1e20', im: '0', index: '2' }).ok, false, 'huge input refused'); eq(E.solve({ re: '4', index: '2', places: 13 }).ok, false, '13 places refused'); eq(E.solve({ re: '2', index: '2', places: 2 }).roots[0].text, '1.41', '2 places'); eq(E.solve(undefined).ok, false, 'no input');
// the built page and registration
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'calculators');
const html = fs.readFileSync(path.join(dir, 'complex-root-calculator', 'index.html'), 'utf8');
['<h1>Complex Root Calculator</h1>', 'Mode 06', 'aria-current="page"', 'id="ns-re"', 'id="ns-im"', 'id="ns-ix"', 'href="../engineering-root-calculator/"', 'href="../nth-root-calculator/"', '2 + i', '3i'].forEach((x) => eq(html.indexOf(x) >= 0, true, 'page has ' + x));
eq(/Complex Root Calculator \(coming\)/.test(html), false, 'no coming label on the page itself'); eq((html.match(/<h1/g) || []).length, 1, 'one h1'); eq(/undefined|NaN|\[object/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), false, 'no undefined or NaN text in the visible page');
['square-root-calculator', 'cube-root-calculator', 'nth-root-calculator', 'radical-simplifier', 'engineering-root-calculator'].forEach((d) => { const h = fs.readFileSync(path.join(dir, d, 'index.html'), 'utf8'); eq(h.indexOf('href="../complex-root-calculator/"') >= 0 && h.indexOf('Complex Root Calculator (coming)') < 0, true, d + ' links to Mode 06'); });
const reg = require('../tools/site_pages.json').pages.find((q) => q.id === 'complex-root-calculator'); eq(!!reg && reg.url === '/calculators/complex-root-calculator/', true, 'registered in site_pages.json');
console.log('croot_test: ' + n + ' checks, ' + fail + ' failures'); process.exit(fail ? 1 : 0);
