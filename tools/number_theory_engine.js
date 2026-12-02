/* Elecmetric Factor Calculator: exact engine for Mode 05 (Advanced Number Theory), tools/number_theory_engine.js.
   For 1 to 12 integers (each |n| up to 10^18): the prime factorisation of each, the divisor count tau(n), the divisor sum sigma(n), Euler's totient phi(n), and across the list the
   GCF and LCM worked from the prime factorisations (lowest and highest power of each prime), the common factors, the extended Euclidean algorithm and modular inverses for a pair,
   and the reduced fraction and ratio of a pair. Numbers are BigInt, so there is no floating-point loss; the LCM is exact however many digits it has.
   Conventions (same as tools/gcf_engine.js and tools/lcm_engine.js, CEO note "Factor Calculator: CEO Product Decision"):
   - Numbers are separated by commas, semicolons, spaces or line breaks. Signs are ignored for factors, GCF and LCM (GCF(-24, 36) = 12). 12.0 is read as 12.
   - Zeros are allowed: GCF(0, n) = |n| and the LCM of a list containing 0 is 0. GCF(0, 0, ...) is undefined. Zero has no factorisation, tau, sigma or phi.
   - tau = (e1+1)(e2+1)...; sigma = product of (p^(e+1) - 1)/(p - 1); phi = product of p^(e-1)(p - 1); phi(1) = 1.
   - GCF = product of p^(lowest exponent among all the numbers) over primes common to all; LCM = product of p^(highest exponent). For two numbers GCF x LCM = |a x b|.
   - Extended Euclid on |a|, |b| gives x, y with |a| x + |b| y = GCF; for signed inputs the result is re-signed so that a x + b y = GCF. If GCF = 1 and the other
     number is above 1, x mod |b| is the modular inverse of |a| modulo |b|.
   - Checks: each prime list multiplies back; sigma by formula = sum of the listed factors; the sum of phi(d) over the factors d of n equals n (an independent identity for phi);
     the GCF divides every number and equals the Euclidean GCF; the LCM is a multiple of every number and equals the Euclidean LCM; GCF x LCM = |a x b|; the Bezout identity holds;
     up to 10^12 an independent trial division finds the same tau and sigma.
   API: NT.solve(text) -> {ok, nums, rows:[{n, a, zero, g, fz, tau, sigma, proper, phi, omega}], count, gcf (BigInt|null = undefined), lcm, gcfG, lcmG, table (primes x numbers),
        coprime, pairwise, tauGcf, common (ascending BigInt list or null above 500), ext, frac, ratio, checks, allOk} | {ok:false, error, index} ; NT.toText(r), NT.toCsv(r).
   Works in Node (module.exports, requires ./prime_factor_engine.js) and in the browser (global NT, after global PF). */
(function (root) {
  'use strict';
  var P = (typeof require === 'function' && typeof module !== 'undefined' && module.exports) ? require('./prime_factor_engine.js') : root.PF;
  var MAXN = 12, LIMIT = 1000000000000000000n, BRUTE = 1000000000000n, TH = ['\u2212', '\u2013', '\u2014', '\u2012'];
  function abs(x) { return x < 0n ? -x : x; }
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  function gcd(a, b) { a = abs(a); b = abs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function isqrt(n) { if (n < 2n) return n; var x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; }
  function mod(a, m) { var r = a % m; return r < 0n ? r + m : r; }
  function fail(msg, i) { return { ok: false, error: msg, index: i === undefined ? -1 : i }; }
  function G(x) { return P.group(String(x)); }
  function cut(s) { s = String(s); return s.length > 40 ? s.slice(0, 18) + '\u2026' + s.slice(-18) + ' (' + s.length + ' digits)' : s; }

  function parseList(text) {
    var s = String(text === undefined || text === null ? '' : text);
    TH.forEach(function (c) { s = s.split(c).join('-'); });
    var tk = s.replace(/\u00a0/g, ' ').replace(/\band\b/gi, ' ').split(/[\s,;]+/).filter(function (t) { return t !== ''; });
    if (!tk.length) return { ok: false, empty: true, error: 'Type one or more whole numbers, separated by spaces or commas, for example 360, 84.', index: -1 };
    if (tk.length > MAXN) return fail('This calculator takes up to ' + MAXN + ' numbers. You entered ' + tk.length + '.');
    var out = [];
    for (var i = 0; i < tk.length; i++) {
      var t = tk[i];
      if (/^[+-]?\d+(_\d+)+$/.test(t)) t = t.replace(/_/g, '');
      if (/^[+-]?\d+\.0*$/.test(t)) t = t.replace(/\.0*$/, '');
      if (!/^[+-]?\d+$/.test(t)) {
        if (/^[+-]?(\d+\.\d*|\.\d+)$/.test(t)) return fail('\u201c' + cut(tk[i]) + '\u201d is not a whole number. GCF, LCM and divisors are defined for integers.', i);
        if (/^[+-]?\d+\/\d+$/.test(t)) return fail('\u201c' + cut(tk[i]) + '\u201d is a fraction. Enter whole numbers, or use the Fraction Simplifier.', i);
        if (/e/i.test(t) && /\d/.test(t)) return fail('Scientific notation is not read here. Type all the digits of \u201c' + cut(tk[i]) + '\u201d.', i);
        return fail('\u201c' + cut(tk[i]) + '\u201d is not a whole number. Use digits only, with an optional + or \u2212 sign. Commas separate numbers.', i);
      }
      var dg = t.replace(/^[+-]/, '').replace(/^0+(?=\d)/, '');
      if (dg.length > 19) return fail('Each number can be up to 10^18 (19 digits). \u201c' + cut(tk[i]) + '\u201d has ' + dg.length + ' digits.', i);
      var v = BigInt(t); if (abs(v) > LIMIT) return fail('Each number can be up to 10^18 in size. ' + G(abs(v)) + ' is larger.', i);
      out.push(v);
    }
    return { ok: true, nums: out };
  }

  /* All divisors of a number with phi(d), from [[p,e],...]. */
  function divPhi(g) {
    var d = [[1n, 1n]];
    g.forEach(function (x) { var p = x[0], cur = d.length, m = 1n, ph = 1n, out = d.slice();
      for (var k = 1; k <= x[1]; k++) { ph = (k === 1) ? p - 1n : ph * p; m *= p; for (var i = 0; i < cur; i++) out.push([d[i][0] * m, d[i][1] * ph]); }
      d = out; });
    return d;
  }
  function sigmaOf(g) { var s = 1n; g.forEach(function (x) { var pe = 1n, sm = 1n; for (var i = 0; i < x[1]; i++) { pe *= x[0]; sm += pe; } s *= sm; }); return s; }
  function brute(a) { var t = 0, s = 0n, r = isqrt(a), i; for (i = 1n; i <= r; i++) if (a % i === 0n) { var j = a / i; t += (i === j ? 1 : 2); s += (i === j ? i : i + j); } return { tau: t, sigma: s }; }
  function prod(g) { var v = 1n; g.forEach(function (x) { for (var i = 0; i < x[1]; i++) v *= x[0]; }); return v; }
  function sameG(a, b) { return JSON.stringify(a.map(function (x) { return [String(x[0]), x[1]]; })) === JSON.stringify(b.map(function (x) { return [String(x[0]), x[1]]; })); }

  function extEuclid(A, B) { /* A, B >= 0, not both 0 */
    var r0 = A, r1 = B, s0 = 1n, s1 = 0n, t0 = 0n, t1 = 1n, steps = [{ q: null, r: r0, s: s0, t: t0 }, { q: null, r: r1, s: s1, t: t1 }];
    while (r1 !== 0n) { var q = r0 / r1, r2 = r0 - q * r1, s2 = s0 - q * s1, t2 = t0 - q * t1;
      steps.push({ q: q, r: r2, s: s2, t: t2 }); r0 = r1; r1 = r2; s0 = s1; s1 = s2; t0 = t1; t1 = t2; }
    return { g: r0, x: s0, y: t0, steps: steps };
  }

  function solve(text) {
    var pl = parseList(text); if (!pl.ok) return pl;
    var nums = pl.nums, rows = [], checks = [], i, j;
    nums.forEach(function (n) {
      var a = abs(n);
      if (a === 0n) { rows.push({ n: n, a: a, zero: true }); return; }
      var list = P.primeList(a), g = P.pe(list), tau = 1, om = g.length;
      g.forEach(function (x) { tau *= x[1] + 1; });
      var sigma = sigmaOf(g), phi = 1n; g.forEach(function (x) { phi *= (x[0] - 1n); for (var k = 1; k < x[1]; k++) phi *= x[0]; });
      rows.push({ n: n, a: a, zero: false, g: g, fz: a === 1n ? '1' : P.nice(g), tau: tau, sigma: sigma, proper: sigma - a, phi: phi, omega: om });
    });
    var nz = rows.filter(function (r) { return !r.zero; });
    /* per-number checks */
    nz.forEach(function (r) {
      var dp = divPhi(r.g), sd = 0n, sp = 0n; dp.forEach(function (q) { sd += q[0]; sp += q[1]; });
      var ok = prod(r.g) === r.a && sd === r.sigma && dp.length === r.tau && sp === r.a;
      r.ok = ok; r.factors = null;
    });
    if (nz.length) checks.push({ t: 'Each prime factorisation multiplies back to its number; \u03c3 by formula equals the sum of the listed factors; \u03c4 equals the number of factors; and \u03a3\u03c6(d) over the factors d of n equals n (an independent check on \u03c6)', ok: nz.every(function (r) { return r.ok; }) });
    var bn = nz.filter(function (r) { return r.a <= BRUTE; });
    if (bn.length) checks.push({ t: 'Independent trial division up to \u221an finds the same \u03c4 and \u03c3' + (bn.length < nz.length ? ' (numbers above 10^12 skipped)' : ''), ok: bn.every(function (r) { var b = brute(r.a); return b.tau === r.tau && b.sigma === r.sigma; }) });
    var res = { ok: true, nums: nums, rows: rows, count: nums.length };
    /* GCF and LCM */
    var gE = 0n; nums.forEach(function (n) { gE = gcd(gE, n); });
    var anyZero = rows.some(function (r) { return r.zero; });
    if (gE === 0n) { res.gcf = null; res.lcm = 0n; res.undef = true; res.gcfG = null; res.lcmG = null; }
    else {
      var primes = {}, order = [];
      nz.forEach(function (r) { r.g.forEach(function (x) { var k = String(x[0]); if (!primes[k]) { primes[k] = x[0]; order.push(x[0]); } }); });
      order.sort(cmp);
      var table = order.map(function (p) { return { p: p, e: nz.map(function (r) { var f = r.g.filter(function (x) { return x[0] === p; })[0]; return f ? f[1] : 0; }) }; });
      var gG = [], lG = [];
      table.forEach(function (t) { var mn = Math.min.apply(null, t.e), mx = Math.max.apply(null, t.e); t.min = mn; t.max = mx; if (mn > 0) gG.push([t.p, mn]); lG.push([t.p, mx]); });
      var gcf = prod(gG), lcm = anyZero ? 0n : prod(lG);
      var lE = 1n; nums.forEach(function (n) { var a = abs(n); lE = (a === 0n || lE === 0n) ? 0n : lE / gcd(lE, a) * a; });
      res.gcf = gcf; res.lcm = lcm; res.gcfG = gG; res.lcmG = anyZero ? null : lG; res.table = table; res.zeros = anyZero;
      res.coprime = gcf === 1n;
      var pw = true; for (i = 0; i < nums.length; i++) for (j = i + 1; j < nums.length; j++) if (gcd(nums[i], nums[j]) !== 1n) pw = false;
      res.pairwise = nums.length > 1 && pw;
      var tg = 1; gG.forEach(function (x) { tg *= x[1] + 1; }); res.tauGcf = tg;
      var cm = null; if (tg <= 500) { var dd = divPhi(gG).map(function (q) { return q[0]; }).sort(cmp); cm = dd; } res.common = cm;
      checks.push({ t: 'GCF from the prime factorisations (' + G(gcf) + ') equals the Euclidean GCF and divides every number', ok: gcf === gE && nums.every(function (n) { return n % gcf === 0n; }) });
      checks.push({ t: 'LCM from the prime factorisations (' + (lcm === 0n ? '0' : cut(G(lcm))) + ') equals the Euclidean LCM' + (anyZero ? ' (a zero in the list makes the LCM 0)' : ' and is a multiple of every number'), ok: lcm === lE && (anyZero || nums.every(function (n) { return lcm % abs(n) === 0n; })) });
      if (nums.length === 2 && !anyZero) checks.push({ t: 'GCF \u00d7 LCM = |a \u00d7 b| (' + cut(G(gcf * lcm)) + ')', ok: gcf * lcm === abs(nums[0] * nums[1]) });
    }
    /* pair outputs */
    if (nums.length === 2 && res.gcf !== null) {
      var a0 = nums[0], b0 = nums[1], A = abs(a0), B = abs(b0);
      if (A !== 0n && B !== 0n) {
        var e = extEuclid(A, B), x = a0 < 0n ? -e.x : e.x, y = b0 < 0n ? -e.y : e.y;
        var ext = { g: e.g, x: x, y: y, steps: e.steps, invA: null, invB: null };
        if (e.g === 1n) { if (B > 1n) ext.invA = mod(e.x, B); if (A > 1n) ext.invB = mod(e.y, A); }
        res.ext = ext;
        var ok = a0 * x + b0 * y === e.g;
        if (ext.invA !== null) ok = ok && (A * ext.invA) % B === 1n;
        if (ext.invB !== null) ok = ok && (B * ext.invB) % A === 1n;
        checks.push({ t: 'Extended Euclid: ' + G(a0) + ' \u00d7 (' + G(x) + ') + ' + G(b0) + ' \u00d7 (' + G(y) + ') = ' + G(e.g) + (e.g === 1n ? ', and each modular inverse multiplies to 1' : ''), ok: ok && e.g === res.gcf });
      }
      if (b0 !== 0n) { var g2 = res.gcf, sgn = b0 < 0n ? -1n : 1n; res.frac = { num: a0 * sgn / g2, den: abs(b0) / g2, g: g2 }; }
      if (A !== 0n || B !== 0n) res.ratio = { a: A / res.gcf, b: B / res.gcf };
    }
    res.checks = checks; res.allOk = checks.every(function (c) { return c.ok; });
    return res;
  }

  function toText(r) {
    var L = ['Advanced number theory: ' + r.nums.map(String).join(', ')];
    r.rows.forEach(function (w) { L.push(String(w.n) + ': ' + (w.zero ? 'no factorisation (zero)' : String(w.fz).replace(/\u00d7/g, 'x') + '; tau ' + w.tau + '; sigma ' + w.sigma + '; phi ' + w.phi)); });
    if (r.gcf === null) L.push('GCF: undefined (every integer divides 0)'); else L.push('GCF: ' + r.gcf);
    L.push('LCM: ' + (r.undef ? 'undefined' : r.lcm));
    if (r.gcf !== null) L.push('Number of common factors: ' + r.tauGcf);
    if (r.ext) L.push('Extended Euclid: ' + r.nums[0] + '*(' + r.ext.x + ') + ' + r.nums[1] + '*(' + r.ext.y + ') = ' + r.ext.g);
    if (r.frac) L.push('Reduced fraction: ' + r.frac.num + '/' + r.frac.den);
    if (r.ratio) L.push('Simplified ratio: ' + r.ratio.a + ':' + r.ratio.b);
    return L.join('\n');
  }
  function toCsv(r) {
    var L = ['number,prime_factorisation,factor_count,factor_sum,totient'];
    r.rows.forEach(function (w) { L.push(w.zero ? String(w.n) + ',,,,' : [w.n, String(w.fz).replace(/\u00d7/g, 'x').replace(/[\u00b2\u00b3\u2070-\u2079\u00b9]+/g, function (m) { return '^' + m.split('').map(function (c) { return '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'.indexOf(c); }).join(''); }), w.tau, w.sigma, w.phi].join(',')); });
    L.push('', 'result,value', 'gcf,' + (r.gcf === null ? 'undefined' : r.gcf), 'lcm,' + (r.undef ? 'undefined' : r.lcm));
    return L.join('\n') + '\n';
  }
  var api = { solve: solve, parseList: parseList, toText: toText, toCsv: toCsv, extEuclid: extEuclid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NT = api;
})(typeof self !== 'undefined' ? self : this);
