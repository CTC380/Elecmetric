/* Elecmetric Big Number Calculator: exact engine for Mode 02 (Big Decimal Calculator).
   Add, subtract, multiply, divide to a chosen number of decimal places, and compare, on decimal numbers of thousands of digits.
   A decimal is held as a signed BigInt coefficient c and a decimal scale s (value = c / 10^s). The ordinary JavaScript Number never holds a value or a result,
   so 0.1 + 0.2 is exactly 0.3 and nothing is lost to binary floating point. The only use of Number is one clearly labelled comparison row (what floating point would print).
   Input: decimal numbers with an optional sign, grouping commas in the integer part, a decimal point, and E-notation with a positive or negative exponent (1.5e-3, 23E18, .5, 5.).
   The number of digits written out in full (digits before the point plus digits after it) is limited to MAX_DIGITS for an input and MAX_RESULT for a result.
   Division: A / B is calculated to "places" decimal places (0 to MAX_PLACES) with a stated rounding mode. The result is flagged EXACT when nothing was rounded (the quotient terminates within the chosen places)
   and ROUNDED otherwise. The reduced fraction and, where practical, the repeating decimal form are reported so that a rounded result is never mistaken for an exact one.
   Rounding modes (all on the exact quotient, never on an already rounded value): half-up (ties away from zero), half-even, half-down, down (toward zero), up (away from zero), floor, ceil.
   Add, subtract and multiply are always exact. Trailing zeros: "trim" removes them, "keep" shows the natural scale (max of the two scales for + and -, the sum of the scales for x, the chosen places for division).
   Every result is cross-checked by a second route (inverse operation, casting out nines and elevens, digit-by-digit long division, rounding-direction and error-bound tests, text round trip).
   Works in Node (module.exports) and in the browser (global BIGD). */
(function (root) {
  'use strict';
  var MAX_DIGITS = 5000, MAX_RESULT = 20000, MAX_PLACES = 2000, DEF_PLACES = 20, SIG = 10, PERIOD_LIMIT = 200000, PERIOD_SHOW = 150;
  var MINUS = '\u2212', TIMES = '\u00d7', DIVS = '\u00f7';
  var DASHES = ['\u2212', '\u2013', '\u2014', '\u2012'];
  var OPS = { add: '+', sub: MINUS, mul: TIMES, div: DIVS, cmp: 'compare' };
  var OPNAME = { add: 'Addition', sub: 'Subtraction', mul: 'Multiplication', div: 'Division to a set number of places', cmp: 'Comparison' };
  var MODES = { 'half-up': 'Half up (ties away from zero)', 'half-even': 'Half even (banker\u2019s rounding)', 'half-down': 'Half down (ties toward zero)', down: 'Down (toward zero, truncate)', up: 'Up (away from zero)', floor: 'Floor (toward ' + MINUS + 'infinity)', ceil: 'Ceiling (toward +infinity)' };
  var ZEROS = { trim: 'Trim trailing zeros', keep: 'Keep the natural number of places' };

  function abs(x) { return x < 0n ? -x : x; }
  function sgn(x) { return x < 0n ? -1 : x > 0n ? 1 : 0; }
  function p10(n) { return 10n ** BigInt(n); }
  function pm(x, m) { var r = x % m; return r < 0n ? r + m : r; }
  function gcd(x, y) { x = abs(x); y = abs(y); while (y !== 0n) { var t = x % y; x = y; y = t; } return x; }
  function fail(msg) { return { ok: false, error: msg }; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function nd(t) { return String(t).replace(/^-/, '').replace('.', '').length; }
  function cut(t) { t = String(t); var neg = t.charAt(0) === '-', d = neg ? t.slice(1) : t, n = d.replace('.', '').length; return n > 40 ? (neg ? '-' : '') + d.slice(0, 18) + '\u2026' + d.slice(-18) + ' (' + n + ' digits)' : t; }

  /* ---- text of a decimal ---- */
  function plain(c, s) {
    var neg = c < 0n, d = (neg ? -c : c).toString();
    if (s > 0) { d = d.padStart(s + 1, '0'); return (neg ? '-' : '') + d.slice(0, d.length - s) + '.' + d.slice(d.length - s); }
    return (neg ? '-' : '') + d;
  }
  function trimPlain(t) { return t.indexOf('.') >= 0 ? t.replace(/0+$/, '').replace(/\.$/, '') : t; }
  function disp(c, s, zeros) { var t = plain(c, s); return zeros === 'keep' ? t : trimPlain(t); }
  function group(t, sep) {
    t = String(t); var neg = t.charAt(0) === '-'; if (neg) t = t.slice(1);
    var dot = t.indexOf('.'), ip = dot < 0 ? t : t.slice(0, dot), rest = dot < 0 ? '' : t.slice(dot);
    if (!/^\d+$/.test(ip)) return (neg ? '-' : '') + t;
    var out = '', i = ip.length; while (i > 3) { out = sep + ip.slice(i - 3, i) + out; i -= 3; }
    return (neg ? '-' : '') + ip.slice(0, i) + out + rest;
  }

  /* ---- parsing ---- */
  function parseDecimal(text, label) {
    var s = String(text === undefined || text === null ? '' : text);
    DASHES.forEach(function (c) { s = s.split(c).join('-'); });
    s = s.replace(/[\u00a0\u2009\u202f\s_]+/g, '');
    if (s === '') return { ok: false, empty: true };
    var shown = '\u201c' + String(text).trim().slice(0, 30) + '\u201d';
    if (s.indexOf(',') >= 0) {
      if (!/^[+-]?\d{1,3}(,\d{3})+(\.\d*)?([eE][+-]?\d+)?$/.test(s)) return fail(label + ': commas must group the whole-number digits in threes, as in 1,234,567.5. Remove the commas or fix the grouping.');
      s = s.split(',').join('');
    }
    var m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);
    if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) return fail(label + ': ' + shown + ' is not a number. Use digits with an optional decimal point, a + or - sign, grouping commas, or E-notation such as 1.5e-3.');
    var ex = 0;
    if (m[4] !== undefined) {
      if (m[4].replace(/^[+-]/, '').replace(/^0+/, '').length > 7) return fail(label + ': the exponent in ' + shown + ' is too large.');
      ex = parseInt(m[4], 10);
    }
    var frac = m[3] || '', digs = (m[2] || '') + frac, sig = digs.replace(/^0+/, ''), s0 = frac.length - ex, expLen;
    if (sig === '') expLen = 1 + Math.max(0, s0); else if (s0 >= 0) expLen = Math.max(sig.length, s0 + 1); else expLen = sig.length - s0;
    if (expLen > MAX_DIGITS) return fail(label + ' would have ' + expLen.toLocaleString('en-US') + ' digits written out in full. A number can have at most ' + MAX_DIGITS.toLocaleString('en-US') + '.');
    var c = BigInt(digs === '' ? '0' : digs), sc = s0;
    if (s0 < 0) { c = c * p10(-s0); sc = 0; }
    if (m[1] === '-' && c !== 0n) c = -c;
    return { ok: true, c: c, s: sc, text: plain(c, sc), usedE: m[4] !== undefined };
  }

  /* ---- rounding of N / D (D > 0) to a whole number ---- */
  function roundDiv(N, D, mode) {
    var qt = N / D, rm = N % D;
    if (rm === 0n) return qt;
    var sg = N < 0n ? -1n : 1n, c2 = 2n * abs(rm), cmp = c2 < D ? -1 : c2 > D ? 1 : 0;
    switch (mode) {
      case 'down': return qt;
      case 'up': return qt + sg;
      case 'floor': return N < 0n ? qt - 1n : qt;
      case 'ceil': return N > 0n ? qt + 1n : qt;
      case 'half-down': return cmp > 0 ? qt + sg : qt;
      case 'half-even': return cmp > 0 ? qt + sg : cmp < 0 ? qt : ((qt & 1n) === 0n ? qt : qt + sg);
      default: return cmp >= 0 ? qt + sg : qt;
    }
  }
  function floorDiv(N, D) { var r = ((N % D) + D) % D; return (N - r) / D; }

  /* ---- scientific and engineering notation of c / 10^s, rounded half up to SIG significant digits ---- */
  function stripZ(t) { return t.replace(/\.?0+$/, ''); }
  function notation(c, s) {
    if (c === 0n) return { sci: '0', eng: '0', exact: true };
    var ds = abs(c).toString(), e = ds.length - 1, exact = true, m;
    if (ds.length <= SIG) m = ds + new Array(SIG - ds.length + 1).join('0');
    else {
      var head = BigInt(ds.slice(0, SIG)); exact = /^0*$/.test(ds.slice(SIG));
      if (ds.charCodeAt(SIG) >= 53) head += 1n;
      m = head.toString(); if (m.length > SIG) { m = m.slice(0, SIG); e += 1; }
    }
    e -= s;
    var neg = c < 0n ? '-' : '', e3 = e - (((e % 3) + 3) % 3), lead = e - e3 + 1;
    return { sci: neg + m.charAt(0) + stripZ('.' + m.slice(1)) + '\u00d710^' + e, eng: neg + m.slice(0, lead) + stripZ('.' + m.slice(lead)) + '\u00d710^' + e3, exact: exact };
  }
  function analyse(c, s) {
    var t = trimPlain(plain(c, s)).replace(/^-/, ''), dot = t.indexOf('.'), ip = dot < 0 ? t : t.slice(0, dot), fp = dot < 0 ? '' : t.slice(dot + 1);
    var all = (ip + fp).replace(/^0+/, ''), sig = all.replace(/0+$/, '').length, nt = notation(c, s);
    return { text: (c < 0n ? '-' : '') + t, digits: ip.length + fp.length, intDigits: ip.length, fracDigits: fp.length, sigDigits: sig, sign: c < 0n ? 'negative' : c > 0n ? 'positive' : 'zero', isInteger: fp === '', sci: nt.sci, eng: nt.eng, sciExact: nt.exact };
  }

  /* ---- reduced fraction, terminating or repeating form ---- */
  function orderTen(d) { var r = 10n % d, k = 1; while (r !== 1n && k < PERIOD_LIMIT) { r = r * 10n % d; k++; } return r === 1n ? k : null; }
  function expansion(n, d) { /* n/d reduced, d > 0 */
    var fn = n, fd = d, a = 0, b = 0, rest = fd;
    while (rest % 2n === 0n) { rest /= 2n; a++; }
    while (rest % 5n === 0n) { rest /= 5n; b++; }
    var pre = Math.max(a, b);
    if (rest === 1n) return { terminating: true, places: fd === 1n ? 0 : pre, pre: pre, period: 0, text: null };
    var period = abs(rest).toString().length <= 30 ? orderTen(rest) : null, text = null;
    if (period !== null && pre + period <= PERIOD_SHOW) {
      var an = abs(fn), ip = an / fd, r = an % fd, ds = '', i;
      for (i = 0; i < pre + period; i++) { r *= 10n; ds += (r / fd).toString(); r %= fd; }
      text = (fn < 0n ? '-' : '') + ip.toString() + '.' + ds.slice(0, pre) + '(' + ds.slice(pre) + ')';
    }
    return { terminating: false, places: null, pre: pre, period: period, text: text };
  }

  /* ---- working ---- */
  function lineUp(ca, sa, cb, sb, s, isSub) {
    var A = plain(ca, s - sa === 0 ? sa : sa), B = plain(cb, sb);
    return { A: A, B: B };
  }
  function addSteps(ca, sa, cb, sb, s, r, zeros, isSub) {
    var steps = [], aa = ca * p10(s - sa), bb = cb * p10(s - sb), A = plain(aa, s), B = plain(bb, s), nb = isSub ? -bb : bb;
    var l1 = ['Write both numbers with the same number of decimal places, ' + s + '. Pad with zeros on the right; this does not change a value. Now each number is a whole count of units of 10^-' + s + '.'];
    if (isSub) l1.push('A ' + MINUS + ' B is calculated as A + (' + MINUS + 'B).');
    var st = { title: 'Step 1. Line up the decimal points', lines: l1 };
    if (nd(A) <= 40 && nd(B) <= 40) st.table = { head: ['', 'With ' + s + ' decimal places', 'As a whole number (units of 10^-' + s + ')'], rows: [['A', A, aa.toString()], [isSub ? '\u2212B' : 'B', isSub ? plain(-bb, s) : B, nb.toString()]] };
    steps.push(st);
    var same = sgn(aa) === sgn(nb) || aa === 0n || nb === 0n, ln = [];
    if (aa === 0n || nb === 0n) ln.push('One of the numbers is 0, so the sum is the other number.');
    else if (same) ln.push('Both whole numbers are ' + (aa < 0n ? 'negative' : 'positive') + ', so add the sizes and keep the ' + (aa < 0n ? 'negative' : 'positive') + ' sign.');
    else ln.push('The signs differ, so subtract the smaller size from the larger size. The result has the sign of the number with the larger size.');
    ln.push(cut(aa.toString()) + ' + ' + (nb < 0n ? '(' + cut(nb.toString()) + ')' : cut(nb.toString())) + ' = ' + cut(r.toString()) + '.');
    steps.push({ title: 'Step 2. Add the whole numbers', lines: ln });
    steps.push({ title: 'Step 3. Put the decimal point back', lines: ['Divide by 10^' + s + ', that is, count ' + s + ' places from the right: ' + cut(plain(r, s)) + '.', zeros === 'keep' ? 'The ' + s + ' places are kept as they are.' : 'Trailing zeros after the point do not change the value and are removed: ' + cut(trimPlain(plain(r, s))) + '.'] });
    return steps;
  }
  function mulSteps(ca, sa, cb, sb, r, zeros) {
    var s = sa + sb, steps = [];
    steps.push({ title: 'Step 1. Sign', lines: [ca === 0n || cb === 0n ? 'One factor is 0, so the product is 0.' : 'Same signs give a positive product, different signs a negative one. Here the product is ' + (sgn(ca) * sgn(cb) < 0 ? 'negative' : 'positive') + '.'] });
    steps.push({ title: 'Step 2. Ignore the decimal points and multiply the whole numbers', lines: ['A without its point is ' + cut(abs(ca).toString()) + ' (' + sa + ' decimal place' + (sa === 1 ? '' : 's') + '). B without its point is ' + cut(abs(cb).toString()) + ' (' + sb + ' decimal place' + (sb === 1 ? '' : 's') + ').', cut(abs(ca).toString()) + ' ' + TIMES + ' ' + cut(abs(cb).toString()) + ' = ' + cut(abs(r).toString()) + '.'] });
    steps.push({ title: 'Step 3. Count the decimal places', lines: [sa + ' + ' + sb + ' = ' + s + ' decimal places in the product, so put the point ' + s + ' places from the right: ' + cut(plain(r, s)) + '.', zeros === 'keep' ? 'The ' + s + ' places are kept as they are.' : 'Trailing zeros after the point are removed: ' + cut(trimPlain(plain(r, s))) + '.'] });
    return steps;
  }
  function divSteps(ca, sa, cb, sb, places, mode, Q, N, D, exactQ, zeros) {
    var steps = [], M = abs(ca) * p10(sb), Dw = abs(cb) * p10(sa);
    steps.push({ title: 'Step 1. Turn the division into whole numbers', lines: ['A = ' + cut(abs(ca).toString()) + ' / 10^' + sa + ' and B = ' + cut(abs(cb).toString()) + ' / 10^' + sb + ', so A ' + DIVS + ' B = (' + cut(abs(ca).toString()) + ' ' + TIMES + ' 10^' + sb + ') ' + DIVS + ' (' + cut(abs(cb).toString()) + ' ' + TIMES + ' 10^' + sa + ').', 'Sizes: ' + cut(M.toString()) + ' ' + DIVS + ' ' + cut(Dw.toString()) + '. The sign is handled at the end: ' + (ca === 0n ? 'A is 0.' : sgn(ca) * sgn(cb) < 0 ? 'the signs differ, so the quotient is negative.' : 'the quotient is positive.')] });
    var ml = M.toString().length;
    if (places <= 25 && Dw.toString().length <= 30 && ml <= 60) {
      var ip = M / Dw, r = M % Dw, rows = [['0', 'integer part', M.toString(), ip.toString(), r.toString()]], i, cur, dg;
      for (i = 1; i <= places + 1; i++) { cur = r * 10n; dg = cur / Dw; r = cur % Dw; rows.push([String(i), 'next digit' + (i === places + 1 ? ' (rounding digit)' : ''), cur.toString(), dg.toString(), r.toString()]); }
      steps.push({ title: 'Step 2. Long division, one digit at a time', lines: ['Divide ' + M + ' by ' + Dw + ' for the integer part, then bring down a zero (multiply the remainder by 10) for each decimal place. One extra digit shows how to round.'], table: { head: ['Place', 'Meaning', 'Dividend', 'Digit', 'Remainder'], rows: rows } });
    } else steps.push({ title: 'Step 2. Divide to ' + places + ' places', lines: ['Too long to list digit by digit. The quotient is calculated exactly as the whole number ' + cut(abs(N).toString()) + ' ' + DIVS + ' ' + cut(D.toString()) + ' (the dividend is multiplied by 10^' + places + ' so the whole-number quotient counts units of 10^-' + places + ').'] });
    var rm = abs(N) % D, ln = [];
    if (rm === 0n) ln.push('The remainder is 0, so the quotient ends within ' + places + ' decimal place' + (places === 1 ? '' : 's') + ' and is exact. Nothing was rounded.');
    else { var c2 = 2n * rm; ln.push('The part left over is ' + (c2 < D ? 'less than half' : c2 > D ? 'more than half' : 'exactly half') + ' of one unit in the last place, so the quotient is not exact and is rounded.'); ln.push('Rounding mode: ' + MODES[mode] + '. The rounded quotient is ' + cut(plain(Q, places)) + '.'); }
    steps.push({ title: 'Step 3. Exact or rounded?', lines: ln });
    steps.push({ title: 'Step 4. Result', lines: [cut(plain(ca, sa)) + ' ' + DIVS + ' ' + cut(plain(cb, sb)) + (exactQ ? ' = ' : ' \u2248 ') + cut(disp(Q, places, zeros)) + (exactQ ? ' (exact)' : ' (rounded to ' + places + ' places)')] });
    return steps;
  }
  function cmpSteps(ca, sa, cb, sb, s, ord) {
    var aa = ca * p10(s - sa), bb = cb * p10(s - sb), steps = [];
    steps.push({ title: 'Step 1. Line up the decimal points', lines: ['Pad both numbers to ' + s + ' decimal places: ' + cut(plain(aa, s)) + ' and ' + cut(plain(bb, s)) + '. Zeros added on the right do not change a value, so 0.10 and 0.1 are equal.'] });
    steps.push({ title: 'Step 2. Compare as whole numbers', lines: [cut(aa.toString()) + ' and ' + cut(bb.toString()) + ': A is ' + (ord < 0 ? 'less than' : ord > 0 ? 'greater than' : 'equal to') + ' B.'] });
    steps.push({ title: 'Step 3. Difference', lines: ['|A ' + MINUS + ' B| = ' + cut(trimPlain(plain(abs(aa - bb), s))) + '.'] });
    return steps;
  }

  /* ---- verification helpers ---- */
  var PRIMES = [9n, 11n, 1000003n];
  function checkMods(r, f) { return PRIMES.every(function (m) { return pm(r, m) === pm(f(m), m); }); }
  function parseBack(t) { var p = parseDecimal(t, 'x'); return p.ok ? p : null; }
  function sameValue(c1, s1, c2, s2) { var s = Math.max(s1, s2); return c1 * p10(s - s1) === c2 * p10(s - s2); }
  function strCmp(A, B, s) { /* compare two numbers written with the same s places, by their text only */
    var na = A.charAt(0) === '-', nb = B.charAt(0) === '-', a = na ? A.slice(1) : A, b = nb ? B.slice(1) : B, za = /^[0.]*$/.test(a), zb = /^[0.]*$/.test(b);
    if (za && zb) return 0; if (za) return nb ? 1 : -1; if (zb) return na ? -1 : 1;
    if (na !== nb) return na ? -1 : 1;
    var ia = a.split('.')[0].replace(/^0+/, ''), ib = b.split('.')[0].replace(/^0+/, ''), m;
    if (ia.length !== ib.length) m = ia.length < ib.length ? -1 : 1; else m = a.replace('.', '') === b.replace('.', '') ? 0 : (a.replace('.', '') < b.replace('.', '') ? -1 : 1);
    return na ? -m : m;
  }
  function floatInfo(ta, tb, op, exactText) {
    var x = Number(ta), y = Number(tb), z;
    if (!isFinite(x) || !isFinite(y)) return null;
    z = op === 'add' ? x + y : op === 'sub' ? x - y : op === 'mul' ? x * y : (y === 0 ? NaN : x / y);
    if (!isFinite(z)) return null;
    var t = String(z), p = parseDecimal(t, 'x'), ex = parseDecimal(exactText, 'x');
    return { text: t, differs: !(p.ok && ex.ok && sameValue(p.c, p.s, ex.c, ex.s)) };
  }

  /* ---- solve ---- */
  function solve(o) {
    o = o || {}; var op = o.op || 'add', mode = o.mode || 'half-up', zeros = o.zeros || 'trim';
    if (!OPS[op]) return fail('Unknown operation.');
    if (!MODES[mode]) mode = 'half-up';
    if (!ZEROS[zeros]) zeros = 'trim';
    var pa = parseDecimal(o.a, 'Number A');
    if (pa.ok === false && !pa.empty) return pa;
    var pb = parseDecimal(o.b, 'Number B');
    if (pb.ok === false && !pb.empty) return pb;
    if (pa.empty) return hint('Type a number in Number A, for example 0.1 or 1.5e-3.');
    if (pb.empty) return hint('Type a number in Number B, for example 0.2.');
    var places = DEF_PLACES;
    if (op === 'div' && o.places !== undefined && o.places !== null && String(o.places).trim() !== '') {
      var ps = String(o.places).trim();
      if (!/^\d+$/.test(ps) || parseInt(ps, 10) > MAX_PLACES) return fail('Decimal places must be a whole number from 0 to ' + MAX_PLACES.toLocaleString('en-US') + '.');
      places = parseInt(ps, 10);
    }
    var ca = pa.c, sa = pa.s, cb = pb.c, sb = pb.s, steps, verify = [], notes = [], rows = [], r, rs, exact = true, sentence, headline, extra = {}, an, ord = null, diff = null, lines = [], resText;
    var s, aa, bb;
    if (op === 'add' || op === 'sub') {
      s = Math.max(sa, sb); aa = ca * p10(s - sa); bb = cb * p10(s - sb); r = op === 'add' ? aa + bb : aa - bb; rs = s;
      steps = addSteps(ca, sa, cb, sb, s, r, zeros, op === 'sub');
      var nb2 = op === 'add' ? bb : -bb;
      verify.push(['(A ' + (op === 'add' ? '+' : MINUS) + ' B) ' + (op === 'add' ? MINUS : '+') + ' B gives A back, calculated with exact whole numbers', op === 'add' ? r - bb === aa : r + bb === aa]);
      verify.push(['Casting out nines, elevens and a seven-digit prime agree', checkMods(r, function (m) { return pm(aa, m) + pm(nb2, m); })]);
      verify.push(['The size of the result lies between ||A| ' + MINUS + ' |B|| and |A| + |B|', abs(r) >= abs(abs(aa) - abs(bb)) && abs(r) <= abs(aa) + abs(bb)]);
    } else if (op === 'mul') {
      r = ca * cb; rs = sa + sb;
      steps = mulSteps(ca, sa, cb, sb, r, zeros);
      verify.push(['Casting out nines, elevens and a seven-digit prime agree', checkMods(r, function (m) { return pm(ca, m) * pm(cb, m); })]);
      verify.push(['Dividing the product by A gives B back' + (ca === 0n ? ' (skipped, A is 0)' : ''), ca === 0n ? r === 0n : (r % ca === 0n && r / ca === cb)]);
      var da = abs(ca).toString().length, db = abs(cb).toString().length;
      verify.push(['The number of decimal places is ' + sa + ' + ' + sb + ' = ' + rs + ' and the digit count is possible', ca === 0n || cb === 0n ? r === 0n : (abs(r).toString().length >= da + db - 1 && abs(r).toString().length <= da + db)]);
      verify.push(['The sign is right (negative only when exactly one factor is negative)', r === 0n || (r < 0n) === (sgn(ca) * sgn(cb) < 0)]);
    } else if (op === 'div') {
      if (cb === 0n) return fail('Division by zero is undefined. Enter a Number B that is not 0.');
      var N = ca * p10(sb + places), D = cb * p10(sa);
      if (D < 0n) { N = -N; D = -D; }
      var qd = N.toString().length - D.toString().length; if (qd > MAX_RESULT) return fail('The quotient would have about ' + qd.toLocaleString('en-US') + ' digits. This calculator limits results to ' + MAX_RESULT.toLocaleString('en-US') + ' digits.');
      r = roundDiv(N, D, mode); rs = places;
      var E = N - r * D; exact = E === 0n;
      var fnum = ca * p10(sb), fden = cb * p10(sa), g = gcd(fnum, fden); if (g === 0n) g = 1n;
      fnum /= g; fden /= g; if (fden < 0n) { fnum = -fnum; fden = -fden; }
      var exf = fden === 1n ? fnum.toString() : fnum + '/' + fden, ep = expansion(fnum, fden);
      extra.exactFraction = exf; extra.expansion = ep;
      steps = divSteps(ca, sa, cb, sb, places, mode, r, N, D, exact, zeros);
      /* checks */
      var Mn = abs(ca) * p10(sb), Dw = abs(cb) * p10(sa), ipart = Mn / Dw, rem = Mn % Dw, dg = '', i;
      for (i = 0; i < places; i++) { rem *= 10n; dg += (rem / Dw).toString(); rem %= Dw; }
      verify.push(['Digit-by-digit long division gives the same ' + places + ' decimal places before rounding', BigInt(ipart.toString() + dg) === abs(N) / D]);
      var lo = floorDiv(N, D), nearest = mode.indexOf('half') === 0, dirOk;
      if (mode === 'down') dirOk = abs(r * D) <= abs(N); else if (mode === 'up') dirOk = abs(r * D) >= abs(N); else if (mode === 'floor') dirOk = r * D <= N; else if (mode === 'ceil') dirOk = r * D >= N; else dirOk = true;
      verify.push(['The rounded value is one of the two neighbours of the exact quotient at ' + places + ' places', exact ? r === lo : (r === lo || r === lo + 1n)]);
      verify.push(['The error is ' + (nearest ? 'at most half a unit' : 'less than one unit') + ' in the last place and the direction follows the rounding mode', (nearest ? 2n * abs(E) <= D : abs(E) < D) && dirOk]);
      verify.push(['Exact only if the reduced fraction ends within ' + places + ' places (denominator of the form 2^a 5^b with max(a, b) at most ' + places + ')', exact === (ep.terminating && ep.places <= places)]);
      if (r === 0n && !exact) notes.push('The quotient is smaller than one unit in the last place, so it rounds to 0 at ' + places + ' places. Raise the number of places to see its digits.');
    } else { /* cmp */
      s = Math.max(sa, sb); aa = ca * p10(s - sa); bb = cb * p10(s - sb);
      ord = aa < bb ? -1 : aa > bb ? 1 : 0; diff = abs(aa - bb); r = diff; rs = s;
      steps = cmpSteps(ca, sa, cb, sb, s, ord);
      verify.push(['Subtracting gives the same order (the sign of A ' + MINUS + ' B)', sgn(aa - bb) === ord]);
      verify.push(['Comparing the digit strings of the aligned numbers gives the same order', strCmp(plain(aa, s), plain(bb, s), s) === ord]);
      verify.push(['The smaller number plus the difference gives the larger number', (aa < bb ? aa : bb) + diff === (aa < bb ? bb : aa)]);
    }
    /* text of the result */
    if (op === 'cmp') resText = (ord < 0 ? 'A < B' : ord > 0 ? 'A > B' : 'A = B');
    else resText = disp(r, rs, zeros);
    var numC = r, numS = rs; an = analyse(numC, numS);
    if (op !== 'cmp') {
      verify.push(['The result written out and read back is the same number', (function () { var t = plain(r, rs), dot = t.indexOf('.'), sc = dot < 0 ? 0 : t.length - dot - 1; return BigInt(t.replace('.', '')) === r && sc === rs; })()]);
      var rtxt = plain(r, rs); if (rtxt.replace(/^-/, '').replace('.', '').length > MAX_RESULT) return fail('The result would have ' + rtxt.replace(/^-/, '').replace('.', '').length.toLocaleString('en-US') + ' digits. This calculator limits results to ' + MAX_RESULT.toLocaleString('en-US') + ' digits.');
    }
    var verifyOk = verify.every(function (v) { return v[1] === true; });
    var ta = plain(ca, sa), tb = plain(cb, sb), sym = OPS[op], bt = cb < 0n ? '(' + cut(tb) + ')' : cut(tb);
    if (op === 'cmp') { sentence = cut(ta) + ' ' + (ord < 0 ? '<' : ord > 0 ? '>' : '=') + ' ' + bt; headline = resText + ', difference ' + cut(trimPlain(plain(diff, rs))); }
    else if (op === 'div') { sentence = cut(ta) + ' ' + DIVS + ' ' + bt + (exact ? ' = ' : ' \u2248 ') + cut(resText); headline = cut(resText) + (exact ? ' (exact)' : ' (rounded to ' + places + ' places)'); }
    else { sentence = cut(ta) + ' ' + sym + ' ' + bt + ' = ' + cut(resText); headline = cut(resText); }
    if (pa.usedE || pb.usedE) notes.push('E-notation inputs were read as exact decimals: A = ' + cut(trimPlain(ta)) + ', B = ' + cut(trimPlain(tb)) + '.');
    var fl = op === 'cmp' ? null : floatInfo(ta, tb, op, plain(r, rs));
    rows.push(['Number A', cut(ta), (nd(ta) + ' digit' + (nd(ta) === 1 ? '' : 's')) + ', ' + sa + ' decimal place' + (sa === 1 ? '' : 's')]);
    rows.push(['Operation', OPNAME[op] + (op === 'cmp' ? '' : ' (' + sym + ')'), op === 'div' ? places + ' decimal place' + (places === 1 ? '' : 's') + ', ' + MODES[mode] : '']);
    rows.push(['Number B', cut(tb), (nd(tb) + ' digit' + (nd(tb) === 1 ? '' : 's')) + ', ' + sb + ' decimal place' + (sb === 1 ? '' : 's')]);
    if (op === 'cmp') { rows.push(['Order', resText, '']); rows.push(['Difference |A \u2212 B|', cut(trimPlain(plain(diff, rs))), 'exact']); }
    else { rows.push([op === 'div' ? 'Quotient' : 'Result', cut(resText), zeros === 'keep' ? 'natural scale: ' + rs + ' place' + (rs === 1 ? '' : 's') : 'trailing zeros trimmed']); }
    if (op === 'div') {
      rows.push(['Exact value as a fraction', cut(extra.exactFraction), 'reduced']);
      var ep2 = extra.expansion;
      if (ep2.terminating) rows.push(['Exact decimal form', ep2.places === 0 ? 'a whole number' : 'terminates after ' + ep2.places + ' decimal place' + (ep2.places === 1 ? '' : 's'), exact ? 'fully shown above' : 'more places are needed to show it all: set the places to ' + ep2.places + ' or more']);
      else rows.push(['Exact decimal form', ep2.text ? cut(ep2.text) : (ep2.period ? 'repeats every ' + ep2.period + ' digits' : 'repeats, with a period too long to list'), 'non-terminating, so the result is always rounded' + (ep2.period ? '; period ' + ep2.period + ', starts after ' + ep2.pre + ' place' + (ep2.pre === 1 ? '' : 's') : '')]);
    }
    if (op !== 'cmp' || true) {
      rows.push(['Digits (before point + after point)', an.digits + ' (' + an.intDigits + ' + ' + an.fracDigits + ')', op === 'cmp' ? 'of the difference' : '']);
      rows.push(['Significant digits', String(an.sigDigits), 'ignoring leading and trailing zeros']);
      rows.push(['Sign', an.sign, '']);
      rows.push(['Scientific notation', an.sci, an.sciExact ? 'exact' : 'rounded to ' + SIG + ' significant digits (half up)' + (op === 'div' && !exact ? '; the quotient itself is rounded to ' + places + ' places' : '; the full value is exact')]);
      rows.push(['Engineering notation', an.eng, an.sciExact ? 'exact' : 'rounded to ' + SIG + ' significant digits']);
    }
    rows.push(['Exactness', op === 'div' ? (exact ? 'Exact' : 'Rounded to ' + places + ' places') : 'Exact', op === 'div' ? (exact ? 'no rounding was used' : MODES[mode] + '; ' + (mode.indexOf('half') === 0 ? 'error at most 5\u00d710^-' + (places + 1) : 'error less than 10^-' + places)) : 'no rounding was used']);
    if (fl) rows.push(['Same calculation in floating point', fl.text, fl.differs ? 'differs from the exact result; shown for comparison only, not used here' : 'agrees here; shown for comparison only, not used here']);
    lines = ['Elecmetric Big Number Calculator, Big Decimal Calculator', 'Operation: ' + OPNAME[op] + (op === 'div' ? ' (' + places + ' decimal places, ' + MODES[mode] + ')' : ''), 'Number A = ' + trimPlain(ta) + (zeros === 'keep' ? '' : ''), 'Number B = ' + trimPlain(tb)];
    if (op === 'cmp') lines.push('Order = ' + resText, 'Difference = ' + trimPlain(plain(diff, rs)));
    else lines.push((op === 'div' ? 'Quotient = ' : 'Result = ') + resText, 'Exactness = ' + (op === 'div' && !exact ? 'rounded to ' + places + ' places' : 'exact'));
    if (op === 'div') lines.push('Exact fraction = ' + extra.exactFraction);
    lines.push('Digits = ' + an.digits + ' (' + an.intDigits + ' before the point, ' + an.fracDigits + ' after)', 'Scientific notation = ' + an.sci, 'Engineering notation = ' + an.eng);
    var csvr = [['Quantity', 'Value'], ['Operation', OPNAME[op]], ['Number A', trimPlain(ta)], ['Number B', trimPlain(tb)]];
    if (op === 'div') csvr.push(['Decimal places', String(places)], ['Rounding mode', MODES[mode]]);
    csvr.push(op === 'cmp' ? ['Order', resText] : [op === 'div' ? 'Quotient' : 'Result', resText]);
    if (op === 'cmp') csvr.push(['Difference', trimPlain(plain(diff, rs))]); else csvr.push(['Exactness', op === 'div' && !exact ? 'Rounded to ' + places + ' places' : 'Exact']);
    if (op === 'div') csvr.push(['Exact fraction', extra.exactFraction]);
    csvr.push(['Digits', String(an.digits)], ['Scientific notation', an.sci], ['Engineering notation', an.eng]);
    return { ok: true, op: op, mode: mode, zeros: zeros, places: op === 'div' ? places : null, a: trimPlain(ta), b: trimPlain(tb), result: resText, plainResult: op === 'cmp' ? trimPlain(plain(diff, rs)) : plain(r, rs), exact: exact, rounded: !exact, order: ord, difference: diff === null ? null : trimPlain(plain(diff, rs)),
      exactFraction: extra.exactFraction === undefined ? null : extra.exactFraction, expansion: extra.expansion || null, floatText: fl ? fl.text : null, floatDiffers: fl ? fl.differs : null, scale: rs,
      sentence: sentence, headline: headline, analysis: an, rows: rows, steps: steps, verify: verify, verifyOk: verifyOk, notes: notes, summary: lines.join('\n'),
      csv: csvr.map(function (rw) { return rw.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n') };
  }

  var api = { solve: solve, parseDecimal: parseDecimal, roundDiv: roundDiv, notation: notation, analyse: analyse, plain: plain, trimPlain: trimPlain, group: group, cut: cut, expansion: expansion, OPS: OPS, OPNAME: OPNAME, MODES: MODES, ZEROS: ZEROS,
    MAX_DIGITS: MAX_DIGITS, MAX_RESULT: MAX_RESULT, MAX_PLACES: MAX_PLACES, DEF_PLACES: DEF_PLACES, SIG: SIG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BIGD = api;
})(typeof window !== 'undefined' ? window : this);
