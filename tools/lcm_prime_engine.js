/* Elecmetric LCM Calculator: exact engine for Mode 02 (Prime Factorisation LCM).
   Reads the numbers with the Mode 01 parser (tools/lcm_engine.js: comma, space, semicolon or new-line separated whole numbers, signs, 12.0 and 1.2e1 accepted,
   fractions and true decimals refused), then factorises every distinct number into primes and builds the LCM from the highest power of each prime.
   Limits and conventions, all stated on the page:
     - each number may have at most 18 digits (up to 1,000,000,000,000,000,000), so that every factorisation finishes at once in a browser; larger numbers
       belong to Mode 01, which needs no factorisation;
     - the sign is ignored; if any number is 0 the LCM is 0 (the only multiple of 0 is 0), and the LCM of the other numbers is reported beside it;
     - a repeated number is used once; 1 has no prime factors; a single number is its own LCM.
   Factorisation: trial division by the primes below 1000, then Miller-Rabin (deterministic for every number below 3.3 x 10^24, thirteen prime bases) and
   Pollard-Brent rho in BigInt for what is left.
   The answer is checked by routes that do not use the factorisation: the Euclidean fold for the LCM and for the GCD, divisibility, the quotients having GCD 1,
   and each factor tested again for primality by trial division (up to 10^12) or by the full Miller-Rabin bases.
   Works in Node (module.exports) and in the browser (global LcmPrime, which needs the global Lcm loaded first). */
(function (root) {
  'use strict';
  var Lc = (typeof module !== 'undefined' && module.exports) ? require('./lcm_engine.js') : root.Lcm;
  var MAXN = 1000000000000000000n, MAXN_TEXT = '1,000,000,000,000,000,000', STEP_CAP = 70, BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n];
  var SUP = { '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
  var SMALL = (function () { var s = [], i, j, ok; for (i = 2; i < 1000; i++) { ok = true; for (j = 0; j < s.length && s[j] * s[j] <= i; j++) if (i % s[j] === 0) { ok = false; break; } if (ok) s.push(i); } return s; })();

  function abs(n) { return n < 0n ? -n : n; }
  function sup(e) { return String(e).split('').map(function (c) { return SUP[c]; }).join(''); }
  function show(n) { var s = n.toString(); return s.length <= 40 ? s : s.slice(0, 10) + '\u2026' + s.slice(-6) + ' (' + s.length + ' digits)'; }
  function fail(msg, idx) { return { ok: false, error: msg, termIndex: idx === undefined ? -1 : idx }; }
  function powmod(b, e, m) { var r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; }
  function gcdB(a, b) { return Lc.gcd(a, b); }

  /* Miller-Rabin, deterministic for n < 3.3e24 with the first thirteen primes as bases */
  function isPrime(n) {
    var i, p, d, s, x, j, comp;
    if (n < 2n) return false;
    for (i = 0; i < BASES.length; i++) { p = BASES[i]; if (n === p) return true; if (n % p === 0n) return false; }
    d = n - 1n; s = 0; while ((d & 1n) === 0n) { d >>= 1n; s++; }
    for (i = 0; i < BASES.length; i++) {
      x = powmod(BASES[i], d, n); if (x === 1n || x === n - 1n) continue;
      comp = true; for (j = 1; j < s; j++) { x = x * x % n; if (x === n - 1n) { comp = false; break; } }
      if (comp) return false;
    }
    return true;
  }
  /* Pollard-Brent rho: a non-trivial divisor of an odd composite n */
  function rho(n) {
    var c, y, m, g, r, q, x, ys, k, i, f;
    for (c = 1n; c < 200n; c++) {
      f = function (v) { return (v * v + c) % n; };
      y = 2n; m = 128; g = 1n; r = 1; q = 1n; x = y; ys = y;
      do {
        x = y; for (i = 0; i < r; i++) y = f(y);
        k = 0;
        do {
          ys = y; for (i = 0; i < Math.min(m, r - k); i++) { y = f(y); q = q * abs(x - y) % n; }
          g = gcdB(q, n); k += m;
        } while (k < r && g === 1n);
        r *= 2;
      } while (g === 1n && r < (1 << 22));
      if (g === n) { do { ys = f(ys); g = gcdB(abs(x - ys), n); } while (g === 1n); }
      if (g !== n && g !== 1n) return g;
    }
    throw new Error('rho failed');
  }
  function split(n, out) {
    if (n === 1n) return;
    if (isPrime(n)) { out.push(n); return; }
    var d = rho(n); split(d, out); split(n / d, out);
  }
  /* prime factorisation of a positive BigInt <= MAXN: [[p (BigInt), e (Number)], ...] ascending */
  function factor(n) {
    var map = {}, list = [], i, p, bp, rest = [];
    for (i = 0; i < SMALL.length && n > 1n; i++) {
      p = SMALL[i]; bp = BigInt(p);
      if (bp * bp > n) break;
      while (n % bp === 0n) { n /= bp; map[p] = (map[p] || 0) + 1; }
    }
    if (n > 1n) { if (n < 1000000n) rest.push(n); else split(n, rest); }
    rest.forEach(function (q) { var k = q.toString(); map[k] = (map[k] || 0) + 1; });
    Object.keys(map).forEach(function (k) { list.push([BigInt(k), map[k]]); });
    list.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    return list;
  }
  /* primality by a route that is not Miller-Rabin when it can be: trial division up to 10^12 */
  function isPrimeCheck(p) {
    if (p > 1000000000000n) return isPrime(p);
    var n = Number(p), i; if (n < 2) return false; if (n < 4) return true; if (n % 2 === 0) return false;
    for (i = 3; i * i <= n; i += 2) if (n % i === 0) return false;
    return true;
  }
  function prod(f) { var r = 1n; f.forEach(function (x) { r *= x[0] ** BigInt(x[1]); }); return r; }
  function powText(p, e) { return e > 1 ? show(p) + sup(e) : show(p); }
  function facText(f) { return f.length ? f.map(function (x) { return powText(x[0], x[1]); }).join(' \u00d7 ') : '1 (no prime factors)'; }
  function expanded(f) { var a = []; f.forEach(function (x) { for (var i = 0; i < x[1]; i++) a.push(show(x[0])); }); return a.length ? a.join(' \u00d7 ') : '1'; }
  function divideLines(n, f) {
    var lines = [], cur = n;
    f.forEach(function (x) { for (var i = 0; i < x[1]; i++) { var nx = cur / x[0]; lines.push(show(cur) + ' \u00f7 ' + show(x[0]) + ' = ' + show(nx)); cur = nx; } });
    if (lines.length > STEP_CAP) { var all = lines.length; lines = lines.slice(0, STEP_CAP - 10).concat(['\u2026 (' + all + ' divisions in all) \u2026']).concat(lines.slice(-8)); }
    return lines;
  }
  function distinct(list) { var seen = {}, out = []; list.forEach(function (v) { var a = abs(v), k = a.toString(); if (a !== 0n && !seen[k]) { seen[k] = 1; out.push(a); } }); return out; }
  function plain(t) { return t.replace(/[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+/g, function (m) { return '^' + m.split('').map(function (c) { return { '\u2070': 0, '\u00b9': 1, '\u00b2': 2, '\u00b3': 3 }[c] !== undefined ? { '\u2070': 0, '\u00b9': 1, '\u00b2': 2, '\u00b3': 3 }[c] : c.charCodeAt(0) - 0x2074 + 4; }).join(''); }); }

  /* opts: { text, view: 'steps' | 'brief' } */
  function calc(opts) {
    opts = opts || {};
    var view = opts.view || 'steps';
    if (['steps', 'brief'].indexOf(view) < 0) return fail('Unknown view ' + view + '.');
    var pr = Lc.parse(opts.text); if (!pr.ok) return pr;
    var vals = pr.vals, n = vals.length, absAll = vals.map(abs), steps = [], warnings = [], notes = [], i, k;
    for (i = 0; i < n; i++) if (absAll[i] > MAXN) return fail('\u201c' + (pr.tokens[i].length > 24 ? pr.tokens[i].slice(0, 24) + '\u2026' : pr.tokens[i]) + '\u201d is larger than ' + MAXN_TEXT + ' (18 digits). Prime factorisation is shown for numbers up to that size. For larger numbers use the Multiple Number LCM mode, which needs no factorisation.', i);
    var hasZero = absAll.some(function (x) { return x === 0n; }), neg = vals.some(function (x) { return x < 0n; }), used = distinct(vals);
    var facs = used.map(function (v) { var f = factor(v); return { n: v, f: f }; });
    var L, G, nzL = null, nzG = null;
    if (used.length) { L = Lc.foldLcm(used); G = Lc.foldGcd(used); }
    var primeSet = {}; facs.forEach(function (x) { x.f.forEach(function (y) { primeSet[y[0].toString()] = y[0]; }); });
    var plist = Object.keys(primeSet).map(function (s) { return primeSet[s]; }).sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
    var table = plist.map(function (p) {
      var exps = facs.map(function (x) { var e = 0; x.f.forEach(function (y) { if (y[0] === p) e = y[1]; }); return e; });
      var mx = Math.max.apply(null, exps), mnE = Math.min.apply(null, exps), fi = exps.indexOf(mx);
      return { p: p.toString(), exps: exps, max: mx, min: mnE, from: used[fi].toString() };
    });
    var lcmF = table.map(function (t) { return [BigInt(t.p), t.max]; }), gcdF = table.filter(function (t) { return t.min > 0; }).map(function (t) { return [BigInt(t.p), t.min]; });
    var P = prod(lcmF), Pg = prod(gcdF), lcmForm = used.length ? facText(lcmF) : '', gcdForm = used.length ? facText(gcdF) : '';
    var shownList = vals.length <= 8 ? vals.map(show).join(', ') : vals.slice(0, 6).map(show).join(', ') + ', \u2026 (' + n + ' numbers)';
    var Lfinal = hasZero ? 0n : L, Gfinal = hasZero ? Lc.foldGcd(absAll) : G;
    if (hasZero && used.length) { nzL = L; nzG = G; }

    if (neg) steps.push('The sign does not matter for a least common multiple, so negative numbers are replaced by their absolute values: ' + vals.map(function (v, j) { return v < 0n ? '|' + show(v) + '| = ' + show(absAll[j]) : null; }).filter(Boolean).join(', ') + '.');
    if (hasZero) {
      steps.push('At least one number is 0. The only multiple of 0 is 0, so the only number that every input divides is 0. By the usual convention LCM = 0 whenever any input is 0. 0 has no prime factorisation, so it is left out of the working below.');
      if (!used.length) steps.push('Every input is 0, so there is nothing to factorise and the LCM is 0.');
    }
    var dup = (hasZero ? vals.filter(function (v) { return v !== 0n; }).length : n) - used.length;
    if (dup > 0) steps.push('Repeated values are used once, because a repeated number cannot change the LCM. ' + (hasZero ? vals.filter(function (v) { return v !== 0n; }).length : n) + ' non-zero numbers were entered and ' + used.length + ' distinct value' + (used.length === 1 ? ' is' : 's are') + ' left: ' + used.map(show).join(', ') + '.');
    if (used.length) {
      facs.forEach(function (x) {
        var t = show(x.n) + ' = ' + (x.n === 1n ? '1, which has no prime factors.' : facText(x.f) + (x.f.length === 1 && x.f[0][1] === 1 ? ' (a prime number).' : '.'));
        if (view === 'steps' && x.n !== 1n) t += ' Divide by primes in turn: ' + divideLines(x.n, x.f).join('; ') + '.';
        steps.push(t);
      });
      if (!plist.length) { steps.push('Every number is 1, which has no prime factors, so the LCM is the empty product, 1.'); }
      else {
        steps.push('Take the highest power of each prime that appears in any number: ' + table.map(function (t) { return powText(BigInt(t.p), t.max) + ' (from ' + show(BigInt(t.from)) + ')'; }).join(', ') + '.');
        var vs = table.map(function (t) { return show(BigInt(t.p) ** BigInt(t.max)); });
        steps.push((hasZero ? 'The LCM of the non-zero numbers is ' : 'LCM = ') + lcmForm + (vs.length > 1 && vs.length <= 8 && table.some(function (t) { return t.max > 1; }) ? ' = ' + vs.join(' \u00d7 ') : '') + ' = ' + show(P) + '.' + (hasZero ? ' With the 0 included the LCM is 0.' : ''));
        if (used.length > 1) steps.push('The same table gives the GCD: take the lowest power of each prime, counting a prime that is missing from any number as power 0. ' + (gcdF.length ? 'GCD = ' + gcdForm + ' = ' + show(Pg) + '.' : 'No prime is common to all the numbers, so GCD = 1.'));
      }
    }

    var verify = [], quotients = [], multiples = [], rows = [];
    if (used.length) {
      verify.push(['Each factorisation multiplies back to its number (' + used.length + ' number' + (used.length === 1 ? '' : 's') + ' checked)', facs.every(function (x) { return prod(x.f) === x.n; })]);
      verify.push(['Every prime factor is tested again for primality by a separate route (trial division up to 10^12, Miller-Rabin above it)', facs.every(function (x) { return x.f.every(function (y) { return isPrimeCheck(y[0]); }); })]);
      verify.push(['The product of the highest prime powers, ' + show(P) + ', equals the LCM found by the Euclidean algorithm (' + show(L) + ')', P === L]);
      verify.push(['The LCM ' + show(L) + ' is divisible by every number (remainder 0 each time)', used.every(function (x) { return L % x === 0n; })]);
      verify.push(['The quotients LCM \u00f7 number have GCD 1, so no smaller common multiple exists', Lc.foldGcd(used.map(function (x) { return L / x; })) === 1n]);
      verify.push(['The product of the lowest prime powers, ' + show(Pg) + ', equals the GCD found by the Euclidean algorithm (' + show(G) + ')', Pg === G]);
      if (used.length === 2) verify.push(['GCD \u00d7 LCM equals the product of the two numbers (' + show(G) + ' \u00d7 ' + show(L) + ' = ' + show(used[0] * used[1]) + ')', G * L === used[0] * used[1]]);
      if (!hasZero) { used.forEach(function (x) { quotients.push({ n: x.toString(), q: (L / x).toString() }); }); for (k = 1; k <= 5; k++) multiples.push((L * BigInt(k)).toString()); }
    }
    if (hasZero) {
      verify.push(['0 is a multiple of every input (0 = number \u00d7 0)', true]);
      verify.push(['Convention applied: the LCM of numbers that include 0 is 0', Lfinal === 0n]);
      verify.push(['Every non-zero input divides 0 (0 \u00f7 number = 0, remainder 0)', absAll.every(function (x) { return x === 0n || 0n % x === 0n; })]);
      if (!used.length) verify.push(['Every input is 0, so 0 is the only possible answer', absAll.every(function (x) { return x === 0n; })]);
    }
    var verifyOk = verify.every(function (x) { return x[1] === true; });
    var Ltext = Lfinal.toString(), Gtext = Gfinal.toString();
    rows.push(['LCM', Ltext, hasZero ? 'By convention, because an input is 0' : 'Least common multiple of ' + (used.length === 1 ? 'the number ' + show(used[0]) : 'the ' + used.length + ' distinct numbers')]);
    rows.push(['GCD', Gtext, hasZero ? 'Greatest common divisor of the numbers (GCD(0, n) = |n|' + (Gfinal === 0n ? ', GCD(0, 0) = 0 by convention' : '') + ')' : 'Greatest common divisor of the numbers']);
    if (used.length) {
      rows.push([hasZero ? 'LCM without the zeros' : 'LCM in prime form', hasZero ? show(nzL) : (plist.length ? lcmForm : '1 (no prime factors)'), hasZero ? 'LCM of ' + used.map(show).join(', ') + ' = ' + lcmForm : 'Highest power of each prime']);
      rows.push(['GCD in prime form', plist.length ? (gcdF.length ? gcdForm : '1 (no common prime)') : '1 (no prime factors)', 'Lowest power of each prime, a missing prime counting as power 0']);
      rows.push(['Distinct non-zero numbers', String(used.length), 'Repeated values and signs removed']);
      rows.push(['Primes involved', String(plist.length), plist.length ? plist.map(function (p) { return show(p); }).join(', ') : 'None, every number is 1']);
    }
    rows.push(['Numbers read', String(n), n === 1 ? 'A single number' : 'Entered in this order']);
    if (!hasZero && used.length === 2) rows.push(['Product of the two numbers', (used[0] * used[1]).toString(), 'GCD \u00d7 LCM = ' + (G * L).toString()]);
    if (!hasZero && Lfinal !== 0n) rows.push(['Digits in the LCM', String(Ltext.length), Ltext.length > 60 ? 'Shortened in the working, complete here and when copied' : '']);
    if (!hasZero && !used.length) { /* unreachable: no non-zero and no zero cannot happen */ }
    if (!hasZero && used.length === 1) notes.push('A single number is its own least common multiple. Add a second number to compare.');
    if (neg) notes.push('Signs are ignored: the LCM of numbers that include negatives is the LCM of their absolute values, and it is never negative.');
    notes.push('A comma separates numbers, so type 1000, not 1,000.');
    var sentence = 'LCM(' + shownList + ') = ' + show(Lfinal);
    var summary = ['LCM Calculator, Prime Factorisation (Elecmetric)', 'Numbers: ' + vals.map(String).join(', '), 'LCM = ' + Ltext + (used.length && !hasZero ? ' = ' + plain(lcmForm) : ''), 'GCD = ' + Gtext, 'Method: prime factorisation, highest power of each prime', '']
      .concat(used.length ? ['Prime factorisations:'].concat(facs.map(function (x) { return '  ' + x.n + ' = ' + plain(facText(x.f)); })).concat(['']) : [])
      .concat(['Working:']).concat(steps.map(function (s, j) { return (j + 1) + '. ' + plain(s); })).concat(['', 'Checks: ' + (verifyOk ? 'all ' + verify.length + ' passed' : 'a check failed')]).join('\n');
    return {
      ok: true, n: n, values: vals.map(String), tokens: pr.tokens, distinct: used.map(String), lcm: Ltext, gcd: Gtext, zero: hasZero, negative: neg, lcmDigits: Lfinal === 0n ? 1 : Ltext.length,
      view: view, factors: facs.map(function (x) { var om = 0; x.f.forEach(function (y) { om += y[1]; }); return { n: x.n.toString(), text: facText(x.f), expanded: expanded(x.f), primes: x.f.map(function (y) { return [y[0].toString(), y[1]]; }), prime: x.f.length === 1 && x.f[0][1] === 1, bigOmega: om, omega: x.f.length, divide: divideLines(x.n, x.f) }; }),
      table: table, lcmForm: lcmForm, gcdForm: gcdForm, withoutZero: nzL === null ? null : nzL.toString(), withoutZeroForm: nzL === null ? null : lcmForm,
      steps: steps, rows: rows, quotients: quotients, multiples: multiples, verify: verify, verifyOk: verifyOk, warnings: warnings, notes: notes, sentence: sentence, summary: summary
    };
  }
  var api = { calc: calc, factor: factor, isPrime: isPrime, parse: Lc.parse, MAXN: MAXN, MAXN_TEXT: MAXN_TEXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LcmPrime = api;
})(typeof window !== 'undefined' ? window : this);
