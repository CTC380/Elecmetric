/* Elecmetric Scientific Notation Calculator, Mode 02: Scientific Arithmetic. Engine: one file, no DOM.
   Uses the Mode 01 engine (tools/sn_conv_engine.js, global SciNotation in the page) for reading numbers and for the five output forms.

   Operations: add, sub, mul, div, pow (whole-number exponent), sqrt, recip (1/x), square. Operands are typed in any Mode 01 form (4700, 4.7e3, 2 x 10^3, 4.7k).
   Numerical policy
     Numbers are exact: sign x integer (BigInt) x 10^x, so no floating point is used. Addition, subtraction, multiplication, whole-number powers and perfect
     squares are EXACT at any size up to 1000 result digits. Division, reciprocal and square root are exact when they terminate (8e6 / 2e2 = 4e4, sqrt(9e6) = 3e3);
     otherwise they are computed from the exact digits to the requested significant figures (default 15), truncated first and then rounded half-up once, which is
     the same as rounding the true value (a digit of 5 or more at the cut means at least half), and the result is labelled as rounded.
     A result of more than 1000 digits is treated the same way (not exact, rounded). Limits: a power exponent of -1000 to 1000, a result exponent within +-100000.
     Errors are returned, never thrown, with the field that caused them: division by zero, 0 to a negative power, square root of a negative number.
   Every result is checked by the inverse operation in exact arithmetic where the result is exact (or against the rounding tolerance where not) and against a
   double-precision calculation where the result is in the double range. */
(function (root) {
  'use strict';
  var N = (typeof require !== 'undefined' && typeof module !== 'undefined' && module.exports) ? require('./sn_conv_engine.js') : root.SciNotation;
  var TIMES = '\u00d7', MINUS = '\u2212';
  var OPS = [['add', 'Addition', 'A + B', 2], ['sub', 'Subtraction', 'A \u2212 B', 2], ['mul', 'Multiplication', 'A \u00d7 B', 2], ['div', 'Division', 'A \u00f7 B', 2], ['pow', 'Power', 'A^n', 2], ['sqrt', 'Square root', '\u221aA', 1], ['recip', 'Reciprocal', '1 \u00f7 A', 1], ['square', 'Square', 'A\u00b2', 1]];
  var OPBY = {}; OPS.forEach(function (o) { OPBY[o[0]] = { key: o[0], name: o[1], sym: o[2], arity: o[3] }; });
  var SIGS = ['auto', '3', '4', '5', '6', '8', '10', '12', '15', '20', '30'];
  var B0 = BigInt(0), B1 = BigInt(1), B10 = BigInt(10);

  /* value = s x m x 10^x, m BigInt >= 0 (m = 0 means zero, s = 0) */
  function fromD(d) { return d.s === 0 ? { s: 0, m: B0, x: 0 } : { s: d.s, m: BigInt(d.D), x: d.e - (d.D.length - 1) }; }
  function pow10(k) { return B10 ** BigInt(k); }
  function digs(m) { return m === B0 ? 0 : m.toString().length; }
  function trimV(v) { if (v.m === B0) return { s: 0, m: B0, x: 0 }; var m = v.m, x = v.x; while (m % B10 === B0) { m /= B10; x++; } return { s: v.s, m: m, x: x }; }
  function exp10(v) { return v.x + digs(v.m) - 1; }
  function align(a, b) { var x = Math.min(a.x, b.x); return [a.m * pow10(a.x - x), b.m * pow10(b.x - x), x]; }
  function addV(a, b) {
    if (a.s === 0) return b; if (b.s === 0) return a;
    var al = align(a, b), p = BigInt(a.s) * al[0] + BigInt(b.s) * al[1];
    return p === B0 ? { s: 0, m: B0, x: 0 } : { s: p < B0 ? -1 : 1, m: p < B0 ? -p : p, x: al[2] };
  }
  function neg(v) { return { s: -v.s, m: v.m, x: v.x }; }
  function mulV(a, b) { return a.s === 0 || b.s === 0 ? { s: 0, m: B0, x: 0 } : { s: a.s * b.s, m: a.m * b.m, x: a.x + b.x }; }
  /* a / b to at least W significant digits, truncated: returns { v, exact } */
  function divV(a, b, W) {
    if (a.s === 0) return { v: { s: 0, m: B0, x: 0 }, exact: true };
    var g = gcd(a.m, b.m), den = b.m / g, i2 = 0, i5 = 0;
    while (den % B(2) === B0) { den /= B(2); i2++; }
    while (den % B(5) === B0) { den /= B(5); i5++; }
    var terminating = den === B1;
    /* a terminating quotient is computed in full (k = the larger of the powers of 2 and 5 in the reduced denominator); otherwise W + 1 digits, truncated */
    var k = terminating ? Math.max(i2, i5) : Math.max(0, W + 1 + digs(b.m) - digs(a.m));
    var num = a.m * pow10(k), q = num / b.m;
    return { v: { s: a.s * b.s, m: q, x: a.x - b.x - k }, exact: terminating };
  }
  function gcd(x, y) { while (y !== B0) { var t = x % y; x = y; y = t; } return x; }
  function isqrt(n) { if (n < B(2)) return n; var x = B1 << BigInt(Math.ceil(n.toString(2).length / 2)); for (;;) { var y = (x + n / x) >> B1; if (y >= x) return x; x = y; } }
  function B(n) { return BigInt(n); }
  function sqrtV(a, W) {
    if (a.s === 0) return { v: a, exact: true };
    var m = a.m, x = a.x;
    if (x % 2 !== 0) { m *= B10; x -= 1; }
    var k = Math.max(0, W + 1 - Math.floor(digs(m) / 2)); /* scale by 100^k */
    var M = m * pow10(2 * k), r = isqrt(M);
    return { v: { s: 1, m: r, x: x / 2 - k }, exact: r * r === M };
  }
  function powV(a, n) { /* n >= 0 whole */ if (n === 0) return { s: 1, m: B1, x: 0 }; if (a.s === 0) return a; return { s: (a.s < 0 && n % 2 === 1) ? -1 : 1, m: a.m ** BigInt(n), x: a.x * n }; }
  /* truncate to W digits (marks the result as not exact) */
  function cut(v, W) { var d = digs(v.m); if (d <= W) return v; var k = d - W; return { s: v.s, m: v.m / pow10(k), x: v.x + k }; }

  function sciStr(v, sigMax) {
    v = trimV(v); if (v.s === 0) return '0';
    var s = v.m.toString(), e = exp10(v);
    if (sigMax && s.length > sigMax) { return (v.s < 0 ? '-' : '') + s.charAt(0) + '.' + s.slice(1, sigMax) + '\u2026 ' + TIMES + ' 10^' + e; }
    return (v.s < 0 ? '-' : '') + s.charAt(0) + (s.length > 1 ? '.' + s.slice(1) : '') + ' ' + TIMES + ' 10^' + e;
  }
  function coefStr(v) { v = trimV(v); if (v.s === 0) return '0'; var s = v.m.toString(); return (v.s < 0 ? '-' : '') + s.charAt(0) + (s.length > 1 ? '.' + s.slice(1) : ''); }
  function plainCoef(v, W) { /* a coefficient-sized value as plain text, to W digits (approx sign when cut) */
    v = trimV(v); var c = cut(v, W), cutNow = c !== v && digs(v.m) > W; c = trimV(c);
    var s = c.m.toString(), x = c.x, txt;
    if (x >= 0) txt = s + new Array(x + 1).join('0');
    else if (-x < s.length) txt = s.slice(0, s.length + x) + '.' + s.slice(s.length + x);
    else txt = '0.' + new Array(-x - s.length + 1).join('0') + s;
    return { text: (v.s < 0 ? '-' : '') + txt + (cutNow ? '\u2026' : ''), cut: cutNow };
  }
  function toText(v) { v = trimV(v); return v.s === 0 ? '0' : (v.s < 0 ? '-' : '') + v.m.toString() + 'e' + v.x; }
  function toNum(v) { v = trimV(v); if (v.s === 0) return 0; var s = v.m.toString(), t = s.length > 30 ? s.slice(0, 30) : s, ex = v.x + (s.length - t.length); return Number((v.s < 0 ? '-' : '') + t + 'e' + ex); }
  function mantissaV(v) { v = trimV(v); return { s: v.s, m: v.m, x: -(digs(v.m) - 1) }; } /* coefficient between 1 and 10 */

  function readOperand(txt, label) {
    var P = N.parse(txt);
    if (P.empty) return { err: 'Enter a number for ' + label + '.', empty: true };
    if (P.error) return { err: label + ' ' + P.error + '.' };
    return { v: fromD(P.d), d: P.d, kind: P.kind };
  }
  function lbl(o, A, B, n) { return o === 'sqrt' ? '\u221a(' + A + ')' : o === 'recip' ? '1 \u00f7 (' + A + ')' : o === 'square' ? '(' + A + ')\u00b2' : o === 'pow' ? '(' + A + ')^' + n : '(' + A + ') ' + { add: '+', sub: '\u2212', mul: '\u00d7', div: '\u00f7' }[o] + ' (' + B + ')'; }

  function run(o) {
    o = o || {};
    var op = OPBY[o.op]; if (!op) return { ok: false, error: 'Choose an operation.', errors: { op: 'bad' } };
    var sigIn = o.sig === undefined || o.sig === null || o.sig === '' ? 'auto' : String(o.sig), P, W;
    if (sigIn === 'auto') P = 15; else { P = Number(sigIn); if (!isFinite(P) || P < 1 || P > 100 || Math.floor(P) !== P) return { ok: false, error: 'Significant figures must be a whole number from 1 to 100, or automatic.', errors: { sig: 'bad' } }; }
    W = P + 1;
    var a = readOperand(o.a, 'Number A'); if (a.err) return { ok: false, empty: a.empty && (op.arity === 1 || !String(o.b || '').trim()), error: a.err, errors: { a: a.err } };
    var b = null, n = 0;
    if (op.key === 'pow') {
      var t = String(o.b == null ? '' : o.b).replace(/\s+/g, '').replace(/\u2212/g, '-');
      if (!t) return { ok: false, empty: true, error: 'Enter the whole-number exponent n.', errors: { b: 'Enter the exponent n.' } };
      if (!/^[+-]?\d{1,4}$/.test(t)) return { ok: false, error: 'The exponent n must be a whole number from -1000 to 1000.', errors: { b: 'Whole number from -1000 to 1000.' } };
      n = Number(t); if (Math.abs(n) > 1000) return { ok: false, error: 'The exponent n must be a whole number from -1000 to 1000.', errors: { b: 'Whole number from -1000 to 1000.' } };
    } else if (op.arity === 2) { b = readOperand(o.b, 'Number B'); if (b.err) return { ok: false, empty: b.empty && false, error: b.err, errors: { b: b.err } }; }
    var A = a.v, Bv = b ? b.v : null, R, exact = true, st = [], why = '', note = [];
    var aS = sciStr(A), bS = Bv ? sciStr(Bv) : '';
    var ea = exp10(A), eb = Bv ? exp10(Bv) : 0, ca = mantissaV(A), cb = Bv ? mantissaV(Bv) : null;
    var rd = function (v) { return plainCoef(v, 12); };
    st.push('Write the number' + (Bv ? 's' : '') + ' in scientific notation: A = ' + aS + (Bv ? ', B = ' + bS : '') + (op.key === 'pow' ? ', n = ' + n : '') + '.');
    switch (op.key) {
      case 'add': case 'sub': {
        var Bs = op.key === 'sub' ? neg(Bv) : Bv;
        if (A.s !== 0 && Bv.s !== 0) {
          if (ea === eb) st.push('The powers of ten are the same (10^' + ea + '), so the coefficients can be ' + (op.key === 'add' ? 'added' : 'subtracted') + ' directly.');
          else {
            var hi = ea >= eb ? ea : eb, shiftA = ea !== hi, mv = shiftA ? ca : cb, s0 = shiftA ? ea : eb;
            var shifted = { s: mv.s, m: mv.m, x: mv.x - (hi - s0) };
            st.push('The powers of ten differ (10^' + ea + ' and 10^' + eb + '). Rewrite ' + (shiftA ? 'A' : 'B') + ' with the larger power 10^' + hi + ': ' + coefStr(mv) + ' \u00d7 10^' + s0 + ' = ' + rd(shifted).text + ' \u00d7 10^' + hi + '. Only numbers with the same power of ten can be added or subtracted.');
          }
        }
        R = addV(A, Bs);
        st.push('Combine the coefficients over the common power: ' + (op.key === 'add' ? 'A + B' : 'A \u2212 B') + ' = ' + sciStr(R) + (R.s === 0 ? ' (the two cancel exactly)' : '') + '. The result is exact.' + (R.s !== 0 && (A.s !== 0 && Bv.s !== 0) && exp10(R) !== Math.max(ea, eb) ? ' The coefficient left the range 1 to 10, so it was normalised (the exponent moved).' : ''));
        break;
      }
      case 'mul': {
        R = mulV(A, Bv); var pc = mulV(ca, cb);
        st.push('Multiply the coefficients: ' + coefStr(ca) + ' \u00d7 ' + coefStr(cb) + ' = ' + coefStr(pc) + '.');
        st.push('Add the exponents: ' + ea + ' + ' + eb + ' = ' + (ea + eb) + '. So the product is ' + coefStr(pc) + ' \u00d7 10^' + (ea + eb) + '.');
        if (R.s !== 0 && exp10(R) !== ea + eb) st.push('The coefficient ' + coefStr(pc) + ' is not below 10, so move the point one place: ' + sciStr(R) + '.');
        break;
      }
      case 'div': {
        if (Bv.s === 0) return { ok: false, error: 'Division by zero is undefined. Number B must not be zero.', errors: { b: 'B must not be zero.' } };
        var dv = divV(A, Bv, W); R = dv.v; exact = dv.exact; var dc = divV(ca, cb, 13);
        st.push('Divide the coefficients: ' + coefStr(ca) + ' \u00f7 ' + coefStr(cb) + ' = ' + (dc.exact ? coefStr(dc.v) : '\u2248 ' + rd(dc.v).text) + '.');
        st.push('Subtract the exponents: ' + ea + ' \u2212 ' + eb + ' = ' + (ea - eb) + '. So the quotient is ' + (dc.exact ? coefStr(dc.v) : '\u2248 ' + rd(dc.v).text) + ' \u00d7 10^' + (ea - eb) + '.');
        if (R.s !== 0 && exp10(R) !== ea - eb) st.push('The coefficient is below 1, so move the point one place to normalise: ' + sciStr(cut(R, 15)) + '.');
        if (!exact) why = 'The quotient does not terminate, so it is shown to ' + P + ' significant figures.';
        break;
      }
      case 'pow': {
        if (A.s === 0 && n < 0) return { ok: false, error: 'Zero cannot be raised to a negative power (it would be 1 divided by 0).', errors: { a: 'Zero has no negative power.' } };
        var an = Math.abs(n);
        if (digs(A.m) * an > 20000) return { ok: false, error: 'This power is too large to calculate exactly (about ' + digs(A.m) * an + ' digits). Use a smaller exponent or fewer digits.', errors: { b: 'Too large.' } };
        var pw = powV(A, an);
        if (n === 0) { R = { s: 1, m: B1, x: 0 }; st.push('Any non-zero number to the power 0 is 1 (and 0^0 is taken as 1 here by the usual convention).'); }
        else if (n > 0) {
          R = pw; var cpn = powV(ca, n);
          st.push('Raise the coefficient to the power: (' + coefStr(ca) + ')^' + n + ' = ' + coefStr(cpn) + (digs(cpn.m) > 12 ? ' (first 12 digits shown)' : '') + '.');
          st.push('Multiply the exponent by ' + n + ': ' + ea + ' \u00d7 ' + n + ' = ' + (ea * n) + '.');
          if (R.s !== 0 && exp10(R) !== ea * n) st.push('The coefficient is not below 10, so it is normalised: ' + sciStr(cut(R, 15)) + '.');
        } else {
          var rv = divV({ s: 1, m: B1, x: 0 }, pw, W); R = rv.v; exact = rv.exact;
          st.push('A negative power is the reciprocal of the positive one: A^' + n + ' = 1 \u00f7 A^' + an + '. First A^' + an + ' = ' + sciStr(cut(pw, 15)) + (digs(pw.m) > 15 ? ' (first digits shown)' : '') + '.');
          st.push('Then take the reciprocal: ' + sciStr(cut(R, 15)) + '' + '.');
          if (!exact) why = 'The reciprocal does not terminate, so it is shown to ' + P + ' significant figures.';
        }
        break;
      }
      case 'square': {
        R = powV(A, 2); var c2 = powV(ca, 2);
        st.push('Square the coefficient: (' + coefStr(ca) + ')\u00b2 = ' + coefStr(c2) + '. Double the exponent: 2 \u00d7 ' + ea + ' = ' + (2 * ea) + '.');
        if (R.s !== 0 && exp10(R) !== 2 * ea) st.push('The coefficient is not below 10, so normalise: ' + sciStr(R) + '.');
        break;
      }
      case 'recip': {
        if (A.s === 0) return { ok: false, error: 'The reciprocal of zero is undefined. Number A must not be zero.', errors: { a: 'A must not be zero.' } };
        var rr = divV({ s: 1, m: B1, x: 0 }, A, W); R = rr.v; exact = rr.exact; var rc = divV({ s: 1, m: B1, x: 0 }, ca, 13);
        st.push('The reciprocal of ' + coefStr(ca) + ' \u00d7 10^' + ea + ' is (1 \u00f7 ' + coefStr(ca) + ') \u00d7 10^' + (-ea) + ' = ' + (rc.exact ? coefStr(rc.v) : '\u2248 ' + rd(rc.v).text) + ' \u00d7 10^' + (-ea) + '.');
        if (exp10(R) !== -ea) st.push('The coefficient is below 1, so move the point one place to normalise: ' + sciStr(cut(R, 15)) + '' + '.');
        if (!exact) why = 'The reciprocal does not terminate, so it is shown to ' + P + ' significant figures.';
        break;
      }
      case 'sqrt': {
        if (A.s < 0) return { ok: false, error: 'The square root of a negative number is not a real number. Number A must not be negative.', errors: { a: 'A must not be negative.' } };
        var sq = sqrtV(A, W); R = sq.v; exact = sq.exact;
        if (ea % 2 !== 0 && A.s !== 0) st.push('The exponent ' + ea + ' is odd, so rewrite A with an even exponent: ' + coefStr(ca) + ' \u00d7 10^' + ea + ' = ' + coefStr({ s: ca.s, m: ca.m, x: ca.x + 1 }) + ' \u00d7 10^' + (ea - 1) + '.');
        else if (A.s !== 0) st.push('The exponent ' + ea + ' is even, so the square root can be taken directly.');
        st.push('Take the square root of the coefficient and halve the exponent: \u221a(' + (A.s === 0 ? '0' : coefStr(ea % 2 !== 0 ? { s: 1, m: ca.m, x: ca.x + 1 } : ca)) + ') \u00d7 10^' + (A.s === 0 ? 0 : (ea - (ea % 2 !== 0 ? 1 : 0)) / 2) + ' = ' + (exact ? sciStr(R) : '\u2248 ' + sciStr(cut(R, 15))) + '.');
        if (!exact) why = 'The root is irrational (not a terminating decimal), so it is shown to ' + P + ' significant figures.';
        break;
      }
    }
    var ER = R.s === 0 ? 0 : exp10(R);
    if (R.s !== 0 && Math.abs(ER) > 100000) return { ok: false, error: 'The result exponent (' + ER + ') is beyond \u00b1100000.', errors: {} };
    var tooLong = digs(R.m) > 1000 || (!exact);
    var Rc = R; if (tooLong) { Rc = cut(R, W); if (exact) { exact = false; why = 'The exact result has more than 1000 digits, so it is shown to ' + P + ' significant figures.'; } }
    var sigRun = sigIn === 'auto' ? (exact ? 'full' : String(P)) : String(P);
    var conv = N.run({ v: toText(Rc), sig: sigRun, unit: '' });
    if (!conv.ok) return { ok: false, error: conv.error, errors: {} };
    /* checks */
    var verify = [];
    if (exact && op.key !== 'pow' || (exact && op.key === 'pow' && n >= 0)) {
      var inv;
      if (op.key === 'add') inv = addV(R, neg(Bv)), verify.push({ text: 'Result \u2212 B gives back A (exact)', ok: sameV(inv, A) });
      else if (op.key === 'sub') inv = addV(R, Bv), verify.push({ text: 'Result + B gives back A (exact)', ok: sameV(inv, A) });
      else if (op.key === 'mul') { if (Bv.s !== 0) { var q = divV(R, Bv, 3000); verify.push({ text: 'Result \u00f7 B gives back A (exact)', ok: q.exact && sameV(q.v, A) }); } else verify.push({ text: 'Anything times zero is zero', ok: R.s === 0 }); }
      else if (op.key === 'div') verify.push({ text: 'Result \u00d7 B gives back A (exact)', ok: sameV(mulV(R, Bv), A) });
      else if (op.key === 'square') { var sr = sqrtV(R, 2000); verify.push({ text: 'The square root of the result gives back |A| (exact)', ok: sr.exact && sameV(sr.v, { s: A.s === 0 ? 0 : 1, m: A.m, x: A.x }) }); }
      else if (op.key === 'sqrt') verify.push({ text: 'The result squared gives back A (exact)', ok: sameV(mulV(R, R), A) });
      else if (op.key === 'recip') verify.push({ text: 'Result \u00d7 A equals 1 (exact)', ok: sameV(mulV(R, A), { s: 1, m: B1, x: 0 }) });
      else if (op.key === 'pow') verify.push({ text: 'Repeated multiplication gives the same result (exact)', ok: sameV(rep(A, n), R) });
    } else if (!exact && R.s !== 0) {
      var tolW = Math.min(W, 60), back;
      if (op.key === 'div') back = mulV(cut(R, tolW), Bv); else if (op.key === 'recip') back = mulV(cut(R, tolW), A); else if (op.key === 'sqrt') back = mulV(cut(R, tolW), cut(R, tolW)); else back = null;
      if (back) { var rel = relDiff(back, op.key === 'div' ? A : op.key === 'sqrt' ? A : { s: 1, m: B1, x: 0 }); verify.push({ text: 'The rounded result gives back the original within the rounding (relative difference ' + rel.text + ')', ok: rel.v <= Math.pow(10, -(Math.min(P, tolW) - 1)) }); }
      else if (op.key === 'pow') { var pp = rep(A, -n); verify.push({ text: 'Result \u00d7 A^' + Math.abs(n) + ' equals 1 within the rounding', ok: relDiff(mulV(cut(R, tolW), pp), { s: 1, m: B1, x: 0 }).v <= Math.pow(10, -(Math.min(P, tolW) - 1)) }); }
    }
    /* double-precision cross-check when everything is in range */
    var dbl = null;
    try {
      var x1 = toNum(A), x2 = Bv ? toNum(Bv) : 0;
      dbl = { add: x1 + x2, sub: x1 - x2, mul: x1 * x2, div: x1 / x2, pow: Math.pow(x1, n), sqrt: Math.sqrt(x1), recip: 1 / x1, square: x1 * x1 }[op.key];
    } catch (e) { dbl = null; }
    var rn = toNum(R);
    if (dbl !== null && isFinite(dbl) && isFinite(rn) && Math.abs(dbl) > 1e-290 && Math.abs(dbl) < 1e290 && Math.abs(x1v(A)) > 1e-290 && R.s !== 0 && cancelOk(op.key, A, Bv)) verify.push({ text: 'A double-precision calculation agrees to ' + (exact ? '12' : Math.min(P, 12)) + ' digits', ok: Math.abs(rn - dbl) <= Math.max(1e-12, exact ? 0 : Math.pow(10, -(P - 1))) * Math.abs(dbl) });
    var verifyOk = verify.every(function (v) { return v.ok; });
    var notes = [].concat(why ? [why] : [], conv.notes.filter(function (t) { return !/^You typed/.test(t) && !/^Trailing zeros/.test(t) && !/^Rounded to/.test(t); }));
    if (!exact && sigIn !== 'auto') notes.push('Rounded half-up to ' + P + ' significant figures.');
    var head = conv.headline, lab = lbl(op.key, aS, bS, n);
    st.push('Result: ' + conv.headline + (exact ? ' (exact)' : ' (rounded to ' + P + ' significant figures)') + '.');
    var summary = ['Scientific Notation Arithmetic', lab + ' = ' + conv.headlineCopy + (exact ? ' (exact)' : ' (rounded)')].concat(conv.rows.filter(function (r) { return r.copy !== null; }).map(function (r) { return r.label + ': ' + r.copy; })).concat(['Calculated with Elecmetric Scientific Notation Calculator, Mode 02 (Scientific Arithmetic)']).join('\n');
    return { ok: true, op: op.key, opName: op.name, expression: lab, headline: head, headlineCopy: conv.headlineCopy, rows: conv.rows, exact: exact, sig: sigIn, notes: notes, steps: st, verify: verify, verifyOk: verifyOk, summary: summary, a: aS, b: bS, n: n, value: { sign: Rc.s, digits: trimV(Rc).m.toString(), exp10: ER } };
  }
  function x1v(A) { return toNum(A); }
  function cancelOk(op, A, B) { /* skip the double check where double precision itself loses digits to cancellation */
    if (op !== 'add' && op !== 'sub') return true; if (A.s === 0 || B.s === 0) return true; var d = Math.abs(exp10(A) - exp10(B)); if (d > 15) return false;
    var r = op === 'add' ? addV(A, B) : addV(A, neg(B)); if (r.s === 0) return false; return exp10(r) > Math.max(exp10(A), exp10(B)) - 3;
  }
  function sameV(a, b) { a = trimV(a); b = trimV(b); return a.s === b.s && a.m === b.m && a.x === b.x; }
  function rep(A, n) { var an = Math.abs(n), r = { s: 1, m: B1, x: 0 }; for (var i = 0; i < an; i++) r = mulV(r, A); if (n < 0) return divV({ s: 1, m: B1, x: 0 }, r, 80).v; return r; }
  function relDiff(a, b) { var d = addV(a, neg(b)); if (d.s === 0) return { v: 0, text: '0' }; var q = divV({ s: 1, m: d.m, x: d.x }, { s: 1, m: b.m, x: b.x }, 6).v, t = toNum(q); return { v: t, text: t.toExponential(1) }; }

  var API = { run: run, OPS: OPS, SIGS: SIGS, mode: 'Mode 02', version: '1.0.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SciArith = API;
})(typeof window !== 'undefined' ? window : this);
