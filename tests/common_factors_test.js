/* Tests for tools/common_factors_engine.js (GCF Calculator, Mode 04, Common Factors Finder) against tests/common_factors_vectors.json (independent: gen_common_factors_vectors.py, brute-force divisor search)
   and the built page calculators/common-factors-calculator/index.html. */
const E = require('../tools/common_factors_engine.js'), V = require('./common_factors_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
for (const [t, cf, gcf] of V.solve) {
  const r = E.solve({ text: t }), tag = '[' + t.slice(0, 50) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  if (cf === null) { eq(r.status, 'undefined', 'undefined ' + tag); eq(r.gcf, null, 'no value ' + tag); eq(r.common, null, 'no list ' + tag); continue; }
  eq(r.common.factors.join(','), cf.join(','), 'common factors ' + tag); eq(r.common.count, cf.length, 'count ' + tag); eq(r.gcf, gcf, 'GCF ' + tag); eq(r.valueText, 'GCF = ' + gcf, 'headline ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); ok(r.verify.length >= 4, 'number of checks ' + tag);
  ok(!/undefined|NaN|\[object/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary])), 'clean text ' + tag);
  // every per-number list is complete and every pair multiplies back
  r.numbers.forEach((x) => { if (x.listed) { ok(x.pairs.every((p) => BigInt(p[0]) * BigInt(p[1]) === BigInt(x.value)), 'pairs ' + tag); ok(x.factors.length === x.count, 'count ' + tag); } });
}
const g = (t) => E.solve({ text: t });
eq(g('12, 18').common.factors.join(','), '1,2,3,6', 'CEO example'); eq(g('-24, 36').common.factors.join(','), '1,2,3,4,6,12', 'negative'); eq(g('0, 15').common.factors.join(','), '1,3,5,15', 'zero');
eq(g('17, 19').common.factors.join(','), '1', 'coprime'); eq(g('17, 19').coprime, true, 'coprime flag');
const big = g('123456789012345678901234567890, 987654321098765432109876543210'); eq(big.ok && big.common === null && big.listed === false, true, 'huge GCF is not listed'); eq(big.verifyOk, true, 'huge GCF checks'); eq(big.gcf, '9000000000900000000090', 'huge GCF value');
const lim = g('1000000000000, 720720'); eq(lim.common.count, 10, 'number at the 10^12 limit');
eq(g('12.5, 3').ok, false, 'decimal rejected'); eq(g('5').ok, false, 'one number rejected'); eq(g('a, 4').ok, false, 'text rejected'); eq(g('1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21').ok, false, 'too many');
const html = fs.readFileSync(path.join(__dirname, '../calculators/common-factors-calculator/index.html'), 'utf8');
ok(/<h1>Common Factors Calculator<\/h1>/.test(html) && (html.match(/<h1/g) || []).length === 1, 'h1'); ok(/id="ns-in"/.test(html) && /id="ns-method"/.test(html), 'tool controls');
ok(/Mode 04 · Common Factors Finder/.test(html) && /aria-current="page"/.test(html), 'mode strip marks Mode 04');
ok(/href="\.\.\/gcf-calculator\/"/.test(html) && /href="\.\.\/gcf-prime-factorisation-calculator\/"/.test(html) && /href="\.\.\/euclidean-algorithm-calculator\/"/.test(html), 'links to Modes 01 to 03');
ok(/Mode 05 · GCF, LCM &amp; Engineering Ratio Analysis/.test(html) && /href="\.\.\/gcf-lcm-ratio-analysis\/"/.test(html) && !/\(coming\)/.test(html), 'Mode 05 is a link');
ok(!/NaN|\[object/.test(html.replace(/<script>[\s\S]*?<\/script>/g, '')), 'no NaN or object text in the page');
console.log(fail ? fail + ' FAILED of ' + n : 'all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
