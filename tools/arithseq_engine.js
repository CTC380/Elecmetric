/* Elecmetric Number Sequence Calculator, Mode 02: Arithmetic Sequence & Series, engine.
   Exact rational arithmetic on BigInt (no floating point, no tolerance anywhere). Browser: window.ArithSeq. Node: require().
   Two entry points:
     fromList({text, n0, findN})  a list of terms (a "?" marks a missing term): checks the rule, fills gaps, gives a1, d, formula, nth term, series sum
     solve({a1, d, n, an, sn})    any three (or more) of the five quantities: solves for the rest, including n from a sum
   Relations used:  aₙ = a₁ + (n − 1)d      Sₙ = n(a₁ + aₙ)/2 = (n/2)[2a₁ + (n − 1)d] */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.ArithSeq = factory(); })(typeof self !== 'undefined' ? self : this, function () {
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
/* ---------- the two relations ---------- */
function nth(a1, d, k) { return add(a1, mul(Q(k), d)); }                      /* k = number of steps from the first term */
function sumN(a1, d, cnt) { return mul(Q(cnt, 2n), add(mul(TWO, a1), mul(Q(cnt - 1n), d))); } /* cnt terms */
function kindOf(d) { return isZ(d) ? 'constant' : (d.n > 0n ? 'increasing' : 'decreasing'); }
/* ---------- From a list of terms ---------- */
function fromList(o) {
  o = o || {}; var p = parseTerms(o.text);
  if (p.error) return { ok: false, error: p.error, empty: !!p.empty };
  var n0 = o.n0 === undefined || o.n0 === '' ? 1 : Number(o.n0);
  if (!isFinite(n0) || Math.floor(n0) !== n0 || n0 < -1000 || n0 > 1000) return { ok: false, error: 'The index of the first term must be a whole number from −1000 to 1000.' };
  var T = p.terms, style = p.style, n = T.length, known = [], i;
  for (i = 0; i < n; i++) if (T[i]) known.push(i);
  if (n < 2) return { ok: false, error: 'Enter at least two terms.' };
  if (known.length < 2) return { ok: false, error: 'Give at least two known terms; a ? marks a term to be filled in.' };
  var i0 = known[0], j0 = known[1], d = div(sub(T[j0], T[i0]), Q(j0 - i0));
  var findN = o.findN === undefined || o.findN === '' ? n0 + n - 1 + 5 : Number(o.findN);
  if (!isFinite(findN) || Math.floor(findN) !== findN) return { ok: false, error: 'The term number n must be a whole number.' };
  if (findN < n0) return { ok: false, error: 'The term number n must be at least ' + n0 + ', the index of the first term.' };
  if (findN > 1000000000) return { ok: false, error: 'The term number n can be at most 1,000,000,000.' };
  var a1 = sub(T[i0], mul(Q(i0), d));
  /* does every known term lie on the line? */
  var diffs = null;
  for (i = 0; i < known.length; i++) { var k = known[i], want = nth(a1, d, k); if (!eq(want, T[k])) {
    var msg;
    if (known.length === n) { diffs = []; for (var t = 0; t + 1 < n; t++) diffs.push(sub(T[t + 1], T[t])); msg = 'This is not an arithmetic sequence: the differences between neighbouring terms are not all equal (' + diffs.map(function (x) { return fmtQ(x, style, { plain: true }); }).join(', ') + ').'; }
    else msg = 'The known terms do not lie on one arithmetic sequence: with the first two known terms, term ' + (n0 + k) + ' would be ' + fmtQ(want, style, { plain: true }) + ' but you entered ' + fmtQ(T[k], style, { plain: true }) + '.';
    return { ok: false, notArithmetic: true, error: msg, diffs: diffs, style: style, n0: n0, terms: T };
  } }
  var F = [], filled = [], run = ZERO, rows = [];
  for (i = 0; i < n; i++) { var v = nth(a1, d, i); F.push(v); if (!T[i]) filled.push(i); }
  var cnt = findN - n0 + 1, nthV = nth(a1, d, findN - n0), sumV = sumN(a1, d, B(cnt));
  var showNext = o.next === undefined ? 5 : Math.max(0, Math.min(20, Number(o.next) | 0)), next = [];
  for (i = 0; i < showNext; i++) next.push(nth(a1, d, n + i));
  var all = F.concat(next); for (i = 0; i < all.length; i++) { run = add(run, all[i]); rows.push({ n: n0 + i, term: all[i], sum: run, given: i < n && !!T[i], filled: i < n && !T[i], next: i >= n }); }
  var c = sub(a1, mul(Q(n0), d)); /* aₙ = d·n + c */
  var formulaN = 'aₙ = ' + linearText(d, c, style), formulaA = 'aₙ = a' + subs(n0) + ' + (n − ' + (n0 < 0 ? '(' + n0 + ')' : n0) + ')d';
  var A = function (k) { return 'a' + subs(k); }, steps = [];
  var pi = n0 + i0, pj = n0 + j0;
  steps.push('Common difference from ' + A(pi) + ' = ' + fq(T[i0], style) + ' and ' + A(pj) + ' = ' + fq(T[j0], style) + ': d = (' + A(pj) + ' − ' + A(pi) + ') / (' + pj + ' − ' + (pi < 0 ? '(' + pi + ')' : pi) + ') = (' + fq(T[j0], style) + ' − ' + par(T[i0], style) + ') / ' + (j0 - i0) + ' = ' + fq(d, style));
  if (i0 !== 0) steps.push('First term: ' + A(n0) + ' = ' + A(pi) + ' − ' + i0 + '·d = ' + fq(T[i0], style) + ' − ' + i0 + '×' + par(d, style) + ' = ' + fq(a1, style));
  steps.push(known.length === 2 ? 'Check: with only two known terms there is nothing left to test the rule against.' : 'Check: the other ' + (known.length - 2) + ' known term' + (known.length - 2 === 1 ? ' fits' : 's all fit') + ' the rule ' + A(n0) + ' + (k − ' + (n0 < 0 ? '(' + n0 + ')' : n0) + ')d.');
  if (filled.length) steps.push('Missing term' + (filled.length > 1 ? 's' : '') + ' filled in: ' + filled.map(function (k) { return A(n0 + k) + ' = ' + fq(F[k], style); }).join(', ') + '.');
  steps.push('Formula: ' + formulaA + ' = ' + formulaN.slice(5) + '.');
  steps.push(A(findN) + ' = ' + A(n0) + ' + (' + findN + ' − ' + (n0 < 0 ? '(' + n0 + ')' : n0) + ')×' + par(d, style) + ' = ' + fq(nthV, style));
  steps.push('Series sum of the ' + cnt + ' term' + (cnt === 1 ? '' : 's') + ' from index ' + n0 + ' to ' + findN + ': S = (' + cnt + '/2)[2×' + par(a1, style) + ' + (' + cnt + ' − 1)×' + par(d, style) + '] = ' + fq(sumV, style));
  var warnings = [];
  if (known.length === 2) warnings.push('Two known terms always lie on an arithmetic sequence, so nothing has checked this rule. Add a third known term to test it.');
  else if (known.length === 3 && n === 3) warnings.push('Three terms are only one check on the rule. More terms make it more reliable.');
  if (isZ(d)) warnings.push('The common difference is 0, so every term equals ' + fq(a1, style) + ' (a constant sequence).');
  return {
    ok: true, mode: 'list', style: style, n0: n0, n: n, terms: F, given: T, knownCount: known.length, filled: filled, checked: known.length - 2,
    d: d, a1: a1, c: c, kind: kindOf(d), formulaN: formulaN, formulaA: formulaA, findN: findN, count: cnt, nth: nthV, sum: sumV,
    next: next, rows: rows, steps: steps, warnings: warnings,
    infinite: isZ(a1) && isZ(d) ? 'Every term is 0, so the sum is 0.' : 'Diverges: the terms do not approach 0.',
    lastSum: rows[n - 1].sum
  };
}
/* ---------- Solve from known values ---------- */
var KEYS = ['a1', 'd', 'n', 'an', 'sn'], NAME = { a1: 'a₁', d: 'd', n: 'n', an: 'aₙ', sn: 'Sₙ' }, LONG = { a1: 'the first term a₁', d: 'the common difference d', n: 'the number of terms n', an: 'the last term aₙ', sn: 'the sum Sₙ' };
function okN(v) { return v && isInt(v) && v.n >= 1n && v.n <= MAXN; }
function full(A, D, N, L, S) { return { a1: A, d: D, n: N, an: L, sn: S }; }
function quad(a, b, c) { /* a x² + b x + c = 0 with rational a ≠ 0: the rational roots, or null */
  var disc = sub(mul(b, b), mul(Q(4), mul(a, c))); if (disc.n < 0n) return { none: true, disc: disc }; var r = sqrtQ(disc); if (!r) return { irrational: true, disc: disc };
  var den = mul(TWO, a), x1 = div(add(neg(b), r), den), x2 = div(sub(neg(b), r), den);
  return { roots: eq(x1, x2) ? [x1] : [x1, x2], disc: disc, r: r };
}
function badN(why) { return { error: why }; }
function trySolve(key, k, st) {
  /* key = the three known quantities; returns { sols:[full], steps:[] } or { under: text, partial } or { error } */
  var A = k.a1, D = k.d, N = k.n, L = k.an, S = k.sn, steps = [], f = function (x) { return fq(x, st); }, pr = function (x) { return par(x, st); };
  var needN = function (x, how) { if (!okN(x)) return false; return true; };
  switch (key) {
  case 'a1,d,n': {
    if (!okN(N)) return badN('The number of terms n must be a whole number from 1 to 1,000,000,000.');
    var L1 = add(A, mul(sub(N, ONE), D)), S1 = mul(div(N, TWO), add(A, L1));
    steps.push('aₙ = a₁ + (n − 1)d = ' + f(A) + ' + (' + f(N) + ' − 1)×' + pr(D) + ' = ' + f(L1));
    steps.push('Sₙ = (n/2)(a₁ + aₙ) = (' + f(N) + '/2)(' + f(A) + ' + ' + pr(L1) + ') = ' + f(S1));
    return { sols: [full(A, D, N, L1, S1)], steps: steps };
  }
  case 'a1,d,an': {
    if (isZ(D)) { if (!eq(L, A)) return badN('With d = 0 every term equals a₁, so aₙ must equal a₁ (' + f(A) + ').'); return { under: 'With d = 0 every term equals ' + f(A) + ', so n can be any whole number and Sₙ = n × ' + f(A) + '.', partial: { a1: A, d: D, an: L } }; }
    var x = div(sub(L, A), D), n2 = add(x, ONE);
    steps.push('n = (aₙ − a₁)/d + 1 = (' + f(L) + ' − ' + pr(A) + ')/' + pr(D) + ' + 1 = ' + f(n2));
    if (!okN(n2)) return badN('The number of terms would be ' + f(n2) + ', which is not a whole number of 1 or more, so ' + f(L) + ' is not a term of this sequence.');
    var S2 = mul(div(n2, TWO), add(A, L)); steps.push('Sₙ = (n/2)(a₁ + aₙ) = (' + f(n2) + '/2)(' + f(A) + ' + ' + pr(L) + ') = ' + f(S2));
    return { sols: [full(A, D, n2, L, S2)], steps: steps };
  }
  case 'a1,d,sn': {
    if (isZ(D)) {
      if (isZ(A)) { if (isZ(S)) return { under: 'With a₁ = 0 and d = 0 every term is 0, so n can be any whole number.', partial: { a1: A, d: D, sn: S } }; return badN('With a₁ = 0 and d = 0 every term is 0, so Sₙ must be 0.'); }
      var n3 = div(S, A); steps.push('d = 0, so Sₙ = n·a₁ and n = Sₙ/a₁ = ' + f(S) + '/' + pr(A) + ' = ' + f(n3));
      if (!okN(n3)) return badN('n = Sₙ/a₁ = ' + f(n3) + ' is not a whole number of 1 or more.');
      return { sols: [full(A, D, n3, A, S)], steps: steps };
    }
    var qa = div(D, TWO), qb = sub(A, div(D, TWO)), qc = neg(S), q = quad(qa, qb, qc);
    steps.push('Sₙ = (n/2)[2a₁ + (n − 1)d] gives (d/2)n² + (a₁ − d/2)n − Sₙ = 0, here ' + polyText([[qa, 'n²'], [qb, 'n'], [qc, '']], st) + ' = 0');
    return fromQuad(q, steps, st, function (n) { var L4 = add(A, mul(sub(n, ONE), D)); return full(A, D, n, L4, S); }, 'The sum ' + f(S) + ' is not reached by a whole number of terms');
  }
  case 'a1,n,an': {
    if (!okN(N)) return badN('The number of terms n must be a whole number from 1 to 1,000,000,000.');
    var S5 = mul(div(N, TWO), add(A, L)); steps.push('Sₙ = (n/2)(a₁ + aₙ) = (' + f(N) + '/2)(' + f(A) + ' + ' + pr(L) + ') = ' + f(S5));
    if (N.n === 1n) { if (!eq(A, L)) return badN('With one term, aₙ is a₁, so they must be equal.'); return { under: 'With one term there is no difference between terms, so d can be any value. Sₙ = ' + f(S5) + '.', partial: { a1: A, n: N, an: L, sn: S5 } }; }
    var d5 = div(sub(L, A), sub(N, ONE)); steps.unshift('d = (aₙ − a₁)/(n − 1) = (' + f(L) + ' − ' + pr(A) + ')/(' + f(N) + ' − 1) = ' + f(d5));
    return { sols: [full(A, d5, N, L, S5)], steps: steps };
  }
  case 'a1,n,sn': {
    if (!okN(N)) return badN('The number of terms n must be a whole number from 1 to 1,000,000,000.');
    var L6 = sub(div(mul(TWO, S), N), A); steps.push('aₙ = 2Sₙ/n − a₁ = 2×' + pr(S) + '/' + f(N) + ' − ' + pr(A) + ' = ' + f(L6));
    if (N.n === 1n) { if (!eq(S, A)) return badN('With one term, Sₙ is a₁, so they must be equal.'); return { under: 'With one term there is no difference between terms, so d can be any value. aₙ = ' + f(L6) + '.', partial: { a1: A, n: N, sn: S, an: L6 } }; }
    var d6 = div(sub(L6, A), sub(N, ONE)); steps.push('d = (aₙ − a₁)/(n − 1) = (' + f(L6) + ' − ' + pr(A) + ')/(' + f(N) + ' − 1) = ' + f(d6));
    return { sols: [full(A, d6, N, L6, S)], steps: steps };
  }
  case 'a1,an,sn': {
    var sm = add(A, L);
    if (isZ(sm)) { if (!isZ(S)) return badN('When a₁ + aₙ = 0 the sum Sₙ = (n/2)(a₁ + aₙ) is 0, so Sₙ must be 0.'); return { under: 'a₁ + aₙ = 0 gives Sₙ = 0 for every n, so n is not determined: any n ≥ 2 works with d = (aₙ − a₁)/(n − 1)' + (isZ(A) ? ' (here every term is 0)' : '') + '.', partial: { a1: A, an: L, sn: S } }; }
    var n7 = div(mul(TWO, S), sm); steps.push('n = 2Sₙ/(a₁ + aₙ) = 2×' + pr(S) + '/(' + f(A) + ' + ' + pr(L) + ') = ' + f(n7));
    if (!okN(n7)) return badN('The number of terms would be ' + f(n7) + ', which is not a whole number of 1 or more.');
    if (n7.n === 1n) { if (!eq(A, L)) return badN('One term means aₙ = a₁, but you gave different values.'); return { under: 'With one term there is no difference between terms, so d can be any value.', partial: { a1: A, an: L, sn: S, n: n7 } }; }
    var d7 = div(sub(L, A), sub(n7, ONE)); steps.push('d = (aₙ − a₁)/(n − 1) = (' + f(L) + ' − ' + pr(A) + ')/(' + f(n7) + ' − 1) = ' + f(d7));
    return { sols: [full(A, d7, n7, L, S)], steps: steps };
  }
  case 'd,n,an': {
    if (!okN(N)) return badN('The number of terms n must be a whole number from 1 to 1,000,000,000.');
    var A8 = sub(L, mul(sub(N, ONE), D)), S8 = mul(div(N, TWO), add(A8, L));
    steps.push('a₁ = aₙ − (n − 1)d = ' + f(L) + ' − (' + f(N) + ' − 1)×' + pr(D) + ' = ' + f(A8));
    steps.push('Sₙ = (n/2)(a₁ + aₙ) = (' + f(N) + '/2)(' + f(A8) + ' + ' + pr(L) + ') = ' + f(S8));
    return { sols: [full(A8, D, N, L, S8)], steps: steps };
  }
  case 'd,n,sn': {
    if (!okN(N)) return badN('The number of terms n must be a whole number from 1 to 1,000,000,000.');
    var A9 = sub(div(S, N), div(mul(sub(N, ONE), D), TWO)), L9 = add(A9, mul(sub(N, ONE), D));
    steps.push('Sₙ = (n/2)[2a₁ + (n − 1)d] gives a₁ = Sₙ/n − (n − 1)d/2 = ' + f(S) + '/' + f(N) + ' − (' + f(N) + ' − 1)×' + pr(D) + '/2 = ' + f(A9));
    steps.push('aₙ = a₁ + (n − 1)d = ' + f(A9) + ' + (' + f(N) + ' − 1)×' + pr(D) + ' = ' + f(L9));
    return { sols: [full(A9, D, N, L9, S)], steps: steps };
  }
  case 'd,an,sn': {
    if (isZ(D)) {
      if (isZ(L)) { if (isZ(S)) return { under: 'With d = 0 and aₙ = 0 every term is 0, so n can be any whole number.', partial: { d: D, an: L, sn: S } }; return badN('With d = 0 and aₙ = 0 every term is 0, so Sₙ must be 0.'); }
      var n10 = div(S, L); steps.push('d = 0, so every term equals aₙ and Sₙ = n·aₙ, n = ' + f(S) + '/' + pr(L) + ' = ' + f(n10));
      if (!okN(n10)) return badN('n = Sₙ/aₙ = ' + f(n10) + ' is not a whole number of 1 or more.');
      return { sols: [full(L, D, n10, L, S)], steps: steps };
    }
    var qa2 = div(D, TWO), qb2 = neg(add(L, div(D, TWO))), q2 = quad(qa2, qb2, S);
    steps.push('Sₙ = n·aₙ − n(n − 1)d/2 gives (d/2)n² − (aₙ + d/2)n + Sₙ = 0, here ' + polyText([[qa2, 'n²'], [qb2, 'n'], [S, '']], st) + ' = 0');
    return fromQuad(q2, steps, st, function (n) { var A11 = sub(L, mul(sub(n, ONE), D)); return full(A11, D, n, L, S); }, 'No whole number of terms ends at ' + f(L) + ' with sum ' + f(S));
  }
  case 'n,an,sn': {
    if (!okN(N)) return badN('The number of terms n must be a whole number from 1 to 1,000,000,000.');
    var A12 = sub(div(mul(TWO, S), N), L); steps.push('a₁ = 2Sₙ/n − aₙ = 2×' + pr(S) + '/' + f(N) + ' − ' + pr(L) + ' = ' + f(A12));
    if (N.n === 1n) { if (!eq(S, L)) return badN('With one term, Sₙ and aₙ both equal a₁, so they must be equal.'); return { under: 'With one term there is no difference between terms, so d can be any value.', partial: { n: N, an: L, sn: S, a1: A12 } }; }
    var d12 = div(sub(L, A12), sub(N, ONE)); steps.push('d = (aₙ − a₁)/(n − 1) = (' + f(L) + ' − ' + pr(A12) + ')/(' + f(N) + ' − 1) = ' + f(d12));
    return { sols: [full(A12, d12, N, L, S)], steps: steps };
  }
  }
  return badN('Enter at least three of the five values.');
}
function fromQuad(q, steps, st, build, noneMsg) {
  var f = function (x) { return fq(x, st); };
  if (q.none) { steps.push('Discriminant = ' + f(q.disc) + ' < 0: no real n'); return badN(noneMsg + ' (the equation for n has no real solution).'); }
  if (q.irrational) { steps.push('Discriminant = ' + f(q.disc) + ' is not a perfect square, so n is irrational'); return badN(noneMsg + ' (n would not be a whole number).'); }
  var sols = [], r;
  steps.push('Discriminant = ' + f(q.disc) + ', √ = ' + f(q.r) + '; roots n = ' + q.roots.map(f).join(' and '));
  for (var i = 0; i < q.roots.length; i++) { r = q.roots[i]; if (okN(r)) sols.push(build(r)); }
  if (!sols.length) return badN(noneMsg + ' (the roots ' + q.roots.map(f).join(' and ') + ' are not whole numbers of 1 or more).');
  if (sols.length > 1) steps.push('Both roots are whole numbers of 1 or more, so two different sequences fit.');
  return { sols: sols, steps: steps };
}
function combos(arr) { var o = []; for (var i = 0; i < arr.length; i++) for (var j = i + 1; j < arr.length; j++) for (var k = j + 1; k < arr.length; k++) o.push([arr[i], arr[j], arr[k]]); return o; }
function solve(o) {
  o = o || {}; var k = {}, given = [], i, style = 'integer', fr = false, dc = false;
  for (i = 0; i < KEYS.length; i++) {
    var key = KEYS[i], raw = o[key], v = parseOne(raw);
    if (v && v.error) return { ok: false, error: NAME[key] + ': ' + v.error, field: key };
    if (v) { k[key] = v; given.push(key); if (/\//.test(String(raw))) fr = true; if (/[.eE]/.test(String(raw))) dc = true; }
  }
  style = fr && !dc ? 'fraction' : (dc && !fr ? 'decimal' : (fr ? 'fraction' : 'integer'));
  if (given.length < 3) return { ok: false, error: 'Enter at least three of the five values (you entered ' + given.length + ').', needMore: true };
  if (k.n && !okN(k.n)) return { ok: false, error: 'The number of terms n must be a whole number from 1 to 1,000,000,000.', field: 'n' };
  var tried = combos(given), best = null, under = null, firstErr = null, usedKey = null;
  for (i = 0; i < tried.length; i++) {
    var trip = tried[i], sub3 = {}; trip.forEach(function (x) { sub3[x] = k[x]; });
    var r = trySolve(trip.slice().sort(function (a, b) { return KEYS.indexOf(a) - KEYS.indexOf(b); }).join(','), sub3, style);
    if (r.sols && !best) { best = r; usedKey = trip; } else if (r.under && !under) { under = { r: r, trip: trip }; } else if (r.error && !firstErr) firstErr = r;
  }
  if (!best && under) {
    var shown = [], pk; for (pk in under.r.partial) shown.push([pk, under.r.partial[pk]]);
    return { ok: true, mode: 'solve', underdetermined: true, message: under.r.under, partial: shown.map(function (x) { return { key: x[0], name: NAME[x[0]], text: fmtQ(x[1], style) }; }), style: style, given: given };
  }
  if (!best) return { ok: false, error: firstErr ? firstErr.error : 'These values do not describe an arithmetic sequence.', noSolution: true };
  /* every value the person gave must agree with the solution */
  var good = best.sols.filter(function (s) { return given.every(function (g) { return eq(s[g], k[g]); }); });
  if (!good.length) {
    var s0 = best.sols[0], bad = given.filter(function (g) { return !eq(s0[g], k[g]); }).map(function (g) { return NAME[g] + ' = ' + fq(k[g], style) + ' (the other values give ' + fq(s0[g], style) + ')'; });
    return { ok: false, error: 'These values are not consistent with one arithmetic sequence: ' + bad.join('; ') + '.', inconsistent: true };
  }
  var solutions = good.map(function (s) {
    var cnt = s.n.n, shownN = cnt > 10n ? 10 : Number(cnt), terms = [], j;
    for (j = 0; j < shownN; j++) terms.push(nth(s.a1, s.d, j));
    var tail = cnt > 10n ? [s.an] : [];
    var rows = [], run = ZERO, lim = cnt > 20n ? 20 : Number(cnt);
    for (j = 0; j < lim; j++) { var tv = nth(s.a1, s.d, j); run = add(run, tv); rows.push({ n: j + 1, term: tv, sum: run }); }
    var c = sub(s.a1, s.d); /* aₙ = d·n + (a₁ − d) */
    /* verify both relations exactly */
    var ok1 = eq(add(s.a1, mul(sub(s.n, ONE), s.d)), s.an), ok2 = eq(mul(div(s.n, TWO), add(s.a1, s.an)), s.sn);
    return { a1: s.a1, d: s.d, n: s.n, an: s.an, sn: s.sn, terms: terms, tail: tail, rows: rows, rowsTruncated: cnt > 20n, formulaN: 'aₙ = ' + linearText(s.d, c, style), kind: kindOf(s.d), verified: ok1 && ok2, text: { a1: fmtQ(s.a1, style), d: fmtQ(s.d, style), n: fmtQ(s.n, style), an: fmtQ(s.an, style), sn: fmtQ(s.sn, style) } };
  });
  var notes = [];
  if (given.length > 3) notes.push('You gave ' + given.length + ' values; the extra ' + (given.length === 4 ? 'one agrees' : 'ones agree') + ' with the solution.');
  if (solutions.length > 1) notes.push('Two different whole numbers of terms fit the values you gave, so both sequences are shown.');
  return { ok: true, mode: 'solve', style: style, given: given, solved: KEYS.filter(function (x) { return given.indexOf(x) < 0; }), solutions: solutions, steps: best.steps, notes: notes, usedKey: usedKey, formulaA: 'aₙ = a₁ + (n − 1)d', formulaS: 'Sₙ = (n/2)(a₁ + aₙ) = (n/2)[2a₁ + (n − 1)d]' };
}
return { fromList: fromList, solve: solve, parseTerms: parseTerms, parseOne: parseOne, fmtQ: fmtQ, fmtCSV: fmtCSV, fq: fq, linearText: linearText, Q: Q, nth: nth, sumN: sumN, KEYS: KEYS, NAME: NAME, VERSION: '1.0.0-mode02' };
});
