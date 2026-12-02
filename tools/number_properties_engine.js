/* Elecmetric Factor Calculator: exact engine for Mode 04 (Number Properties), tools/number_properties_engine.js.
   Classifies one nonzero integer: prime / composite / neither, perfect / abundant / deficient, perfect square, perfect cube, even / odd, square-free, with the factor count tau(n),
   the sum of all factors sigma(n), the sum of proper factors s(n) = sigma(n) - n and the abundance s(n) - n. Numbers are BigInt, so there is no floating-point loss.
   Conventions (CEO note, "Factor Calculator: CEO Product Decision"):
   - Prime, composite, perfect, abundant and deficient are defined for positive integers, so for a negative input they describe the absolute value and the result says so.
     Even / odd, perfect square and perfect cube describe the input itself: -27 = (-3)^3 is a perfect cube, no negative number is a perfect square.
   - Prime: exactly two positive factors. Composite: more than two. 1 has one factor and is neither.
   - Perfect: s(n) = n. Abundant: s(n) > n. Deficient: s(n) < n (so 1 and every prime are deficient).
   - Zero is explained, not classified: it is even, 0 = 0^2 = 0^3, and it is neither prime nor composite, but it has no finite factor list, so no factor sums and no
     perfect / abundant / deficient class.
   - Method: prime factorisation (tools/prime_factor_engine.js); tau = (e1+1)(e2+1)...; sigma = product of (p^(e+1) - 1)/(p - 1); exact integer square and cube roots.
   - Checks: sigma by formula = sum of the enumerated factors; tau = number of enumerated factors; s(n) = sigma - n; exactly one of perfect / abundant / deficient;
     prime exactly when tau = 2; square exactly when every exponent is even; cube exactly when every exponent is a multiple of 3; up to 10^12 an independent trial division
     to sqrt(n) finds the same tau and sigma.
   Limit: |n| up to 10^18 (19 digits).
   API: NP.solve(text) -> {ok, n, a, neg, g, tau, sigma, proper, diff, cls ('prime'|'composite'|'neither'), aliquot ('perfect'|'abundant'|'deficient'), square, cube, even, squarefree,
        omega (distinct primes), bigOmega (primes with repeats), props [{id, yes, scope}], factors (ascending BigInt list), checks, allOk} | {ok:false, error} | {ok:true, zero:true, even:true, square:true, cube:true};
        NP.toText(r), NP.toCsv(r).
   Works in Node (module.exports, requires ./prime_factor_engine.js) and in the browser (global NP, after global PF). */
(function (root) {
  'use strict';
  var P = (typeof require === 'function' && typeof module !== 'undefined' && module.exports) ? require('./prime_factor_engine.js') : root.PF;
  var BRUTE = 1000000000000n;
  function abs(x) { return x < 0n ? -x : x; }
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  function isqrt(n) { if (n < 2n) return n; var x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; }
  function icbrt(n) { if (n < 2n) return n; var x = BigInt(Math.floor(Math.cbrt(Number(n)))); while (x * x * x > n) x--; while ((x + 1n) * (x + 1n) * (x + 1n) <= n) x++; return x; }
  function divisors(g) {
    var d = [1n];
    g.forEach(function (x) { var p = x[0], e = x[1], cur = d.length, m = 1n, out = d.slice();
      for (var k = 1; k <= e; k++) { m *= p; for (var i = 0; i < cur; i++) out.push(d[i] * m); }
      d = out; });
    return d.sort(cmp);
  }
  function tauOf(g) { var t = 1; g.forEach(function (x) { t *= x[1] + 1; }); return t; }
  function sigmaOf(g) { var s = 1n; g.forEach(function (x) { var p = x[0], pe = 1n, sum = 1n; for (var i = 0; i < x[1]; i++) { pe *= p; sum += pe; } s *= sum; }); return s; }
  function brute(a) { var t = 0, s = 0n, r = isqrt(a), i; for (i = 1n; i <= r; i++) if (a % i === 0n) { var j = a / i; t += (i === j ? 1 : 2); s += (i === j ? i : i + j); } return { tau: t, sigma: s }; }

  function solve(text) {
    var p = P.parse(text); if (!p.ok) return p;
    var n = p.n, a = abs(n);
    if (n === 0n) return { ok: true, n: n, zero: true, even: true, square: true, cube: true };
    var list = P.primeList(a), g = P.pe(list), tau = tauOf(g), sigma = sigmaOf(g), proper = sigma - a, diff = proper - a;
    var cls = a === 1n ? 'neither' : tau === 2 ? 'prime' : 'composite';
    var aliquot = proper === a ? 'perfect' : proper > a ? 'abundant' : 'deficient';
    var neg = n < 0n, r = isqrt(a), c = icbrt(a);
    var square = !neg && r * r === a, cube = c * c * c === a;
    var even = a % 2n === 0n, squarefree = g.every(function (x) { return x[1] === 1; });
    var props = [
      { id: 'prime', yes: cls === 'prime', scope: 'abs' }, { id: 'composite', yes: cls === 'composite', scope: 'abs' },
      { id: 'perfect', yes: aliquot === 'perfect', scope: 'abs' }, { id: 'abundant', yes: aliquot === 'abundant', scope: 'abs' }, { id: 'deficient', yes: aliquot === 'deficient', scope: 'abs' },
      { id: 'square', yes: square, scope: 'n' }, { id: 'cube', yes: cube, scope: 'n' }, { id: 'even', yes: even, scope: 'n' }, { id: 'odd', yes: !even, scope: 'n' },
      { id: 'squarefree', yes: squarefree, scope: 'abs' }
    ];
    var fac = divisors(g), sum = 0n; fac.forEach(function (x) { sum += x; });
    var checks = [];
    checks.push({ t: '\u03c3 by the formula equals the sum of the ' + tau + ' factors listed (' + P.group(String(sum)) + ')', ok: sum === sigma && fac.length === tau });
    checks.push({ t: 's(n) = \u03c3(n) \u2212 n = ' + P.group(String(sigma)) + ' \u2212 ' + P.group(String(a)) + ' = ' + P.group(String(proper)) + ', which is the sum of the factors below n', ok: proper === sum - a });
    checks.push({ t: 'Exactly one of perfect, abundant and deficient holds', ok: props.filter(function (q) { return q.id === 'perfect' || q.id === 'abundant' || q.id === 'deficient'; }).filter(function (q) { return q.yes; }).length === 1 });
    checks.push({ t: 'Prime exactly when there are two factors (\u03c4 = ' + tau + ')', ok: (cls === 'prime') === (tau === 2) });
    checks.push({ t: 'Perfect square exactly when every prime exponent is even; perfect cube exactly when every exponent is a multiple of 3', ok: (r * r === a) === g.every(function (x) { return x[1] % 2 === 0; }) && cube === g.every(function (x) { return x[1] % 3 === 0; }) });
    if (a <= BRUTE) { var b = brute(a); checks.push({ t: 'Independent trial division up to \u221an finds the same \u03c4 and \u03c3', ok: b.tau === tau && b.sigma === sigma }); }
    else checks.push({ t: 'Independent trial division skipped above 10^12 (the other checks still run)', ok: true, skip: true });
    var big = 0; g.forEach(function (x) { big += x[1]; });
    return { ok: true, n: n, a: a, neg: neg, g: g, tau: tau, sigma: sigma, proper: proper, diff: diff, cls: cls, aliquot: aliquot, square: square, cube: cube, even: even,
      squarefree: squarefree, omega: g.length, bigOmega: big, props: props, factors: fac, checks: checks, allOk: checks.every(function (c) { return c.ok; }) };
  }
  var NAME = { prime: 'Prime', composite: 'Composite', perfect: 'Perfect number', abundant: 'Abundant number', deficient: 'Deficient number', square: 'Perfect square', cube: 'Perfect cube', even: 'Even', odd: 'Odd', squarefree: 'Square-free' };
  function toText(r) {
    if (r.zero) return 'Number properties of 0: even; 0 = 0^2 = 0^3; neither prime nor composite. Factor count, factor sums and the perfect / abundant / deficient class are undefined (every nonzero integer divides 0).';
    var L = ['Number properties of ' + String(r.n)];
    if (r.neg) L.push('(prime, composite, perfect, abundant, deficient and factor sums describe ' + String(r.a) + ')');
    r.props.forEach(function (q) { L.push(NAME[q.id] + ': ' + (q.yes ? 'yes' : 'no')); });
    L.push('Number of factors: ' + r.tau, 'Sum of all factors: ' + String(r.sigma), 'Sum of proper factors: ' + String(r.proper), 'Proper-factor sum minus the number: ' + String(r.diff),
      'Prime factorisation: ' + String(r.a === 1n ? '1' : P.plain(r.g)).replace(/\u00d7/g, 'x'));
    return L.join('\n');
  }
  function toCsv(r) {
    if (r.zero) return 'number,property,value\n0,even,yes\n0,square,yes\n0,cube,yes\n0,prime,no\n0,composite,no\n';
    var L = ['number,property,value'];
    r.props.forEach(function (q) { L.push([r.n, q.id, q.yes ? 'yes' : 'no'].join(',')); });
    [['factor_count', r.tau], ['factor_sum', r.sigma], ['proper_factor_sum', r.proper], ['proper_minus_number', r.diff], ['distinct_primes', r.omega], ['prime_factors_with_repeats', r.bigOmega]].forEach(function (x) { L.push([r.n, x[0], String(x[1])].join(',')); });
    return L.join('\n') + '\n';
  }
  var api = { solve: solve, toText: toText, toCsv: toCsv, names: NAME };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NP = api;
})(typeof self !== 'undefined' ? self : this);
