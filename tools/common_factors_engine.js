/* Elecmetric GCF Calculator: exact engine for Mode 04 (Common Factors Finder).
   Lists the positive factors of each integer and the factors they all share. Key fact used: the common factors of a set are exactly the positive factors of its GCF,
   so the GCF is found first (modulo Euclidean algorithm, BigInt) and only the GCF is factored. The lists are built from prime factorisations (trial division) and
   are only produced up to LIST_LIMIT (10^12, at most 6720 factors); above that the GCF is still exact but the list is not written out.
   Conventions: signs are ignored (every common factor d also has -d); every integer divides 0, so zeros do not limit the list: common factors of (0, n) = factors of |n|;
   all zeros is undefined. Works in Node (module.exports) and in the browser (global CFF). */
(function (root) {
  'use strict';
  var MAX_TERMS = 20, MAX_DIGITS = 500, LIST_LIMIT = 1000000000000n, MINUS = ['\u2212', '\u2013', '\u2014', '\u2012'];
  function abs(x) { return x < 0n ? -x : x; }
  function cut(s) { s = String(s); return s.length > 40 ? s.slice(0, 18) + '\u2026' + s.slice(-18) + ' (' + s.length + ' digits)' : s; }
  function gcd(a, b) { a = abs(a); b = abs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function fail(msg, idx) { return { ok: false, error: msg, termIndex: idx === undefined ? -1 : idx }; }
  function tokens(text) {
    var s = String(text === undefined || text === null ? '' : text);
    MINUS.forEach(function (c) { s = s.split(c).join('-'); });
    s = s.replace(/\u00a0/g, ' ').replace(/\band\b/gi, ' ');
    return s.split(/[\s,;]+/).filter(function (t) { return t !== ''; });
  }
  function parseList(text) {
    var tk = tokens(text), out = [], i, t;
    if (tk.length === 0) return { ok: false, empty: true, error: 'Type two or more whole numbers, separated by commas, for example 12, 18.' };
    if (tk.length < 2) return { ok: false, empty: true, error: 'Enter at least two whole numbers.' };
    if (tk.length > MAX_TERMS) return fail('Use at most ' + MAX_TERMS + ' numbers.');
    for (i = 0; i < tk.length; i++) {
      t = tk[i];
      if (!/^[+-]?\d+$/.test(t)) return fail('"' + t.slice(0, 30) + '" is not a whole number. Use integers only; separate numbers with commas, spaces or new lines (write 1000, not 1,000).', i);
      if (t.replace(/^[+-]/, '').length > MAX_DIGITS) return fail('Number ' + (i + 1) + ' has more than ' + MAX_DIGITS + ' digits.', i);
      out.push(BigInt(t));
    }
    return { ok: true, nums: out };
  }
  /* n <= 10^12, so plain Number arithmetic is exact. Returns [[p, e], ...]. */
  function primes(n) {
    var f = [], p = 2, e;
    while (p * p <= n) { if (n % p === 0) { e = 0; while (n % p === 0) { n /= p; e++; } f.push([p, e]); } p += p === 2 ? 1 : 2; }
    if (n > 1) f.push([n, 1]);
    return f;
  }
  function divisors(f) {
    var d = [1], k, j, m, cur, len;
    for (k = 0; k < f.length; k++) { len = d.length; cur = 1; for (j = 1; j <= f[k][1]; j++) { cur *= f[k][0]; for (m = 0; m < len; m++) d.push(d[m] * cur); } }
    return d.sort(function (a, b) { return a - b; });
  }
  function pairsOf(d, n) { var out = [], i; for (i = 0; i < d.length && d[i] * d[i] <= n; i++) out.push([d[i], n / d[i]]); return out; }
  function fmtP(f) { return f.length ? f.map(function (x) { return x[0] + (x[1] > 1 ? '^' + x[1] : ''); }).join(' \u00d7 ') : '1'; }

  function solve(opts) {
    opts = opts || {};
    var nums;
    if (opts.nums) nums = opts.nums.map(function (v) { return BigInt(v); });
    else { var p = parseList(opts.text); if (!p.ok) return p; nums = p.nums; }
    var n = nums.length, A = nums.map(abs), entered = nums.map(String), anyNeg = nums.some(function (v) { return v < 0n; }), zeros = A.filter(function (v) { return v === 0n; }).length;
    var warnings = [], notes = [], steps = [], i, k;
    if (zeros === n) return { ok: true, status: 'undefined', count: n, entered: entered, gcf: null, valueText: 'GCF = undefined', sentence: 'Common factors of ' + entered.join(', ') + ': undefined',
      numbers: [], common: null, verify: [['Every integer divides 0, so there is no largest common factor', true]], verifyOk: true, steps: ['Every integer divides 0, so the common factors of 0, 0, ... are all integers and there is no greatest one.', 'The GCF is undefined; enter at least one non-zero number.'],
      warnings: ['Common factors of all zeros are undefined.'], notes: [], rows: [['Numbers entered', entered.join(', '), n + ' numbers'], ['GCF', 'undefined', 'every integer divides 0']], summary: 'Common factors of ' + entered.join(', ') + ': undefined' };
    var g = 0n; A.forEach(function (v) { g = gcd(g, v); });
    var canList = g <= LIST_LIMIT, gf = null, cf = null, tau = null;
    if (canList) { gf = primes(Number(g)); cf = divisors(gf); tau = gf.reduce(function (t, x) { return t * (x[1] + 1); }, 1); }
    var numbers = A.map(function (v, idx) {
      if (v === 0n) return { value: '0', zero: true, listed: false };
      if (v > LIST_LIMIT) return { value: String(v), zero: false, listed: false };
      var f = primes(Number(v)), d = divisors(f);
      return { value: String(v), zero: false, listed: true, primes: f, factors: d, count: d.length, pairs: pairsOf(d, Number(v)) };
    });
    var cset = cf ? {} : null; if (cf) cf.forEach(function (d) { cset[d] = true; });
    if (anyNeg) notes.push('Signs are ignored: if d is a common factor, so is \u2212d. Only positive factors are listed.');
    if (zeros) notes.push('Every integer divides 0, so a 0 does not limit the common factors.');
    if (!canList) notes.push('The GCF is larger than 10^12, so the common factors are not written out. The GCF itself is exact.');
    else if (numbers.some(function (x) { return !x.zero && !x.listed; })) notes.push('A number above 10^12 is not listed in full; the common factors are still complete because they are the factors of the GCF.');

    /* working */
    steps.push('Step 1. List the positive factors of each number' + (zeros ? ' (a 0 is divisible by every integer, so it is skipped)' : '') + '.');
    numbers.forEach(function (x) { if (x.listed) steps.push(x.value + ' has ' + x.count + ' factors: ' + (x.count > 40 ? x.factors.slice(0, 40).join(', ') + ', \u2026' : x.factors.join(', ')) + '.'); });
    if (canList) {
      steps.push('Step 2. Keep the factors that appear in every list: ' + (cf.length > 60 ? cf.slice(0, 60).join(', ') + ', \u2026' : cf.join(', ')) + ' (' + cf.length + ' common factors).');
      steps.push('Step 3. The largest common factor is the GCF = ' + g + (gf.length ? ' = ' + fmtP(gf) : '') + '.');
      steps.push('Shortcut: the common factors are exactly the factors of the GCF, so you can factor only ' + g + ' (' + tau + ' factors) instead of intersecting long lists.');
    } else steps.push('Step 2. Find the GCF with the Euclidean algorithm: ' + cut(g) + '. Its factors are not listed because it is above 10^12.');

    /* checks */
    var verify = [], ok1 = true;
    if (canList) {
      cf.forEach(function (d) { var D = BigInt(d); A.forEach(function (v) { if (v % D !== 0n) ok1 = false; }); });
      verify.push(['Every listed common factor divides every number entered', ok1]);
      verify.push(['The largest common factor ' + g + ' equals the GCF found by the Euclidean algorithm', BigInt(cf[cf.length - 1]) === g]);
      verify.push(['The list has ' + tau + ' entries, as the prime powers of the GCF predict, in increasing order with no repeats', cf.length === tau && cf.every(function (d, j) { return j === 0 || d > cf[j - 1]; })]);
      var all = numbers.filter(function (x) { return !x.zero; }).every(function (x) { return x.listed; });
      if (all) {
        var inter = numbers.filter(function (x) { return !x.zero; }).map(function (x) { return x.factors; }).reduce(function (a, b) { var s = {}; b.forEach(function (d) { s[d] = 1; }); return a.filter(function (d) { return s[d]; }); });
        verify.push(['Intersecting the full factor lists of the numbers gives the same common factors', inter.length === cf.length && inter.every(function (d, j) { return d === cf[j]; })]);
      }
      var qg = 0n; A.forEach(function (v) { qg = gcd(qg, v / g); });
      verify.push(['The numbers divided by the GCF share no factor above 1, so no larger common factor exists', qg === 1n]);
    } else {
      verify.push(['The GCF divides every number entered', A.every(function (v) { return v % g === 0n; })]);
      var q2 = 0n; A.forEach(function (v) { q2 = gcd(q2, v / g); }); verify.push(['The numbers divided by the GCF share no factor above 1', q2 === 1n]);
    }
    var verifyOk = verify.every(function (v) { return v[1] === true; });

    var rows = [['Numbers entered', entered.map(cut).join(', '), n + ' numbers'], ['GCF (largest common factor)', String(g), g === 1n ? 'the numbers are relatively prime' : 'the greatest of the common factors']];
    if (canList) {
      rows.push(['Number of common factors', String(cf.length), 'equals the number of factors of the GCF']);
      rows.push(['Common factors', cf.length > 40 ? cf.slice(0, 40).join(', ') + ', \u2026' : cf.join(', '), 'positive factors that divide every number']);
      rows.push(['GCF as prime powers', fmtP(gf), 'prime factorisation of the GCF']);
    }
    if (g === 1n) warnings.push('The only common factor is 1, so these numbers are relatively prime (coprime).');
    var sentence = 'Common factors of ' + entered.map(cut).join(', ') + ': ' + (canList ? (cf.length > 30 ? cf.slice(0, 30).join(', ') + ', \u2026' : cf.join(', ')) : 'not listed (GCF = ' + cut(g) + ')');
    return { ok: true, status: g === 1n ? 'coprime' : 'ok', count: n, entered: entered, gcf: String(g), valueText: 'GCF = ' + g, sentence: sentence, listed: canList,
      numbers: numbers.map(function (x) { return x.listed ? { value: x.value, zero: false, listed: true, count: x.count, factors: x.factors, primes: x.primes, pairs: x.pairs } : { value: x.value, zero: x.zero, listed: false }; }),
      common: canList ? { factors: cf, count: cf.length, primes: gf, pairs: pairsOf(cf, Number(g)) } : null, abs: A.map(String), coprime: g === 1n,
      verify: verify, verifyOk: verifyOk, steps: steps, warnings: warnings, notes: notes, rows: rows,
      summary: sentence + '\nGCF = ' + g + (canList ? '\nNumber of common factors: ' + cf.length : '') };
  }
  var api = { solve: solve, parseList: parseList, tokens: tokens, primes: primes, divisors: divisors, MAX_TERMS: MAX_TERMS, MAX_DIGITS: MAX_DIGITS, LIST_LIMIT: LIST_LIMIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CFF = api;
})(typeof self !== 'undefined' ? self : this);
