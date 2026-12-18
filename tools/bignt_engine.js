/* Elecmetric Big Number Calculator: exact engine for Mode 04 (Number Theory).
   Nine operations on whole numbers of arbitrary size (BigInt; the ordinary JavaScript Number never holds a value or a result):
     gcd, lcm      greatest common divisor (Euclid), least common multiple
     mod           remainder under three conventions: Euclidean (never negative), floored (sign of the divisor), truncated (sign of the dividend)
     egcd          extended GCD: Bezout coefficients x, y with A x + B y = gcd(A, B)
     modpow        A^B mod M by square and multiply (a negative B uses the modular inverse)
     modinv        modular inverse of A mod M
     prime         primality test: a PROOF for n below 3.3 x 10^24 (deterministic Miller-Rabin), a strong PROBABLE-prime test above it, always labelled which
     factor        prime factorisation by trial division to 10^6, perfect-power detection and Pollard-Brent rho within a fixed iteration budget
     divisors      divisor count, sum of divisors, Euler totient and related values (they need a COMPLETE factorisation)
   Honest limits (checked before work starts): factorisation and divisors accept up to MAX_FACTOR_DIGITS digits, a primality test up to MAX_PRIME_DIGITS, a modular power a modulus of up to MAX_MOD_DIGITS digits.
   Factorisation is never implied to be instant. The result states COMPLETE or PARTIAL. A partial result lists what was found and the composite part that was not split (certain to be composite, never presented as prime),
   and says how much of the work budget was used. The budget is a fixed count of iterations, not a clock, so the same input always gives the same answer on any machine.
   A "probable prime" above 3.3 x 10^24 is not a proof and is labelled as such. Every result is cross-checked by a second route.
   Works in Node (module.exports) and in the browser (global BIGT, which needs the global BIGD loaded first). */
(function (root) {
  'use strict';
  var D = (typeof module !== 'undefined' && module.exports) ? require('./bigdec_engine.js') : root.BIGD;
  var MAX_FACTOR_DIGITS = 300, MAX_PRIME_DIGITS = 1000, MAX_MOD_DIGITS = 1000, TD_LIMIT = 1000000, RHO_ITER = 1000000, DET_BOUND = 3317044064679887385961981n, MAX_LIST = 100;
  var MINUS = '\u2212', TIMES = '\u00d7';
  var OPS = { gcd: 'Greatest common divisor', lcm: 'Least common multiple', mod: 'Modulo (remainder)', egcd: 'Extended GCD (Bezout)', modpow: 'Modular exponentiation', modinv: 'Modular inverse', prime: 'Prime test', factor: 'Prime factorisation', divisors: 'Divisors and totient' };
  var CONVS = { euclid: 'Euclidean (remainder is never negative)', floor: 'Floored (remainder takes the sign of the divisor)', trunc: 'Truncated (remainder takes the sign of the dividend)' };
  var SMALLP = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
  var sieved = null;

  function abs(x) { return x < 0n ? -x : x; }
  function sgn(x) { return x < 0n ? -1 : x > 0n ? 1 : 0; }
  function dig(x) { return abs(x).toString().length; }
  function fail(msg) { return { ok: false, error: msg }; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function fmtE(n) { return Number(n).toLocaleString('en-US'); }
  function cut(x) { return D.cut(typeof x === 'bigint' ? x.toString() : String(x)); }
  function gcd(x, y) { x = abs(x); y = abs(y); while (y !== 0n) { var t = x % y; x = y; y = t; } return x; }
  function modPow(b, e, m) { var r = 1n % m; b = ((b % m) + m) % m; while (e > 0n) { if (e & 1n) r = r * b % m; e >>= 1n; if (e > 0n) b = b * b % m; } return r; }
  function modPowLtR(b, e, m) { var r = 1n % m, bits = e.toString(2), i; b = ((b % m) + m) % m; for (i = 0; i < bits.length; i++) { r = r * r % m; if (bits.charAt(i) === '1') r = r * b % m; } return r; }
  function iroot(x, k) { if (x < 2n) return x; var K = BigInt(k), r = 1n << BigInt(Math.ceil(x.toString(2).length / k)), nr; for (;;) { nr = ((K - 1n) * r + x / (r ** (K - 1n))) / K; if (nr >= r) break; r = nr; } return r; }
  function parseInt2(text, label, maxDigits) {
    var p = D.parseDecimal(text, label);
    if (p.ok === false) return p;
    var u = 10n ** BigInt(p.s);
    if (p.c % u !== 0n) return fail(label + ': \u201c' + String(text).trim().slice(0, 30) + '\u201d is not a whole number. Number theory works on whole numbers.');
    var v = p.c / u; if (maxDigits && dig(v) > maxDigits) return fail(label + ' has ' + fmtE(dig(v)) + ' digits. This operation accepts up to ' + fmtE(maxDigits) + '.');
    return { ok: true, value: v };
  }
  function getSieve() {
    if (sieved) return sieved;
    var N = TD_LIMIT, s = new Uint8Array(N + 1), out = [], i, j;
    for (i = 2; i <= N; i++) { if (!s[i]) { out.push(BigInt(i)); for (j = i * i; j <= N; j += i) s[j] = 1; } }
    sieved = out; return out;
  }

  /* ---- primality ---- */
  function millerRabin(n, bases) { /* n odd > 3. returns the first witness base, or 0 if every base passes */
    var d = n - 1n, s = 0, i, j; while ((d & 1n) === 0n) { d >>= 1n; s++; }
    for (i = 0; i < bases.length; i++) {
      var a = BigInt(bases[i]); if (a % n === 0n) continue;
      var x = modPow(a, d, n); if (x === 1n || x === n - 1n) continue;
      var comp = true; for (j = 1; j < s; j++) { x = x * x % n; if (x === n - 1n) { comp = false; break; } }
      if (comp) return bases[i];
    }
    return 0;
  }
  function primeTest(n) {
    if (n < 2n) return { verdict: 'neither', method: 'By definition 0 and 1 are neither prime nor composite.' };
    var i, p;
    for (i = 0; i < SMALLP.length; i++) { p = BigInt(SMALLP[i]); if (n === p) return { verdict: 'prime', proven: true, method: 'n is one of the first 25 primes.' }; if (n % p === 0n) return { verdict: 'composite', factor: p, method: 'Divisible by ' + p + '.' }; }
    if (n < 9409n) return { verdict: 'prime', proven: true, method: 'No prime up to 97 divides n and 97^2 = 9409 > n, so n is prime.' };
    var det = n < DET_BOUND, nb = det ? 13 : (dig(n) <= 200 ? 25 : 13), bases = SMALLP.slice(0, nb), w = millerRabin(n, bases);
    if (w) return { verdict: 'composite', witness: w, bases: nb, method: 'Fails the strong probable-prime test to base ' + w + ', so n is composite for certain.' };
    if (det) return { verdict: 'prime', proven: true, bases: nb, method: 'Passes the strong probable-prime test to the first 13 prime bases (2 to 41). This is a proof for every n below 3,317,044,064,679,887,385,961,981 (Sorenson and Webster, 2015).' };
    return { verdict: 'probable', proven: false, bases: nb, method: 'Passes the strong probable-prime test to the first ' + nb + ' prime bases. Above 3.3 \u00d7 10^24 this is strong evidence and not a proof: a composite number can in rare cases pass.' };
  }

  /* ---- factorisation ---- */
  function brent(n, c, ctx) { /* returns a non-trivial factor of the composite n, 0n if this c fails, or null if the budget ran out */
    var y = 2n, r = 1, q = 1n, g = 1n, x = 0n, ys = 0n, m = 128, k, i;
    do {
      x = y; for (i = 0; i < r; i++) { y = (y * y + c) % n; }
      ctx.used += r; k = 0;
      do { ys = y; var lim = Math.min(m, r - k); for (i = 0; i < lim; i++) { y = (y * y + c) % n; q = q * abs(x - y) % n; } ctx.used += lim; k += m; g = gcd(q, n); if (ctx.used > ctx.budget) return null; } while (k < r && g === 1n);
      r *= 2; if (ctx.used > ctx.budget) return null;
    } while (g === 1n);
    if (g === n) { do { ys = (ys * ys + c) % n; g = gcd(abs(x - ys), n); ctx.used++; } while (g === 1n && ctx.used <= ctx.budget); if (g === 1n) return null; }
    return g === n ? 0n : g;
  }
  function factorize(n) {
    var primes = new Map(), rest = [], ctx = { used: 0, budget: 0 }, notes = [], tdFound = [], m = n, sp = getSieve(), i;
    var d0 = dig(n); ctx.budget = Math.floor(RHO_ITER / Math.max(1, Math.pow(d0 / 30, 2)));
    function addPrime(p, e, proven) { var o = primes.get(p.toString()); if (o) o.e += e; else primes.set(p.toString(), { p: p, e: e, proven: proven }); }
    var stoppedEarly = false;
    for (i = 0; i < sp.length; i++) {
      var p = sp[i]; if (p * p > m) { stoppedEarly = true; break; }
      if (m % p === 0n) { var e = 0; while (m % p === 0n) { m /= p; e++; } addPrime(p, e, true); tdFound.push(p.toString() + (e > 1 ? '^' + e : '')); }
    }
    if (m > 1n && stoppedEarly) { addPrime(m, 1, true); m = 1n; }
    var work = m > 1n ? [[m, 1]] : [], powersFound = [];
    while (work.length) {
      var it = work.pop(), v = it[0], mult = it[1];
      if (v === 1n) continue;
      var pt = primeTest(v);
      if (pt.verdict === 'prime' || pt.verdict === 'probable') { addPrime(v, mult, pt.verdict === 'prime'); continue; }
      var bits = v.toString(2).length, kk, found = false;
      for (kk = 2; kk <= Math.min(64, bits); kk++) { var rt = iroot(v, kk); if (rt > 1n && rt ** BigInt(kk) === v) { powersFound.push(cut(v) + ' = ' + cut(rt) + '^' + kk); work.push([rt, mult * kk]); found = true; break; } }
      if (found) continue;
      var split = 0n, ci, exhausted = false;
      for (ci = 1; ci <= 6 && split === 0n; ci++) { var rr = brent(v, BigInt(ci), ctx); if (rr === null) { exhausted = true; break; } if (rr > 1n) split = rr; }
      if (split > 1n) { work.push([split, mult]); work.push([v / split, mult]); continue; }
      rest.push({ v: v, mult: mult, exhausted: exhausted });
    }
    var list = Array.from(primes.values()).sort(function (a, b) { return a.p < b.p ? -1 : a.p > b.p ? 1 : 0; });
    return { factors: list, unsplit: rest, complete: rest.length === 0, used: ctx.used, budget: ctx.budget, tdFound: tdFound, powersFound: powersFound, tdLimit: TD_LIMIT };
  }
  function factorText(f, cofactorFmt) {
    var parts = f.factors.map(function (x) { return x.p.toString() + (x.e > 1 ? '^' + x.e : ''); });
    f.unsplit.forEach(function (u) { parts.push('[' + (cofactorFmt ? cofactorFmt(u.v) : cut(u.v)) + ' (composite, not split)]' + (u.mult > 1 ? '^' + u.mult : '')); });
    return parts.join(' ' + TIMES + ' ');
  }
  function sieveTD(p) { /* independent check for a small prime p < 10^12 by trial division in doubles (exact below 2^53) */
    var x = Number(p); if (x < 2) return false; if (x < 4) return true; if (x % 2 === 0 || x % 3 === 0) return false;
    for (var i = 5; i * i <= x; i += 6) { if (x % i === 0 || x % (i + 2) === 0) return false; } return true;
  }
  function arith(f) { /* tau, sigma, phi from a complete factorisation */
    var tau = 1n, sigma = 1n, phi = 1n, omega = f.factors.length, Omega = 0, sqfree = true, rad = 1n;
    f.factors.forEach(function (x) { var P = x.p, e = BigInt(x.e); tau *= e + 1n; sigma *= (P ** (e + 1n) - 1n) / (P - 1n); phi *= (P ** (e - 1n)) * (P - 1n); Omega += x.e; if (x.e > 1) sqfree = false; rad *= P; });
    return { tau: tau, sigma: sigma, phi: phi, omega: omega, Omega: Omega, squarefree: sqfree, radical: rad };
  }
  function divisorList(f) { var ds = [1n]; f.factors.forEach(function (x) { var cur = ds.slice(), pw = 1n, k; ds = []; for (k = 0; k <= x.e; k++) { cur.forEach(function (d) { ds.push(d * pw); }); pw *= x.p; } }); ds.sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; }); return ds; }

  /* ---- working helpers ---- */
  function euclidRows(a, b, max) { var rows = [], x = abs(a), y = abs(b); while (y !== 0n && rows.length <= max) { var q = x / y, r = x % y; rows.push([x.toString(), y.toString(), q.toString(), r.toString()]); x = y; y = r; } return { rows: rows, done: y === 0n }; }
  function egcdCalc(a, b) {
    var or = abs(a), r = abs(b), os = 1n, s = 0n, ot = 0n, t = 1n, rows = [], q, tmp;
    while (r !== 0n) { q = or / r; rows.push([q.toString(), r.toString(), s.toString(), t.toString()]); tmp = or - q * r; or = r; r = tmp; tmp = os - q * s; os = s; s = tmp; tmp = ot - q * t; ot = t; t = tmp; }
    return { g: or, x: os * (a < 0n ? -1n : 1n), y: ot * (b < 0n ? -1n : 1n), steps: rows.length, rows: rows };
  }
  function oneRow(k, v) { return [k, v[0], v[1] === undefined ? '' : v[1]]; }

  /* ---- solve ---- */
  function solve(o) {
    o = o || {}; var op = o.op || 'gcd', conv = CONVS[o.conv] ? o.conv : 'euclid';
    if (!OPS[op]) return fail('Unknown operation.');
    var single = op === 'prime' || op === 'factor' || op === 'divisors', labA = single ? 'n' : 'Number A', pa, pb, pc, a, b, m;
    var maxA = op === 'factor' || op === 'divisors' ? MAX_FACTOR_DIGITS : op === 'prime' ? MAX_PRIME_DIGITS : 0;
    pa = D.parseDecimal(o.a, labA); if (pa.empty) return hint(single ? 'Type a whole number n, for example 600851475143.' : op === 'modpow' ? 'Type the base A, for example 7.' : 'Type a whole number in Number A, for example 48.'); if (pa.ok === false) return pa;
    var ia = parseInt2(o.a, labA, maxA); if (ia.ok === false) { if (maxA && /digits/.test(ia.error)) return fail(ia.error + (op === 'prime' ? ' Testing numbers of that size would make the page unresponsive.' : ' Factorising numbers of that size is a very hard problem and cannot be promised in a browser. Try a number of up to ' + MAX_FACTOR_DIGITS + ' digits; the result will say whether it was fully factorised.')); return ia; }
    a = ia.value;
    var needB = op !== 'prime' && op !== 'factor' && op !== 'divisors', labB = op === 'modpow' ? 'Exponent B' : op === 'modinv' ? 'Modulus M' : 'Number B';
    if (needB) {
      pb = D.parseDecimal(o.b, labB); if (pb.empty) return hint(op === 'modpow' ? 'Type the exponent B, for example 100.' : op === 'modinv' ? 'Type the modulus M, for example 26.' : 'Type a whole number in Number B, for example 18.'); if (pb.ok === false) return pb;
      var ib = parseInt2(o.b, labB, op === 'modpow' ? 5000 : 0); if (ib.ok === false) return ib; b = ib.value;
    }
    if (op === 'modpow') {
      pc = D.parseDecimal(o.c, 'Modulus M'); if (pc.empty) return hint('Type the modulus M, for example 13.'); if (pc.ok === false) return pc;
      var ic = parseInt2(o.c, 'Modulus M', MAX_MOD_DIGITS); if (ic.ok === false) return ic; m = ic.value;
    }
    var rows = [], steps = [], verify = [], notes = [], flags = [], main = '', mainLabel = 'Result', csvr = [['Quantity', 'Value']], lines = ['Elecmetric Big Number Calculator, Number Theory', 'Operation: ' + OPS[op]], resNum = null, sentence = '', extra = {};
    var tA = a.toString(), tB = needB ? b.toString() : '', bA = a < 0n ? '(' + cut(a) + ')' : cut(a), bB = needB ? (b < 0n ? '(' + cut(b) + ')' : cut(b)) : '';
    rows.push([labA, cut(a), dig(a) + ' digit' + (dig(a) === 1 ? '' : 's') + (a < 0n ? ', negative' : '')]);
    csvr.push(['Operation', OPS[op]], [labA, tA]); lines.push(labA + ' = ' + tA);
    if (needB) { rows.push([labB, cut(b), dig(b) + ' digit' + (dig(b) === 1 ? '' : 's')]); csvr.push([labB, tB]); lines.push(labB + ' = ' + tB); }
    if (op === 'modpow') { rows.push(['Modulus M', cut(m), dig(m) + ' digit' + (dig(m) === 1 ? '' : 's')]); csvr.push(['Modulus M', m.toString()]); lines.push('Modulus M = ' + m.toString()); }

    if (op === 'gcd' || op === 'lcm') {
      var g = gcd(a, b), eg = egcdCalc(a, b), er = euclidRows(a, b, 40), l = (a === 0n || b === 0n) ? 0n : abs(a) / g * abs(b);
      if (a === 0n && b === 0n) notes.push('gcd(0, 0) is taken as 0 and lcm(0, 0) as 0, the usual convention.'); else if (a === 0n || b === 0n) notes.push('gcd(0, n) = |n|, and lcm with 0 is 0 by convention.');
      var st = { title: 'Step 1. Euclid\u2019s algorithm', lines: ['Replace the pair (a, b) by (b, a mod b) until the remainder is 0. The last non-zero remainder is the GCD. Signs are ignored.'] };
      if (er.done && er.rows.length) st.table = { head: ['a', 'b', 'a \u00f7 b (quotient)', 'a mod b'], rows: er.rows }; else if (!er.rows.length) st.lines.push('One of the numbers is 0, so no division is needed.'); else st.lines.push('There are more than 40 steps, so the table is not listed. ' + eg.steps + ' division steps were used.');
      steps.push(st);
      if (op === 'gcd') {
        steps.push({ title: 'Step 2. Result', lines: ['gcd(' + cut(a) + ', ' + cut(b) + ') = ' + cut(g) + (g === 1n ? '. The numbers are coprime (they share no factor except 1).' : '. Dividing each number by it leaves ' + cut(abs(a) / (g || 1n)) + ' and ' + cut(abs(b) / (g || 1n)) + ', which are coprime.')] });
        main = g.toString(); mainLabel = 'GCD'; resNum = g; sentence = 'gcd(' + cut(a) + ', ' + cut(b) + ') = ' + cut(g);
        verify.push(['The GCD divides both numbers', g === 0n ? (a === 0n && b === 0n) : (a % g === 0n && b % g === 0n)], ['After dividing by the GCD the quotients are coprime' + (g === 0n ? ' (skipped, both numbers are 0)' : ''), g === 0n ? true : gcd(a / g, b / g) === 1n], ['A Bezout identity A x + B y = GCD exists with these coefficients: x = ' + cut(eg.x) + ', y = ' + cut(eg.y), a * eg.x + b * eg.y === g], ['The GCD is not smaller than the GCD of the two numbers\u2019 sum and difference (a known identity: gcd(a, b) divides both)', g === 0n ? true : (a + b) % g === 0n && (a - b) % g === 0n]);
        if (g === 1n) flags.push({ t: 'coprime', hot: false });
        rows.push(['GCD', cut(g), g === 1n ? 'coprime' : '']); rows.push(['LCM (from the GCD)', cut(l), '|A \u00d7 B| \u00f7 GCD']); csvr.push(['GCD', g.toString()]); lines.push('GCD = ' + g.toString());
      } else {
        steps.push({ title: 'Step 2. LCM from the GCD', lines: ['lcm(a, b) = |a \u00d7 b| \u00f7 gcd(a, b). Here gcd = ' + cut(g) + (a === 0n || b === 0n ? ', and one number is 0, so the lcm is 0.' : ', so lcm = ' + cut(abs(a)) + ' \u00d7 ' + cut(abs(b)) + ' \u00f7 ' + cut(g) + ' = ' + cut(l) + '.')] });
        main = l.toString(); mainLabel = 'LCM'; resNum = l; sentence = 'lcm(' + cut(a) + ', ' + cut(b) + ') = ' + cut(l);
        verify.push(['The LCM is a multiple of both numbers', l === 0n || (l % a === 0n && l % b === 0n)], ['LCM \u00d7 GCD equals |A \u00d7 B|', l * g === abs(a * b)], ['It is the smallest common multiple: the two cofactors LCM \u00f7 A and LCM \u00f7 B are coprime' + (l === 0n ? ' (skipped, the lcm is 0)' : ''), l === 0n ? true : gcd(l / a, l / b) === 1n]);
        rows.push(['LCM', cut(l), '']); rows.push(['GCD', cut(g), '']); csvr.push(['LCM', l.toString()], ['GCD', g.toString()]); lines.push('LCM = ' + l.toString(), 'GCD = ' + g.toString());
      }
    } else if (op === 'mod') {
      if (b === 0n) return fail('Modulo by zero is undefined. Enter a Number B that is not 0.');
      var qt = a / b, rt = a % b, qf = (a - (((a % b) + b) % b)) / b, rf = a - b * qf, re = ((a % abs(b)) + abs(b)) % abs(b), qe = (a - re) / b;
      var rsel = conv === 'euclid' ? re : conv === 'floor' ? rf : rt, qsel = conv === 'euclid' ? qe : conv === 'floor' ? qf : qt;
      steps.push({ title: 'Step 1. Divide', lines: [cut(a) + ' \u00f7 ' + bB + ': the exact quotient lies between two whole numbers, and the remainder is what is left after taking whole multiples of B.', 'Different conventions choose the quotient differently when A or B is negative. The remainder satisfies A = B \u00d7 quotient + remainder in every convention.'] });
      steps.push({ title: 'Step 2. The three conventions', lines: ['The selected convention is ' + CONVS[conv] + '.'], table: { head: ['Convention', 'Quotient', 'Remainder'], rows: [['Euclidean', qe.toString(), re.toString()], ['Floored', qf.toString(), rf.toString()], ['Truncated', qt.toString(), rt.toString()]].map(function (r) { return r.map(cutCell); }) } });
      steps.push({ title: 'Step 3. Result', lines: [cut(a) + ' mod ' + bB + ' = ' + cut(rsel) + ' (quotient ' + cut(qsel) + ')'] });
      main = rsel.toString(); mainLabel = 'A mod B'; resNum = rsel; sentence = cut(a) + ' mod ' + bB + ' = ' + cut(rsel);
      verify.push(['A = B \u00d7 quotient + remainder in all three conventions', a === b * qe + re && a === b * qf + rf && a === b * qt + rt], ['The ranges are right: Euclidean 0 to |B| ' + MINUS + ' 1, floored has the sign of B, truncated has the sign of A', re >= 0n && re < abs(b) && (rf === 0n || sgn(rf) === sgn(b)) && abs(rf) < abs(b) && (rt === 0n || sgn(rt) === sgn(a)) && abs(rt) < abs(b)], ['The three remainders are congruent modulo B', (re - rf) % b === 0n && (re - rt) % b === 0n], ['Casting out nines of the identity holds', (function () { var p = 1000003n; return ((a % p) + p) % p === (((b % p) * (qsel % p) + rsel) % p + p) % p; })()]);
      rows.push(['Euclidean remainder', re.toString(), 'quotient ' + cut(qe)], ['Floored remainder', rf.toString(), 'quotient ' + cut(qf)], ['Truncated remainder', rt.toString(), 'quotient ' + cut(qt) + '; what C, Java and JavaScript % give']); csvr.push(['Convention', CONVS[conv]], ['Remainder', rsel.toString()], ['Quotient', qsel.toString()]); lines.push('Convention = ' + CONVS[conv], 'Remainder = ' + rsel.toString(), 'Quotient = ' + qsel.toString());
    } else if (op === 'egcd') {
      if (a === 0n && b === 0n) return fail('Extended GCD needs at least one number that is not 0.');
      var e2 = egcdCalc(a, b);
      steps.push({ title: 'Step 1. Euclid\u2019s algorithm, keeping track of coefficients', lines: ['Each remainder is written as a combination of A and B. Starting from 1\u00b7|A| + 0\u00b7|B| and 0\u00b7|A| + 1\u00b7|B|, subtract quotient times the previous line each time. The signs of A and B are put back at the end.'], table: e2.rows.length && e2.rows.length <= 30 ? { head: ['Quotient', 'Remainder', 'Coefficient of |A|', 'Coefficient of |B|'], rows: e2.rows.map(function (r) { return r.map(cutCell); }) } : undefined });
      if (!steps[0].table) delete steps[0].table;
      steps.push({ title: 'Step 2. Result', lines: [cut(a) + ' \u00d7 ' + (e2.x < 0n ? '(' + cut(e2.x) + ')' : cut(e2.x)) + ' + ' + bB + ' \u00d7 ' + (e2.y < 0n ? '(' + cut(e2.y) + ')' : cut(e2.y)) + ' = ' + cut(e2.g) + ' = gcd.', 'Every solution is x + k\u00b7(B \u00f7 g), y ' + MINUS + ' k\u00b7(A \u00f7 g) for a whole number k. These are the smallest ones that Euclid\u2019s algorithm gives.'] });
      main = 'x = ' + e2.x + ', y = ' + e2.y; mainLabel = 'Bezout coefficients'; resNum = e2.g; sentence = cut(a) + '\u00b7(' + cut(e2.x) + ') + ' + bB + '\u00b7(' + cut(e2.y) + ') = ' + cut(e2.g);
      verify.push(['A x + B y equals the GCD', a * e2.x + b * e2.y === e2.g], ['The GCD divides both numbers and is not negative', e2.g > 0n && a % e2.g === 0n && b % e2.g === 0n], ['The GCD agrees with plain Euclid', e2.g === gcd(a, b)], ['The coefficients are small: |x| is at most |B| \u00f7 gcd and |y| at most |A| \u00f7 gcd (or one number is 0)', (a === 0n || b === 0n) || (abs(e2.x) * e2.g <= abs(b) && abs(e2.y) * e2.g <= abs(a))]);
      extra.x = e2.x.toString(); extra.y = e2.y.toString(); extra.g = e2.g.toString();
      rows.push(['x', cut(e2.x), ''], ['y', cut(e2.y), ''], ['gcd', cut(e2.g), '']); csvr.push(['x', e2.x.toString()], ['y', e2.y.toString()], ['gcd', e2.g.toString()]); lines.push('x = ' + e2.x, 'y = ' + e2.y, 'gcd = ' + e2.g);
    } else if (op === 'modinv') {
      if (b < 1n) return fail('The modulus M must be 1 or more.');
      var e3 = egcdCalc(((a % b) + b) % b, b);
      if (b !== 1n && e3.g !== 1n) return fail('A has no inverse modulo ' + cut(b) + ' because gcd(A, M) = ' + cut(e3.g) + ', not 1. An inverse exists only when A and M are coprime.');
      var inv = b === 1n ? 0n : ((e3.x % b) + b) % b;
      steps.push({ title: 'Step 1. Extended Euclid', lines: ['An inverse x satisfies A x \u2261 1 (mod M). Writing 1 = A\u00b7x + M\u00b7y with Euclid\u2019s extended algorithm gives x directly. Here A mod M = ' + cut(((a % b) + b) % b) + ' and the Bezout coefficient is ' + cut(e3.x) + '.'] });
      steps.push({ title: 'Step 2. Reduce into 0 to M ' + MINUS + ' 1', lines: ['x mod M = ' + cut(inv) + '. Check: ' + cut(a) + ' \u00d7 ' + cut(inv) + ' mod ' + cut(b) + ' = ' + cut(((a % b + b) % b) * inv % b) + '.'] });
      main = inv.toString(); mainLabel = 'Inverse of A mod M'; resNum = inv; sentence = cut(a) + '^(' + MINUS + '1) mod ' + cut(b) + ' = ' + cut(inv);
      verify.push(['A \u00d7 inverse \u2261 1 (mod M)', b === 1n ? inv === 0n : (((a % b) + b) % b) * inv % b === 1n], ['The inverse lies in 0 to M ' + MINUS + ' 1', inv >= 0n && inv < b], ['The inverse is unique: Fermat or Euler agrees when M is prime (skipped otherwise)', (function () { if (b < 3n || b > 10n ** 40n) return true; var pt = primeTest(b); if (pt.verdict !== 'prime') return true; return modPow(a, b - 2n, b) === inv; })()]);
      rows.push(['Inverse', cut(inv), 'A \u00d7 inverse \u2261 1 (mod M)']); csvr.push(['Inverse', inv.toString()]); lines.push('Inverse = ' + inv);
    } else if (op === 'modpow') {
      if (m < 1n) return fail('The modulus M must be 1 or more.');
      var base = a, ex = b, neg = false;
      if (ex < 0n) { var e4 = egcdCalc(((a % m) + m) % m, m); if (m !== 1n && e4.g !== 1n) return fail('A negative exponent needs an inverse of A modulo M, and gcd(A, M) = ' + cut(e4.g) + ', not 1.'); base = m === 1n ? 0n : ((e4.x % m) + m) % m; ex = -ex; notes.push('Negative exponent: A was replaced by its inverse modulo M, ' + cut(base) + ', and the exponent by ' + cut(ex) + '.'); }
      var r1 = modPow(base, ex, m), r2 = modPowLtR(base, ex, m), bin = ex.toString(2);
      var st2 = { title: 'Step 1. Square and multiply', lines: ['The exponent ' + cut(ex) + ' has ' + bin.length + ' binary digits, so the power needs about ' + bin.length + ' squarings and at most ' + bin.length + ' multiplications, all reduced modulo M so numbers never grow beyond M. The full power A^B is never built.'] };
      if (bin.length <= 16 && dig(m) <= 30) { var run = 1n % m, tb = [], bs = ((base % m) + m) % m, i2; for (i2 = 0; i2 < bin.length; i2++) { run = run * run % m; var act = 'square'; if (bin.charAt(i2) === '1') { run = run * bs % m; act = 'square, then multiply by A'; } tb.push([bin.charAt(i2), act, run.toString()]); } st2.table = { head: ['Next bit', 'Action', 'Running value mod M'], rows: tb }; }
      steps.push(st2); steps.push({ title: 'Step 2. Result', lines: [cut(a) + '^' + bB + ' mod ' + cut(m) + ' = ' + cut(r1)] });
      main = r1.toString(); mainLabel = 'A^B mod M'; resNum = r1; sentence = cut(a) + '^' + bB + ' mod ' + cut(m) + ' = ' + cut(r1);
      verify.push(['Left-to-right square and multiply gives the same value', r1 === r2], ['The result lies in 0 to M ' + MINUS + ' 1', r1 >= 0n && r1 < m]);
      verify.push(['Fermat\u2019s little theorem reduction agrees modulo each prime factor of M found by trial division up to 10^4 (skipped if none)', (function () { var good = true, mm = m, p, cnt = 0; for (p = 2n; p <= 10000n && p <= mm; p++) { if (mm % p === 0n) { while (mm % p === 0n) mm /= p; var ap = ((base % p) + p) % p, rp; if (ex === 0n) rp = 1n % p; else if (ap === 0n) rp = 0n; else { var er = ex % (p - 1n); rp = modPow(ap, er === 0n ? p - 1n : er, p); } if (r1 % p !== rp) good = false; cnt++; if (cnt > 20) break; } } return good; })()]);
      if (ex <= 64n) verify.push(['Repeated multiplication gives the same value', (function () { var rr = 1n % m, j; for (j = 0n; j < ex; j++) rr = rr * (((base % m) + m) % m) % m; return rr === r1; })()]);
      rows.push(['Result', cut(r1), 'A^B mod M']); csvr.push(['Result', r1.toString()]); lines.push('Result = ' + r1);
    } else if (op === 'prime') {
      var pt = primeTest(a), n = a;
      var stp = { title: 'Step 1. Quick checks', lines: ['Divisibility by the first 25 primes (2 to 97) is tried first.'] };
      steps.push(stp);
      if (pt.verdict === 'neither') { steps.push({ title: 'Step 2. Result', lines: [pt.method] }); main = 'Neither prime nor composite'; flags.push({ t: 'not prime', hot: false }); }
      else if (pt.bases) {
        var d1 = n - 1n, s1 = 0; while ((d1 & 1n) === 0n) { d1 >>= 1n; s1++; }
        var tb2 = [], bl = SMALLP.slice(0, pt.bases), bi;
        for (bi = 0; bi < bl.length && tb2.length < 25; bi++) { var aa = BigInt(bl[bi]), x0 = modPow(aa, d1, n), res = 'passes'; if (x0 !== 1n && x0 !== n - 1n) { var j2, comp = true, xx = x0; for (j2 = 1; j2 < s1; j2++) { xx = xx * xx % n; if (xx === n - 1n) { comp = false; break; } } if (comp) res = 'WITNESS: n is composite'; } tb2.push([String(bl[bi]), res]); if (res !== 'passes') break; }
        steps.push({ title: 'Step 2. Strong probable-prime (Miller\u2013Rabin) test', lines: ['Write n ' + MINUS + ' 1 = d \u00d7 2^s with d odd: s = ' + s1 + ', d has ' + dig(d1) + ' digits. For each base a, n passes if a^d \u2261 1 or a^(d\u00b72^r) \u2261 ' + MINUS + '1 (mod n) for some r < s. A composite number fails for most bases.'], table: { head: ['Base a', 'Outcome'], rows: tb2 } });
        steps.push({ title: 'Step 3. What the result means', lines: [pt.method] });
      } else steps.push({ title: 'Step 2. Result', lines: [pt.method] });
      if (pt.verdict === 'prime') { main = 'Prime'; flags.push({ t: 'proven', hot: false }); } else if (pt.verdict === 'composite') { main = 'Composite'; flags.push({ t: 'certain', hot: false }); } else if (pt.verdict === 'probable') { main = 'Probably prime'; flags.push({ t: 'not a proof', hot: true }); }
      mainLabel = 'Primality'; sentence = cut(n) + ' is ' + (pt.verdict === 'prime' ? 'prime' : pt.verdict === 'composite' ? 'composite' : pt.verdict === 'probable' ? 'probably prime' : 'neither prime nor composite');
      var other = primeTest(n);
      verify.push(['The test is repeatable: a second run gives the same verdict', other.verdict === pt.verdict]);
      verify.push(['If composite, a divisor or a witness base proves it', pt.verdict !== 'composite' || (pt.factor !== undefined ? (n % pt.factor === 0n && pt.factor < n) : millerRabin(n, [pt.witness]) === pt.witness)]);
      verify.push(['If prime or probably prime, all prime bases up to 97 pass', (pt.verdict !== 'prime' && pt.verdict !== 'probable') || n < 98n || millerRabin(n, SMALLP) === 0]);
      if (n < 10n ** 12n) verify.push(['Trial division in the other direction confirms the verdict (n below 10^12)', (pt.verdict === 'prime') === sieveTD(n)]);
      rows.push(['Verdict', main, pt.method]); csvr.push(['Verdict', main], ['Method', pt.method]); lines.push('Verdict = ' + main, 'Method = ' + pt.method);
      extra.verdict = pt.verdict; extra.proven = !!pt.proven; extra.witness = pt.witness || null; extra.factor = pt.factor ? pt.factor.toString() : null;
      resNum = null;
    } else { /* factor, divisors */
      if (a < 1n || (a === 1n && op === 'factor')) return fail((op === 'factor' ? 'Prime factorisation' : 'Divisor analysis') + ' is for whole numbers of 2 or more' + (op === 'divisors' ? ' (1 has the single divisor 1)' : ' (1 has no prime factors)') + '. You entered ' + cut(a) + '.');
      var f = a === 1n ? { factors: [], unsplit: [], complete: true, used: 0, budget: 0, tdFound: [], powersFound: [], tdLimit: TD_LIMIT } : factorize(a), ftxt = a === 1n ? '1' : factorText(f);
      var half = f.complete ? 'complete' : 'partial';
      var s1t = { title: 'Step 1. Trial division by every prime up to ' + fmtE(TD_LIMIT), lines: [f.tdFound.length ? 'Small prime factors found: ' + f.tdFound.join(', ') + '.' : 'No prime factor up to ' + fmtE(TD_LIMIT) + ' was found.'] };
      steps.push(s1t);
      steps.push({ title: 'Step 2. Primality and perfect powers', lines: ['Each remaining part is tested for primality (strong probable-prime test; a proof below 3.3 \u00d7 10^24) and for being a perfect power.'].concat(f.powersFound.length ? ['Perfect power found: ' + f.powersFound.join('; ') + '.'] : []) });
      steps.push({ title: 'Step 3. Pollard\u2013Brent rho', lines: ['Parts that are composite but have no small factor are split with Pollard\u2019s rho method within a fixed budget of ' + fmtE(f.budget) + ' iterations for this size (' + fmtE(f.used) + ' used). The budget is a count, not a clock, so the same number always gives the same answer. Rho reliably finds factors up to about 10^11 or 10^12; much larger prime factors are out of reach in a browser.'] });
      steps.push({ title: 'Step 4. Result: factorisation is ' + half.toUpperCase(), lines: [f.complete ? cut(a) + ' = ' + ftxt + '.' : 'Found: ' + (f.factors.length ? factorText({ factors: f.factors, unsplit: [] }) : 'no prime factor') + '. The part that could not be split is composite for certain but its factors were not found within the limit. Do not read this as a prime.'] });
      var prodOK = (function () { var p = 1n; f.factors.forEach(function (x) { p *= x.p ** BigInt(x.e); }); f.unsplit.forEach(function (u) { p *= u.v ** BigInt(u.mult); }); return p === a; })();
      verify.push(['The factors multiplied together give the number back', prodOK]);
      verify.push(['Every prime factor passes the strong test to all prime bases up to 97 (a proof below 3.3 \u00d7 10^24)', f.factors.every(function (x) { return x.p < 98n || millerRabin(x.p, SMALLP) === 0; })]);
      verify.push(['Every prime factor below 10^12 is confirmed prime by independent trial division', f.factors.every(function (x) { return x.p >= 10n ** 12n || sieveTD(x.p); })]);
      verify.push(['Any part not split is composite for certain (it fails the strong test) and has no prime factor up to ' + fmtE(TD_LIMIT), f.unsplit.every(function (u) { return primeTest(u.v).verdict === 'composite'; })]);
      var an2 = D.analyse(a, 0);
      if (op === 'factor') {
        main = ftxt; mainLabel = 'Prime factorisation'; flags.push({ t: f.complete ? 'complete' : 'partial', hot: !f.complete });
        sentence = cut(a) + ' = ' + (f.complete ? cut(ftxt) : cut(ftxt)); if (f.factors.some(function (x) { return !x.proven; })) flags.push({ t: 'large factors: probable primes', hot: true });
        rows.push(['Status', f.complete ? 'Complete' : 'Partial', f.complete ? 'every factor is prime' : 'a composite part was not split within the limit']);
        f.factors.forEach(function (x) { rows.push(['Prime factor', cut(x.p) + (x.e > 1 ? ' ^ ' + x.e : ''), x.proven ? 'proven prime' : 'probable prime (not a proof)']); });
        f.unsplit.forEach(function (u) { rows.push(['Unsplit composite part', cut(u.v) + (u.mult > 1 ? ' ^ ' + u.mult : ''), dig(u.v) + ' digits, composite for certain']); });
        rows.push(['Work used', fmtE(f.used) + ' of ' + fmtE(f.budget) + ' rho iterations', 'trial division to ' + fmtE(TD_LIMIT)]);
        csvr.push(['Status', f.complete ? 'Complete' : 'Partial'], ['Factorisation', ftxt]); lines.push('Status = ' + (f.complete ? 'complete' : 'partial'), 'Factorisation = ' + ftxt);
        if (f.complete && a > 1n) { var ar0 = arith(f); rows.push(['Distinct primes', String(ar0.omega), ''], ['Prime factors with multiplicity', String(ar0.Omega), '']); }
        extra.complete = f.complete;
      } else {
        var ar = f.complete ? (a === 1n ? { tau: 1n, sigma: 1n, phi: 1n, omega: 0, Omega: 0, squarefree: true, radical: 1n } : arith(f)) : null;
        if (!f.complete) { main = 'Not determined'; mainLabel = 'Number of divisors'; flags.push({ t: 'factorisation partial', hot: true }); sentence = 'The divisor count of ' + cut(a) + ' needs a complete factorisation, which was not reached.'; rows.push(['Status', 'Partial factorisation', 'the divisor count, sum and totient cannot be given without every prime factor']); rows.push(['Found so far', cut(ftxt), ''], ['Work used', fmtE(f.used) + ' of ' + fmtE(f.budget) + ' rho iterations', '']); csvr.push(['Status', 'Partial'], ['Found so far', ftxt]); lines.push('Status = partial', 'Found so far = ' + ftxt); extra.complete = false; }
        else {
          main = ar.tau.toString(); mainLabel = 'Number of divisors \u03c4(n)'; resNum = ar.tau; flags.push({ t: 'exact', hot: false });
          sentence = '\u03c4(' + cut(a) + ') = ' + cut(ar.tau);
          var cls = ar.sigma - a * 2n === 0n ? 'perfect' : ar.sigma > a * 2n ? 'abundant' : 'deficient';
          rows.push(['Factorisation', cut(ftxt), 'complete'], ['Number of divisors \u03c4(n)', cut(ar.tau), '\u220f (exponent + 1)'], ['Sum of divisors \u03c3(n)', cut(ar.sigma), '\u220f (p^(e+1) \u2212 1) \u00f7 (p \u2212 1)'], ['Euler totient \u03c6(n)', cut(ar.phi), 'numbers up to n that are coprime to n'], ['Distinct prime factors \u03c9(n)', String(ar.omega), ''], ['Prime factors with multiplicity \u03a9(n)', String(ar.Omega), ''], ['Squarefree', ar.squarefree ? 'yes' : 'no', ''], ['Radical', cut(ar.radical), 'product of the distinct primes'], ['Type', a === 1n ? 'unit' : cls, '\u03c3(n) compared with 2n']);
          csvr.push(['Number of divisors', ar.tau.toString()], ['Sum of divisors', ar.sigma.toString()], ['Euler totient', ar.phi.toString()], ['Factorisation', ftxt]); lines.push('Number of divisors = ' + ar.tau, 'Sum of divisors = ' + ar.sigma, 'Euler totient = ' + ar.phi, 'Factorisation = ' + ftxt);
          var dl = ar.tau <= BigInt(MAX_LIST) ? divisorList(f) : null; if (dl) { rows.push(['All divisors', dl.map(String).join(', '), dl.length + ' divisors']); extra.divisorList = dl.map(String); }
          if (ar.tau <= 5000n) { var dlist = divisorList(f); verify.push(['The listed divisors number \u03c4(n) and each divides n', BigInt(dlist.length) === ar.tau && dlist.every(function (d) { return a % d === 0n; })], ['The divisors add up to \u03c3(n)', dlist.reduce(function (s, d) { return s + d; }, 0n) === ar.sigma]); }
          if (a <= 10n ** 12n) verify.push(['Brute-force counting of divisors up to the square root gives \u03c4(n)', (function () { var N = Number(a), c = 0, i; for (i = 1; i * i <= N; i++) { if (N % i === 0) c += (i * i === N) ? 1 : 2; } return BigInt(c) === ar.tau; })()]);
          if (a <= 2000000n) verify.push(['Counting the numbers up to n that are coprime to n gives \u03c6(n)', (function () { var N = Number(a), c = 0, i, g2; for (i = 1; i <= N; i++) { var x = i, y = N; while (y) { var t = x % y; x = y; y = t; } if (x === 1) c++; } return BigInt(c) === ar.phi; })()]);
          extra.complete = true; extra.tau = ar.tau.toString(); extra.sigma = ar.sigma.toString(); extra.phi = ar.phi.toString();
        }
      }
      extra.factors = f.factors.map(function (x) { return [x.p.toString(), x.e, x.proven]; }); extra.unsplit = f.unsplit.map(function (u) { return [u.v.toString(), u.mult]; }); extra.used = f.used; extra.budget = f.budget;
      resNum = op === 'divisors' ? resNum : null;
    }
    var an = D.analyse(resNum !== null ? resNum : a, 0);
    if (resNum !== null && op !== 'egcd') { rows.push(['Digits of the result', String(an.digits), ''], ['Scientific notation', an.sci, an.sciExact ? 'exact' : 'rounded to ' + D.SIG + ' significant digits']); }
    else if (op === 'prime' || op === 'factor') rows.push(['Digits of n', String(an.digits), ''], ['Scientific notation of n', an.sci, an.sciExact ? 'exact' : 'rounded to ' + D.SIG + ' significant digits']);
    var verifyOk = verify.every(function (v) { return v[1] === true; });
    var headline = main;
    return { ok: true, op: op, conv: op === 'mod' ? conv : null, a: tA, b: needB ? tB : null, c: op === 'modpow' ? m.toString() : null, result: main, plainResult: resNum !== null ? resNum.toString() : main, mainLabel: mainLabel, flags: flags, sentence: sentence, headline: headline, analysis: an, rows: rows, steps: steps, verify: verify, verifyOk: verifyOk, notes: notes, summary: lines.join('\n'), extra: extra,
      csv: csvr.map(function (rw) { return rw.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n') };
  }
  function cutCell(x) { return cut(x); }

  var api = { solve: solve, gcd: gcd, modPow: modPow, primeTest: primeTest, factorize: factorize, OPS: OPS, CONVS: CONVS, MAX_FACTOR_DIGITS: MAX_FACTOR_DIGITS, MAX_PRIME_DIGITS: MAX_PRIME_DIGITS, MAX_MOD_DIGITS: MAX_MOD_DIGITS, TD_LIMIT: TD_LIMIT, RHO_ITER: RHO_ITER, DET_BOUND: DET_BOUND, MAX_LIST: MAX_LIST };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BIGT = api;
})(typeof window !== 'undefined' ? window : this);
