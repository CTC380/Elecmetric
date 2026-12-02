/* Tests for tools/euclid_engine.js (GCF Calculator, Mode 03, Euclidean Algorithm) and the built page calculators/euclidean-algorithm-calculator/index.html against euclid_vectors.json (independent: gen_euclid_vectors.py) and the fixed cases of the CEO note. */
const E = require('../tools/euclid_engine.js'), V = require('./euclid_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
for (const [t, gcf, divs] of V.solve) {
  const r = E.solve({ text: t }), tag = '[' + t.slice(0, 50) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  if (gcf === null) { eq(r.status, 'undefined', 'undefined ' + tag); eq(r.gcf, null, 'no value ' + tag); continue; }
  eq(r.gcf, gcf, 'GCF ' + tag); eq(r.valueText, 'GCF = ' + gcf, 'headline ' + tag); eq(r.verifyOk, true, 'checks ' + tag);
  if (r.count === 2) eq(r.divisions, divs, 'division count ' + tag);
  // Bezout identity recomputed here, not taken from the engine
  const nums = t.split(',').map((x) => BigInt(x.trim())); let s = 0n; r.bezout.coef.forEach((c, i) => { s += BigInt(c) * nums[i]; }); eq(s, BigInt(gcf), 'Bezout ' + tag);
  eq(/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary])), false, 'clean text ' + tag);
}
const g = (t) => E.solve({ text: t });
eq(g('48, 18').steps.filter((x) => /^Step/.test(x)).join('|'), 'Step 1: 48 = 18 × 2 + 12|Step 2: 18 = 12 × 1 + 6|Step 3: 12 = 6 × 2 + 0  (remainder 0, stop)', 'CEO worked example');
eq(g('18, 48').gcf, '6', 'order'); eq(g('0, 15').gcf, '15', 'GCF(0, 15)'); eq(g('-24, 36').gcf, '12', 'negative');
eq(g('12.5, 3').ok, false, 'decimal rejected'); eq(g('5').ok, false, 'one number rejected'); eq(g('1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21').ok, false, 'too many');
eq(g('a, 4').ok, false, 'text rejected');
const fs = require('fs'), path = require('path'), html = fs.readFileSync(path.join(__dirname, '../calculators/euclidean-algorithm-calculator/index.html'), 'utf8');
const ok = (c, m) => { n++; if (!c) bad(m); };
ok(/<h1>Euclidean Algorithm Calculator<\/h1>/.test(html), 'h1'); ok(/id="ns-in"/.test(html) && /id="ns-method"/.test(html), 'tool controls');
ok(/Mode 03 · Euclidean Algorithm/.test(html) && /aria-current="page"/.test(html), 'mode strip marks Mode 03');
ok(/href="\.\.\/gcf-calculator\/"/.test(html) && /href="\.\.\/gcf-prime-factorisation-calculator\/"/.test(html), 'links to Modes 01 and 02');
ok(/Mode 04 · Common Factors Finder/.test(html) && /href="\.\.\/common-factors-calculator\/"/.test(html), 'Mode 04 is a link');
console.log(fail ? fail + ' FAILED of ' + n : 'all ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
