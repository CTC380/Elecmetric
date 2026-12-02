/* Elecmetric Root Calculator: engine for Mode 06 (Complex Root Calculator).
   All n complex n-th roots of z = a + b i, where a and b are exact rationals (whole numbers, decimals, fractions, scientific notation) and n is a whole number from 1 to 100.
   The roots are w_k = |z|^(1/n) (cos((theta + 2 pi k)/n) + i sin((theta + 2 pi k)/n)) for k = 0 ... n-1, with theta the principal argument of z in (-180 deg, 180 deg].
   The principal root is k = 0 (the root with the largest real part, as for the principal square root). The modulus |z| is exact: sqrt(a^2 + b^2) is taken by the
   Mode 04 radical engine (tools/radsimp_engine.js) and shown as an exact radical.
   Exact forms. For n = 2 the principal root has a closed form, w = p + q i with p = sqrt((|z| + a)/2) and q = sgn(b) sqrt((|z| - a)/2). When |z| is rational, p and q are
   exact radicals (sqrt(-9) = 3i, sqrt(3 + 4i) = 2 + i, sqrt(i) = (sqrt2/2) + (sqrt2/2) i) and the result is checked by exact rational arithmetic: p^2 = (|z| + a)/2,
   q^2 = (|z| - a)/2 and 2pq = b. For every other case, and for every root of every index, the real and imaginary parts need trigonometry, so they are computed in
   double precision, rounded to the places chosen (0 to 12) and marked approximate. Each root is checked by raising it back to the index in polar form (modulus and angle).
   A real negative number with an even index has no REAL root (Modes 01 to 04 say so); this mode gives its complex roots. z = 0 has the single root 0 (n-fold).
   Works in Node (module.exports) and in the browser (global CRoot, after Quad, NthRoot, RadSimp). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var RS = typeof require === 'function' && typeof module !== 'undefined' ? require('./radsimp_engine.js') : root.RadSimp;
  var R = Q.R, O = Q.ops, rs = Q.rs;
  var MAXINDEX = 100, MAXPLACES = 12, DEFPLACES = 6, LIMIT = 1e15, TWO_PI = 2 * Math.PI;
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function sup(n) { return String(n).split('').map(function (c) { return SUP[c]; }).join(''); }
  function sym(n) { return n === 2 ? '√' : n === 3 ? '∛' : sup(n) + '√'; }
  function U(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d∛√(⁰¹²³⁴⁵⁶⁷⁸⁹])/g, '$1\u2212'); }
  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function blank(t) { return t === undefined || t === null || String(t).trim() === ''; }
  function num(v) { return Number(v.n) / Number(v.d); }
  function parse(label, t) {
    if (blank(t)) return { v: R(0n), typed: '0' };
    var p = Q.parseNum(String(t).trim());
    if (p.error) return { error: label.charAt(0).toUpperCase() + label.slice(1) + ': ' + p.error };
    return { v: p.v, typed: String(t).trim() };
  }
  function parsePlaces(v) {
    if (v === undefined || v === null || v === '' || v === 'auto') return DEFPLACES;
    var p = Number(v); return !isFinite(p) || p !== Math.floor(p) || p < 0 || p > MAXPLACES ? null : p;
  }
  function parseIndex(t) {
    if (blank(t)) return { hint: 'Enter the root index n, a whole number from 1 to ' + MAXINDEX + '.' };
    var s = String(t).trim();
    if (!/^\d+$/.test(s)) return { error: 'The root index must be a whole number from 1 to ' + MAXINDEX + '. A decimal, negative or fractional index is not supported here.' };
    var n = Number(s);
    if (n === 0) return { error: 'A root index of 0 is undefined: the zeroth root of a number has no meaning. Use a whole number from 1 to ' + MAXINDEX + '.' };
    if (n > MAXINDEX) return { error: 'This calculator lists every root, so the index is limited to ' + MAXINDEX + '. Use a whole number from 1 to ' + MAXINDEX + '.' };
    return { n: n };
  }
  /* a number rounded to the places, as text; trailing zeros dropped; never "-0" */
  function f(x, places) {
    var t = x.toFixed(places);
    if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, '');
    if (t === '-0' || /^-0\.?$/.test(t)) t = '0';
    return t;
  }
  /* rectangular text for x + y i from rounded parts: 1.5 + 2i, -3i, 0.7071 - 0.7071i */
  function rect(x, y, places) {
    var a = f(x, places).replace(/^-/, '−'), b = f(Math.abs(y), places), neg = y < 0 && f(y, places) !== '0';
    var bi = b === '1' ? 'i' : b + 'i';
    if (b === '0') return a;
    if (a === '0') return (neg ? '−' : '') + bi;
    return a + (neg ? ' − ' : ' + ') + bi;
  }
  function ang(d, places) { return f(d, Math.min(places, 6)) + '°'; }
  function wrap(d) { d = d % TWO_PI; if (d > Math.PI) d -= TWO_PI; if (d <= -Math.PI) d += TWO_PI; return d; }
  function pm(t) { return /[\/·]/.test(t) ? '(' + t + ')' : t; }
  function exactRect(p, q, neg) {
    var re = p === '0' ? '' : p, im = q === '0' ? '' : (q === '1' ? 'i' : /^\d+$/.test(q) ? q + 'i' : pm(q) + ' i');
    if (!re && !im) return '0';
    if (!im) return re;
    if (!re) return (neg ? '−' : '') + im;
    return re + (neg ? ' − ' : ' + ') + im;
  }
  function modulusExact(S, places) { return RS.solve({ coeff: '', radicand: rs(S), index: 2, places: Math.min(places, RS.MAXPLACES) }); }

  function solve(input) {
    input = input || {};
    var places = parsePlaces(input.places);
    if (places === null) return fail('Decimal places must be a whole number from 0 to ' + MAXPLACES + '.');
    var ix = parseIndex(input.index);
    if (ix.hint) return hint(ix.hint);
    if (ix.error) return fail(ix.error, { badIndex: true });
    var n = ix.n, A = parse('the real part a', input.re), B = parse('the imaginary part b', input.im);
    if (A.error) return fail(A.error);
    if (B.error) return fail(B.error);
    if (blank(input.re) && blank(input.im)) return hint('Enter the real part a and the imaginary part b of z = a + b i (a blank part counts as 0).');
    var a = num(A.v), b = num(B.v);
    if (!isFinite(a) || !isFinite(b) || Math.abs(a) > LIMIT || Math.abs(b) > LIMIT) return fail('The real and imaginary parts must each be smaller than 1e15 in size for this calculator.');
    var S = O.add(O.mul(A.v, A.v), O.mul(B.v, B.v)), zero = S.n === 0n, aZero = O.sgn(A.v) === 0, bZero = O.sgn(B.v) === 0, bAbs = B.typed.replace(/^[-−+]/, ''), bPart = (bAbs === '1' ? '' : bAbs) + 'i';
    var zText = zero ? '0' : bZero ? U(A.typed) : aZero ? U((O.sgn(B.v) < 0 ? '-' : '') + bPart) : U(A.typed) + (O.sgn(B.v) < 0 ? ' − ' : ' + ') + bPart;
    var title = n === 1 ? 'z' : sym(n) + '(' + zText + ')';
    var mod = zero ? { ok: true, exact: '0', decimal: '0', decimalExact: true, perfect: true, decimalPlaces: 0, verify: [], verifyOk: true } : modulusExact(S, places);
    if (!mod.ok) return mod;
    var theta = zero ? 0 : Math.atan2(b, a), rho = Math.pow(Math.hypot(a, b), 1 / n), roots = [], i, verify = [], ok = true;
    for (i = 0; i < (zero ? 1 : n); i++) { var t = zero ? 0 : (theta + TWO_PI * i) / n; roots.push({ k: i, ang: t, x: zero ? 0 : rho * Math.cos(t), y: zero ? 0 : rho * Math.sin(t) }); }
    /* exact principal square root */
    var exact = null, exactOk = true, exactText = null;
    if (n === 2 && !zero && mod.perfect) {
      var m = Q.parseNum(String(mod.exact)).v, u = O.div(O.add(m, A.v), R(2n)), v = O.div(O.sub(m, A.v), R(2n));
      var pr = RS.solve({ coeff: '', radicand: rs(u), index: 2, places: 8 }), qr = RS.solve({ coeff: '', radicand: rs(v), index: 2, places: 8 });
      if (pr.ok && qr.ok) {
        var neg = O.sgn(B.v) < 0;
        exact = { p: pr, q: qr, neg: neg, u: u, v: v };
        exactText = exactRect(pr.exact, qr.exact, neg);
        var pqOk = O.sgn(O.sub(O.mul(u, v), O.div(O.mul(B.v, B.v), R(4n)))) === 0;
        verify.push(['Real part squared is (|z| + a) / 2 = ' + rs(u) + ': ' + (pr.verifyOk ? 'confirmed exactly' : 'not confirmed'), pr.verifyOk]);
        verify.push(['Imaginary part squared is (|z| − a) / 2 = ' + rs(v) + ': ' + (qr.verifyOk ? 'confirmed exactly' : 'not confirmed'), qr.verifyOk]);
        verify.push(['Exact rational check of 2pq = b: (pq)² = ' + rs(O.mul(u, v)) + ' = (b/2)² = ' + rs(O.div(O.mul(B.v, B.v), R(4n))), pqOk]);
        exactOk = pr.verifyOk && qr.verifyOk && pqOk;
      }
    }
    if (!exactText && !zero && bZero && O.sgn(A.v) > 0) {
      var rr = RS.solve({ coeff: '', radicand: rs(A.v), index: n, places: Math.min(places, RS.MAXPLACES) });
      if (rr.ok) { exact = { real: rr }; exactText = rr.exact; exactOk = rr.verifyOk; verify.push(['The principal root is the real positive root ' + sym(n) + rs(A.v) + ' = ' + U(rr.exact) + ', checked exactly by raising it to the power ' + n + (rr.verifyOk ? '' : ' (not confirmed)'), rr.verifyOk]); }
    }
    /* numeric checks: raise each root back to the index in polar form */
    var worstMod = 0, worstAng = 0, modZ = Math.hypot(a, b);
    roots.forEach(function (r) {
      var rm = Math.hypot(r.x, r.y);
      if (!zero) { worstMod = Math.max(worstMod, Math.abs(Math.pow(rm, n) - modZ) / modZ); worstAng = Math.max(worstAng, Math.abs(wrap(n * Math.atan2(r.y, r.x) - theta))); }
    });
    var modOk = zero ? true : worstMod < 1e-9, angOk = zero ? true : worstAng < 1e-9 * Math.max(1, n);
    verify.push(['Every root raised to the power ' + n + ' has modulus |z| = ' + (mod.exact === '0' ? '0' : U(mod.exact)) + ' (largest relative difference ' + (zero ? '0' : worstMod.toExponential(1)) + ', allowed 1e−9)', modOk]);
    verify.push(['Every root raised to the power ' + n + ' has the argument of z (largest difference ' + (zero ? '0' : worstAng.toExponential(1)) + ' rad, allowed ' + (1e-9 * Math.max(1, n)).toExponential(0) + ')', angOk]);
    if (n >= 2 && !zero) {
      var sx = 0, sy = 0, px = 1, py = 0;
      roots.forEach(function (r) { sx += r.x; sy += r.y; var nx = px * r.x - py * r.y, ny = px * r.y + py * r.x; px = nx; py = ny; });
      var scale = rho * n, sumOk = Math.hypot(sx, sy) <= 1e-9 * Math.max(1, scale), sign = n % 2 === 1 ? 1 : -1, prodOk = Math.hypot(px - sign * a, py - sign * b) <= 1e-9 * Math.max(1, modZ);
      verify.push(['The ' + n + ' roots add to 0 (Vieta: the coefficient of w' + (n > 2 ? sup(n - 1) : '') + (n === 2 ? '' : '') + ' is zero); computed sum ' + rect(sx, sy, 6) + ', allowed 1e−9 of the scale', sumOk]);
      verify.push(['The ' + n + ' roots multiply to ' + (sign === 1 ? '' : '−') + '(a + b i) = ' + rect(sign * a, sign * b, 6) + ' (Vieta, w' + sup(n) + ' − z = 0); computed product ' + rect(px, py, 6), prodOk]);
    }
    var allOk = exactOk && modOk && angOk && verify.every(function (v) { return v[1]; });
    var p0 = roots[0], principal = exactText ? exactText : rect(p0.x, p0.y, places), principalDec = rect(p0.x, p0.y, places);
    var exactAnswer = !!exactText && (exact.real ? exact.real.perfect : exact.p.perfect && exact.q.perfect);
    var rows = [];
    rows.push(['z', zero ? '0' : U(zText), 'a = ' + A.typed + ', b = ' + B.typed]);
    rows.push(['Modulus |z|', U(mod.exact) + (mod.decimalExact ? '' : ' ≈ ' + mod.decimal), mod.perfect ? 'Exact' : 'Exact radical √(a² + b²)']);
    rows.push(['Argument θ', zero ? 'not defined' : '≈ ' + ang(theta * 180 / Math.PI, places), zero ? 'z is zero' : 'Principal value, −180° < θ ≤ 180° (double-precision trigonometry)']);
    rows.push(['Root modulus |z|^(1/' + n + ')', zero ? '0' : '≈ ' + f(rho, places), 'Same for every root']);
    roots.forEach(function (r) {
      var isP = r.k === 0, ex = isP && exactText ? (exactText === principalDec ? exactText : exactText + '  ≈ ' + principalDec) : '≈ ' + rect(r.x, r.y, places);
      rows.push(['Root k = ' + r.k + (isP ? ' (principal)' : ''), zero ? '0' : ex, zero ? 'z = 0' : 'Angle ≈ ' + ang(r.ang * 180 / Math.PI, places)]);
    });
    var steps = [];
    steps.push('Write z in polar form: z = |z| (cos θ + i sin θ), with |z| = √(a² + b²) and θ the principal argument.');
    steps.push('Here a = ' + A.typed + ' and b = ' + B.typed + ', so |z| = √(' + rs(S) + ') = ' + U(mod.exact) + (mod.decimalExact ? '' : ' ≈ ' + mod.decimal) + (zero ? '.' : ' and θ ≈ ' + ang(theta * 180 / Math.PI, places) + '.'));
    if (zero) steps.push('A zero input has only the root 0 (repeated ' + n + ' times).');
    else {
      steps.push('The n-th roots are w_k = |z|^(1/n) (cos((θ + 360° k) / n) + i sin((θ + 360° k) / n)) for k = 0, 1, …, ' + (n - 1) + '. They all have modulus |z|^(1/' + n + ') ≈ ' + f(rho, places) + ' and lie on a circle, ' + (n === 1 ? 'a single point.' : (360 / n) + '° apart.'));
      if (exact && exact.real) steps.push('z is a positive real number, so the principal root is the real root ' + sym(n) + rs(A.v) + ' = ' + U(exact.real.exact) + '. The other roots are this value turned through multiples of ' + (360 / n) + '°.');
      else if (exactText) steps.push('For n = 2 the principal root has the closed form p + q i with p = √((|z| + a) / 2) = √' + rs(exact.u) + ' = ' + pm(exact.p.exact) + ' and q = ' + (exact.neg ? '−' : '') + '√((|z| − a) / 2) = ' + (exact.neg ? '−' : '') + '√' + rs(exact.v) + ' = ' + (exact.neg ? '−' : '') + pm(exact.q.exact) + ', so w₀ = ' + exactText + '. The second root is its negative.');
      else if (n === 2 && !mod.perfect) steps.push('For n = 2, |z| = ' + U(mod.exact) + ' is not rational, so the closed form for the parts needs nested radicals; the roots are given as decimals (marked ≈).');
      steps.push('Substitute k = 0 to ' + (n - 1) + ' to get the ' + n + ' roots in the table, each rounded to ' + places + ' place' + (places === 1 ? '' : 's') + '.');
    }
    steps.push('The principal root is ' + (zero ? '0' : principal + (exactText ? ' ≈ ' + principalDec : '')) + '.');
    var lines = ['Complex roots of z = ' + (zero ? '0' : U(zText)) + ', index ' + n, 'Modulus |z| = ' + U(mod.exact) + (mod.decimalExact ? '' : ' ≈ ' + mod.decimal), 'Principal root = ' + (zero ? '0' : principal + (exactText ? ' ≈ ' + principalDec : ''))];
    roots.forEach(function (r) { lines.push('k = ' + r.k + ': ' + (zero ? '0' : (r.k === 0 && exactText ? exactText + ' ≈ ' : '≈ ') + rect(r.x, r.y, places))); });
    var warnings = [];
    if (n === 2 && !zero && B.typed === '0' && O.sgn(A.v) < 0) warnings.push('A negative real number has no real square root. Its two square roots are the pure imaginary numbers ±' + (exactText ? exactText.replace('−', '') : '') + '.');
    else if (n % 2 === 0 && !zero && B.typed === '0' && O.sgn(A.v) < 0) warnings.push('A negative real number has no real root of even index. The real-number root calculators refuse it; here it has ' + n + ' complex roots.');
    return {
      ok: true, tool: 'croot', name: n === 1 ? 'w' : 'w₀', unit: '', index: n, title: title, perfect: exactAnswer, irrational: !exactAnswer, exact: principal, decimal: principalDec, decimalExact: exactAnswer,
      decimalPlaces: places, valueText: zero ? '0' : principal, valueSub: '≈ ' + (zero ? '0' : principalDec), rows: rows, steps: steps, verify: verify, verifyOk: allOk, warnings: warnings,
      roots: roots.map(function (r) { return { k: r.k, re: r.x, im: r.y, angle: r.ang * 180 / Math.PI, text: rect(r.x, r.y, places) }; }), modulus: mod.exact, argument: zero ? null : theta * 180 / Math.PI,
      sentence: U(title + ' = ' + (zero ? '0' : principal) + (exactText ? '' : ' (principal root)')), summary: U(lines.join('\n')),
      notes: [exact && exact.real ? 'The principal root is the exact real root; the other roots are decimals (marked ≈).' : exactText ? 'The principal square root is exact. The other root is its negative.' : 'The roots are approximate decimals (marked ≈) from double-precision trigonometry; the modulus ' + U(mod.exact) + ' is exact.']
    };
  }
  var api = { solve: solve, parseIndex: parseIndex, MAXINDEX: MAXINDEX, DEFPLACES: DEFPLACES, MAXPLACES: MAXPLACES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CRoot = api;
})(typeof self !== 'undefined' ? self : this);
