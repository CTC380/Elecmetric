/* Tests for tools/lcm_prime_engine.js (LCM Calculator, Mode 02, Prime Factorisation LCM) against tests/lcm_prime_vectors.json (independent: gen_lcm_prime_vectors.py,
   sympy.factorint, math.lcm / math.gcd, trial division and a brute-force search) and the fixed cases from the LCM Calculator CEO decision note. */
const P = require('../tools/lcm_prime_engine.js'), V = require('./lcm_prime_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const C = (text, view) => P.calc({ text, view });
const clean = (r) => !/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.rows, r.verify, r.notes, r.warnings, r.sentence, r.summary, r.factors, r.table]).replace(/is undefined/g, ''));
const SUPD = { '\u2070': '0', '\u00b9': '1', '\u00b2': '2', '\u00b3': '3', '\u2074': '4', '\u2075': '5', '\u2076': '6', '\u2077': '7', '\u2078': '8', '\u2079': '9' };
const unsup = (s) => s.replace(/[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+/g, (m) => '^' + m.split('').map((c) => SUPD[c]).join(''));
const SHORT = (s) => (s.length <= 40 ? s : s.slice(0, 10) + '\u2026' + s.slice(-6) + ' (' + s.length + ' digits)');
for (const [text, lcm, gcd, dist, facs, table, zero, nz, neg] of V.ok) {
  const t = '[' + text.replace(/\s+/g, ' ').slice(0, 44) + ']', r = C(text);
  if (!r.ok) { bad(t + ' rejected: ' + r.error); continue; }
  eq(r.lcm, lcm, 'LCM ' + t); eq(r.gcd, gcd, 'GCD ' + t); eq(r.distinct.join(','), dist.join(','), 'distinct values ' + t); eq(r.zero, zero, 'zero flag ' + t); eq(r.negative, neg, 'negative flag ' + t);
  eq(r.withoutZero, nz, 'LCM without the zeros ' + t); eq(r.rows[0][0] + '=' + r.rows[0][1], 'LCM=' + lcm, 'first row ' + t); eq(r.rows[1][0] + '=' + r.rows[1][1], 'GCD=' + gcd, 'second row ' + t);
  eq(r.verifyOk, true, 'checks ' + t); eq(r.verify.every((x) => x[1] === true), true, 'every check passed ' + t); eq(r.verify.length >= (dist.length ? 6 : 3), true, 'enough checks ' + t);
  eq(Array.isArray(r.steps) && r.steps.length >= 1 && r.steps.every((s) => typeof s === 'string' && s.length > 8), true, 'working ' + t); eq(clean(r), true, 'no undefined or NaN text ' + t);
  eq(r.sentence.indexOf('LCM(') === 0 && r.sentence.endsWith(' = ' + SHORT(lcm)), true, 'sentence ' + t); eq(r.summary.indexOf('LCM = ' + lcm) > 0, true, 'summary holds the full LCM ' + t);
  // factorisations, one per distinct number, exactly as sympy gives them
  eq(r.factors.length, dist.length, 'one factorisation per distinct number ' + t);
  r.factors.forEach((f, i) => {
    eq(f.n, dist[i], 'factor row number ' + t); eq(JSON.stringify(f.primes), JSON.stringify(facs[i]), 'prime factors of ' + dist[i] + ' ' + t);
    const want = facs[i].map(([p, e]) => BigInt(p) ** BigInt(e)).reduce((a, b) => a * b, 1n); eq(want, BigInt(dist[i]), 'sympy factors multiply back ' + t);
    eq(f.bigOmega, facs[i].reduce((a, [, e]) => a + e, 0), 'count with multiplicity ' + t); eq(f.omega, facs[i].length, 'count of distinct primes ' + t); eq(f.prime, facs[i].length === 1 && facs[i][0][1] === 1, 'prime flag ' + t);
    if (facs[i].length) eq(f.expanded.split(' \u00d7 ').length, facs[i].reduce((a, [, e]) => a + e, 0), 'expanded form has one factor per prime factor ' + t); else eq(f.expanded, '1', 'expanded 1 ' + t);
    const dv = f.divide.filter((s) => s.indexOf('\u2026') < 0); eq(dv.length === 0 || dv[dv.length - 1].endsWith(' = 1') || f.divide.length > 60, true, 'division steps end at 1 ' + t);
  });
  // exponent table
  eq(r.table.length, table.length, 'table rows ' + t);
  r.table.forEach((row, i) => { eq(row.p, table[i][0], 'table prime ' + t); eq(row.max, table[i][1], 'table highest power of ' + row.p + ' ' + t); eq(row.from, table[i][2], 'table first number reaching the highest power of ' + row.p + ' ' + t); eq(row.min, table[i][3], 'table lowest power of ' + row.p + ' ' + t); eq(row.exps.length, dist.length, 'one exponent per number ' + t); eq(Math.max.apply(null, row.exps), row.max, 'max of exponents ' + t); });
  if (dist.length) {
    const lcmP = table.map(([p, mx]) => BigInt(p) ** BigInt(mx)).reduce((a, b) => a * b, 1n); eq(lcmP, zero ? BigInt(nz) : BigInt(lcm), 'highest powers multiply to the LCM ' + t);
    const gP = table.map(([p, , , mn]) => BigInt(p) ** BigInt(mn)).reduce((a, b) => a * b, 1n); eq(gP, BigInt(gcd), 'lowest powers multiply to the GCD ' + t);
    eq(r.lcmForm === '1 (no prime factors)' || r.lcmForm.length > 0, true, 'lcm form ' + t);
  }
  if (!zero && dist.length) {
    const L = BigInt(lcm); eq(r.quotients.length, dist.length, 'quotient rows ' + t); eq(r.quotients.every((q, i) => BigInt(q.n) === BigInt(dist[i]) && BigInt(q.q) * BigInt(dist[i]) === L), true, 'quotients ' + t);
    eq(r.multiples.length, 5, 'five common multiples ' + t); eq(r.multiples.every((m, i) => BigInt(m) === L * BigInt(i + 1)), true, 'common multiples ' + t); eq(r.lcmDigits, lcm.length, 'digit count ' + t);
    if (dist.length === 2) eq(BigInt(gcd) * L, BigInt(dist[0]) * BigInt(dist[1]), 'GCD x LCM = product ' + t);
    eq(r.steps[r.steps.length - (dist.length > 1 && table.length ? 2 : 1)].indexOf('LCM = ') === 0 || !table.length, true, 'working reaches the LCM ' + t);
  } else if (zero) eq(r.lcm, '0', 'zero convention ' + t);
  // the brief view gives the same numbers with shorter working
  const b = C(text, 'brief'); eq(b.ok && b.lcm === lcm && b.gcd === gcd && b.verifyOk, true, 'brief view result ' + t); eq(b.steps.every((s) => s.indexOf('Divide by primes in turn') < 0), true, 'brief view has no division steps ' + t);
  if (dist.some((x) => x !== '1')) eq(r.steps.some((s) => s.indexOf('Divide by primes in turn') > 0), true, 'steps view has division steps ' + t);
}
for (const e of V.err) { const r = C(e); eq(r.ok, false, 'must refuse [' + e.slice(0, 40) + ']'); eq(r.empty === undefined || r.empty === false, true, 'a refusal is not an empty hint [' + e.slice(0, 40) + ']'); eq(typeof r.error === 'string' && r.error.length > 5, true, 'message [' + e.slice(0, 40) + ']'); eq(typeof r.termIndex === 'number', true, 'term index [' + e.slice(0, 40) + ']'); }
for (const e of V.empty) { const r = C(e); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 5, true, 'empty input flagged with a hint [' + JSON.stringify(e) + ']'); }
// the CEO note, by exact text
const A = C('12, 18'), A3 = C('12, 18, 24');
eq(A.lcm, '36', 'LCM(12, 18)'); eq(A.gcd, '6', 'GCD(12, 18)'); eq(A.factors[0].text, '2\u00b2 \u00d7 3', '12 = 2^2 x 3'); eq(A.factors[1].text, '2 \u00d7 3\u00b2', '18 = 2 x 3^2'); eq(A.lcmForm, '2\u00b2 \u00d7 3\u00b2', 'LCM = 2^2 x 3^2');
eq(A.steps.some((s) => s === 'LCM = 2\u00b2 \u00d7 3\u00b2 = 4 \u00d7 9 = 36.'), true, 'boxed result line LCM = 2^2 x 3^2 = 36'); eq(A.steps.some((s) => /^12 = 2\u00b2 \u00d7 3\./.test(s)) && A.steps.some((s) => /^18 = 2 \u00d7 3\u00b2\./.test(s)), true, 'prime factors of every input are listed');
eq(A.steps.some((s) => s.indexOf('Take the highest power of each prime') === 0 && /2\u00b2 \(from 12\), 3\u00b2 \(from 18\)/.test(s)), true, 'highest power of each prime, with the number it comes from'); eq(A.gcdForm, '2 \u00d7 3', 'GCD = 2 x 3');
eq(A3.lcm, '72', 'LCM(12, 18, 24)'); eq(A3.lcmForm, '2\u00b3 \u00d7 3\u00b2', '72 = 2^3 x 3^2'); eq(A3.quotients.map((q) => q.q).join(','), '6,4,3', '72 / 12, 18, 24 = 6, 4, 3 (the note\'s verification)');
eq(C('360, 84').lcm, '2520', 'LCM(360, 84)'); eq(C('360, 84').lcmForm, '2\u00b3 \u00d7 3\u00b2 \u00d7 5 \u00d7 7', '2520 = 2^3 x 3^2 x 5 x 7'); eq(C('2, 3, 4').lcm, '12', 'LCM(2, 3, 4) (the fraction example)'); eq(C('4, 6').lcm, '12', 'LCM(4, 6) (the 4 ms and 6 ms example)');
eq(C('0, 5, 10').withoutZero, '10', 'LCM without the zero'); eq(C('0, 0').gcd, '0', 'GCD(0, 0) = 0'); eq(C('0, 0').table.length, 0, 'no factorisation when every number is 0'); eq(C('0, 0').verifyOk, true, 'all zero is verified'); eq(C('0, 0').withoutZero, null, 'no LCM without the zeros when every number is 0');
eq(C('1, 1').lcm, '1', 'LCM(1, 1)'); eq(C('1, 1').factors[0].text, '1 (no prime factors)', '1 has no prime factors'); eq(C('1, 1').steps.some((s) => /empty product, 1/.test(s)), true, 'all ones are explained'); eq(C('7').lcm, '7', 'one number'); eq(C('7').factors[0].prime, true, '7 is prime'); eq(C('7').notes[0].indexOf('A single number') === 0, true, 'one number is explained');
eq(C('12, 12, 18').steps.some((s) => /Repeated values are used once/.test(s)), true, 'repeated values are explained'); eq(C('-4, 6').steps[0].indexOf('absolute values') > 0, true, 'negative numbers are explained'); eq(C('12,,18').lcm, '36', 'an empty entry is ignored'); eq(C('12, 18,').lcm, '36', 'a trailing comma is ignored'); eq(C('  12 \n 18\t24  ').lcm, '72', 'spaces, new lines and tabs separate numbers');
eq(C('1,000').lcm, '0', 'a comma separates numbers, so 1,000 is 1 and 000'); eq(C('12.0, 18.00').lcm, '36', 'whole-number decimals'); eq(C('1e3, 1.5e1').lcm, '3000', 'scientific notation that is a whole number');
eq(/larger than 1,000,000,000,000,000,000/.test(C('3, 1000000000000000001').error) && C('3, 1000000000000000001').termIndex === 1, true, 'a 19-digit number is refused at its position, with a pointer to Mode 01'); eq(/Multiple Number LCM/.test(C('1000000000000000001').error), true, 'the refusal names Mode 01');
eq(C('1000000000000000000').lcm, '1000000000000000000', '10^18 is accepted'); eq(C('1000000000000000000').lcmForm, '2\u00b9\u2078 \u00d7 5\u00b9\u2078', '10^18 = 2^18 x 5^18'); eq(C('999999999999999989').factors[0].prime, true, '999999999999999989 is the largest 18-digit prime'); eq(C('576460752303423488').factors[0].text, '2\u2075\u2079', '2^59');
eq(C('12, 18', 'nonsense').ok, false, 'unknown view refused'); eq(C(undefined).empty, true, 'undefined text is an empty input'); eq(C('2.5, 4').termIndex, 0, 'decimal refused at its position'); eq(C('4, 1/2').termIndex, 1, 'fraction refused at its position');
// division steps: 360 as the note-style example, and the cut for long chains
eq(C('360').steps.some((s) => s.indexOf('360 = 2\u00b3 \u00d7 3\u00b2 \u00d7 5. Divide by primes in turn: 360 \u00f7 2 = 180; 180 \u00f7 2 = 90; 90 \u00f7 2 = 45; 45 \u00f7 3 = 15; 15 \u00f7 3 = 5; 5 \u00f7 5 = 1.') === 0), true, 'division steps for 360');
eq(C('576460752303423488').factors[0].divide.length === 59 && C('576460752303423488').factors[0].divide[58] === '2 \u00f7 2 = 1', true, '59 divisions for 2^59 are all shown, the longest chain possible below 10^18');
// properties: order, repeats, adding 1, adding the LCM itself, signs, factor tables against Euclid, and the unique-factorisation round trip
let seed = 11; const rnd = (m) => { seed = (seed * 48271) % 2147483647; return seed % m; };
for (let i = 0; i < 300; i++) {
  const k = 2 + rnd(6), a = Array.from({ length: k }, () => 1 + rnd(5000)), r0 = C(a.join(',')), L = BigInt(r0.lcm);
  const sh = a.slice().sort(() => rnd(3) - 1), ng = a.map((x) => (rnd(2) ? -x : x));
  eq(C(sh.join(' ')).lcm, String(L), 'order does not matter ' + a); eq(C(a.concat(a).join(',')).lcm, String(L), 'repeats do not matter ' + a); eq(C(a.concat([1]).join(',')).lcm, String(L), 'adding 1 changes nothing ' + a);
  if (L <= 1000000000000000000n) eq(C(a.concat([String(L)]).join(',')).lcm, String(L), 'adding the LCM changes nothing ' + a); else eq(C(a.concat([String(L)]).join(',')).ok, false, 'an LCM above 18 digits is refused as an input ' + a); eq(C(ng.join(',')).lcm, String(L), 'signs do not matter ' + a); eq(C(a.join(',') + ',0').lcm, '0', 'adding 0 gives 0 ' + a);
  eq(r0.verifyOk, true, 'verified ' + a); eq(a.every((x) => L % BigInt(x) === 0n), true, 'LCM is a multiple of each number ' + a);
  r0.factors.forEach((f) => eq(f.primes.reduce((q, [p, e]) => q * BigInt(p) ** BigInt(e), 1n), BigInt(f.n), 'factors rebuild the number ' + f.n));
}
for (let i = 0; i < 60; i++) { const x = Array.from({ length: 2 + rnd(3) }, () => BigInt(1 + rnd(2147483646)) * BigInt(1 + rnd(2147483646)) % 1000000000000000000n + 1n), r = C(x.join(', ')); eq(r.ok && r.verifyOk, true, 'large numbers verified ' + i); eq(r.factors.every((f) => f.primes.reduce((q, [p, e]) => q * BigInt(p) ** BigInt(e), 1n) === BigInt(f.n)), true, 'large factorisations rebuild ' + i); }
// the built page
const html = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'prime-factorization-lcm', 'index.html'), 'utf8');
['<h1>LCM Calculator: Prime Factorisation</h1>', 'id="ns-list"', 'id="ns-m"', 'id="ns-rows"', 'id="ns-add"', 'Mode 02', 'Engineering LCM Applications', 'How to find the LCM from prime factors', 'The exponent table', 'Zero, one and negative numbers', 'Is anything sent to a server?', 'root.LcmPrime = api', 'root.Lcm = api', 'elecmetric.lcm.prime.history'].forEach((s) => eq(html.indexOf(s) >= 0, true, 'page has ' + s));
eq((html.match(/<h1>/g) || []).length, 1, 'one h1'); eq(/<title>[^<]{20,70}<\/title>/.test(html), true, 'title length'); eq(/aria-current="page">Mode 02/.test(html), true, 'Mode 02 is the current mode'); eq(/href="\.\.\/lcm-calculator\/">Mode 01/.test(html), true, 'Mode 01 is linked');
eq(/Mode 06[^<]*<\/a>/.test(html), false, 'unbuilt modes are not links'); eq(html.indexOf('bcd-converter'), -1, 'no shell leftovers'); eq(/undefined|NaN|\[object Object\]/.test(html.replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/g, '')), false, 'no undefined or NaN text in the page');
console.log('lcm_prime_test: ' + n + ' checks, ' + fail + ' failures'); process.exit(fail ? 1 : 0);
