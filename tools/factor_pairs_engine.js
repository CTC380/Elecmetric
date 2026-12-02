/* Elecmetric Factor Calculator: exact engine for Mode 03 (Factor Pairs), tools/factor_pairs_engine.js.
   Lists every pair of positive integers (A, B) with A <= B and A x B = |n|, the number of such pairs, the equal pair of a perfect square, and the signed pairs
   whose product is n itself. Numbers are BigInt, so there is no floating-point loss.
   Conventions (CEO note, "Factor Calculator: CEO Product Decision"):
   - The input is one nonzero integer, |n| up to 10^18. Positive pairs are those of the absolute value. Signed pairs are a separate output:
     for n > 0 they are (-A, -B); for n < 0 they are (A, -B) and (-A, B). Pairs are unordered, so 6 x (-6) and (-6) x 6 count once.
   - Zero has no finite list of pairs: every nonzero integer divides 0. It is explained, not listed.
   - 1 has one pair, 1 x 1, which is an equal pair.
   - Method: prime factorisation (tools/prime_factor_engine.js) -> every combination of the prime powers is a divisor -> sort -> pair the k-th smallest with n / it.
   - Checks: every pair multiplies to |n|; A < B except the equal pair; the pair count equals ceil(tau/2) from the exponents; the pairs cover every divisor exactly once;
     an equal pair exists exactly when every exponent is even; signed pairs multiply to n; up to 10^12 an independent trial division to sqrt(n) finds the same pairs.
   API: FP.solve(text) -> {ok, n, a, neg, g, tau, pairs ([[A,B],...]), pairCount, equal (BigInt|null), square, signed ([[A,B],...]), signedKind, signedCount, checks, allOk}
        | {ok:false, error} | {ok:true, zero:true};  FP.toText(r), FP.toCsv(r).
   Works in Node (module.exports, requires ./prime_factor_engine.js) and in the browser (global FP, after global PF). */
(function (root) {
  'use strict';
  var P = (typeof require === 'function' && typeof module !== 'undefined' && module.exports) ? require('./prime_factor_engine.js') : root.PF;
  var BRUTE = 1000000000000n;
  function abs(x) { return x < 0n ? -x : x; }
  function isqrt(n) { if (n < 2n) return n; var x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; }
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }

  function divisors(g) {
    var d = [1n];
    g.forEach(function (x) { var p = x[0], e = x[1], cur = d.length, m = 1n, out = d.slice();
      for (var k = 1; k <= e; k++) { m *= p; for (var i = 0; i < cur; i++) out.push(d[i] * m); }
      d = out; });
    return d.sort(cmp);
  }
  function tauOf(g) { var t = 1; g.forEach(function (x) { t *= x[1] + 1; }); return t; }
  function brutePairs(a) { var out = [], r = isqrt(a), i; for (i = 1n; i <= r; i++) if (a % i === 0n) out.push([i, a / i]); return out; }
  function same(x, y) { if (x.length !== y.length) return false; for (var i = 0; i < x.length; i++) if (x[i][0] !== y[i][0] || x[i][1] !== y[i][1]) return false; return true; }

  function solve(text) {
    var p = P.parse(text); if (!p.ok) return p;
    var n = p.n, a = abs(n);
    if (n === 0n) return { ok: true, n: n, zero: true };
    var list = P.primeList(a), g = P.pe(list), tau = tauOf(g), d = divisors(g), pairs = [], i;
    for (i = 0; i < d.length && d[i] * d[i] <= a; i++) pairs.push([d[i], a / d[i]]);
    var r = isqrt(a), square = r * r === a, equal = square ? r : null;
    var neg = n < 0n, signed = [];
    pairs.forEach(function (q) {
      if (!neg) signed.push([-q[0], -q[1]]);
      else { signed.push([q[0], -q[1]]); if (q[0] !== q[1]) signed.push([-q[0], q[1]]); }
    });
    var checks = [];
    checks.push({ t: 'Every pair multiplies to ' + P.group(String(a)), ok: pairs.every(function (q) { return q[0] * q[1] === a; }) });
    checks.push({ t: 'A is smaller than B in every pair, except the equal pair of a perfect square', ok: pairs.every(function (q) { return q[0] < q[1] || (q[0] === q[1] && square); }) && pairs.every(function (q, k) { return k === 0 || pairs[k - 1][0] < q[0]; }) });
    checks.push({ t: 'Number of pairs = \u2308\u03c4/2\u2309 = \u2308' + tau + '/2\u2309 = ' + Math.ceil(tau / 2) + ' (\u03c4 = (e\u2081+1)(e\u2082+1)\u2026 from the prime exponents)', ok: pairs.length === Math.ceil(tau / 2) });
    checks.push({ t: 'The pairs contain every factor exactly once (' + tau + ' factors)', ok: 2 * pairs.length - (square ? 1 : 0) === tau && d.length === tau });
    checks.push({ t: 'An equal pair exists exactly when every prime exponent is even', ok: g.every(function (x) { return x[1] % 2 === 0; }) === square });
    checks.push({ t: 'Every signed pair multiplies to ' + P.group(String(n)), ok: signed.every(function (q) { return q[0] * q[1] === n; }) });
    if (a <= BRUTE) checks.push({ t: 'Independent trial division up to \u221an finds the same pairs', ok: same(brutePairs(a), pairs) });
    else checks.push({ t: 'Independent trial division skipped above 10^12 (the other checks still run)', ok: true, skip: true });
    return { ok: true, n: n, a: a, neg: neg, g: g, tau: tau, pairs: pairs, pairCount: pairs.length, equal: equal, square: square,
      signed: signed, signedKind: neg ? 'mixed' : 'both-negative', signedCount: signed.length, one: a === 1n, prime: tau === 2,
      checks: checks, allOk: checks.every(function (c) { return c.ok; }) };
  }

  function sg(x) { return x < 0n ? '\u2212' + String(-x) : String(x); }
  function toText(r) {
    if (r.zero) return 'Factor pairs of 0: undefined (every nonzero integer divides 0, so the list would never end).';
    var L = ['Factor pairs of ' + String(r.n) + ' (' + r.pairCount + ' positive pair' + (r.pairCount === 1 ? '' : 's') + ' of ' + String(r.a) + ')', 'A x B = ' + String(r.a)];
    r.pairs.forEach(function (q) { L.push(q[0] + ' x ' + q[1] + ' = ' + r.a); });
    if (r.equal !== null) L.push('Equal pair: ' + r.equal + ' x ' + r.equal);
    L.push('', 'Signed pairs with product ' + String(r.n) + ' (' + r.signedCount + ')');
    r.signed.forEach(function (q) { L.push('(' + String(q[0]) + ') x (' + String(q[1]) + ') = ' + String(r.n)); });
    return L.join('\n');
  }
  function toCsv(r) {
    if (r.zero) return 'number,factor_a,factor_b,product,kind\n';
    var L = ['number,factor_a,factor_b,product,kind'];
    r.pairs.forEach(function (q) { L.push([r.a, q[0], q[1], r.a, q[0] === q[1] ? 'positive-equal' : 'positive'].join(',')); });
    r.signed.forEach(function (q) { L.push([r.n, q[0], q[1], r.n, 'signed'].join(',')); });
    return L.join('\n') + '\n';
  }
  var api = { solve: solve, toText: toText, toCsv: toCsv, divisors: divisors, sg: sg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FP = api;
})(typeof self !== 'undefined' ? self : this);
