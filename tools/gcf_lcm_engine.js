/* Elecmetric GCF Calculator: exact engine for Mode 05 (GCF, LCM & Engineering Ratio Analysis).
   GCF (modulo Euclidean algorithm) and LCM (divide before multiplying: LCM(a, b) = a / GCF(a, b) x b, chained for more numbers) of 2 to 20 integers in BigInt,
   the lowest-terms integer ratio (every term divided by the GCF), the common integer scaling factors (factors of the GCF) and how many times each number fits in the LCM.
   Conventions: GCF is non-negative and ignores signs; GCF(0, n) = |n|; all zeros is undefined; the LCM is 0 when any number is 0; a ratio keeps the sign of each term.
   GCF x LCM = |a x b| holds for exactly two numbers, not for three or more. Works in Node (module.exports) and in the browser (global GLR). */
(function (root) {
  'use strict';
  var MAX_TERMS = 20, MAX_DIGITS = 500, LIST_LIMIT = 1000000000000n, MINUS = ['\u2212', '\u2013', '\u2014', '\u2012'];
  function abs(x) { return x < 0n ? -x : x; }
  function cut(s) { s = String(s); return s.length > 40 ? s.slice(0, 18) + '\u2026' + s.slice(-18) + ' (' + s.length + ' digits)' : s; }
  function gcd(a, b) { a = abs(a); b = abs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function lcm2(a, b) { a = abs(a); b = abs(b); if (a === 0n || b === 0n) return 0n; return a / gcd(a, b) * b; }
  function fail(msg, idx) { return { ok: false, error: msg, termIndex: idx === undefined ? -1 : idx }; }
  function tokens(text) {
    var s = String(text === undefined || text === null ? '' : text);
    MINUS.forEach(function (c) { s = s.split(c).join('-'); });
    s = s.replace(/\u00a0/g, ' ').replace(/\band\b/gi, ' ').replace(/:/g, ' ');
    return s.split(/[\s,;]+/).filter(function (t) { return t !== ''; });
  }
  function parseList(text) {
    var tk = tokens(text), out = [], i, t;
    if (tk.length === 0) return { ok: false, empty: true, error: 'Type two or more whole numbers, separated by commas or colons, for example 12, 18 or 600 : 200.' };
    if (tk.length < 2) return { ok: false, empty: true, error: 'Enter at least two whole numbers.' };
    if (tk.length > MAX_TERMS) return fail('Use at most ' + MAX_TERMS + ' numbers.');
    for (i = 0; i < tk.length; i++) {
      t = tk[i];
      if (!/^[+-]?\d+$/.test(t)) return fail('"' + t.slice(0, 30) + '" is not a whole number. Use integers only; separate numbers with commas, colons, spaces or new lines (write 1000, not 1,000).', i);
      if (t.replace(/^[+-]/, '').length > MAX_DIGITS) return fail('Number ' + (i + 1) + ' has more than ' + MAX_DIGITS + ' digits.', i);
      out.push(BigInt(t));
    }
    return { ok: true, nums: out };
  }
  function primes(n) { var f = [], p = 2, e; while (p * p <= n) { if (n % p === 0) { e = 0; while (n % p === 0) { n /= p; e++; } f.push([p, e]); } p += p === 2 ? 1 : 2; } if (n > 1) f.push([n, 1]); return f; }
  function divisors(f) { var d = [1], k, j, m, cur, len; for (k = 0; k < f.length; k++) { len = d.length; cur = 1; for (j = 1; j <= f[k][1]; j++) { cur *= f[k][0]; for (m = 0; m < len; m++) d.push(d[m] * cur); } } return d.sort(function (a, b) { return a - b; }); }

  function solve(opts) {
    opts = opts || {};
    var nums;
    if (opts.nums) nums = opts.nums.map(function (v) { return BigInt(v); });
    else { var p = parseList(opts.text); if (!p.ok) return p; nums = p.nums; }
    var n = nums.length, A = nums.map(abs), entered = nums.map(String), zeros = A.filter(function (v) { return v === 0n; }).length, anyNeg = nums.some(function (v) { return v < 0n; });
    var warnings = [], notes = [], steps = [], i;
    if (zeros === n) return { ok: true, status: 'undefined', count: n, entered: entered, gcf: null, lcm: null, valueText: 'GCF = undefined', sentence: 'GCF(' + entered.join(', ') + ') is undefined',
      ratio: null, repeats: null, scaling: null, identity: null, fraction: null, verify: [['Every integer divides 0, so there is no greatest common divisor', true]], verifyOk: true,
      steps: ['Every integer divides 0, so GCF(0, 0, ..., 0) has no greatest value and is undefined.', 'The LCM of all zeros is 0 by convention, and a ratio 0 : 0 has no lowest terms.'], warnings: ['The GCF of all zeros is undefined.'], notes: [],
      rows: [['Numbers entered', entered.join(', '), n + ' numbers'], ['GCF', 'undefined', 'every integer divides 0'], ['LCM', '0', 'the LCM with a zero is 0']], summary: 'GCF(' + entered.join(', ') + ') is undefined\nLCM = 0' };
    var g = 0n, L = 1n, i2;
    A.forEach(function (v) { g = gcd(g, v); });
    if (zeros === 0) A.forEach(function (v) { L = lcm2(L, v); }); else L = 0n;
    var Lrev = 1n; if (zeros === 0) for (i2 = n - 1; i2 >= 0; i2--) Lrev = lcm2(Lrev, A[i2]);
    var quot = nums.map(function (v) { return v / g; }), qg = 0n; quot.forEach(function (v) { qg = gcd(qg, v); });
    var ratioText = quot.map(String).join(' : ');
    var pair = n === 2 ? { prod: A[0] * A[1], gl: g * L } : null;

    /* working */
    steps.push('Step 1. GCF by the Euclidean algorithm, one number at a time: GCF(' + entered.map(cut).join(', ') + ') = ' + g + '.');
    if (zeros === 0) {
      var run = A[0]; steps.push('Step 2. LCM, dividing before multiplying so the numbers stay small: LCM(a, b) = a \u00f7 GCF(a, b) \u00d7 b.');
      for (i = 1; i < n; i++) { var nx = lcm2(run, A[i]); steps.push('LCM(' + cut(run) + ', ' + cut(A[i]) + ') = ' + cut(run) + ' \u00f7 ' + gcd(run, A[i]) + ' \u00d7 ' + cut(A[i]) + ' = ' + cut(nx)); run = nx; }
    } else steps.push('Step 2. A zero is among the numbers, so every common multiple is 0 and LCM = 0.');
    if (pair) steps.push('Step 3. Check for two numbers: GCF \u00d7 LCM = ' + g + ' \u00d7 ' + L + ' = ' + pair.gl + ' and |a \u00d7 b| = ' + pair.prod + (pair.gl === pair.prod ? ' (equal).' : ' (NOT equal: report this).'));
    else steps.push('Step 3. For three or more numbers GCF \u00d7 LCM does not equal the product of the numbers, so that identity is shown only for two numbers.');
    steps.push('Step 4. Divide every term by the GCF to get the lowest-terms ratio: ' + entered.map(cut).join(' : ') + '  =  ' + quot.map(String).map(cut).join(' : ') + '.');
    if (zeros === 0) steps.push('Step 5. Divide the LCM by each number to see how many times it fits: ' + A.map(function (v) { return cut(L / v); }).join(', ') + '.');

    var canList = g <= LIST_LIMIT, scaling = null;
    if (canList) { var gf = primes(Number(g)), dv = divisors(gf); scaling = { count: dv.length, factors: dv.slice(0, 200), truncated: dv.length > 200 }; }
    if (anyNeg) notes.push('Signs: the GCF and LCM use absolute values. The ratio keeps the sign of each term.');
    if (zeros) notes.push('A zero is allowed. Every integer divides 0, so GCF(0, n) = |n|, but the LCM with a zero is 0.');
    if (!canList) notes.push('The GCF is larger than 10^12, so its factors are not listed. All other results are exact.');

    /* checks */
    var verify = [];
    verify.push(['The GCF ' + cut(g) + ' divides every number entered', A.every(function (v) { return v % g === 0n; })]);
    verify.push(['The numbers divided by the GCF share no factor above 1, so the ratio is in lowest terms', qg === 1n]);
    verify.push(['Multiplying the lowest-terms ratio by the GCF gives back the numbers entered', quot.every(function (q, k) { return q * g === nums[k]; })]);
    if (zeros === 0) {
      verify.push(['The LCM ' + cut(L) + ' is a multiple of every number entered', A.every(function (v) { return L % v === 0n; })]);
      var mg = 0n; A.forEach(function (v) { mg = gcd(mg, L / v); });
      verify.push(['No smaller common multiple exists: the quotients LCM \u00f7 number share no factor above 1', mg === 1n]);
      verify.push(['The LCM is the same when the numbers are taken in reverse order', Lrev === L]);
      verify.push(['The GCF does not exceed the smallest number and the LCM is not below the largest', A.every(function (v) { return g <= v && L >= v; })]);
    }
    if (pair && zeros === 0) verify.push(['For two numbers, GCF \u00d7 LCM equals the product of the two numbers', pair.gl === pair.prod]);
    var verifyOk = verify.every(function (v) { return v[1] === true; });

    var rows = [['Numbers entered', entered.map(cut).join(', '), n + ' numbers'], ['GCF (GCD, HCF)', String(g), g === 1n ? 'the numbers are relatively prime' : 'largest whole number dividing all of them'],
      ['LCM', String(L), zeros === 0 ? 'smallest positive number that every number divides' : 'the LCM with a zero is 0'],
      ['Lowest-terms ratio', ratioText, 'every term divided by the GCF']];
    if (pair) rows.push(['GCF \u00d7 LCM', g + ' \u00d7 ' + L + ' = ' + pair.gl, zeros === 0 ? 'equals the product of the two numbers: ' + pair.prod : 'with a zero the identity does not apply']);
    if (n === 2 && A[1] !== 0n) rows.push(['As a fraction', nums[0] + ' / ' + nums[1] + ' = ' + (nums[1] < 0n ? -quot[0] : quot[0]) + ' / ' + abs(quot[1]), 'lowest terms, positive denominator']);
    if (scaling) rows.push(['Common integer scaling factors', String(scaling.count), 'every factor of the GCF divides all the numbers exactly']);
    if (g === 1n) warnings.push('The GCF is 1, so the numbers are relatively prime and the ratio cannot be reduced.');
    var sentence = 'GCF(' + entered.map(cut).join(', ') + ') = ' + g + (zeros === 0 ? ', LCM = ' + cut(L) : '') + ', ratio ' + ratioText;
    var fraction = (n === 2 && A[1] !== 0n) ? [String(nums[1] < 0n ? -quot[0] : quot[0]), String(abs(quot[1]))] : null;
    return { ok: true, status: g === 1n ? 'coprime' : 'ok', count: n, entered: entered, gcf: String(g), lcm: String(L), valueText: 'GCF = ' + g + ' | LCM = ' + cut(L), sentence: sentence, coprime: g === 1n,
      ratio: { terms: quot.map(String), text: ratioText }, quotients: quot.map(String), fraction: fraction,
      identity: pair ? { gcf: String(g), lcm: String(L), gl: String(pair.gl), product: String(pair.prod), holds: pair.gl === pair.prod } : null,
      repeats: zeros === 0 ? A.map(function (v) { return [String(v), String(L / v)]; }) : null, scaling: scaling,
      verify: verify, verifyOk: verifyOk, steps: steps, warnings: warnings, notes: notes, rows: rows,
      summary: sentence + '\nGCF = ' + g + '\nLCM = ' + L + '\nLowest-terms ratio: ' + ratioText };
  }
  var api = { solve: solve, parseList: parseList, tokens: tokens, gcd: gcd, lcm2: lcm2, MAX_TERMS: MAX_TERMS, MAX_DIGITS: MAX_DIGITS, LIST_LIMIT: LIST_LIMIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GLR = api;
})(typeof self !== 'undefined' ? self : this);
