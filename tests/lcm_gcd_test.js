/* Tests for tools/lcm_gcd_engine.js (LCM Calculator, Mode 03, Combined LCM & GCD) against tests/lcm_gcd_vectors.json (independent: gen_lcm_gcd_vectors.py) and the CEO note's cases. */
const G = require('../tools/lcm_gcd_engine.js'), V = require('./lcm_gcd_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const C = (text, view) => G.calc({ text, view });
const clean = (r) => !/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.rows, r.verify, r.notes, r.sentence, r.summary, r.pairs, r.quotients]).replace(/is undefined/g, ''));
for (const [text, gcd, lcm, dist, zero, nz, neg, cop] of V.ok) {
  const t = '[' + text.replace(/\s+/g, ' ').slice(0, 44) + ']', r = C(text);
  if (!r.ok) { bad(t + ' rejected: ' + r.error); continue; }
  eq(r.gcd, gcd, 'GCD ' + t); eq(r.lcm, lcm, 'LCM ' + t); eq(r.distinct.join(','), dist.join(','), 'distinct ' + t); eq(r.zero, zero, 'zero ' + t); eq(r.withoutZero, nz, 'LCM without zeros ' + t); eq(r.negative, neg, 'negative ' + t); eq(r.coprime, cop, 'coprime ' + t);
  eq(r.rows[0][0] + '=' + r.rows[0][1], 'GCD=' + gcd, 'row GCD ' + t); eq(r.rows[1][0] + '=' + r.rows[1][1], 'LCM=' + lcm, 'row LCM ' + t);
  eq(r.verifyOk, true, 'checks ' + t); eq(r.verify.every((x) => x[1] === true), true, 'every check passed ' + t); eq(clean(r), true, 'no undefined text ' + t); eq(r.steps.length >= 1 && r.steps.every((s) => s.length > 8), true, 'working ' + t);
  eq(r.summary.indexOf('GCD = ' + gcd) > 0 && r.summary.indexOf('LCM = ' + lcm) > 0, true, 'summary ' + t);
  // running fold table: ends at the answer, and each row is the fold of the first k distinct numbers
  eq(r.pairs.length, dist.length, 'fold rows ' + t);
  if (dist.length) { eq(r.pairs[r.pairs.length - 1].g, dist.length ? String(dist.map(BigInt).reduce((a, b) => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return x; })) : '0', 'fold ends at GCD ' + t); eq(r.pairs[r.pairs.length - 1].l, zero ? nz : lcm, 'fold ends at LCM ' + t); }
  if (dist.length === 2) {
    const [a, b] = dist.map(BigInt), g = BigInt(gcd), l = BigInt(zero ? nz : lcm);
    eq(g * l, a * b, 'GCD x LCM = product ' + t); eq(r.reduced.join(':'), (a / g) + ':' + (b / g), 'lowest terms ' + t);
    eq(BigInt(r.bezout.x) * a + BigInt(r.bezout.y) * b, g, 'Bezout identity ' + t); eq(r.euclid.length >= 1 && / \+ 0$/.test(r.euclid[r.euclid.length - 1]), true, 'Euclid ends at remainder 0 ' + t);
    eq(r.steps.some((s) => s.indexOf('GCD × LCM = a × b') > 0), true, 'identity step ' + t);
  } else if (dist.length > 2) eq(r.notes.some((s) => /not the product of the numbers/.test(s)), true, 'identity warning for 3+ numbers ' + t);
  if (!zero && dist.length) { eq(r.quotients.every((q, i) => BigInt(q.g) * BigInt(gcd) === BigInt(dist[i]) && BigInt(q.l) * BigInt(dist[i]) === BigInt(lcm)), true, 'quotients ' + t); }
  const b = C(text, 'brief'); eq(b.ok && b.gcd === gcd && b.lcm === lcm && b.verifyOk, true, 'brief view result ' + t);
}
for (const e of V.err) { const r = C(e); eq(r.ok, false, 'refuse [' + e.slice(0, 30) + ']'); eq(r.empty === undefined || r.empty === false, true, 'not empty hint'); eq(typeof r.error === 'string' && r.error.length > 5, true, 'message'); }
for (const e of V.empty) { const r = C(e); eq(r.ok === false && r.empty === true, true, 'empty flagged ' + JSON.stringify(e)); }
// CEO note
const a = C('12, 18'); eq(a.gcd, '6', 'GCD(12, 18)'); eq(a.lcm, '36', 'LCM(12, 18)'); eq(a.rows.find((x) => x[0] === 'Product of the two numbers')[1], '216', 'product 216'); eq(a.steps.some((s) => /LCM = 18 ÷ 6 × 12 = 36/.test(s) && /12 × 18 ÷ 6 = 36/.test(s)), true, 'LCM = 12 x 18 / 6 = 36'); eq(a.reduced.join(':'), '2:3', '12:18 = 2:3');
const a3 = C('12, 18, 24'); eq(a3.gcd + '/' + a3.lcm, '6/72', '12, 18, 24'); eq(a3.pairs.map((p) => p.g + '/' + p.l).join(' '), '12/12 6/36 6/72', 'running GCD and LCM');
eq(C('0, 0').gcd + C('0, 0').lcm, '00', 'zeros'); eq(C('0, 5, 10').gcd, '5', 'GCD(0, 5, 10)'); eq(C('0, 5, 10').withoutZero, '10', 'LCM without zero'); eq(C('7, 13').coprime, true, 'coprime'); eq(C('7').notes[0].indexOf('A single number') === 0, true, 'single');
eq(C('12,,18').lcm, '36', 'empty entry'); eq(C(undefined).empty, true, 'undefined'); eq(C('12, 18', 'x').ok, false, 'bad view');
let seed = 5; const rnd = (m) => { seed = (seed * 48271) % 2147483647; return seed % m; };
for (let i = 0; i < 300; i++) { const k = 2 + rnd(5), x = Array.from({ length: k }, () => 1 + rnd(9000)), r = C(x.join(',')); eq(r.verifyOk, true, 'verified ' + x); eq(C(x.slice().reverse().join(' ')).gcd, r.gcd, 'order GCD ' + x); eq(C(x.concat(x).join(',')).lcm, r.lcm, 'repeats ' + x); eq(C(x.concat([r.gcd]).join(',')).gcd, r.gcd, 'adding the GCD ' + x); }
const html = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'gcd-lcm-calculator', 'index.html'), 'utf8');
['<h1>LCM and GCD Calculator</h1>', 'id="ns-list"', 'id="ns-m"', 'id="ns-rows"', 'Mode 03', 'Engineering LCM Applications', 'How LCM and GCD are linked', 'Bezout', 'Is anything sent to a server?', 'root.LcmGcd = api', 'elecmetric.lcm.gcd.history'].forEach((s) => eq(html.indexOf(s) >= 0, true, 'page has ' + s));
eq((html.match(/<h1>/g) || []).length, 1, 'one h1'); eq(/<title>[^<]{20,70}<\/title>/.test(html), true, 'title'); eq(/aria-current="page">Mode 03/.test(html), true, 'current mode'); eq(/Mode 06[^<]*<\/a>/.test(html), false, 'unbuilt not links'); eq(/href="\.\.\/prime-factorization-lcm\/">Mode 02/.test(html) && /href="\.\.\/lcm-calculator\/">Mode 01/.test(html), true, 'Modes 01 and 02 linked');
eq(html.indexOf('bcd-converter'), -1, 'no shell leftovers'); eq(/undefined|NaN|\[object Object\]/.test(html.replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/g, '')), false, 'no undefined text');
console.log('lcm_gcd_test: ' + n + ' checks, ' + fail + ' failures'); process.exit(fail ? 1 : 0);
