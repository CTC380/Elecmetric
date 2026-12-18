/* Elecmetric Big Number Calculator: exact engine for Mode 03 (Power, Root & Factorial).
   Six operations on decimal numbers held as BigInt coefficient and scale (the Mode 02 engine, tools/bigdec_engine.js, does the parsing, rounding rules and notation; this file adds the heavy operations):
     pow   A^n, A a decimal, n a whole number (negative n gives a reciprocal, calculated to a chosen number of places)
     sq    A squared
     sqrt  square root, cbrt cube root, root n-th root (index 2 to MAX_INDEX); an odd root of a negative number is allowed
     fact  n! for a whole number n from 0 to MAX_FACT
   The ordinary JavaScript Number never holds a value or a result. Number is used in one place only: a clearly labelled "same calculation in floating point" comparison row.
   Exact results: whole-number powers, squares and factorials are exact, and so is a root that is a perfect power (144 -> 12, 0.0001 -> 0.01). Every other root is irrational: it is calculated to the chosen number of places
   with the chosen rounding mode (the integer n-th root is found with Newton's method on BigInt, never from a floating-point estimate) and is marked ROUNDED. A negative power is exact only when the reciprocal terminates within the chosen places.
   Computational limits are checked BEFORE any work starts: results up to MAX_RESULT digits, exponents up to MAX_EXP, root index up to MAX_INDEX, factorial up to MAX_FACT, root working size up to MAX_WORK digits.
   Every result is cross-checked by a second route (modular reduction with a modular power, repeated multiplication, bracketing of the root, Legendre's formula, digit count from logarithms, digit-by-digit long division).
   Works in Node (module.exports) and in the browser (global BIGP, which needs the global BIGD loaded first). */
(function (root) {
  'use strict';
  var D = (typeof module !== 'undefined' && module.exports) ? require('./bigdec_engine.js') : root.BIGD;
  var MAX_RESULT = D.MAX_RESULT, MAX_PLACES = D.MAX_PLACES, DEF_PLACES = 20, MAX_EXP = 1000000, MAX_FACT = 5000, MAX_INDEX = 1000, MAX_WORK = 60000, SIG = D.SIG;
  var MINUS = '\u2212', TIMES = '\u00d7', ROOT = '\u221a', CBRT = '\u221b';
  var OPS = { pow: 'Power', sq: 'Square', sqrt: 'Square root', cbrt: 'Cube root', root: 'n-th root', fact: 'Factorial' };
  var SYM = { pow: '^', sq: '\u00b2', sqrt: ROOT, cbrt: CBRT, root: 'n-th root', fact: '!' };
  var MODES = D.MODES, ZEROS = D.ZEROS;
  var PRIMES = [9n, 11n, 1000003n, 998244353n];

  function abs(x) { return x < 0n ? -x : x; }
  function sgn(x) { return x < 0n ? -1 : x > 0n ? 1 : 0; }
  function p10(n) { return 10n ** BigInt(n); }
  function pm(x, m) { var r = x % m; return r < 0n ? r + m : r; }
  function gcd(x, y) { x = abs(x); y = abs(y); while (y !== 0n) { var t = x % y; x = y; y = t; } return x; }
  function fail(msg) { return { ok: false, error: msg }; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function dig(x) { return abs(x).toString().length; }
  function nd(t) { return String(t).replace(/^-/, '').replace('.', '').length; }
  function modPow(b, e, m) { var r = 1n % m; b = pm(b, m); while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; }
  function disp(c, s, zeros) { var t = D.plain(c, s); return zeros === 'keep' ? t : D.trimPlain(t); }
  function floorDiv(N, Dd) { var r = ((N % Dd) + Dd) % Dd; return (N - r) / Dd; }
  function fmtE(n) { return Number(n).toLocaleString('en-US'); }
  function log10Big(x) { /* log10 of a positive BigInt, from its leading digits */
    var s = x.toString(), k = Math.min(15, s.length); return (s.length - k) + Math.log10(Number(s.slice(0, k)));
  }
  function iroot(x, k) { /* largest integer r with r^k <= x, x >= 0 */
    if (x < 2n || k === 1) return x;
    var K = BigInt(k), r = 1n << BigInt(Math.ceil(x.toString(2).length / k)), nr;
    for (;;) { nr = ((K - 1n) * r + x / (r ** (K - 1n))) / K; if (nr >= r) break; r = nr; }
    return r;
  }
  function parseWhole(text, label, lo, hi) { /* a whole number, from a decimal such as 5, 5.0 or 5e2 */
    var p = D.parseDecimal(text, label);
    if (p.ok === false) return p;
    var u = p10(p.s);
    if (p.c % u !== 0n) return fail(label + ': \u201c' + String(text).trim().slice(0, 30) + '\u201d is not a whole number.');
    var v = p.c / u;
    if (v < BigInt(lo) || v > BigInt(hi)) return fail(label + ' must be a whole number from ' + fmtE(lo) + ' to ' + fmtE(hi) + '. You entered ' + D.cut(v.toString()) + '.');
    return { ok: true, value: v };
  }
  function isPerfect(x, k) { var r = iroot(x, k); return r ** BigInt(k) === x ? r : null; }

  /* ---- n-th root of c / 10^s to `places` decimal places ---- */
  function rootCalc(c, s, k, places, mode) {
    var neg = c < 0n, mag = abs(c), M = mag * p10(k * places), Dn = p10(s), F = M / Dn, R0 = iroot(F, k), K = BigInt(k);
    var exact = (R0 ** K) * Dn === M, up = false, eff = mode;
    if (!exact) {
      if (eff === 'floor') eff = neg ? 'up' : 'down'; else if (eff === 'ceil') eff = neg ? 'down' : 'up';
      if (eff === 'up') up = true; else if (eff === 'down') up = false;
      else {
        var lhs = ((2n * R0 + 1n) ** K) * Dn, rhs = (1n << K) * M;
        if (rhs > lhs) up = true; else if (rhs < lhs) up = false; else up = eff === 'half-up' ? true : eff === 'half-down' ? false : (R0 & 1n) === 1n;
      }
    }
    var R = up ? R0 + 1n : R0; if (neg) R = -R;
    return { R: R, R0: R0, exact: exact, M: M, Dn: Dn, up: up, neg: neg, tie: !exact && eff.indexOf('half') === 0 && ((2n * R0 + 1n) ** K) * Dn === (1n << K) * M };
  }
  function product(lo, hi) { /* lo * (lo+1) * ... * hi by a balanced product tree */
    if (lo > hi) return 1n; if (lo === hi) return BigInt(lo);
    if (hi - lo < 8) { var r = 1n, i; for (i = lo; i <= hi; i++) r *= BigInt(i); return r; }
    var mid = Math.floor((lo + hi) / 2); return product(lo, mid) * product(mid + 1, hi);
  }
  function legendre(n) { var z = 0, q = Math.floor(n / 5); while (q > 0) { z += q; q = Math.floor(q / 5); } return z; }
  function sameValue(c1, s1, c2, s2) { var s = Math.max(s1, s2); return c1 * p10(s - s1) === c2 * p10(s - s2); }
  function floatInfo(op, ta, tb, ex) {
    var x = Number(ta), z, t;
    if (op === 'fact') { if (!isFinite(x) || x > 100000) return null; z = 1; for (var i = 2; i <= x; i++) { z *= i; if (!isFinite(z)) break; } }
    else if (!isFinite(x)) return null;
    else if (op === 'pow') z = Math.pow(x, Number(tb)); else if (op === 'sq') z = x * x; else if (op === 'sqrt') z = Math.sqrt(x); else if (op === 'cbrt') z = Math.cbrt(x); else z = (x < 0 && Number(tb) % 2 !== 0) ? -Math.pow(-x, 1 / Number(tb)) : Math.pow(x, 1 / Number(tb));
    if (z !== z) return { text: 'NaN', differs: true };
    if (!isFinite(z)) return { text: z > 0 ? 'Infinity' : '-Infinity', differs: true, overflow: true };
    t = String(z); var p = D.parseDecimal(t, 'x'), e = D.parseDecimal(ex, 'x');
    return { text: t, differs: !(p.ok && e.ok && sameValue(p.c, p.s, e.c, e.s)) };
  }

  /* ---- working ---- */
  function powSteps(c, s, e, P, ps, text) {
    var steps = [], bin = e.toString(2), pop = bin.split('').filter(function (x) { return x === '1'; }).length, n = Number(e), A = D.plain(c, s);
    steps.push({ title: 'Step 1. Sign and size', lines: [c < 0n ? (e % 2n === 0n ? 'A negative base with an even exponent gives a positive result.' : 'A negative base with an odd exponent gives a negative result.') : 'A positive base gives a positive result.', 'Ignore the decimal point: A = ' + D.cut(abs(c).toString()) + ' with ' + s + ' decimal place' + (s === 1 ? '' : 's') + '. Then A^' + e + ' has ' + s + ' ' + TIMES + ' ' + e + ' = ' + (s * n) + ' decimal places.'] });
    if (c === 0n || abs(c) === 1n || e === 0n || e === 1n) steps.push({ title: 'Step 2. Special case', lines: [e === 0n ? 'Any number to the power 0 is 1 (0^0 is taken as 1).' : e === 1n ? 'A number to the power 1 is itself.' : 'The whole-number power of 0, 1 or ' + MINUS + '1 is read off directly.'] });
    else {
      var st = { title: 'Step 2. Square and multiply', lines: ['Exponent ' + e + ' in binary is ' + bin + '. Repeated squaring needs ' + (bin.length - 1) + ' squarings and ' + (pop - 1) + ' extra multiplications, not ' + (n - 1) + ' multiplications one after another.'] };
      if (bin.length <= 20 && dig(c) * n <= 400) { var run = abs(c), rows = [['1', 'start with A', D.cut(run.toString())]], i; for (i = 1; i < bin.length; i++) { run = run * run; var act = 'square'; if (bin.charAt(i) === '1') { run = run * abs(c); act = 'square, then multiply by A'; } rows.push([bin.charAt(i), act, D.cut(run.toString())]); } st.table = { head: ['Next bit', 'Action', 'Running value (sizes)'], rows: rows }; }
      else st.lines.push('The running values are too long to list. The final power is calculated exactly.');
      steps.push(st);
    }
    steps.push({ title: 'Step 3. Result', lines: [(c < 0n ? '(' + D.cut(A) + ')' : D.cut(A)) + '^' + e + ' = ' + D.cut(text)] });
    return steps;
  }
  function negSteps(c, s, e, places, mode, Q, exact, den, text) {
    var steps = [];
    steps.push({ title: 'Step 1. Turn the negative power into a reciprocal', lines: ['A^(' + MINUS + e + ') = 1 / A^' + e + '. First A^' + e + ' is calculated exactly: its whole-number part has ' + dig(den) + ' digit' + (dig(den) === 1 ? '' : 's') + ' (A without its point, to the power ' + e + ').', 'A = ' + D.cut(abs(c).toString()) + ' / 10^' + s + ', so A^' + MINUS + e + ' = 10^' + (s * Number(e)) + ' / ' + D.cut(den.toString()) + (c < 0n && e % 2n !== 0n ? ', with a negative sign.' : '.')] });
    steps.push({ title: 'Step 2. Divide to ' + places + ' places', lines: ['The reciprocal is calculated to ' + places + ' decimal places with the rounding mode ' + MODES[mode] + '.', exact ? 'The remainder is 0, so the result ends within ' + places + ' places and is exact.' : 'The remainder is not 0, so the result is rounded.'] });
    steps.push({ title: 'Step 3. Result', lines: [D.cut(D.plain(c, s)) + '^(' + MINUS + e + ')' + (exact ? ' = ' : ' \u2248 ') + D.cut(text)] });
    return steps;
  }
  function rootSteps(c, s, k, places, mode, rc, text, nature) {
    var steps = [], kn = k === 2 ? 'square root' : k === 3 ? 'cube root' : k + '-th root';
    steps.push({ title: 'Step 1. What is asked', lines: ['The ' + kn + ' of A is the number R with R^' + k + ' = A. ' + (rc.neg ? 'A is negative and the index is odd, so the root is negative: the root of |A| with a minus sign.' : 'A is not negative, so the root is not negative.')] });
    steps.push({ title: 'Step 2. Work with whole numbers', lines: ['To get ' + places + ' decimal places, calculate the largest whole number R0 with R0^' + k + ' ' + TIMES + ' 10^' + s + ' at most |A| ' + TIMES + ' 10^' + (k * places) + ' ' + TIMES + ' 10^' + s + '. Here |A| ' + TIMES + ' 10^' + (k * places) + ' (as a whole number over 10^' + s + ') is ' + D.cut(rc.M.toString()) + ' / 10^' + s + '.', 'Newton\u2019s method on whole numbers gives R0 = ' + D.cut(rc.R0.toString()) + '. No floating-point estimate is used.'] });
    var ln = [];
    if (rc.exact) ln.push('R0^' + k + ' reproduces the number exactly, so the root is exact: nothing was rounded.');
    else ln.push('R0^' + k + ' is smaller than the number and (R0 + 1)^' + k + ' is larger, so the root lies between R0 and R0 + 1 and is not exact at ' + places + ' places.', rc.tie ? 'The root is exactly halfway, so the tie rule of ' + MODES[mode] + ' decides.' : 'Rounding mode: ' + MODES[mode] + '. The rounded root is ' + D.cut(text) + '.');
    ln.push(nature);
    steps.push({ title: 'Step 3. Exact or rounded?', lines: ln });
    steps.push({ title: 'Step 4. Result', lines: [(k === 2 ? ROOT : k === 3 ? CBRT : k + '-th root of ') + D.cut(D.plain(c, s)) + (rc.exact ? ' = ' : ' \u2248 ') + D.cut(text)] });
    return steps;
  }
  function factSteps(n, f, z, text) {
    var steps = [], m = Number(n), i;
    steps.push({ title: 'Step 1. Definition', lines: [n + '! = ' + n + ' ' + TIMES + ' ' + (m > 1 ? (m - 1) + ' ' + TIMES + ' \u2026 ' + TIMES + ' 2 ' + TIMES + ' 1' : '1') + '. By definition 0! = 1 and 1! = 1.'] });
    if (m >= 2 && m <= 20) { var run = 1n, rows = []; for (i = 1; i <= m; i++) { run *= BigInt(i); rows.push([String(i), run.toString()]); } steps.push({ title: 'Step 2. Multiply step by step', lines: ['Each row multiplies the previous result by the next whole number.'], table: { head: ['k', 'k!'], rows: rows } }); }
    else steps.push({ title: 'Step 2. Multiply', lines: [m < 2 ? 'There is nothing to multiply.' : 'The product 1 ' + TIMES + ' 2 ' + TIMES + ' \u2026 ' + TIMES + ' ' + n + ' is calculated exactly with a balanced product tree, which keeps the numbers small for as long as possible. The result has ' + dig(f) + ' digits.'] });
    steps.push({ title: 'Step 3. Trailing zeros', lines: ['Each trailing zero comes from a factor 10 = 2 ' + TIMES + ' 5, and there are always more 2s than 5s, so count the 5s (Legendre): ' + (function () { var q = Math.floor(m / 5), t = [], tot = 0; while (q > 0) { t.push(q); tot += q; q = Math.floor(q / 5); } return t.length ? t.join(' + ') + ' = ' + tot : '0'; })() + '. So ' + n + '! ends in ' + z + ' zero' + (z === 1 ? '' : 's') + '.'] });
    steps.push({ title: 'Step 4. Result', lines: [n + '! = ' + D.cut(text)] });
    return steps;
  }

  /* ---- solve ---- */
  function solve(o) {
    o = o || {}; var op = o.op || 'pow', mode = o.mode || 'half-up', zeros = o.zeros || 'trim';
    if (!OPS[op]) return fail('Unknown operation.');
    if (!MODES[mode]) mode = 'half-up'; if (!ZEROS[zeros]) zeros = 'trim';
    var needB = op === 'pow' || op === 'root', usesPlaces = op === 'pow' || op === 'sqrt' || op === 'cbrt' || op === 'root';
    var places = DEF_PLACES;
    if (usesPlaces && o.places !== undefined && o.places !== null && String(o.places).trim() !== '') {
      var ps = String(o.places).trim();
      if (!/^\d+$/.test(ps) || parseInt(ps, 10) > MAX_PLACES) return fail('Decimal places must be a whole number from 0 to ' + fmtE(MAX_PLACES) + '.');
      places = parseInt(ps, 10);
    }
    var pa, c, s, a, e = 0n, k = 2, pbv;
    if (op === 'fact') {
      pa = D.parseDecimal(o.a, 'n'); if (pa.empty) return hint('Type a whole number n, for example 100.'); if (pa.ok === false) return pa;
      var wn = parseWhole(o.a, 'n', 0, MAX_FACT);
      if (wn.ok === false) { if (/whole number from/.test(wn.error) && pa.c < 0n) return fail('Factorial is not defined for negative numbers. Enter a whole number n of 0 or more.'); if (/not a whole number/.test(wn.error)) return fail('Factorial here is for whole numbers only. ' + wn.error); if (pa.c > 0n) return fail('n! with n above ' + fmtE(MAX_FACT) + ' is not calculated here. ' + wn.error + ' The limit keeps the page responsive: ' + fmtE(MAX_FACT) + '! has about 16,326 digits.'); return wn; }
      a = wn.value; c = a; s = 0;
    } else {
      pa = D.parseDecimal(o.a, 'Number A'); if (pa.empty) return hint('Type a number in Number A, for example 123456789.'); if (pa.ok === false) return pa;
      c = pa.c; s = pa.s;
    }
    if (needB) {
      var lbl = op === 'pow' ? 'Exponent' : 'Root index';
      if (D.parseDecimal(o.b, lbl).empty) return hint(op === 'pow' ? 'Type a whole-number exponent, for example 256 or ' + MINUS + '10.' : 'Type a root index, a whole number from 2 to ' + fmtE(MAX_INDEX) + '.');
      pbv = op === 'pow' ? parseWhole(o.b, lbl, -MAX_EXP, MAX_EXP) : parseWhole(o.b, lbl, 2, MAX_INDEX);
      if (pbv.ok === false) { if (op === 'pow' && /not a whole number/.test(pbv.error)) return fail(pbv.error + ' A fractional exponent such as 0.5 is a root: use the root operation (A^(1/n) is the n-th root).'); return pbv; }
      if (op === 'pow') e = pbv.value; else k = Number(pbv.value);
    }
    if (op === 'sqrt') k = 2; if (op === 'cbrt') k = 3;
    if (pa.empty && op !== 'fact') return hint('Type a number in Number A, for example 123456789.');
    if (op === 'fact' && pa.empty) return hint('Type a whole number n, for example 100.');
    var ta = op === 'fact' ? c.toString() : D.plain(c, s), R, Rs, rows = [], steps, verify = [], notes = [], exact = true, extra = {}, an, text, sentence, headline, nature = '', fl, bt = c < 0n ? '(' + D.cut(ta) + ')' : D.cut(ta);
    if (op === 'sq') {
      R = c * c; Rs = 2 * s; steps = powSteps(c, s, 2n, R, Rs, disp(R, Rs, zeros)); steps[1] = { title: 'Step 2. Multiply A by itself', lines: ['A ' + TIMES + ' A, ignoring the point: ' + D.cut(abs(c).toString()) + ' ' + TIMES + ' ' + D.cut(abs(c).toString()) + ' = ' + D.cut(R.toString()) + '. The square has ' + (2 * s) + ' decimal places.'] }; steps[0].lines[0] = 'A square is never negative.';
      verify.push(['Casting out nines, elevens and two large primes agree', PRIMES.every(function (m) { return pm(R, m) === pm(pm(c, m) * pm(c, m), m); })], ['The result divided by A gives A back' + (c === 0n ? ' (skipped, A is 0)' : ''), c === 0n ? R === 0n : (R % c === 0n && R / c === c)], ['The square is not negative', R >= 0n], ['The number of decimal places is 2 ' + TIMES + ' ' + s, Rs === 2 * s]);
    } else if (op === 'pow') {
      var base = abs(c);
      if (e < 0n) {
        if (c === 0n) return fail('0 to a negative power is division by zero, which is undefined.');
        var ae = -e, en = Number(ae);
        if (base > 1n) { var est = Math.floor(en * log10Big(base)) + 1; if (est > MAX_RESULT) return fail(D.cut(ta) + '^' + e + ' needs A^' + ae + ', which would have about ' + fmtE(est) + ' digits. This calculator limits results to ' + fmtE(MAX_RESULT) + ' digits.'); }
        if (s * en > MAX_RESULT) return fail('The scale of ' + D.cut(ta) + '^' + e + ' would need ' + fmtE(s * en) + ' digits. This calculator limits results to ' + fmtE(MAX_RESULT) + ' digits.');
        var den = base ** ae, num = p10(s * en), neg = c < 0n && ae % 2n === 1n, N = (neg ? -1n : 1n) * num * p10(places);
        if (N.toString().length - den.toString().length > MAX_RESULT) return fail('The result would have more than ' + fmtE(MAX_RESULT) + ' digits.');
        R = D.roundDiv(N, den, mode); Rs = places; exact = N % den === 0n;
        var g = gcd(num, den), fn = (neg ? -1n : 1n) * num / g, fd = den / g; extra.exactFraction = fd === 1n ? fn.toString() : fn + '/' + fd; extra.expansion = D.expansion(fn, fd);
        text = disp(R, Rs, zeros); steps = negSteps(c, s, ae, places, mode, R, exact, den, text);
        var E = N - R * den, nearest = mode.indexOf('half') === 0, lo = floorDiv(N, den), ip = abs(num) / den, rem = abs(num) % den, dg = '', i;
        for (i = 0; i < places; i++) { rem *= 10n; dg += (rem / den).toString(); rem %= den; }
        verify.push(['Digit-by-digit long division gives the same ' + places + ' decimal places before rounding', BigInt(ip.toString() + dg) === abs(N) / den], ['The rounded value is one of the two neighbours of the exact reciprocal at ' + places + ' places', exact ? R === lo : (R === lo || R === lo + 1n)], ['The error is ' + (nearest ? 'at most half a unit' : 'less than one unit') + ' in the last place', nearest ? 2n * abs(E) <= den : abs(E) < den], ['Exact only if the reduced fraction ends within ' + places + ' places', exact === (extra.expansion.terminating && extra.expansion.places <= places)]);
        if (R === 0n && !exact) notes.push('The result is smaller than one unit in the last place, so it rounds to 0 at ' + places + ' places. Raise the number of places to see its digits.');
        if (!exact) nature = 'Exact value: ' + D.cut(extra.exactFraction) + (extra.expansion.text ? ' = ' + D.cut(extra.expansion.text) : extra.expansion.terminating ? ', which ends after ' + extra.expansion.places + ' places' : '') + '.';
      } else {
        if (c === 0n && e === 0n) notes.push('0^0 is taken as 1, the usual convention for whole-number powers.');
        var tot = 0; if (base > 1n && e > 1n) tot = Math.floor(Number(e) * log10Big(base)) + 1;
        if (tot > MAX_RESULT + 2) return fail(D.cut(ta) + '^' + e + ' would have about ' + fmtE(tot) + ' digits. This calculator limits results to ' + fmtE(MAX_RESULT) + ' digits so the page cannot freeze.');
        if (s * Number(e) > MAX_RESULT) return fail('The result would need ' + fmtE(s * Number(e)) + ' decimal places. This calculator limits results to ' + fmtE(MAX_RESULT) + ' digits.');
        R = c ** e; Rs = s * Number(e);
        if (Math.max(dig(R), Rs + 1) > MAX_RESULT) return fail(D.cut(ta) + '^' + e + ' has ' + fmtE(Math.max(dig(R), Rs + 1)) + ' digits written out. This calculator limits results to ' + fmtE(MAX_RESULT) + ' digits.');
        text = disp(R, Rs, zeros); steps = powSteps(c, s, e, R, Rs, text);
        verify.push(['The result reduced modulo four primes equals a modular power that never builds the big number', PRIMES.every(function (p) { return pm(R, p) === modPow(c, e, p); })]);
        if (e <= 64n) { var rr = 1n, j; for (j = 0n; j < e; j++) rr *= c; verify.push(['Repeated multiplication gives the same value', rr === R]); }
        var dd = dig(R), ds = dig(c); verify.push(['The digit count is possible for this base and exponent', e === 0n || base <= 1n ? dd === 1 : (dd >= (ds - 1) * Number(e) + 1 && dd <= ds * Number(e))], ['The sign is right (negative only for a negative base and an odd exponent)', R === 0n || (R < 0n) === (c < 0n && (e & 1n) === 1n)], ['The number of decimal places is ' + s + ' ' + TIMES + ' ' + e + ' = ' + Rs, Rs === s * Number(e)]);
      }
    } else if (op === 'fact') {
      R = product(1, Number(a)); Rs = 0; var zc = legendre(Number(a)); text = R.toString(); steps = factSteps(a, R, zc, text);
      var m = Number(a), it = 1n, q; for (q = 2; q <= m; q++) it *= BigInt(q);
      var lg = 0, w; for (w = 2; w <= m; w++) lg += Math.log10(w);
      var tz = R.toString().length - R.toString().replace(/0+$/, '').length;
      verify.push(['Multiplying 1 ' + TIMES + ' 2 ' + TIMES + ' \u2026 ' + TIMES + ' n one by one gives the same value', it === R], ['The number of trailing zeros equals Legendre\u2019s count of factors of 5 (' + zc + ')', tz === zc], ['The digit count agrees with the sum of the logarithms', m < 2 ? dig(R) === 1 : Math.abs(dig(R) - (Math.floor(lg) + 1)) <= 1], ['Reduced modulo a prime above n it equals the product of 1 to n taken modulo that prime', (function () { var P = 1000003n, r = 1n, i; for (i = 2; i <= m; i++) r = r * BigInt(i) % P; return pm(R, P) === r; })()], ['Dividing by n gives (n ' + MINUS + ' 1)!' + (m < 1 ? ' (skipped)' : ''), m < 1 ? R === 1n : R / BigInt(m) === product(1, m - 1) && R % BigInt(m) === 0n]);
      extra.trailingZeros = zc;
    } else { /* roots */
      if (c < 0n && k % 2 === 0) return fail('The ' + (k === 2 ? 'square' : k + '-th') + ' root of a negative number is not a real number. Use a non-negative A' + (k === 2 ? '' : ' or an odd index') + '.');
      if (dig(c) + k * places > MAX_WORK) return fail('This root needs working numbers of about ' + fmtE(dig(c) + k * places) + ' digits (index ' + k + ', ' + places + ' places). The limit is ' + fmtE(MAX_WORK) + '. Lower the places or the index.');
      var rc = rootCalc(c, s, k, places, mode); R = rc.R; Rs = places; exact = rc.exact; text = disp(R, Rs, zeros);
      var g2 = gcd(c, p10(s)), nn = abs(c) / g2, dd2 = p10(s) / g2, r1 = isPerfect(nn, k), r2 = isPerfect(dd2, k), rational = r1 !== null && r2 !== null, ex2 = null;
      if (c === 0n) { rational = true; r1 = 0n; r2 = 1n; }
      if (rational) { ex2 = D.expansion(r1, r2); extra.exactFraction = (c < 0n ? '-' : '') + (r2 === 1n ? r1.toString() : r1 + '/' + r2); extra.expansion = ex2; }
      nature = rational ? (exact ? 'The root is rational: ' + D.cut(extra.exactFraction) + ', so it ends and this result is exact.' : 'The root is rational (' + D.cut(extra.exactFraction) + ') and ends after ' + ex2.places + ' places, so ' + places + ' places is not enough to show it exactly.') : 'The root is irrational: its decimal digits never end and never repeat, so any decimal answer is an approximation.';
      extra.rational = rational; extra.nature = rational ? 'rational' : 'irrational';
      steps = rootSteps(c, s, k, places, mode, rc, text, nature);
      var K = BigInt(k), Dn = rc.Dn;
      verify.push(['Bracket: R0^' + k + ' does not exceed the number and (R0 + 1)^' + k + ' does', (rc.R0 ** K) * Dn <= rc.M && ((rc.R0 + 1n) ** K) * Dn > rc.M], ['The result is R0 or R0 + 1 (in size)', abs(R) === rc.R0 || abs(R) === rc.R0 + 1n], ['Exact only if R0^' + k + ' reproduces the number', exact === ((rc.R0 ** K) * Dn === rc.M)], ['The nature of the root (rational or irrational) agrees with the exactness at ' + places + ' places', exact ? rational && (ex2 === null || ex2.places <= places) : true], ['The root has about ' + Math.ceil(dig(c) / k) + ' digits before the point or fewer', c === 0n || dig(R) <= Math.ceil((dig(c) + k * places) / k) + 1]);
      if (R === 0n && !exact && c !== 0n) notes.push('The root is smaller than one unit in the last place, so it rounds to 0 at ' + places + ' places.');
    }
    if (op !== 'fact' && pa.usedE) notes.push('E-notation was read as an exact decimal: A = ' + D.cut(D.trimPlain(ta)) + '.');
    var rtxt = D.plain(R, Rs); if (nd(rtxt) > MAX_RESULT) return fail('The result would have ' + fmtE(nd(rtxt)) + ' digits. This calculator limits results to ' + fmtE(MAX_RESULT) + ' digits.');
    verify.push(['The result written out and read back is the same number', (function () { var dot = rtxt.indexOf('.'), sc = dot < 0 ? 0 : rtxt.length - dot - 1; return BigInt(rtxt.replace('.', '')) === R && sc === Rs; })()]);
    var verifyOk = verify.every(function (v) { return v[1] === true; });
    an = D.analyse(R, Rs); text = disp(R, Rs, zeros);
    var bdisp = e < 0n ? '(' + MINUS + abs(e) + ')' : String(e), ep = op === 'pow' ? (e < 0n ? e.toString() : e.toString()) : '';
    if (op === 'pow') sentence = bt + '^' + (e < 0n ? '(' + e + ')' : e) + (exact ? ' = ' : ' \u2248 ') + D.cut(text);
    else if (op === 'sq') sentence = bt + '\u00b2 = ' + D.cut(text);
    else if (op === 'fact') sentence = c + '! = ' + D.cut(text);
    else sentence = (k === 2 ? ROOT : k === 3 ? CBRT : k + '-th root of ') + bt + (exact ? ' = ' : ' \u2248 ') + D.cut(text);
    headline = D.cut(text) + (exact ? '' : ' (rounded to ' + places + ' places)');
    var bTxt = needB ? (op === 'pow' ? e.toString() : String(k)) : '';
    fl = floatInfo(op, op === 'fact' ? c.toString() : D.plain(c, s), bTxt, D.plain(R, Rs));
    rows.push([op === 'fact' ? 'n' : 'Number A', D.cut(D.trimPlain(ta)), op === 'fact' ? '' : nd(ta) + ' digit' + (nd(ta) === 1 ? '' : 's') + ', ' + s + ' decimal place' + (s === 1 ? '' : 's')]);
    rows.push(['Operation', OPS[op] + (op === 'pow' || op === 'root' ? '' : ' (' + SYM[op] + ')'), usesPlaces ? (op === 'pow' && e >= 0n ? 'exact' : places + ' decimal places, ' + MODES[mode]) : 'exact']);
    if (needB) rows.push([op === 'pow' ? 'Exponent' : 'Root index', bTxt, '']);
    rows.push([op === 'fact' ? 'n!' : 'Result', D.cut(text), zeros === 'keep' ? 'natural scale: ' + Rs + ' place' + (Rs === 1 ? '' : 's') : 'trailing zeros trimmed']);
    if (extra.exactFraction) rows.push([op === 'pow' ? 'Exact value as a fraction' : 'Exact root as a fraction', D.cut(extra.exactFraction), 'reduced']);
    if (extra.expansion) { var xe = extra.expansion; rows.push(['Exact decimal form', xe.terminating ? (xe.places === 0 ? 'a whole number' : 'terminates after ' + xe.places + ' decimal place' + (xe.places === 1 ? '' : 's')) : (xe.text ? D.cut(xe.text) : 'repeats'), xe.terminating ? (exact ? 'fully shown above' : 'more places are needed to show it all: set the places to ' + xe.places + ' or more') : 'non-terminating, so the result is always rounded']); }
    if (op !== 'pow' && op !== 'sq' && op !== 'fact') rows.push(['Nature of the root', extra.nature, rational0(extra) ? 'a perfect power: its root is a ratio of whole numbers' : 'never ends and never repeats']);
    rows.push(['Digits (before point + after point)', an.digits + ' (' + an.intDigits + ' + ' + an.fracDigits + ')', '']);
    rows.push(['Significant digits', String(an.sigDigits), 'ignoring leading and trailing zeros'], ['Sign', an.sign, ''], ['Scientific notation', an.sci, an.sciExact ? 'exact' : 'rounded to ' + SIG + ' significant digits (half up)' + (exact ? '; the full value is exact' : '; the value itself is rounded to ' + places + ' places')], ['Engineering notation', an.eng, an.sciExact ? 'exact' : 'rounded to ' + SIG + ' significant digits']);
    if (an.digits > 20) { var ds2 = (c0(R) ? '' : abs(R).toString()); rows.push(['First digits', ds2.slice(0, 10), ''], ['Last digits', ds2.slice(-10), 'of the whole number part and any fraction digits written as one string']); }
    if (op === 'fact') rows.push(['Trailing zeros', String(extra.trailingZeros), 'Legendre\u2019s formula']);
    rows.push(['Exactness', exact ? 'Exact' : 'Rounded to ' + places + ' places', exact ? 'no rounding was used' : MODES[mode] + '; ' + (mode.indexOf('half') === 0 ? 'error at most 5\u00d710^-' + (places + 1) : 'error less than 10^-' + places)]);
    if (fl) rows.push(['Same calculation in floating point', fl.text, fl.overflow ? 'floating point overflows here; shown for comparison only, not used here' : fl.differs ? 'differs from the exact result; shown for comparison only, not used here' : 'agrees here; shown for comparison only, not used here']);
    var lines = ['Elecmetric Big Number Calculator, Power, Root & Factorial', 'Operation: ' + OPS[op] + (usesPlaces && !(op === 'pow' && e >= 0n) ? ' (' + places + ' decimal places, ' + MODES[mode] + ')' : ''), (op === 'fact' ? 'n = ' : 'Number A = ') + D.trimPlain(ta)];
    if (needB) lines.push((op === 'pow' ? 'Exponent = ' : 'Root index = ') + bTxt);
    lines.push((op === 'fact' ? 'n! = ' : 'Result = ') + text, 'Exactness = ' + (exact ? 'exact' : 'rounded to ' + places + ' places'));
    if (extra.exactFraction) lines.push('Exact fraction = ' + extra.exactFraction);
    lines.push('Digits = ' + an.digits, 'Scientific notation = ' + an.sci, 'Engineering notation = ' + an.eng);
    var csvr = [['Quantity', 'Value'], ['Operation', OPS[op]], [op === 'fact' ? 'n' : 'Number A', D.trimPlain(ta)]];
    if (needB) csvr.push([op === 'pow' ? 'Exponent' : 'Root index', bTxt]);
    if (usesPlaces && !(op === 'pow' && e >= 0n)) csvr.push(['Decimal places', String(places)], ['Rounding mode', MODES[mode]]);
    csvr.push([op === 'fact' ? 'n!' : 'Result', text], ['Exactness', exact ? 'Exact' : 'Rounded to ' + places + ' places']);
    if (extra.exactFraction) csvr.push(['Exact fraction', extra.exactFraction]);
    csvr.push(['Digits', String(an.digits)], ['Scientific notation', an.sci], ['Engineering notation', an.eng]);
    return { ok: true, op: op, mode: mode, zeros: zeros, places: usesPlaces ? places : null, a: D.trimPlain(ta), b: needB ? bTxt : null, result: text, plainResult: D.plain(R, Rs), exact: exact, rounded: !exact, rational: extra.rational === undefined ? null : extra.rational, exactFraction: extra.exactFraction || null, expansion: extra.expansion || null, trailingZeros: extra.trailingZeros === undefined ? null : extra.trailingZeros,
      floatText: fl ? fl.text : null, floatDiffers: fl ? fl.differs : null, scale: Rs, sentence: sentence, headline: headline, analysis: an, rows: rows, steps: steps, verify: verify, verifyOk: verifyOk, notes: notes, summary: lines.join('\n'),
      csv: csvr.map(function (rw) { return rw.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n') };
  }
  function rational0(x) { return x.rational === true; }
  function c0(R) { return R === 0n; }

  var api = { solve: solve, iroot: iroot, product: product, legendre: legendre, OPS: OPS, SYM: SYM, MODES: MODES, ZEROS: ZEROS, MAX_RESULT: MAX_RESULT, MAX_PLACES: MAX_PLACES, MAX_EXP: MAX_EXP, MAX_FACT: MAX_FACT, MAX_INDEX: MAX_INDEX, MAX_WORK: MAX_WORK, DEF_PLACES: DEF_PLACES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BIGP = api;
})(typeof window !== 'undefined' ? window : this);
