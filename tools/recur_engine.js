/* Elecmetric Number Sequence Calculator, Mode 04: Fibonacci & Recurrence Solver, engine.
   Exact rational arithmetic on BigInt. Browser: window.Recur. Node: require().
     generate({a0, a1, p, q, n0, findN, count})  aₙ = p·aₙ₋₁ + q·aₙ₋₂ from two starting values: terms, any term n, sum, characteristic roots, closed form
     fromList({text, n0, findN, count})         finds p and q from the first four terms, checks the rest
   Term n and the running sum use a 3×3 matrix power (state aₖ₊₁, aₖ, Sₖ), so large n costs only log n multiplications. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Recur = factory(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
var B = BigInt, MAXN = 1000000000n, MAXTERMS = 60;
/* ---------- rationals ---------- */
function gcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { var t = a % b; a = b; b = t; } return a; }
function Q(n, d) { n = B(n); d = d === undefined ? 1n : B(d); if (d === 0n) throw new Error('division by zero'); if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
var add = function (a, b) { return Q(a.n * b.d + b.n * a.d, a.d * b.d); };
var sub = function (a, b) { return Q(a.n * b.d - b.n * a.d, a.d * b.d); };
var mul = function (a, b) { return Q(a.n * b.n, a.d * b.d); };
var div = function (a, b) { return Q(a.n * b.d, a.d * b.n); };
var neg = function (a) { return Q(-a.n, a.d); };
var isZ = function (a) { return a.n === 0n; };
var eq = function (a, b) { return a.n === b.n && a.d === b.d; };
var isInt = function (a) { return a.d === 1n; };
var ZERO = Q(0), ONE = Q(1), TWO = Q(2);
function isqrt(n) { if (n < 2n) return n; var x = 1n << B(Math.ceil(n.toString(2).length / 2)); for (;;) { var y = (x + n / x) >> 1n; if (y >= x) return x; x = y; } }
function sqrtQ(a) { if (a.n < 0n) return null; var rn = isqrt(a.n), rd = isqrt(a.d); return rn * rn === a.n && rd * rd === a.d ? Q(rn, rd) : null; }
/* ---------- text ---------- */
var SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUBD = '₀₁₂₃₄₅₆₇₈₉';
function supInt(e) { return (e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map(function (c) { return SUP[+c]; }).join(''); }
function subs(k) { return String(k).replace(/-/g, '₋').replace(/\d/g, function (d) { return SUBD[+d]; }); }
function sciQ(a, sig) {
  sig = sig || 10; if (a.n === 0n) return '0';
  var sg = a.n < 0n ? '−' : '', N = a.n < 0n ? -a.n : a.n, D = a.d, ln = N.toString().length, ld = D.toString().length, sh = sig + 2 - (ln - ld), num = N, den = D;
  if (sh >= 0) num = N * 10n ** B(sh); else den = D * 10n ** B(-sh);
  var qs = (num / den).toString(), e = qs.length - 1 - sh;
  return sg + qs[0] + (sig > 1 ? '.' + qs.slice(1, sig) : '') + '×10' + supInt(e);
}
function terminating(d) { while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; }
function termPlaces(d) { var c2 = 0, c5 = 0; while (d % 2n === 0n) { d /= 2n; c2++; } while (d % 5n === 0n) { d /= 5n; c5++; } return Math.max(c2, c5); }
function decStr(a, places) {
  var sg = a.n < 0n ? '-' : '', N = a.n < 0n ? -a.n : a.n, scale = 10n ** B(places), v = (N * scale * 2n + a.d) / (a.d * 2n), s = v.toString();
  while (s.length <= places) s = '0' + s;
  var ip = s.slice(0, s.length - places), fp = s.slice(s.length - places).replace(/0+$/, '');
  return sg + ip + (fp ? '.' + fp : '');
}
/* the same display rules as Mode 01: integers, exact decimals when they terminate, otherwise the fraction with its decimal beside it */
function fmtQ(a, style, o) {
  o = o || {}; var big = o.maxDigits || 60, sg = a.n < 0n ? '−' : '';
  if (a.d === 1n) { var s = (a.n < 0n ? -a.n : a.n).toString(); if (s.length > big) return sciQ(a, 12) + ' (' + s.length + ' digits)'; return sg + s; }
  var nl = (a.n < 0n ? -a.n : a.n).toString().length, dl = a.d.toString().length;
  if (nl > big || dl > big) return sciQ(a, 12);
  var frac = sg + (a.n < 0n ? -a.n : a.n) + '/' + a.d;
  if (style === 'fraction') return frac;
  if (terminating(a.d)) return decStr(a, termPlaces(a.d)).replace('-', '−');
  return o.plain ? decStr(a, 12).replace('-', '−') : frac + ' (≈ ' + decStr(a, 8).replace('-', '−') + ')';
}
function fmtCSV(a) { if (a.d === 1n) return a.n.toString(); if (terminating(a.d)) return decStr(a, termPlaces(a.d)); return decStr(a, 12); }
/* compact form used inside formulas and working: integer, terminating decimal, or the bare fraction */
function fq(a, style) {
  if (a.d === 1n) return fmtQ(a, style);
  if (style !== 'fraction' && terminating(a.d)) return fmtQ(a, style);
  return (a.n < 0n ? '−' : '') + (a.n < 0n ? -a.n : a.n) + '/' + a.d;
}
function par(a, style) { var t = fq(a, style); return (a.n < 0n || (a.d !== 1n && style === 'fraction' && false)) ? '(' + t + ')' : t; }
function coef(a, style) { var t = fq(a, style); return a.d !== 1n && !terminating(a.d) || (a.d !== 1n && style === 'fraction') ? '(' + t + ')' : t; }
/* d·n + c as text, with n as the variable */
function linearText(d, c, style, v) {
  v = v || 'n'; var parts = '';
  if (!isZ(d)) { var ad = d.n < 0n ? neg(d) : d, k = eq(ad, ONE) ? '' : coef(ad, style); parts = (d.n < 0n ? '−' : '') + k + v; }
  if (isZ(c)) return parts || '0';
  var ac = c.n < 0n ? neg(c) : c;
  if (!parts) return fq(c, style);
  return parts + ' ' + (c.n < 0n ? '−' : '+') + ' ' + fq(ac, style);
}
/* a·n² + b·n + c written the way a person would, skipping zero terms and unit coefficients */
function polyText(list, style) {
  var out = '';
  list.forEach(function (t) { var k = t[0], v = t[1]; if (isZ(k)) return; var ak = k.n < 0n ? neg(k) : k, body = v ? (eq(ak, ONE) ? '' : coef(ak, style)) + v : fq(ak, style);
    out += out === '' ? (k.n < 0n ? '−' : '') + body : ' ' + (k.n < 0n ? '−' : '+') + ' ' + body; });
  return out || '0';
}
/* ---------- parsing ---------- */
function parseTok(tok) {
  if (tok.length > 48) return null; var m = /^([+-]?)(\d+)\/(\d+)$/.exec(tok);
  if (m) { if (/^0+$/.test(m[3])) return { err: 'A fraction has a zero denominator: ' + tok }; return Q((m[1] === '-' ? -1n : 1n) * B(m[2]), B(m[3])); }
  m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(tok); if (!m) return null;
  var ip = m[2] || '', fp = m[3] || ''; if (!ip && !fp) return null;
  var v = Q((m[1] === '-' ? -1n : 1n) * B((ip + fp) || '0'), 10n ** B(fp.length)), e = m[4] ? parseInt(m[4], 10) : 0;
  if (Math.abs(e) > 30) return { err: 'Exponent too large in ' + tok };
  return e >= 0 ? mul(v, Q(10n ** B(e))) : div(v, Q(10n ** B(-e)));
}
function clean(text) { return String(text == null ? '' : text).replace(/[−–—]/g, '-').replace(/…/g, '...').replace(/ /g, ' ').trim(); }
function parseOne(text) { /* one number for the solve form: '' -> null, bad -> {error} */
  var t = clean(text); if (t === '') return null; var v = parseTok(t.replace(/\s+/g, ''));
  if (v === null) return { error: '“' + t.slice(0, 30) + '” is not a number. Use an integer, a decimal (2.5) or a fraction (1/2).' };
  if (v.err) return { error: v.err };
  return v;
}
function parseTerms(text) { /* terms separated by commas, spaces, semicolons or new lines; ? _ x mark a missing term */
  var t = clean(text).replace(/\.{2,}\s*$/, '').trim();
  if (!t) return { error: 'Enter at least two terms, separated by commas, spaces or new lines.', empty: true };
  var toks = t.split(/[\s,;]+/).filter(Boolean), out = [], frac = false, dec = false;
  if (toks.length > MAXTERMS) return { error: 'Enter at most ' + MAXTERMS + ' terms (you entered ' + toks.length + ').' };
  for (var i = 0; i < toks.length; i++) {
    if (/^[?_xX]$/.test(toks[i])) { out.push(null); continue; }
    var v = parseTok(toks[i]);
    if (v === null) return { error: '“' + toks[i].slice(0, 30) + '” is not a number. Use integers, decimals (2.5) or fractions (1/2); write ? for a missing term.' };
    if (v.err) return { error: v.err };
    if (toks[i].indexOf('/') >= 0) frac = true; if (/[.eE]/.test(toks[i])) dec = true; out.push(v);
  }
  return { terms: out, style: frac && !dec ? 'fraction' : (dec && !frac ? 'decimal' : (frac ? 'fraction' : 'integer')) };
}
function wholeIn(v, lo, hi) { return v !== null && !v.error && isInt(v) && v.n >= B(lo) && v.n <= B(hi); }
/* ---------- recurrence core:  aₖ = p·aₖ₋₁ + q·aₖ₋₂,  state vector (aₖ₊₁, aₖ, Sₖ) advanced by a 3×3 matrix ---------- */
var DIGCAP = 25000, MAXFIND = 1000000, MAXSHOW = 60;
function dg(x) { return (x < 0n ? -x : x).toString().length; }
function absQ(a) { return a.n < 0n ? neg(a) : a; }
function big(x) { return Math.max(dg(x.n), dg(x.d)) > DIGCAP; }
function mm(A, Bm) { var C = [], i, j, k, s; for (i = 0; i < 3; i++) { C.push([]); for (j = 0; j < 3; j++) { s = ZERO; for (k = 0; k < 3; k++) if (!isZ(A[i][k]) && !isZ(Bm[k][j])) s = add(s, mul(A[i][k], Bm[k][j])); if (big(s)) throw new Error('big'); C[i].push(s); } } return C; }
function mpow(M, e) { var R = [[ONE, ZERO, ZERO], [ZERO, ONE, ZERO], [ZERO, ZERO, ONE]], b = M; e = B(e); while (e > 0n) { if (e & 1n) R = mm(R, b); e >>= 1n; if (e > 0n) b = mm(b, b); } return R; }
function stateAt(p, q, a0, a1, k) { /* returns { a: aₖ, s: a₀ + … + aₖ } */
  if (k === 0) return { a: a0, s: a0 };
  var M = [[p, q, ZERO], [ONE, ZERO, ZERO], [ONE, ZERO, ONE]], P = mpow(M, k), v = [a1, a0, a0];
  var ak = add(mul(P[1][0], v[0]), add(mul(P[1][1], v[1]), mul(P[1][2], v[2]))), sk = add(mul(P[2][0], v[0]), add(mul(P[2][1], v[1]), mul(P[2][2], v[2])));
  return { a: ak, s: sk };
}
function expTxt(n0) { return 'ⁿ' + (n0 === 0 ? '' : (n0 > 0 ? '⁻' + supInt(n0) : '⁺' + supInt(-n0))); }
function sqrtApprox(D, P) { P = P || 15; var sc = 10n ** B(P); return Q(isqrt(D.n * sc * sc / D.d), sc); }
function dec(a, places) { return decStr(a, places || 10).replace('-', '−'); }
function ratioTxt(q) { return terminating(q.d) ? fmtQ(q, 'decimal') : '≈ ' + dec(q, 8); }
function nameOf(p, q, a0, a1) {
  var is = function (x, y) { return eq(x, Q(y)); };
  if (is(p, 1) && is(q, 1)) { if (is(a0, 0) && is(a1, 1)) return 'Fibonacci'; if (is(a0, 2) && is(a1, 1)) return 'Lucas'; return 'Fibonacci-type'; }
  if (is(p, 2) && is(q, 1)) { if (is(a0, 0) && is(a1, 1)) return 'Pell'; if (is(a0, 2) && is(a1, 2)) return 'Pell–Lucas (companion Pell)'; }
  if (is(p, 1) && is(q, 2)) { if (is(a0, 0) && is(a1, 1)) return 'Jacobsthal'; if (is(a0, 2) && is(a1, 1)) return 'Jacobsthal–Lucas'; }
  return 'second-order linear recurrence';
}
function analyse(p, q, a0, a1, n0, st) {
  var f = function (x) { return fq(x, st); }, D = add(mul(p, p), mul(Q(4), q)), info = { D: D, charEq: 'x² = ' + (isZ(p) ? '' : (eq(p, ONE) ? 'x' : (eq(p, Q(-1)) ? '−x' : coef(p, st) + 'x'))) + (isZ(q) ? (isZ(p) ? '0' : '') : (isZ(p) ? f(q) : (q.n < 0n ? ' − ' : ' + ') + f(absQ(q)))) };
  var s = sqrtQ(D), e = expTxt(n0), lam = [], dom = null, txtc = [];
  if (D.n > 0n) {
    var sa = s || sqrtApprox(D), l1 = div(add(p, sa), TWO), l2 = div(sub(p, sa), TWO);
    info.kind = s ? 'two rational roots' : 'two real roots (irrational)'; info.l1 = l1; info.l2 = l2; info.exact = !!s;
    info.roots = 'x = (p ± √(p² + 4q))/2 = (' + f(p) + ' ± √' + f(D) + ')/2' + (s ? ' = ' + f(l1) + ' and ' + f(l2) : ' ≈ ' + dec(l1, 10) + ' and ' + dec(l2, 10));
    if (s) {
      var A = div(sub(a1, mul(l2, a0)), sub(l1, l2)), Bc = div(sub(mul(l1, a0), a1), sub(l1, l2));
      info.closed = 'aₙ = ' + combine([[A, l1], [Bc, l2]], st, e); info.A = A; info.B = Bc; info.l1q = l1; info.l2q = l2;
    } else {
      var num = function (l) { return isZ(a0) ? f(a1) : f(a1) + ' − ' + (l.n < 0n ? '(' + dec(l, 8) + ')' : dec(l, 8)) + '×' + par(a0, st); };
      info.closed = (eq(p, ONE) && eq(q, ONE) && isZ(a0) && eq(a1, ONE)) ? 'aₙ = (φ' + e + ' − ψ' + e + ')/√5, with φ = (1 + √5)/2 ≈ 1.6180339887 and ψ = (1 − √5)/2 ≈ −0.6180339887'
        : (eq(p, ONE) && eq(q, ONE) && eq(a0, TWO) && eq(a1, ONE)) ? 'aₙ = φ' + e + ' + ψ' + e + ', with φ = (1 + √5)/2 ≈ 1.6180339887 and ψ = (1 − √5)/2 ≈ −0.6180339887'
        : 'aₙ = [(' + num(l2) + ')·λ₁' + e + ' − (' + num(l1) + ')·λ₂' + e + '] / √' + f(D) + ', with λ₁ ≈ ' + dec(l1, 8) + ' and λ₂ ≈ ' + dec(l2, 8);
    }
    var domL = p.n > 0n ? l1 : (p.n < 0n ? l2 : null); info.dom = domL;
    info.rho = domL ? absQ(domL) : absQ(l1);
    info.limit = domL && !(isZ(a0) && isZ(a1)) ? domL : null;
  } else if (D.n === 0n) {
    var lm = div(p, TWO); info.kind = 'one repeated root'; info.roots = 'x = p/2 = ' + f(lm) + ' (repeated)'; info.rho = absQ(lm); info.l1 = lm;
    if (!isZ(lm)) { var Bk = div(sub(a1, mul(lm, a0)), lm), kt = n0 === 0 ? 'n' : '(n ' + (n0 < 0 ? '+ ' + (-n0) : '− ' + n0) + ')', lead = isZ(Bk) ? f(a0) : '(' + f(a0) + (Bk.n < 0n ? ' − ' : ' + ') + fq(absQ(Bk), st) + '·' + kt + ')'; info.closed = 'aₙ = ' + lead + (eq(lm, ONE) ? '' : ' × ' + (lm.n < 0n || lm.d !== 1n ? '(' + f(lm) + ')' : f(lm)) + e); info.limit = isZ(Bk) && !isZ(a0) ? lm : null; }
    else info.closed = 'aₙ = ' + f(a0) + ' at n = ' + n0 + ', ' + f(a1) + ' at n = ' + (n0 + 1) + ', then 0';
  } else {
    var mod = Math.sqrt(Number(-q.n) / Number(q.d)), th = Math.atan2(Math.sqrt(-(Number(D.n) / Number(D.d))), Number(p.n) / Number(p.d));
    info.kind = 'complex conjugate roots'; info.rho = null; info.rhoNum = mod; info.theta = th; info.roots = 'x = (' + f(p) + ' ± i√' + f(neg(D)) + ')/2, modulus √(−q) ≈ ' + mod.toFixed(6) + ', angle θ ≈ ' + th.toFixed(6) + ' rad';
    info.closed = 'aₙ = (√' + f(neg(q)) + ')' + e + ' × (C·cos(θn) + S·sin(θn)), the sequence oscillates';
    info.complex = true;
  }
  info.behaviour = info.complex ? (Math.abs(info.rhoNum - 1) < 1e-12 ? 'Oscillates without growing or shrinking (modulus of the roots is 1).' : (info.rhoNum > 1 ? 'Oscillates with growing size (modulus ' + info.rhoNum.toFixed(4) + ' > 1).' : 'Oscillates with shrinking size (modulus ' + info.rhoNum.toFixed(4) + ' < 1), tending to 0.'))
    : (isZ(a0) && isZ(a1) ? 'Every term is 0.' : (cmpQ(info.rho, ONE) > 0 ? 'Grows without limit, roughly like ' + dec(info.rho, 6) + ' to the power n.' : (eq(info.rho, ONE) ? 'Does not grow or shrink in size (largest root has size 1); it may be periodic.' : 'Shrinks towards 0 (all roots have size below 1).')));
  return info;
}
function combine(list, st, e) {
  var out = '', f = function (x) { return fq(x, st); };
  list.forEach(function (t) { var c = t[0], l = t[1]; if (isZ(c)) return; var ac = absQ(c), base = eq(l, ONE) ? '' : (l.n < 0n || l.d !== 1n ? '(' + f(l) + ')' : f(l)) + e, cc = eq(ac, ONE) ? (base ? '' : '1') : (ac.d !== 1n ? '(' + f(ac) + ')' : f(ac)), body = cc && base ? cc + '·' + base : cc + base;
    out += out === '' ? (c.n < 0n ? '−' : '') + body : (c.n < 0n ? ' − ' : ' + ') + body; });
  return out || '0';
}
function cmpQ(a, b) { var d = sub(a, b); return d.n < 0n ? -1 : (d.n > 0n ? 1 : 0); }
function par(a, st) { var t = fq(a, st); return a.n < 0n ? '(' + t + ')' : t; }
function coef(a, st) { var t = fq(a, st); return (a.d !== 1n && !terminating(a.d)) || (a.d !== 1n && st === 'fraction') ? '(' + t + ')' : t; }
function build(p, q, a0, a1, n0, findN, count, st, extra) {
  var f = function (x) { return fq(x, st); }, A = function (k) { return 'a' + subs(k); }, i;
  var T = [a0, a1]; for (i = 2; i < Math.max(count, 2); i++) T.push(add(mul(p, T[i - 1]), mul(q, T[i - 2])));
  T = T.slice(0, Math.max(count, 2)); var terms = T.slice(0, count), rows = [], run = ZERO, big_ = false;
  for (i = 0; i < terms.length; i++) { run = add(run, terms[i]); rows.push({ n: n0 + i, term: terms[i], sum: run, ratio: i > 0 && !isZ(terms[i - 1]) ? div(terms[i], terms[i - 1]) : null }); if (big(terms[i])) big_ = true; }
  var k = findN - n0, nthV, sumV;
  try { var stt = stateAt(p, q, a0, a1, k); nthV = stt.a; sumV = stt.s; } catch (e) { return { ok: false, error: 'Term ' + findN + ' has more than ' + DIGCAP.toLocaleString('en-US') + ' digits for these values, which is beyond what is calculated exactly here. Try a smaller term number.' }; }
  var info = analyse(p, q, a0, a1, n0, st), nm = nameOf(p, q, a0, a1), steps = [];
  steps.push('Recurrence: aₙ = ' + polyText([[p, 'aₙ₋₁'], [q, 'aₙ₋₂']], st) + ', starting from ' + A(n0) + ' = ' + f(a0) + ' and ' + A(n0 + 1) + ' = ' + f(a1) + '.');
  steps.push('Each new term uses the two before it: ' + A(n0 + 2) + ' = ' + par(p, st) + '×' + par(a1, st) + ' + ' + par(q, st) + '×' + par(a0, st) + ' = ' + f(T.length > 2 ? T[2] : add(mul(p, a1), mul(q, a0))) + '.');
  steps.push('Characteristic equation ' + info.charEq + ', discriminant p² + 4q = ' + f(info.D) + '. ' + info.roots + '.');
  if (info.closed) steps.push('Closed form: ' + info.closed + '.');
  if (k > count) steps.push('Term ' + findN + ' and the sum are computed exactly by raising a 3×3 matrix to the power ' + k + ' (repeated squaring), not by listing every term.');
  steps.push(A(findN) + ' = ' + txtBig(nthV, st) + '   ·   sum of the ' + (k + 1) + ' terms from index ' + n0 + ' to ' + findN + ' = ' + txtBig(sumV, st));
  var warnings = [];
  if (isZ(a0) && isZ(a1)) warnings.push('Both starting values are 0, so every term is 0.');
  if (isZ(q) && !isZ(p)) warnings.push('q = 0, so each term is p times the one before: this is a geometric sequence with ratio ' + f(p) + ' (see Mode 03).');
  if (eq(p, TWO) && eq(q, Q(-1))) warnings.push('p = 2 and q = −1 give aₙ = 2aₙ₋₁ − aₙ₋₂, which is an arithmetic sequence with common difference a₁ − a₀ = ' + f(sub(a1, a0)) + ' (see Mode 02).');
  if (isZ(p) && !isZ(q)) warnings.push('p = 0, so each term is q times the term two places earlier: the odd and even positions form two separate geometric sequences.');
  if (isZ(p) && isZ(q)) warnings.push('p = q = 0, so every term after the second is 0.');
  var res = { ok: true, mode: 'recur', style: st, p: p, q: q, a0: a0, a1: a1, n0: n0, count: count, findN: findN, name: nm, terms: terms, rows: rows, nth: nthV, sum: sumV, info: info, steps: steps, warnings: warnings, digitsNth: dg(nthV.n) + (nthV.d === 1n ? 0 : dg(nthV.d)), nthFull: nthV.d === 1n && dg(nthV.n) <= 5000 ? nthV.n.toString() : null };
  if (info.limit) { res.limit = info.limit; res.limitText = (nm === 'Fibonacci' || nm === 'Lucas' || nm === 'Fibonacci-type') ? 'The ratio aₙ₊₁/aₙ tends to the golden ratio φ = (1 + √5)/2 ≈ ' + dec(info.limit, 10) + '.' : 'The ratio aₙ₊₁/aₙ tends to the dominant root ≈ ' + dec(info.limit, 10) + (info.exact ? '' : '') + '.'; }
  if (extra) for (var kx in extra) res[kx] = extra[kx];
  return res;
}
function txtBig(x, st) { return fmtQ(x, st); }
/* ---------- entry points ---------- */
function intIn(v, lo, hi) { return v !== undefined && v !== '' && isFinite(Number(v)) && Math.floor(Number(v)) === Number(v) && Number(v) >= lo && Number(v) <= hi; }
function common(o) {
  var n0 = o.n0 === undefined || o.n0 === '' ? 0 : Number(o.n0);
  if (!isFinite(n0) || Math.floor(n0) !== n0 || n0 < -1000 || n0 > 1000) return { error: 'The index of the first term must be a whole number from −1000 to 1000.', field: 'n0' };
  var count = o.count === undefined || o.count === '' ? 15 : Number(o.count);
  if (!isFinite(count) || Math.floor(count) !== count || count < 2 || count > MAXSHOW) return { error: 'The number of terms to show must be a whole number from 2 to ' + MAXSHOW + '.', field: 'count' };
  var findN = o.findN === undefined || o.findN === '' ? n0 + count - 1 : Number(o.findN);
  if (!isFinite(findN) || Math.floor(findN) !== findN) return { error: 'The term number n must be a whole number.', field: 'findN' };
  if (findN < n0) return { error: 'The term number n must be at least ' + n0 + ', the index of the first term.', field: 'findN' };
  if (findN - n0 > MAXFIND) return { error: 'The term number n can be at most ' + (n0 + MAXFIND).toLocaleString('en-US') + ' for this first index.', field: 'findN' };
  return { n0: n0, count: count, findN: findN };
}
function generate(o) {
  o = o || {}; var c = common(o), keys = [['a0', 'initial term 1'], ['a1', 'initial term 2'], ['p', 'coefficient p'], ['q', 'coefficient q']], v = {}, fr = false, dc = false, i;
  for (i = 0; i < keys.length; i++) { var raw = o[keys[i][0]], x = parseOne(raw); if (x === null) return { ok: false, error: 'Enter ' + keys[i][1] + '.', field: keys[i][0] }; if (x.error) return { ok: false, error: keys[i][1].charAt(0).toUpperCase() + keys[i][1].slice(1) + ': ' + x.error, field: keys[i][0] }; v[keys[i][0]] = x; if (/\//.test(String(raw))) fr = true; if (/[.eE]/.test(String(raw))) dc = true; }
  if (c.error) return { ok: false, error: c.error, field: c.field };
  var st = fr && !dc ? 'fraction' : (dc && !fr ? 'decimal' : (fr ? 'fraction' : 'integer'));
  return build(v.p, v.q, v.a0, v.a1, c.n0, c.findN, c.count, st);
}
function fromList(o) {
  o = o || {}; var pt = parseTerms(o.text);
  if (pt.error) return { ok: false, error: pt.error, empty: !!pt.empty };
  var T = pt.terms; if (T.some(function (x) { return x === null; })) return { ok: false, error: 'A ? gap is not supported here: enter every term so p and q can be found from the first four.' };
  if (T.length < 4) return { ok: false, error: 'Enter at least four terms: two equations are needed to find p and q.' };
  var c = common({ n0: o.n0, count: o.count, findN: o.findN }); if (c.error) return { ok: false, error: c.error, field: c.field };
  var t0 = T[0], t1 = T[1], t2 = T[2], t3 = T[3], dl = sub(mul(t1, t1), mul(t0, t2)), p, q;
  if (!isZ(dl)) { p = div(sub(mul(t2, t1), mul(t0, t3)), dl); q = div(sub(mul(t1, t3), mul(t2, t2)), dl); }
  else if (!isZ(t0)) { p = div(t1, t0); q = ZERO; } else if (!isZ(t1)) { p = div(t2, t1); q = ZERO; } else { p = ZERO; q = ZERO; }
  for (var i = 2; i < T.length; i++) if (!eq(T[i], add(mul(p, T[i - 1]), mul(q, T[i - 2])))) return { ok: false, notRecurrence: true, style: pt.style, error: 'No recurrence aₙ = p·aₙ₋₁ + q·aₙ₋₂ with constant p and q fits these terms: the first four terms give p = ' + fq(p, pt.style) + ' and q = ' + fq(q, pt.style) + ', but term ' + ((o.n0 === undefined || o.n0 === '' ? 0 : Number(o.n0)) + i) + ' does not follow.' };
  var cnt = Math.min(MAXSHOW, Math.max(c.count, T.length));
  var r = build(p, q, t0, t1, c.n0, Math.max(c.findN, c.n0), cnt, pt.style, { fromList: true, given: T, n: T.length });
  if (!r.ok) return r;
  r.warnings.unshift('Found from the first four terms: p = ' + fq(p, pt.style) + ', q = ' + fq(q, pt.style) + '. ' + (T.length === 4 ? 'With exactly four terms nothing is left to check the rule; add more terms to test it.' : 'The other ' + (T.length - 4) + ' term' + (T.length === 5 ? ' fits' : 's fit') + ' the rule.'));
  r.checked = T.length - 4; return r;
}
return { generate: generate, fromList: fromList, parseTerms: parseTerms, parseOne: parseOne, fmtQ: fmtQ, fq: fq, ratioTxt: ratioTxt, dec: dec, Q: Q, VERSION: '1.0.0-mode04' };
});
