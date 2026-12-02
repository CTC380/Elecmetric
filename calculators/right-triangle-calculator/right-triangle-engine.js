/*!
 * Elecmetric Right Triangle Engine v1.7 (Mode 01 solver, Mode 02 geometry, Mode 03 trigonometry, Mode 04 special triangles, Mode 05 altitudes and radii, Mode 06 Pythagorean triples, Mode 07 engineering applications, Mode 08 diagram layout)
 *
 * One shared engine for every right-triangle mode. Later modes add functions
 * to this same file; they never carry a second copy of the formulas.
 *
 * Convention (same as Calculator.net):
 *   a, b = the two legs, c = hypotenuse
 *   alpha = angle opposite a, beta = angle opposite b, right angle at C
 *   h = altitude from C to the hypotenuse, A = area, P = perimeter
 *
 * Inputs are accepted as any TWO of: a, b, c, alpha, beta, h, A, P.
 * Angles are passed in DEGREES internally (angle unit conversion is in parseAngle).
 * No eval() is used anywhere.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RightTriangleEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = '1.7';
  var RAD = Math.PI / 180;
  var KEYS = ['a', 'b', 'c', 'alpha', 'beta', 'h', 'A', 'P'];
  var ANGLES = { alpha: 1, beta: 1 };
  var EPS = 1e-9;

  var LABEL = {
    a: 'Side a', b: 'Side b', c: 'Hypotenuse c', alpha: 'Angle \u03B1',
    beta: 'Angle \u03B2', h: 'Altitude h', A: 'Area A', P: 'Perimeter P'
  };

  function fail(msg) { var e = new Error(msg); e.userMessage = msg; throw e; }
  function isNum(x) { return typeof x === 'number' && isFinite(x); }

  /* ---------- safe expression parser (numbers, pi, + - * / ^, brackets) ---------- */
  function evalExpr(src) {
    var s = String(src).trim().replace(/\u03C0/g, 'pi').replace(/\u00D7/g, '*')
      .replace(/\u00F7/g, '/').replace(/\u2212/g, '-').replace(/,/g, '');
    if (!s) return NaN;
    var i = 0;
    function ws() { while (i < s.length && s[i] === ' ') i++; }
    function num() {
      ws();
      var m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (m) { i += m[0].length; return parseFloat(m[0]); }
      if (s.slice(i, i + 2).toLowerCase() === 'pi') { i += 2; return Math.PI; }
      if (s[i] === '(') {
        i++; var v = add(); ws();
        if (s[i] !== ')') throw new Error('bracket');
        i++; return v;
      }
      if (s[i] === '-') { i++; return -pow(); }
      if (s[i] === '+') { i++; return pow(); }
      throw new Error('token');
    }
    function pow() {
      var b = num(); ws();
      if (s[i] === '^') { i++; var e = pow(); return Math.pow(b, e); }
      return b;
    }
    function mul() {
      var v = pow();
      for (;;) {
        ws();
        if (s[i] === '*') { i++; v *= pow(); }
        else if (s[i] === '/') { i++; v /= pow(); }
        else if (i < s.length && (s[i] === '(' || /^pi/i.test(s.slice(i, i + 2)))) { v *= pow(); } // 2pi, 2(3)
        else break;
      }
      return v;
    }
    function add() {
      var v = mul();
      for (;;) {
        ws();
        if (s[i] === '+') { i++; v += mul(); }
        else if (s[i] === '-') { i++; v -= mul(); }
        else break;
      }
      return v;
    }
    try {
      var r = add(); ws();
      if (i !== s.length) return NaN;
      return r;
    } catch (e) { return NaN; }
  }

  /** Parse a plain number or expression (no angle handling). */
  function parseNumber(src) {
    if (typeof src === 'number') return src;
    return evalExpr(src);
  }

  /**
   * Parse an angle to DEGREES.
   * unit 'deg': "30", "30\u00B0", "30.5"
   * unit 'rad': "1.0472", "pi/3", "\u03C0/4", "2pi/3"
   * A trailing \u00B0 forces degrees; a "pi" in the text forces radians.
   */
  function parseAngle(src, unit) {
    if (typeof src === 'number') return unit === 'rad' ? src / RAD : src;
    var t = String(src).trim();
    var forceDeg = /\u00B0|deg/i.test(t);
    t = t.replace(/\u00B0|deg/ig, '').trim();
    var hasPi = /pi|\u03C0/i.test(t);
    var v = evalExpr(t);
    if (!isNum(v)) return NaN;
    if (forceDeg) return v;
    if (hasPi || unit === 'rad') return v / RAD;
    return v;
  }

  /* ---------- core: legs -> everything ---------- */
  function fromLegs(a, b) {
    var c = Math.hypot(a, b);
    var alpha = Math.atan2(a, b) / RAD;   // opposite a
    var beta = Math.atan2(b, a) / RAD;    // opposite b
    var P = a + b + c;
    var s = P / 2;
    var A = a * b / 2;
    return {
      a: a, b: b, c: c, alpha: alpha, beta: beta, gamma: 90,
      h: a * b / c, A: A, P: P, s: s,
      r: (a + b - c) / 2,   // inradius
      R: c / 2,             // circumradius
      // individual side altitudes (altitude onto each side)
      ha: b, hb: a, hc: a * b / c
    };
  }

  /** Two numbers with known sum S and product Q -> [small, large] or null. */
  function sumProduct(S, Q) {
    var d = S * S - 4 * Q;
    if (d < -EPS * Math.max(1, S * S)) return null;
    if (d < 0) d = 0;
    var r = Math.sqrt(d);
    return [(S - r) / 2, (S + r) / 2];
  }

  function needPos(name, v) {
    if (!(v > 0)) fail(LABEL[name] + ' must be greater than zero.');
  }
  function needAcute(name, v) {
    if (!(v > 0 && v < 90)) fail(LABEL[name] + ' must be between 0\u00B0 and 90\u00B0 (exclusive). A right triangle has two acute angles.');
  }

  /* ---------- the 27 supported pairs ----------
   * Each solver returns {a, b, steps[], ambiguous:boolean, note?}
   * `f` formats a number for step text.
   */
  var SOLVERS = {};
  function pair(k1, k2, fn) { SOLVERS[k1 + '+' + k2] = fn; }

  function sd(x) { return Math.sin(x * RAD); }
  function cd(x) { return Math.cos(x * RAD); }
  function td(x) { return Math.tan(x * RAD); }

  pair('a', 'b', function (v, f) {
    return { a: v.a, b: v.b, steps: ['c = \u221A(a\u00B2 + b\u00B2) = \u221A(' + f(v.a) + '\u00B2 + ' + f(v.b) + '\u00B2) = ' + f(Math.hypot(v.a, v.b))] };
  });
  pair('a', 'c', function (v, f) {
    if (!(v.c > v.a)) fail('The hypotenuse c must be longer than side a.');
    var b = Math.sqrt(v.c * v.c - v.a * v.a);
    return { a: v.a, b: b, steps: ['b = \u221A(c\u00B2 \u2212 a\u00B2) = \u221A(' + f(v.c) + '\u00B2 \u2212 ' + f(v.a) + '\u00B2) = ' + f(b)] };
  });
  pair('b', 'c', function (v, f) {
    if (!(v.c > v.b)) fail('The hypotenuse c must be longer than side b.');
    var a = Math.sqrt(v.c * v.c - v.b * v.b);
    return { a: a, b: v.b, steps: ['a = \u221A(c\u00B2 \u2212 b\u00B2) = \u221A(' + f(v.c) + '\u00B2 \u2212 ' + f(v.b) + '\u00B2) = ' + f(a)] };
  });
  pair('a', 'alpha', function (v, f) {
    var b = v.a / td(v.alpha);
    return { a: v.a, b: b, steps: ['b = a / tan\u03B1 = ' + f(v.a) + ' / tan(' + f(v.alpha) + '\u00B0) = ' + f(b)] };
  });
  pair('a', 'beta', function (v, f) {
    var b = v.a * td(v.beta);
    return { a: v.a, b: b, steps: ['b = a \u00D7 tan\u03B2 = ' + f(v.a) + ' \u00D7 tan(' + f(v.beta) + '\u00B0) = ' + f(b)] };
  });
  pair('b', 'alpha', function (v, f) {
    var a = v.b * td(v.alpha);
    return { a: a, b: v.b, steps: ['a = b \u00D7 tan\u03B1 = ' + f(v.b) + ' \u00D7 tan(' + f(v.alpha) + '\u00B0) = ' + f(a)] };
  });
  pair('b', 'beta', function (v, f) {
    var a = v.b / td(v.beta);
    return { a: a, b: v.b, steps: ['a = b / tan\u03B2 = ' + f(v.b) + ' / tan(' + f(v.beta) + '\u00B0) = ' + f(a)] };
  });
  pair('c', 'alpha', function (v, f) {
    var a = v.c * sd(v.alpha), b = v.c * cd(v.alpha);
    return { a: a, b: b, steps: [
      'a = c \u00D7 sin\u03B1 = ' + f(v.c) + ' \u00D7 sin(' + f(v.alpha) + '\u00B0) = ' + f(a),
      'b = c \u00D7 cos\u03B1 = ' + f(v.c) + ' \u00D7 cos(' + f(v.alpha) + '\u00B0) = ' + f(b)] };
  });
  pair('c', 'beta', function (v, f) {
    var a = v.c * cd(v.beta), b = v.c * sd(v.beta);
    return { a: a, b: b, steps: [
      'a = c \u00D7 cos\u03B2 = ' + f(v.c) + ' \u00D7 cos(' + f(v.beta) + '\u00B0) = ' + f(a),
      'b = c \u00D7 sin\u03B2 = ' + f(v.c) + ' \u00D7 sin(' + f(v.beta) + '\u00B0) = ' + f(b)] };
  });

  /* area */
  pair('a', 'A', function (v, f) {
    var b = 2 * v.A / v.a;
    return { a: v.a, b: b, steps: ['A = ab/2, so b = 2A / a = 2 \u00D7 ' + f(v.A) + ' / ' + f(v.a) + ' = ' + f(b)] };
  });
  pair('b', 'A', function (v, f) {
    var a = 2 * v.A / v.b;
    return { a: a, b: v.b, steps: ['A = ab/2, so a = 2A / b = 2 \u00D7 ' + f(v.A) + ' / ' + f(v.b) + ' = ' + f(a)] };
  });
  pair('c', 'A', function (v, f) {
    var d = v.c * v.c - 4 * v.A;
    if (d < -EPS * v.c * v.c) fail('The area is too large for that hypotenuse. For a given c the largest possible area is c\u00B2/4 = ' + f(v.c * v.c / 4) + '.');
    var legs = sumProduct(Math.sqrt(v.c * v.c + 4 * v.A), 2 * v.A);
    // a+b = sqrt(c^2+4A), ab = 2A
    return { a: legs[0], b: legs[1], ambiguous: true, steps: [
      'ab = 2A = ' + f(2 * v.A) + ' and (a + b)\u00B2 = c\u00B2 + 4A, so a + b = ' + f(Math.sqrt(v.c * v.c + 4 * v.A)),
      'a and b are the roots of x\u00B2 \u2212 (a+b)x + ab = 0: a = ' + f(legs[0]) + ', b = ' + f(legs[1])] };
  });

  /* altitude to hypotenuse */
  pair('a', 'h', function (v, f) {
    if (!(v.h < v.a)) fail('The altitude h must be shorter than side a (h < a).');
    var b = v.h * v.a / Math.sqrt(v.a * v.a - v.h * v.h);
    return { a: v.a, b: b, steps: ['h = ab/c with c = \u221A(a\u00B2+b\u00B2) gives b = h\u00B7a / \u221A(a\u00B2 \u2212 h\u00B2) = ' + f(b)] };
  });
  pair('b', 'h', function (v, f) {
    if (!(v.h < v.b)) fail('The altitude h must be shorter than side b (h < b).');
    var a = v.h * v.b / Math.sqrt(v.b * v.b - v.h * v.h);
    return { a: a, b: v.b, steps: ['h = ab/c with c = \u221A(a\u00B2+b\u00B2) gives a = h\u00B7b / \u221A(b\u00B2 \u2212 h\u00B2) = ' + f(a)] };
  });
  pair('c', 'h', function (v, f) {
    if (v.c < 2 * v.h - EPS * v.c) fail('The altitude cannot exceed half the hypotenuse (h \u2264 c/2 = ' + f(v.c / 2) + ').');
    var S = Math.sqrt(v.c * v.c + 2 * v.h * v.c);
    var legs = sumProduct(S, v.h * v.c);
    return { a: legs[0], b: legs[1], ambiguous: true, steps: [
      'ab = h\u00B7c = ' + f(v.h * v.c) + ' and (a + b)\u00B2 = c\u00B2 + 2hc, so a + b = ' + f(S),
      'a = ' + f(legs[0]) + ', b = ' + f(legs[1])] };
  });
  pair('alpha', 'h', function (v, f) {
    var a = v.h / cd(v.alpha), b = v.h / sd(v.alpha);
    return { a: a, b: b, steps: [
      'a = h / cos\u03B1 = ' + f(v.h) + ' / cos(' + f(v.alpha) + '\u00B0) = ' + f(a),
      'b = h / sin\u03B1 = ' + f(v.h) + ' / sin(' + f(v.alpha) + '\u00B0) = ' + f(b)] };
  });
  pair('beta', 'h', function (v, f) {
    var a = v.h / sd(v.beta), b = v.h / cd(v.beta);
    return { a: a, b: b, steps: [
      'a = h / sin\u03B2 = ' + f(v.h) + ' / sin(' + f(v.beta) + '\u00B0) = ' + f(a),
      'b = h / cos\u03B2 = ' + f(v.h) + ' / cos(' + f(v.beta) + '\u00B0) = ' + f(b)] };
  });

  /* angle + area */
  pair('alpha', 'A', function (v, f) {
    var a = Math.sqrt(2 * v.A * td(v.alpha)), b = a / td(v.alpha);
    return { a: a, b: b, steps: [
      'A = a\u00B2 / (2 tan\u03B1), so a = \u221A(2A tan\u03B1) = ' + f(a),
      'b = a / tan\u03B1 = ' + f(b)] };
  });
  pair('beta', 'A', function (v, f) {
    var al = 90 - v.beta;
    var a = Math.sqrt(2 * v.A * td(al)), b = a / td(al);
    return { a: a, b: b, steps: [
      '\u03B1 = 90\u00B0 \u2212 \u03B2 = ' + f(al) + '\u00B0',
      'a = \u221A(2A tan\u03B1) = ' + f(a) + ', b = a / tan\u03B1 = ' + f(b)] };
  });

  /* perimeter */
  pair('alpha', 'P', function (v, f) {
    var c = v.P / (1 + sd(v.alpha) + cd(v.alpha));
    return { a: c * sd(v.alpha), b: c * cd(v.alpha), steps: [
      'P = c(1 + sin\u03B1 + cos\u03B1), so c = P / (1 + sin\u03B1 + cos\u03B1) = ' + f(c),
      'a = c sin\u03B1 = ' + f(c * sd(v.alpha)) + ', b = c cos\u03B1 = ' + f(c * cd(v.alpha))] };
  });
  pair('beta', 'P', function (v, f) {
    var c = v.P / (1 + sd(v.beta) + cd(v.beta));
    return { a: c * cd(v.beta), b: c * sd(v.beta), steps: [
      'P = c(1 + sin\u03B2 + cos\u03B2), so c = P / (1 + sin\u03B2 + cos\u03B2) = ' + f(c),
      'a = c cos\u03B2 = ' + f(c * cd(v.beta)) + ', b = c sin\u03B2 = ' + f(c * sd(v.beta))] };
  });
  pair('a', 'P', function (v, f) {
    if (!(v.P > 2 * v.a)) fail('The perimeter must be greater than 2a.');
    var b = v.P * (v.P - 2 * v.a) / (2 * (v.P - v.a));
    return { a: v.a, b: b, steps: ['From P = a + b + c and c\u00B2 = a\u00B2 + b\u00B2: b = P(P \u2212 2a) / (2(P \u2212 a)) = ' + f(b)] };
  });
  pair('b', 'P', function (v, f) {
    if (!(v.P > 2 * v.b)) fail('The perimeter must be greater than 2b.');
    var a = v.P * (v.P - 2 * v.b) / (2 * (v.P - v.b));
    return { a: a, b: v.b, steps: ['From P = a + b + c and c\u00B2 = a\u00B2 + b\u00B2: a = P(P \u2212 2b) / (2(P \u2212 b)) = ' + f(a)] };
  });
  pair('c', 'P', function (v, f) {
    var S = v.P - v.c;
    if (!(S > v.c)) fail('The perimeter must be greater than 2c (the legs must add up to more than the hypotenuse).');
    if (S > Math.SQRT2 * v.c + EPS * v.c) fail('Perimeter too large for that hypotenuse. P cannot exceed c(1 + \u221A2) = ' + f(v.c * (1 + Math.SQRT2)) + '.');
    var Q = (S * S - v.c * v.c) / 2;
    var legs = sumProduct(S, Q);
    return { a: legs[0], b: legs[1], ambiguous: true, steps: [
      'a + b = P \u2212 c = ' + f(S) + ' and ab = ((a+b)\u00B2 \u2212 c\u00B2)/2 = ' + f(Q),
      'a = ' + f(legs[0]) + ', b = ' + f(legs[1])] };
  });
  pair('A', 'P', function (v, f) {
    var c = v.P / 2 - 2 * v.A / v.P;
    if (!(c > 0)) fail('Those area and perimeter values do not describe a right triangle.');
    var r = SOLVERS['c+P']({ c: c, P: v.P }, f);
    r.steps.unshift('Inradius r = A/s and r = P/2 \u2212 c, so c = P/2 \u2212 2A/P = ' + f(c));
    return r;
  });
  pair('h', 'A', function (v, f) {
    var c = 2 * v.A / v.h;
    var r = SOLVERS['c+A']({ c: c, A: v.A }, f);
    if (!r) fail('Those altitude and area values do not describe a right triangle.');
    r.steps.unshift('h = ab/c and A = ab/2, so c = 2A / h = ' + f(c));
    return r;
  });
  pair('h', 'P', function (v, f) {
    var t = 1 + 2 * v.h / v.P;   // sin + cos
    if (!(t > 1 && t <= Math.SQRT2 + EPS)) fail('Those altitude and perimeter values do not describe a right triangle (h/P must be at most (\u221A2 \u2212 1)/2 \u2248 0.2071).');
    var c = v.P / (1 + t);
    var legs = sumProduct(t, (t * t - 1) / 2);
    return { a: c * legs[0], b: c * legs[1], ambiguous: true, steps: [
      'h/P = (sin\u03B1 + cos\u03B1 \u2212 1)/2 with c = 1, so sin\u03B1 + cos\u03B1 = 1 + 2h/P = ' + f(t),
      'c = P / (1 + sin\u03B1 + cos\u03B1) = ' + f(c)] };
  });

  /* ---------- public solve ---------- */
  function pairKey(keys) {
    var order = KEYS;
    keys = keys.slice().sort(function (x, y) { return order.indexOf(x) - order.indexOf(y); });
    return keys[0] + '+' + keys[1];
  }

  /**
   * solve(inputs, opts)
   *   inputs: object with any TWO of a,b,c,alpha,beta,h,A,P (numbers; angles in degrees)
   *   opts.fmt: number formatter used in step text (default 4 dp)
   * returns { ok:true, values:{...}, given:[k1,k2], steps:[], notes:[], checks:[] }
   * throws Error with .userMessage on invalid input.
   */
  function solve(inputs, opts) {
    opts = opts || {};
    var f = opts.fmt || function (x) { return String(Math.round(x * 1e4) / 1e4); };
    var given = [], v = {};
    KEYS.forEach(function (k) {
      if (inputs[k] === undefined || inputs[k] === null || inputs[k] === '') return;
      var x = inputs[k];
      if (!isNum(x)) fail(LABEL[k] + ' is not a valid number.');
      given.push(k); v[k] = x;
    });
    if (given.length < 2) fail('Enter two known values. A right triangle needs two independent measurements, at least one of them a length.');
    if (given.length > 2) fail('Enter exactly two known values (you entered ' + given.length + '). Clear the extra fields so the result is not over-specified.');
    given.forEach(function (k) { if (ANGLES[k]) needAcute(k, v[k]); else needPos(k, v[k]); });
    if (ANGLES[given[0]] && ANGLES[given[1]]) {
      fail('Two angles are not enough. They fix the shape of the triangle but not its size. Add one side, the area, the altitude or the perimeter.');
    }

    var key = pairKey(given);
    var fn = SOLVERS[key];
    if (!fn) fail('That combination of values is not supported.');
    var r = fn(v, f);
    if (!(r.a > 0 && r.b > 0 && isFinite(r.a) && isFinite(r.b))) fail('Those values do not describe a valid right triangle.');

    var out = fromLegs(r.a, r.b);
    var notes = [];
    var steps = r.steps.slice();
    if (r.ambiguous) {
      // present with a <= b so the answer is reproducible; the mirror image is the same triangle
      if (out.a > out.b) out = fromLegs(r.b, r.a);
      notes.push('These inputs fit two mirror-image triangles. The legs are interchangeable, so a \u2264 b is shown. Swap a with b and \u03B1 with \u03B2 for the other labelling.');
    }
    // the two given values are echoed exactly as entered (guards against round-trip drift)
    var values = {};
    Object.keys(out).forEach(function (k) { values[k] = out[k]; });

    steps.push('c = \u221A(a\u00B2 + b\u00B2) = ' + f(out.c));
    steps.push('\u03B1 = atan(a / b) = ' + f(out.alpha) + '\u00B0,  \u03B2 = 90\u00B0 \u2212 \u03B1 = ' + f(out.beta) + '\u00B0');
    steps.push('A = ab/2 = ' + f(out.A) + ',  P = a + b + c = ' + f(out.P) + ',  s = P/2 = ' + f(out.s));
    steps.push('h = ab/c = ' + f(out.h) + ',  r = (a + b \u2212 c)/2 = ' + f(out.r) + ',  R = c/2 = ' + f(out.R));

    return { ok: true, values: values, given: given, steps: steps, notes: notes, checks: verify(values), version: VERSION };
  }

  /** Independent consistency checks that do not reuse the solving formulas. */
  function verify(o) {
    var tol = 1e-9 * Math.max(1, o.c);
    var checks = [];
    function add(name, lhs, rhs, tolOverride) {
      var t = tolOverride || tol;
      checks.push({ name: name, lhs: lhs, rhs: rhs, pass: Math.abs(lhs - rhs) <= t * Math.max(1, Math.abs(rhs)) });
    }
    add('Pythagoras: a\u00B2 + b\u00B2 = c\u00B2', o.a * o.a + o.b * o.b, o.c * o.c);
    add('Angles: \u03B1 + \u03B2 = 90\u00B0', o.alpha + o.beta, 90);
    add('sin\u03B1 = a/c', Math.sin(o.alpha * RAD), o.a / o.c);
    add('cos\u03B1 = b/c', Math.cos(o.alpha * RAD), o.b / o.c);
    add('tan\u03B1 = a/b', Math.tan(o.alpha * RAD), o.a / o.b);
    add('Inradius two ways: (a+b\u2212c)/2 = A/s', (o.a + o.b - o.c) / 2, o.A / o.s);
    add('Circumradius: R = c/2', o.R, o.c / 2);
    add('Altitude: h\u00B7c = a\u00B7b', o.h * o.c, o.a * o.b);
    return checks;
  }


  /* ---------- Mode 02: geometry breakdown ---------- */
  // metres per unit; area factor is the square
  var UNITS = { mm: 0.001, cm: 0.01, m: 1, km: 1000, 'in': 0.0254, ft: 0.3048, yd: 0.9144 };

  /** Convert a length between units (unit '' or unknown = no conversion). */
  function convertLength(x, from, to) {
    if (!from || !to || from === to || !UNITS[from] || !UNITS[to]) return x;
    return x * UNITS[from] / UNITS[to];
  }

  /**
   * geometry(values, fmt, unit)
   * Returns the six geometric properties as rows:
   *   { key, name, sym, formula, working, value, kind }  kind = 'length' | 'area'
   * `values` is the object returned by solve().values (in the input length unit).
   * Working text substitutes the actual numbers so the result can be reproduced by hand.
   */
  function geometry(o, fmt) {
    var f = fmt || function (x) { return String(Math.round(x * 1e4) / 1e4); };
    return [
      { key: 'A', name: 'Area', sym: 'A', formula: 'A = ab/2', working: f(o.a) + ' \u00D7 ' + f(o.b) + ' / 2', value: o.A, kind: 'area' },
      { key: 'P', name: 'Perimeter', sym: 'P', formula: 'P = a + b + c', working: f(o.a) + ' + ' + f(o.b) + ' + ' + f(o.c), value: o.P, kind: 'length' },
      { key: 's', name: 'Semiperimeter', sym: 's', formula: 's = P/2', working: f(o.P) + ' / 2', value: o.s, kind: 'length' },
      { key: 'h', name: 'Altitude to hypotenuse', sym: 'h', formula: 'h = ab/c', working: f(o.a) + ' \u00D7 ' + f(o.b) + ' / ' + f(o.c), value: o.h, kind: 'length' },
      { key: 'r', name: 'Inradius', sym: 'r', formula: 'r = (a + b \u2212 c)/2', working: '(' + f(o.a) + ' + ' + f(o.b) + ' \u2212 ' + f(o.c) + ') / 2', value: o.r, kind: 'length' },
      { key: 'R', name: 'Circumradius', sym: 'R', formula: 'R = c/2', working: f(o.c) + ' / 2', value: o.R, kind: 'length' }
    ];
  }

  /** Independent cross-checks specific to the geometry breakdown. */
  function geometryChecks(o) {
    var out = [];
    function add(name, l, r) { out.push({ name: name, pass: Math.abs(l - r) <= 1e-9 * Math.max(1, Math.abs(r)) }); }
    add('Inradius two ways: (a+b\u2212c)/2 = A/s', o.r, o.A / o.s);
    add('Area two ways: ab/2 = c\u00B7h/2', o.A, o.c * o.h / 2);
    add('Area from inradius: A = r\u00B7s', o.A, o.r * o.s);
    add('Semiperimeter: s = P/2', o.s, o.P / 2);
    add('Circumradius is half the hypotenuse', o.R, o.c / 2);
    add('Leg sum: a + b = 2(r + R)', o.a + o.b, 2 * (o.r + o.R));
    return out;
  }


  /* ---------- Mode 03: trigonometry ---------- */
  function clean(x) { return Math.abs(x) < 1e-12 ? 0 : x; }
  function norm360(d) { var r = d % 360; if (r < 0) r += 360; return Math.abs(r - 360) < 1e-12 ? 0 : r; }

  /** Decimal degrees -> degrees, minutes, seconds. sdp = decimals on the seconds. */
  function toDMS(deg, sdp) {
    sdp = sdp === undefined ? 2 : sdp;
    var neg = deg < 0, p = Math.pow(10, sdp);
    var u = Math.round(Math.abs(deg) * 3600 * p);          // total in units of 1/p seconds
    var d = Math.floor(u / (3600 * p)), rem = u - d * 3600 * p;
    var m = Math.floor(rem / (60 * p)), sec = (rem - m * 60 * p) / p;
    var secTxt = sec.toFixed(sdp);
    return { neg: neg, d: d, m: m, s: sec,
      text: (neg ? '\u2212' : '') + d + '\u00B0 ' + m + '\u2032 ' + secTxt + '\u2033' };
  }

  /**
   * Parse degrees given as decimal or DMS.
   * Accepts: 36.8699, 36.8699\u00B0, 36\u00B0 52' 11.6", 36 52 11.6, 36:52:11.6, -12 30 0, 36d52m11.6s
   * Returns degrees, or NaN. Minutes and seconds must be below 60 when present.
   */
  function parseDMS(src) {
    var t = String(src).trim();
    if (!t) return NaN;
    if (!/^[\s\d.+\-\u2212\u00B0'\u2019\u2032"\u2033\u201D:dms]+$/i.test(t)) return NaN;
    t = t.replace(/\u2212/g, '-');
    var neg = /^\s*-/.test(t);
    var nums = t.match(/\d+\.?\d*|\.\d+/g);
    if (!nums || nums.length > 3) return NaN;
    if (/-/.test(t.replace(/^\s*-/, ''))) return NaN;       // a minus anywhere but the front
    var v = nums.map(parseFloat);
    if (v.length > 1 && v[1] >= 60) return NaN;
    if (v.length > 2 && v[2] >= 60) return NaN;
    if (v.length > 1 && v[0] % 1 !== 0) return NaN;          // decimal only on the last part
    if (v.length > 2 && v[1] % 1 !== 0) return NaN;
    var d = v[0] + (v[1] || 0) / 60 + (v[2] || 0) / 3600;
    return neg ? -d : d;
  }

  /** Any angle in degrees -> all six ratios, quadrant and reference angle. */
  function trig(deg) {
    var th = norm360(deg), r = deg * RAD;
    var sn = clean(Math.sin(r)), cs = clean(Math.cos(r));
    var quad, ref, onAxis = false;
    if (th === 0 || th === 180) { quad = 'on the x-axis'; ref = 0; onAxis = true; }
    else if (th === 90 || th === 270) { quad = 'on the y-axis'; ref = 90; onAxis = true; }
    else if (th < 90) { quad = 'Quadrant I'; ref = th; }
    else if (th < 180) { quad = 'Quadrant II'; ref = 180 - th; }
    else if (th < 270) { quad = 'Quadrant III'; ref = th - 180; }
    else { quad = 'Quadrant IV'; ref = 360 - th; }
    return {
      deg: deg, normalised: th, rad: r, sin: sn, cos: cs,
      tan: cs === 0 ? null : clean(sn / cs),
      csc: sn === 0 ? null : 1 / sn,
      sec: cs === 0 ? null : 1 / cs,
      cot: sn === 0 ? null : clean(cs / sn),
      quadrant: quad, reference: ref, onAxis: onAxis
    };
  }

  /**
   * Inverse trig. fn = 'sin' | 'cos' | 'tan'. Returns the principal value and every
   * solution in [0, 360). Throws for |value| > 1 on sin and cos.
   */
  function inverse(fn, value) {
    if (!isNum(value)) fail('Enter a valid number.');
    var p, sols;
    if (fn === 'sin') {
      if (Math.abs(value) > 1 + 1e-12) fail('sin\u207B\u00B9 needs a value between \u22121 and 1.');
      var v = Math.max(-1, Math.min(1, value));
      p = Math.asin(v) / RAD; sols = [norm360(p), norm360(180 - p)];
    } else if (fn === 'cos') {
      if (Math.abs(value) > 1 + 1e-12) fail('cos\u207B\u00B9 needs a value between \u22121 and 1.');
      var w = Math.max(-1, Math.min(1, value));
      p = Math.acos(w) / RAD; sols = [norm360(p), norm360(360 - p)];
    } else if (fn === 'tan') {
      p = Math.atan(value) / RAD; sols = [norm360(p), norm360(p + 180)];
    } else fail('Unknown function.');
    var uniq = [];
    sols.forEach(function (x) { if (!uniq.some(function (y) { return Math.abs(y - x) < 1e-9; })) uniq.push(x); });
    uniq.sort(function (x, y) { return x - y; });
    p = clean(p);
    return {
      fn: fn, value: value, principal: p, principalRad: p * RAD, solutions: uniq,
      acute: (p > 0 && p < 90) ? p : null,
      range: fn === 'cos' ? '0\u00B0 to 180\u00B0' : '\u221290\u00B0 to 90\u00B0'
    };
  }

  /**
   * SOHCAHTOA from two sides of a right triangle. Gives angle alpha (opposite a) and
   * the ratio relations. Sides must be legs a, b or hypotenuse c (two of the three).
   */
  function anglesFromSides(sides) {
    var r = solve(sides);                      // validates and reuses the Mode 01 engine
    var v = r.values;
    return {
      alpha: v.alpha, beta: v.beta,
      ratios: [
        { name: 'sin\u03B1 = a/c', value: v.a / v.c },
        { name: 'cos\u03B1 = b/c', value: v.b / v.c },
        { name: 'tan\u03B1 = a/b', value: v.a / v.b },
        { name: 'sin\u03B2 = b/c', value: v.b / v.c },
        { name: 'cos\u03B2 = a/c', value: v.a / v.c },
        { name: 'tan\u03B2 = b/a', value: v.b / v.a }
      ],
      values: v
    };
  }


  /* ---------- Mode 04: special right triangles ---------- */
  var SQ3 = Math.sqrt(3);

  function posVal(v, label) { if (!isNum(v) || !(v > 0)) fail(label + ' must be a number above zero.'); }

  /** 30-60-90. which: 'short' (opposite 30\u00B0) | 'long' (opposite 60\u00B0) | 'hyp'. Ratio 1 : \u221A3 : 2. */
  function special30(value, which) {
    posVal(value, 'The side');
    var k, exact;
    if (which === 'short') k = value;
    else if (which === 'long') k = value / SQ3;
    else if (which === 'hyp') k = value / 2;
    else fail('Choose which side you know.');
    var t = fromLegs(k, k * SQ3);          // a = short leg (opposite alpha = 30)
    t.k = k;
    t.exact = { short: 'x', long: 'x\u221A3', hyp: '2x' };
    t.x = k;
    return t;
  }

  /** 45-45-90. which: 'leg' | 'hyp'. Ratio 1 : 1 : \u221A2. */
  function special45(value, which) {
    posVal(value, 'The side');
    var L;
    if (which === 'leg') L = value;
    else if (which === 'hyp') L = value / Math.SQRT2;
    else fail('Choose which side you know.');
    var t = fromLegs(L, L);
    t.k = L; t.x = L;
    t.exact = { leg: 'x', hyp: 'x\u221A2' };
    return t;
  }

  /** 3-4-5 family. which: 'a' (the 3 side) | 'b' (the 4 side) | 'c' (the 5 side). */
  function triple345(value, which) {
    posVal(value, 'The side');
    var base = { a: 3, b: 4, c: 5 };
    if (!base[which]) fail('Choose which side you know.');
    var k = value / base[which];
    var t = fromLegs(3 * k, 4 * k);
    t.k = k;
    t.whole = Math.abs(k - Math.round(k)) < 1e-9 && Math.round(k) >= 1;
    return t;
  }

  /**
   * Squareness check by the 3-4-5 (or any a, b, diagonal) method.
   * a, b = the two laid-out legs, d = measured diagonal, tol = allowed sideways error at the
   * end of the longer leg (same unit as a, b; optional).
   */
  function squareness(a, b, d, tol) {
    posVal(a, 'Leg a'); posVal(b, 'Leg b'); posVal(d, 'The measured diagonal');
    if (!(d < a + b) || !(d > Math.abs(a - b))) fail('Those three lengths cannot form a triangle. Check the measurements.');
    var exp = Math.hypot(a, b);
    var cosT = (a * a + b * b - d * d) / (2 * a * b);
    cosT = Math.max(-1, Math.min(1, cosT));
    var theta = Math.acos(cosT) / RAD;                 // angle between the two legs
    var errDeg = theta - 90;
    var longer = Math.max(a, b);
    var offset = longer * cosT;                        // sideways miss at the far end of the longer leg
    var out = { expectedDiagonal: exp, diagonalDifference: d - exp, angle: theta, errorDeg: errDeg,
                offset: offset, whole: null };
    if (tol !== undefined && tol !== null && tol !== '') {
      if (!isNum(tol) || tol < 0) fail('Tolerance must be zero or more.');
      out.tolerance = tol; out.withinTolerance = Math.abs(offset) <= tol;
    }
    return out;
  }


  /* ---------- Mode 05: altitudes and radii ---------- */
  /**
   * radii(o): o = values from solve()/fromLegs(). Returns altitudes, hypotenuse segments,
   * incircle and circumcircle data, and an independent coordinate check.
   * Coordinates: right-angle vertex C = (0,0), A = (b,0), B = (0,a).
   */
  function radii(o) {
    var p = o.a * o.a / o.c, q = o.b * o.b / o.c;          // hypotenuse segments next to B and A
    var inc = { x: o.r, y: o.r }, cir = { x: o.b / 2, y: o.a / 2 };
    var OI = Math.hypot(inc.x - cir.x, inc.y - cir.y);     // measured from coordinates
    return {
      h: o.a * o.b / o.c, onA: o.b, onB: o.a, onC: o.a * o.b / o.c,
      p: p, q: q,
      r: o.r, rDiameter: 2 * o.r, rCirc: 2 * Math.PI * o.r, rArea: Math.PI * o.r * o.r,
      R: o.R, RDiameter: 2 * o.R, RCirc: 2 * Math.PI * o.R, RArea: Math.PI * o.R * o.R,
      tanA: o.s - o.a, tanB: o.s - o.b, tanC: o.s - o.c,   // tangent lengths from vertices A, B, C
      ratio: o.R / o.r, OI: OI, incenter: inc, circumcenter: cir
    };
  }

  function radiiChecks(o) {
    var g = radii(o), out = [];
    function add(name, l, r) { out.push({ name: name, pass: Math.abs(l - r) <= 1e-9 * Math.max(1, Math.abs(r)) }); }
    add('Geometric mean: h\u00B2 = p \u00D7 q', g.h * g.h, g.p * g.q);
    add('Hypotenuse segments: p + q = c', g.p + g.q, o.c);
    add('Tangent length at the right angle equals r', g.tanC, o.r);
    add('Inradius two ways: (a+b\u2212c)/2 = A/s', (o.a + o.b - o.c) / 2, o.A / o.s);
    add('Euler: (distance from incentre to circumcentre)\u00B2 = R\u00B2 \u2212 2Rr', g.OI * g.OI, o.R * o.R - 2 * o.R * o.r);
    out.push({ name: 'R/r is at least 1 + \u221A2 (equal only for the 45\u00B0-45\u00B0-90\u00B0 triangle)', pass: g.ratio >= 1 + Math.SQRT2 - 1e-9 });
    return out;
  }

  /**
   * solveWithRadii(inputs): like solve() but r (inradius) and R (circumradius) are also accepted.
   * Exactly two values. r+h is not supported (it has no closed form).
   */
  function solveWithRadii(inputs, opts) {
    opts = opts || {};
    var f = opts.fmt || function (x) { return String(Math.round(x * 1e4) / 1e4); };
    var all = KEYS.concat(['r', 'R']), given = [], v = {};
    all.forEach(function (k) {
      var x = inputs[k];
      if (x === undefined || x === null || x === '') return;
      if (!isNum(x)) fail((LABEL[k] || (k === 'r' ? 'Inradius r' : 'Circumradius R')) + ' is not a valid number.');
      given.push(k); v[k] = x;
    });
    if (given.indexOf('r') < 0 && given.indexOf('R') < 0) return solve(inputs, opts);
    if (given.length < 2) fail('Enter two known values. A right triangle needs two independent measurements.');
    if (given.length > 2) fail('Enter exactly two known values (you entered ' + given.length + '). Clear the extra fields.');
    ['r', 'R'].forEach(function (k) { if (v[k] !== undefined && !(v[k] > 0)) fail((k === 'r' ? 'Inradius r' : 'Circumradius R') + ' must be greater than zero.'); });
    var other = given.filter(function (k) { return k !== 'r' && k !== 'R'; })[0];
    var res, pre = [], note = null, ambiguous = false;

    if (v.r !== undefined && v.R !== undefined) {
      var legs = sumProduct(2 * v.r + 2 * v.R, 2 * v.r * v.r + 4 * v.r * v.R);
      if (!legs || legs[0] <= 0 || v.R < (1 + Math.SQRT2) * v.r - 1e-12) fail('A right triangle needs R \u2265 (1 + \u221A2) \u00D7 r = ' + f((1 + Math.SQRT2) * v.r) + ' for that inradius.');
      pre.push('c = 2R = ' + f(2 * v.R) + ' and a + b = c + 2r = ' + f(2 * v.R + 2 * v.r));
      pre.push('ab = 2r\u00B2 + 4rR = ' + f(2 * v.r * v.r + 4 * v.r * v.R) + ', so a and b are the roots of x\u00B2 \u2212 (a+b)x + ab = 0');
      res = solve({ a: legs[0], b: legs[1] }, opts); ambiguous = true;
    } else if (v.R !== undefined) {
      if (other === 'c') fail('R and the hypotenuse c are linked (c = 2R). Give one of them.');
      pre.push('c = 2R = ' + f(2 * v.R));
      var inp = { c: 2 * v.R }; inp[other] = v[other];
      res = solve(inp, opts);
    } else {
      var r = v.r;
      if (other === 'a' || other === 'b') {
        var x = v[other];
        if (!(x > 2 * r)) fail('The leg must be longer than 2r = ' + f(2 * r) + '.');
        var y = 2 * r * (x - r) / (x - 2 * r);
        pre.push('From r = (a + b \u2212 c)/2 with c\u00B2 = a\u00B2 + b\u00B2: other leg = 2r(x \u2212 r)/(x \u2212 2r) = ' + f(y));
        var i2 = {}; i2[other] = x; i2[other === 'a' ? 'b' : 'a'] = y;
        res = solve(i2, opts);
      } else if (other === 'c') {
        var legs2 = sumProduct(v.c + 2 * r, 2 * r * r + 2 * r * v.c);
        if (!legs2 || legs2[0] <= 0) fail('The inradius is too large for that hypotenuse (r \u2264 c/(2(1 + \u221A2)) = ' + f(v.c / (2 * (1 + Math.SQRT2))) + ').');
        pre.push('a + b = c + 2r = ' + f(v.c + 2 * r) + ' and ab = 2r\u00B2 + 2rc = ' + f(2 * r * r + 2 * r * v.c));
        res = solve({ a: legs2[0], b: legs2[1] }, opts); ambiguous = true;
      } else if (other === 'alpha' || other === 'beta') {
        var ang = v[other];
        if (!(ang > 0 && ang < 90)) fail('Angle must be between 0\u00B0 and 90\u00B0 (exclusive).');
        var c = 2 * r / (sd(ang) + cd(ang) - 1);
        pre.push('r = c(sin + cos \u2212 1)/2, so c = 2r / (sin' + (other === 'alpha' ? '\u03B1' : '\u03B2') + ' + cos' + (other === 'alpha' ? '\u03B1' : '\u03B2') + ' \u2212 1) = ' + f(c));
        var i3 = { c: c }; i3[other] = ang;
        res = solve(i3, opts);
      } else if (other === 'A') {
        pre.push('r = A/s, so s = A/r and P = 2A/r = ' + f(2 * v.A / r));
        res = solve({ A: v.A, P: 2 * v.A / r }, opts);
      } else if (other === 'P') {
        pre.push('r = A/s with s = P/2, so A = rP/2 = ' + f(r * v.P / 2));
        res = solve({ A: r * v.P / 2, P: v.P }, opts);
      } else {
        fail('The inradius with the altitude has no closed form. Use r with a side, hypotenuse, angle, area or perimeter.');
      }
    }
    var out = res.values;
    if (v.r !== undefined && Math.abs(out.r - v.r) > 1e-6 * Math.max(1, v.r)) fail('Those values do not describe a right triangle.');
    if (v.R !== undefined && Math.abs(out.R - v.R) > 1e-6 * Math.max(1, v.R)) fail('Those values do not describe a right triangle.');
    res.steps = pre.concat(res.steps);
    if (ambiguous) { res.notes = res.notes.length ? res.notes : ['These inputs fit two mirror-image triangles. The legs are interchangeable, so a \u2264 b is shown. Swap a with b and \u03B1 with \u03B2 for the other labelling.']; if (out.a > out.b) { res.values = fromLegs(out.b, out.a); res.checks = verify(res.values); } }
    res.given = given;
    return res;
  }


  /* ---------- Mode 06: Pythagorean triples ---------- */
  var MAX_SIDE = 1e6;          // largest side accepted by findBySide / check
  var MAX_HYP = 250000;        // largest hypotenuse accepted by listByHypotenuse
  var MAX_ROWS = 300000;       // safety cap on generated rows

  function gcd(x, y) { x = Math.abs(x); y = Math.abs(y); while (y) { var t = x % y; x = y; y = t; } return x; }
  function isInt(x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; }

  function mkTriple(a, b, c, m, n, k, prim) {
    if (a > b) { var t = a; a = b; b = t; }
    return { a: a, b: b, c: c, m: m, n: n, k: k, primitive: prim, perimeter: a + b + c, area: a * b / 2 };
  }

  /** Euclid's formula. m > n > 0 integers, k >= 1 integer. Legs returned with a <= b. */
  function fromEuclid(m, n, k) {
    k = k === undefined ? 1 : k;
    if (!isInt(m) || !isInt(n) || !isInt(k)) fail('m, n and k must be whole numbers.');
    if (!(n >= 1)) fail('n must be at least 1.');
    if (!(m > n)) fail('m must be larger than n.');
    if (!(k >= 1)) fail('k must be at least 1.');
    if (m > 1e6) fail('m is too large (limit 1,000,000).');
    var prim = gcd(m, n) === 1 && ((m - n) % 2 === 1);
    var base = [m * m - n * n, 2 * m * n, m * m + n * n];
    var g = gcd(gcd(base[0], base[1]), base[2]);
    var t = mkTriple(base[0] * k, base[1] * k, base[2] * k, m, n, k, prim && k === 1);
    t.baseGcd = g;          // 1 when (m, n) really generates a primitive base
    t.generatesPrimitiveBase = g === 1;
    return t;
  }

  /** Describe a triple: is it Pythagorean, primitive, and which (m, n, k) builds it. */
  function checkTriple(x, y, z) {
    [x, y, z].forEach(function (v) { if (!isNum(v) || !(v > 0)) fail('All three sides must be numbers above zero.'); });
    var arr = [x, y, z].sort(function (p, q) { return p - q; });
    var a = arr[0], b = arr[1], c = arr[2];
    var res = { a: a, b: b, c: c, sides: [x, y, z] };
    var allInt = isInt(a) && isInt(b) && isInt(c);
    var lhs = a * a + b * b, rhs = c * c;
    res.pythagorean = Math.abs(lhs - rhs) <= 1e-9 * Math.max(1, rhs);
    res.integers = allInt;
    res.lhs = lhs; res.rhs = rhs;
    res.hypotenuseNeeded = Math.hypot(a, b);
    res.hypotenuseIsInteger = Math.abs(res.hypotenuseNeeded - Math.round(res.hypotenuseNeeded)) < 1e-9;
    if (res.pythagorean && allInt) {
      var g = gcd(gcd(a, b), c);
      var pa = a / g, pb = b / g, pc = c / g;
      var odd = pa % 2 === 1 ? pa : pb;
      var m = Math.round(Math.sqrt((pc + odd) / 2)), n = Math.round(Math.sqrt((pc - odd) / 2));
      res.k = g; res.primitive = g === 1; res.base = [pa, pb, pc]; res.m = m; res.n = n;
      res.euclidOk = (m * m - n * n === odd) && (m * m + n * n === pc);
    }
    return res;
  }

  /**
   * All integer right triangles with minC <= c <= maxC.
   * opts: primitiveOnly (bool), minC (default 1). Sorted by c, then a.
   */
  function listByHypotenuse(maxC, opts) {
    opts = opts || {};
    var minC = opts.minC === undefined ? 1 : opts.minC;
    if (!isInt(maxC) || !isInt(minC)) fail('Hypotenuse limits must be whole numbers.');
    if (minC < 1) fail('The minimum hypotenuse must be at least 1.');
    if (maxC < minC) fail('The maximum hypotenuse must not be below the minimum.');
    if (maxC > MAX_HYP) fail('Maximum hypotenuse is limited to ' + MAX_HYP.toLocaleString('en-US') + ' so the list stays fast. Narrow the range.');
    var out = [];
    for (var m = 2; m * m + 1 <= maxC; m++) {
      for (var n = 1; n < m; n++) {
        var c0 = m * m + n * n;
        if (c0 > maxC) break;
        if (((m - n) & 1) === 0 || gcd(m, n) !== 1) continue;
        var a0 = m * m - n * n, b0 = 2 * m * n;
        var kMax = opts.primitiveOnly ? 1 : Math.floor(maxC / c0);
        var kMin = Math.max(1, Math.ceil(minC / c0));
        for (var k = kMin; k <= kMax; k++) {
          out.push(mkTriple(a0 * k, b0 * k, c0 * k, m, n, k, k === 1));
          if (out.length > MAX_ROWS) fail('That range produces too many triples. Narrow it or tick "primitive only".');
        }
      }
    }
    out.sort(function (p, q) { return p.c - q.c || p.a - q.a; });
    return out;
  }

  function factorize(n) {
    var f = {}, x = n;
    for (var p = 2; p * p <= x; p += (p === 2 ? 1 : 2)) { while (x % p === 0) { f[p] = (f[p] || 0) + 1; x /= p; } }
    if (x > 1) f[x] = (f[x] || 0) + 1;
    return f;
  }
  function divisors(f) {
    var d = [1];
    Object.keys(f).forEach(function (pk) {
      var p = +pk, e = f[pk], cur = d.slice(), pw = 1;
      for (var i = 1; i <= e; i++) { pw *= p; cur.forEach(function (x) { d.push(x * pw); }); }
    });
    return d.sort(function (x, y) { return x - y; });
  }

  /**
   * Every integer right triangle in which `n` is a side.
   * Each result carries role: 'leg' or 'hypotenuse'. n is a whole number up to 1,000,000.
   */
  function findBySide(n) {
    if (!isInt(n) || n < 1) fail('Enter a whole number of 1 or more.');
    if (n > MAX_SIDE) fail('The side is limited to ' + MAX_SIDE.toLocaleString('en-US') + '.');
    var out = [], seen = {};
    function add(a, b, c, role) {
      var key = role + ':' + a + ',' + b + ',' + c;
      if (seen[key]) return; seen[key] = 1;
      var g = gcd(gcd(a, b), c), pa = a / g, pb = b / g, pc = c / g, odd = pa % 2 === 1 ? pa : pb;
      var m = Math.round(Math.sqrt((pc + odd) / 2)), nn = Math.round(Math.sqrt((pc - odd) / 2));
      var t = mkTriple(a, b, c, m, nn, g, g === 1); t.role = role; out.push(t);
    }
    // n as a leg: n^2 = (c-b)(c+b), both factors same parity
    var fSq = {}, f = factorize(n);
    Object.keys(f).forEach(function (p) { fSq[p] = 2 * f[p]; });
    divisors(fSq).forEach(function (d) {
      var e = n * n / d;
      if (d < e && ((d + e) % 2 === 0)) { var c = (d + e) / 2, o = (e - d) / 2; if (o > 0) add(n, o, c, 'leg'); }
    });
    // n as the hypotenuse: for every divisor c0 of n, primitive triples with hypotenuse c0
    divisors(f).forEach(function (c0) {
      if (c0 < 5) return;
      var kk = n / c0;
      for (var m = Math.ceil(Math.sqrt(c0 / 2)); m * m < c0; m++) {
        var r = c0 - m * m, nn = Math.round(Math.sqrt(r));
        if (nn * nn !== r || nn >= m || nn < 1) continue;
        if (((m - nn) & 1) === 0 || gcd(m, nn) !== 1) continue;
        add((m * m - nn * nn) * kk, 2 * m * nn * kk, n, 'hypotenuse');
      }
    });
    out.sort(function (p, q) { return (p.role === q.role ? 0 : (p.role === 'leg' ? -1 : 1)) || p.c - q.c; });
    return out;
  }


  /* ---------- Mode 07: engineering applications ---------- */
  function posNum(v, label) { if (!isNum(v) || !(v > 0)) fail(label + ' must be a number above zero.'); }

  /**
   * Slope solver for roofs, ramps and any incline.
   * Two values from: rise, run, length (the sloping side), angle (deg), slopePct (rise/run*100),
   * ratio (the n in 1:n, so run/rise), pitch12 (rise per 12 of run).
   * At most one of angle / slopePct / ratio / pitch12 (they all describe the same thing).
   * Returns values from solve() plus slopePct, ratio, pitch12.
   */
  function slopeSolve(inp, opts) {
    var sizeKeys = ['rise', 'run', 'length'], angKeys = ['angle', 'slopePct', 'ratio', 'pitch12'];
    var given = [];
    sizeKeys.concat(angKeys).forEach(function (k) { if (inp[k] !== undefined && inp[k] !== null && inp[k] !== '') { if (!isNum(inp[k])) fail('Enter valid numbers.'); given.push(k); } });
    if (given.length < 2) fail('Enter two known values (for example rise and run, or run and slope).');
    if (given.length > 2) fail('Enter exactly two known values (you entered ' + given.length + '). Clear the extra fields.');
    var angs = given.filter(function (k) { return angKeys.indexOf(k) >= 0; });
    var sizes = given.filter(function (k) { return sizeKeys.indexOf(k) >= 0; });
    if (angs.length === 2) fail('Angle, slope %, ratio and pitch all describe the same slope. Give only one of them and one length.');
    given.forEach(function (k) { posNum(inp[k], { rise: 'Rise', run: 'Run', length: 'Length', angle: 'Angle', slopePct: 'Slope %', ratio: 'Ratio n', pitch12: 'Pitch' }[k]); });
    var q = {};
    if (inp.rise !== undefined && inp.rise !== '') q.a = inp.rise;
    if (inp.run !== undefined && inp.run !== '') q.b = inp.run;
    if (inp.length !== undefined && inp.length !== '') q.c = inp.length;
    if (angs.length) {
      var k = angs[0], t;                       // t = tan(angle) = rise/run
      if (k === 'angle') { if (!(inp.angle < 90)) fail('Angle must be below 90\u00B0.'); q.alpha = inp.angle; }
      else {
        t = k === 'slopePct' ? inp.slopePct / 100 : k === 'ratio' ? 1 / inp.ratio : inp.pitch12 / 12;
        q.alpha = Math.atan(t) / RAD;
      }
    }
    var r = solve(q, opts);
    var v = r.values;
    v.slopePct = v.a / v.b * 100; v.ratio = v.b / v.a; v.pitch12 = 12 * v.a / v.b; v.angle = v.alpha;
    v.rise = v.a; v.run = v.b; v.length = v.c;
    return r;
  }

  /**
   * Ladder set-up. Two of: L (ladder length), H (height reached up the wall),
   * D (distance of the foot from the wall), theta (angle with the ground, degrees).
   * Guidance uses the common 4-to-1 practice: foot about one quarter of the working length out,
   * which is an angle of about 75.5 degrees.
   */
  function ladder(inp, opts) {
    var q = {};
    if (inp.L !== undefined && inp.L !== '') q.c = inp.L;
    if (inp.H !== undefined && inp.H !== '') q.a = inp.H;
    if (inp.D !== undefined && inp.D !== '') q.b = inp.D;
    if (inp.theta !== undefined && inp.theta !== '') q.alpha = inp.theta;
    var r = solve(q, opts), v = r.values;
    var ideal = Math.acos(0.25) / RAD;
    var dev = v.alpha - ideal, status;
    if (Math.abs(dev) <= 2) status = 'near';
    else if (dev > 0) status = 'steep';
    else status = 'shallow';
    r.ladder = { L: v.c, H: v.a, D: v.b, theta: v.alpha, recommendedBase: v.c / 4, recommendedAngle: ideal,
                 baseRatio: v.b / v.c, baseDeviation: v.b - v.c / 4, angleDeviation: dev, status: status };
    return r;
  }

  /** Box (enclosure) diagonals. */
  function boxDiagonal(w, h, d) {
    posNum(w, 'Width'); posNum(h, 'Height'); posNum(d, 'Depth');
    return { widthHeight: Math.hypot(w, h), widthDepth: Math.hypot(w, d), heightDepth: Math.hypot(h, d),
             space: Math.sqrt(w * w + h * h + d * d), volume: w * h * d };
  }

  /** Compare a measured face diagonal with the expected one. tol applies to the difference. */
  function diagonalCheck(w, h, measured, tol) {
    posNum(w, 'Width'); posNum(h, 'Height'); posNum(measured, 'The measured diagonal');
    var exp = Math.hypot(w, h), diff = measured - exp;
    var out = { expected: exp, difference: diff };
    if (tol !== undefined && tol !== null && tol !== '') {
      if (!isNum(tol) || tol < 0) fail('Tolerance must be zero or more.');
      out.tolerance = tol; out.within = Math.abs(diff) <= tol;
    }
    return out;
  }

  /**
   * Rectangular foundation perpendicularity from the two diagonals.
   * L, W = measured sides; d1, d2 = measured diagonals; tol applies to |d1 - d2|.
   * For a true rectangle d1 = d2 = sqrt(L^2 + W^2). For a parallelogram,
   * cos(theta) = (d2^2 - d1^2) / (4 L W) gives the corner angle.
   */
  function foundationCheck(L, W, d1, d2, tol) {
    posNum(L, 'Side L'); posNum(W, 'Side W'); posNum(d1, 'Diagonal 1'); posNum(d2, 'Diagonal 2');
    var exp = Math.hypot(L, W);
    var c = (d2 * d2 - d1 * d1) / (4 * L * W);
    if (Math.abs(c) > 1) fail('Those measurements cannot be a four-sided shape with parallel sides. Re-check the sides and diagonals.');
    var theta = Math.acos(c) / RAD;
    var closure = (d1 * d1 + d2 * d2) / 2 - (L * L + W * W);   // 0 for a parallelogram
    var out = { expected: exp, d1Diff: d1 - exp, d2Diff: d2 - exp, diagonalMismatch: d1 - d2,
                angle: theta, angleError: theta - 90, closure: closure,
                closureRelative: closure / (L * L + W * W) };
    if (tol !== undefined && tol !== null && tol !== '') {
      if (!isNum(tol) || tol < 0) fail('Tolerance must be zero or more.');
      out.tolerance = tol; out.within = Math.abs(d1 - d2) <= tol;
    }
    return out;
  }

  /**
   * Straight-line displacement between two cable end points and the route length along
   * right-angle segments. x, y, z are the horizontal, vertical and (optional) sideways offsets.
   * Allowances are a planning aid only: slackPct is added to the routed length, endAllowance
   * is added once per termination (ends, default 2).
   */
  function cableDisplacement(x, y, z, opts) {
    opts = opts || {};
    x = Math.abs(x); y = Math.abs(y); z = Math.abs(z || 0);
    [x, y, z].forEach(function (v) { if (!isNum(v)) fail('Enter valid distances.'); });
    if (!(x > 0 || y > 0 || z > 0)) fail('Enter at least one distance above zero.');
    var slack = opts.slackPct || 0, endA = opts.endAllowance || 0, ends = opts.ends === undefined ? 2 : opts.ends;
    if (slack < 0 || endA < 0 || ends < 0) fail('Allowances cannot be negative.');
    var straight = Math.sqrt(x * x + y * y + z * z), routed = x + y + z;
    return { straight: straight, plan2d: Math.hypot(x, z), elevationAngle: Math.atan2(y, Math.hypot(x, z)) / RAD,
             routed: routed, extraFromRouting: routed - straight,
             slackAdded: routed * slack / 100, endAdded: endA * ends,
             planningLength: routed * (1 + slack / 100) + endA * ends };
  }


  /* ---------- Mode 08: diagram layout and dragging ---------- */
  /**
   * diagramLayout(v, o): pixel layout for the drawing. Pure maths, so it can be tested without a browser.
   * v = values from solve()/fromLegs(). o = { width, height, pad, circle, scale, ox, oy }.
   * World axes: right-angle vertex C = (0,0), A = (b,0), B = (0,a). Screen y points down.
   * One uniform scale is used for x and y, so the 90 degree angle and all proportions are exact.
   * Pass scale (and ox, oy) to freeze the drawing while a vertex is being dragged.
   */
  function diagramLayout(v, o) {
    var W = o.width, H = o.height, pad = o.pad === undefined ? 40 : o.pad;
    var cen = { x: v.b / 2, y: v.a / 2 }, R = v.c / 2;
    var xmin = 0, xmax = v.b, ymin = 0, ymax = v.a;
    if (o.circle) { xmin = Math.min(xmin, cen.x - R); xmax = Math.max(xmax, cen.x + R); ymin = Math.min(ymin, cen.y - R); ymax = Math.max(ymax, cen.y + R); }
    var s, ox, oy;
    if (o.scale) { s = o.scale; ox = o.ox; oy = o.oy; }
    else {
      s = Math.min((W - 2 * pad) / (xmax - xmin), (H - 2 * pad) / (ymax - ymin));
      ox = (W - (xmax - xmin) * s) / 2 - xmin * s;
      oy = (H + (ymax - ymin) * s) / 2 + ymin * s;
    }
    function P(x, y) { return { x: ox + x * s, y: oy - y * s }; }
    var u = v.b * v.b / (v.c * v.c);                       // foot of the altitude from C, measured from A toward B
    var foot = { x: v.b * (1 - u), y: v.a * u };
    var g = radii(v);
    return { scale: s, ox: ox, oy: oy, width: W, height: H, pad: pad,
      C: P(0, 0), A: P(v.b, 0), B: P(0, v.a), F: P(foot.x, foot.y),
      incenter: P(g.incenter.x, g.incenter.y), inradius: v.r * s,
      circumcenter: P(cen.x, cen.y), circumradius: R * s,
      maxLegA: (H - 2 * pad) / s, maxLegB: (W - 2 * pad) / s };
  }

  function layoutToWorld(L, px, py) { return { x: (px - L.ox) / L.scale, y: (L.oy - py) / L.scale }; }

  /**
   * dragLeg: new legs while a vertex handle is dragged.
   * handle 'A' changes leg b (moves along the base), 'B' changes leg a (moves up the wall),
   * 'M' (middle of the hypotenuse) scales the whole triangle without changing its shape.
   * The right angle can never be broken because only these constrained moves exist.
   * st = { a, b, maxA, maxB, min, step } (step 0 = no snapping).
   */
  function dragLeg(handle, w, st) {
    var min = st.min === undefined ? 1e-6 : st.min;
    function snap(x) { return st.step > 0 ? Math.max(st.step, Math.round(x / st.step) * st.step) : x; }
    function clamp(x, hi) { return Math.max(min, Math.min(hi, x)); }
    if (handle === 'A') return { a: st.a, b: clamp(snap(w.x), st.maxB) };
    if (handle === 'B') return { a: clamp(snap(w.y), st.maxA), b: st.b };
    if (handle === 'M') {
      var m2 = (st.a * st.a + st.b * st.b) / 4;
      var k = (w.x * st.b / 2 + w.y * st.a / 2) / m2;
      var c0 = Math.hypot(st.a, st.b);
      if (st.step > 0) k = snap(c0 * k) / c0;
      k = Math.max(min / Math.min(st.a, st.b), Math.min(k, st.maxA / st.a, st.maxB / st.b));
      return { a: st.a * k, b: st.b * k };
    }
    fail('Unknown handle.');
  }

  /** Radians helper for display. */
  function toRad(deg) { return deg * RAD; }

  return {
    version: VERSION, KEYS: KEYS, LABEL: LABEL,
    solve: solve, verify: verify, fromLegs: fromLegs,
    geometry: geometry, geometryChecks: geometryChecks, convertLength: convertLength, UNITS: UNITS,
    diagramLayout: diagramLayout, layoutToWorld: layoutToWorld, dragLeg: dragLeg,
    slopeSolve: slopeSolve, ladder: ladder, boxDiagonal: boxDiagonal, diagonalCheck: diagonalCheck, foundationCheck: foundationCheck, cableDisplacement: cableDisplacement,
    gcd: gcd, fromEuclid: fromEuclid, checkTriple: checkTriple, listByHypotenuse: listByHypotenuse, findBySide: findBySide, TRIPLE_LIMITS: { side: MAX_SIDE, hyp: MAX_HYP },
    radii: radii, radiiChecks: radiiChecks, solveWithRadii: solveWithRadii,
    special30: special30, special45: special45, triple345: triple345, squareness: squareness,
    toDMS: toDMS, parseDMS: parseDMS, trig: trig, inverse: inverse, anglesFromSides: anglesFromSides, norm360: norm360,
    parseAngle: parseAngle, parseNumber: parseNumber, toRad: toRad
  };
});
