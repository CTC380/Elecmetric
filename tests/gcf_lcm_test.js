/* Tests for tools/gcf_lcm_engine.js (GCF Calculator, Mode 05, GCF, LCM & Engineering Ratio Analysis) against tests/gcf_lcm_vectors.json (independent: gen_gcf_lcm_vectors.py, Python math.gcd/math.lcm)
   and the built page calculators/gcf-lcm-ratio-analysis/index.html. */
const E = require('../tools/gcf_lcm_engine.js'), V = require('./gcf_lcm_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
for (const [t, gcf, lcm, ratio] of V.solve) {
  const r = E.solve({ text: t }), tag = '[' + t.slice(0, 50) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  if (gcf === null) { eq(r.status, 'undefined', 'undefined ' + tag); eq(r.gcf, null, 'no GCF ' + tag); eq(r.ratio, null, 'no ratio ' + tag); continue; }
  eq(r.gcf, gcf, 'GCF ' + tag); eq(r.lcm, lcm, 'LCM ' + tag); eq(r.ratio.text, ratio, 'ratio ' + tag); eq(r.verifyOk, true, 'checks ' + tag);
  ok(!/undefined|NaN|\[object/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary])), 'clean text ' + tag);
  const nums = t.split(',').map((x) => BigInt(x.trim()));
  if (nums.length === 2 && nums[0] !== 0n && nums[1] !== 0n) { const ab = nums[0] * nums[1]; eq(BigInt(r.gcf) * BigInt(r.lcm), ab < 0n ? -ab : ab, 'GCF x LCM identity ' + tag); eq(r.identity.holds, true, 'identity flag ' + tag); }
  if (nums.length > 2) eq(r.identity, null, 'no identity for 3+ numbers ' + tag);
  r.ratio.terms.forEach((q, i) => eq(BigInt(q) * BigInt(r.gcf), nums[i], 'ratio times GCF ' + tag));
  if (r.repeats) r.repeats.forEach((x) => eq(BigInt(x[0]) * BigInt(x[1]), BigInt(lcm), 'LCM / number ' + tag));
}
const g = (t) => E.solve({ text: t });
eq(g('600 : 200').ratio.text, '3 : 1', 'colon input'); eq(g('24:36').fraction.join('/'), '2/3', 'fraction'); eq(g('-24, 36').ratio.text, '-2 : 3', 'sign kept'); eq(g('-24, 36').fraction.join('/'), '-2/3', 'fraction sign');
eq(g('0, 15').lcm, '0', 'LCM with zero'); eq(g('0, 15').ratio.text, '0 : 1', 'ratio with zero'); eq(g('17, 19').coprime, true, 'coprime');
eq(g('12.5, 3').ok, false, 'decimal rejected'); eq(g('5').ok, false, 'one number rejected'); eq(g('a, 4').ok, false, 'text rejected'); eq(g('1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21').ok, false, 'too many');
const html = fs.readFileSync(path.join(__dirname, '../calculators/gcf-lcm-ratio-analysis/index.html'), 'utf8');
ok(/<h1>GCF, LCM and Ratio Analysis Calculator<\/h1>/.test(html) && (html.match(/<h1/g) || []).length === 1, 'h1'); ok(/id="ns-in"/.test(html) && /id="ns-method"/.test(html), 'tool controls');
ok(/Mode 05 · GCF, LCM &amp; Engineering Ratio Analysis/.test(html) && /aria-current="page"/.test(html), 'mode strip marks Mode 05');
['gcf-calculator', 'gcf-prime-factorisation-calculator', 'euclidean-algorithm-calculator', 'common-factors-calculator'].forEach((d) => ok(html.indexOf('href="../' + d + '/"') > 0, 'link to ' + d));
ok(!/\(coming\)/.test(html), 'no mode marked coming'); ok(!/NaN|\[object/.test(html.replace(/<script>[\s\S]*?<\/script>/g, '')), 'no NaN or object text in the page');
['lcm-calculator', 'ratio-calculator', 'fraction-simplifier', 'equivalent-ratio-calculator', 'transformer-turns-ratio', 'pt-ratio'].forEach((d) => ok(fs.existsSync(path.join(__dirname, '../calculators', d, 'index.html')), 'related page exists: ' + d));
console.log(fail ? fail + ' FAILED of ' + n : 'all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
