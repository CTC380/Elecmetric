/* Elecmetric Number Sequence Calculator, Mode 05: Polynomial & Finite Differences, engine.
   Exact rational arithmetic on BigInt. Browser: window.Poly. Node: require().
     fromList({text, n0, findN, next})            terms (? = missing): difference table, degree, exact coefficients, Newton form, nth term, sum, next terms
     fromFormula({c4,c3,c2,c1,c0, n0, count, findN}) a polynomial aₙ = c₄n⁴ + … + c₀: its terms and the same analysis
   Degree rule: the smallest k such that one polynomial of degree k passes through every known term, with at least one known term left over as a test.
   Newton forward differences: aₙ = Σ C(n − n₀, j)·Δʲa_{n₀}, and the sum of N terms = Σ Δʲa_{n₀}·C(N, j + 1). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Poly = factory(); })(typeof self !== 'undefined' ? self : this, function () {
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
/* ---------- polynomial core ---------- */
var MAXFIND = 1000000000;
function absQ(a) { return a.n < 0n ? neg(a) : a; }
function supN(j) { return j === 0 ? '' : (j === 1 ? 'n' : 'n' + supInt(j)); }
function binom(c, j) { var r = 1n, i; for (i = 0; i < j; i++) r = r * (c - B(i)) / B(i + 1); return r; }
function horner(coef, x) { var r = ZERO; for (var i = coef.length - 1; i >= 0; i--) r = add(mul(r, x), coef[i]); return r; }
function fact(k) { var r = 1n; for (var i = 2; i <= k; i++) r *= B(i); return r; }
function kindOf(deg) { return ['constant', 'linear', 'quadratic', 'cubic', 'quartic'][deg] || 'degree ' + deg + ' polynomial'; }
function trim(c) { var a = c.slice(); while (a.length > 1 && isZ(a[a.length - 1])) a.pop(); return a; }
function fitPoly(T, n0) {
  var xs = [], ys = [], j, i, k, t; T.forEach(function (v, p) { if (v) { xs.push(Q(n0 + p)); ys.push(v); } });
  var m = xs.length, d = [ys.slice()];
  for (j = 1; j < m; j++) { var prev = d[j - 1], col = []; for (i = 0; i + j < m; i++) col.push(div(sub(prev[i + 1], prev[i]), sub(xs[i + j], xs[i]))); d.push(col); }
  var dd = d.map(function (c) { return c[0]; });
  for (k = 0; k <= m - 2; k++) {
    var good = true;
    for (t = k + 1; t < m && good; t++) { var val = dd[k]; for (j = k - 1; j >= 0; j--) val = add(mul(val, sub(xs[t], xs[j])), dd[j]); if (!eq(val, ys[t])) good = false; }
    if (good) {
      var P = [dd[k]]; for (j = k - 1; j >= 0; j--) { var nP = []; for (i = 0; i <= P.length; i++) nP.push(sub(i > 0 ? P[i - 1] : ZERO, mul(xs[j], i < P.length ? P[i] : ZERO))); nP[0] = add(nP[0], dd[j]); P = nP; }
      return { coef: trim(P), m: m, confirms: m - k - 1 };
    }
  }
  return { none: true, m: m };
}
function diffRows(F) { var rows = [F.slice()]; for (;;) { var last = rows[rows.length - 1]; if (last.every(isZ) || last.length < 2) break; var nx = []; for (var i = 0; i + 1 < last.length; i++) nx.push(sub(last[i + 1], last[i])); rows.push(nx); } return rows; }
function build(coef, n0, F, T, findN, nextCount, st, extra) {
  var f = function (x) { return fq(x, st); }, A = function (k) { return 'a' + subs(k); }, deg = coef.length - 1, n = F.length, i, j;
  var rows = diffRows(F), newton = [], nt = [];
  for (j = 0; j <= deg; j++) newton.push(rows[j][0]);
  var cj = function (j) { return n0 === 0 ? 'C(n, ' + j + ')' : 'C(n ' + (n0 > 0 ? '− ' + n0 : '+ ' + (-n0)) + ', ' + j + ')'; };
  newton.forEach(function (v, j) { if (!isZ(v) || j === 0) nt.push(j === 0 ? f(v) : (eq(v, ONE) ? '' : (v.n < 0n || v.d !== 1n ? '(' + f(v) + ')·' : f(v) + '·')) + cj(j)); });
  var list = []; for (j = deg; j >= 0; j--) list.push([coef[j], supN(j)]);
  var formulaN = 'aₙ = ' + polyText(list, st), newtonText = 'aₙ = ' + nt.join(' + ').replace(/\+ −/g, '− ');
  var nthV = horner(coef, Q(findN)), cnt = findN - n0 + 1, sumV = ZERO, cc = B(cnt);
  for (j = 0; j <= deg; j++) sumV = add(sumV, mul(newton[j], Q(binom(cc, j + 1))));
  var all = F.slice(), nextT = []; for (i = 0; i < nextCount; i++) { var v = horner(coef, Q(n0 + n + i)); nextT.push(v); all.push(v); }
  var run = ZERO, trows = []; for (i = 0; i < all.length; i++) { run = add(run, all[i]); trows.push({ n: n0 + i, term: all[i], sum: run, given: i < n && !!(T && T[i]), filled: i < n && T && !T[i], next: i >= n }); }
  var constRow = rows[deg], steps = [];
  steps.push('Difference table of the ' + n + ' terms' + (T && T.some(function (x) { return !x; }) ? ' (missing terms filled in from the polynomial that fits the known ones)' : '') + ': each row is the difference of neighbours in the row above.');
  if (deg === 0) steps.push('The terms are all equal to ' + f(coef[0]) + ', so the polynomial has degree 0 (constant).');
  else steps.push('Row ' + deg + ' (the ' + (deg <= 4 ? ['', 'first', 'second', 'third', 'fourth'][deg] : deg + 'th') + ' differences) is constant at ' + f(constRow[0]) + ' and the next row is all 0, so the degree is ' + deg + '. The leading coefficient is ' + f(constRow[0]) + ' / ' + deg + '! = ' + f(coef[deg]) + '.');
  steps.push('Newton forward-difference form, with the first value of each row (Δʲ' + A(n0) + ' = ' + newton.map(f).join(', ') + '): ' + newtonText + '.');
  steps.push('Expanded into standard form: ' + formulaN + '.');
  steps.push(A(findN) + ' = ' + f(nthV) + '   ·   sum of the ' + cnt + ' term' + (cnt === 1 ? '' : 's') + ' from index ' + n0 + ' to ' + findN + ' = ' + f(sumV) + '  (Σ Δʲ·C(' + cnt + ', j + 1)).');
  var res = { ok: true, mode: 'poly', style: st, n0: n0, n: n, deg: deg, kind: kindOf(deg), coef: coef, formulaN: formulaN, newton: newton, newtonText: newtonText, diff: rows, terms: F, given: T || null, findN: findN, count: cnt, nth: nthV, sum: sumV, next: nextT, rows: trows, steps: steps, warnings: [] };
  if (extra) for (var k in extra) res[k] = extra[k];
  return res;
}
function common(o, minTerms) {
  var n0 = o.n0 === undefined || o.n0 === '' ? 1 : Number(o.n0);
  if (!isFinite(n0) || Math.floor(n0) !== n0 || n0 < -1000 || n0 > 1000) return { error: 'The index of the first term must be a whole number from −1000 to 1000.', field: 'n0' };
  return { n0: n0 };
}
function nextN(o) { return o.next === undefined || o.next === '' ? 5 : Math.max(0, Math.min(20, Number(o.next) | 0)); }
function findNOf(o, n0, n) { var v = o.findN === undefined || o.findN === '' ? n0 + n - 1 + 5 : Number(o.findN); if (!isFinite(v) || Math.floor(v) !== v) return { error: 'The term number n must be a whole number.', field: 'findN' }; if (v < n0) return { error: 'The term number n must be at least ' + n0 + ', the index of the first term.', field: 'findN' }; if (v > MAXFIND) return { error: 'The term number n can be at most 1,000,000,000.', field: 'findN' }; return { v: v }; }
/* ---------- From a list of terms ---------- */
function fromList(o) {
  o = o || {}; var p = parseTerms(o.text); if (p.error) return { ok: false, error: p.error, empty: !!p.empty };
  var c = common(o); if (c.error) return { ok: false, error: c.error, field: c.field };
  var T = p.terms, st = p.style, n = T.length, known = T.filter(Boolean).length;
  if (known < 3) return { ok: false, error: 'Give at least three known terms: two points fit any straight line, so a third is needed to test the model.', needMore: true };
  var fv = findNOf(o, c.n0, n); if (fv.error) return { ok: false, error: fv.error, field: fv.field };
  var fit = fitPoly(T, c.n0);
  if (fit.none) {
    var rows = known === n ? diffRows(T) : null;
    return { ok: false, notPolynomial: true, style: st, diff: rows, error: 'No polynomial of degree ' + (known - 2) + ' or lower fits these ' + known + ' known terms' + (known === n ? ': the differences never become constant (the last row shown has only ' + rows[rows.length - 1].length + ' value' + (rows[rows.length - 1].length === 1 ? '' : 's') + ')' : '') + '. Either the sequence is not polynomial (for example exponential or Fibonacci-type), or more terms are needed: a polynomial of degree k needs k + 1 terms to fit and at least one more to confirm it.' };
  }
  var F = T.map(function (v, i) { return v || horner(fit.coef, Q(c.n0 + i)); });
  var r = build(fit.coef, c.n0, F, T, fv.v, nextN(o), st, { fromList: true, knownCount: known, confirms: fit.confirms, filled: T.map(function (v, i) { return v ? -1 : i; }).filter(function (x) { return x >= 0; }) });
  r.steps.unshift('Assumption: the terms come from a polynomial in n. A polynomial of degree k is fixed by k + 1 terms, and each further term is a test. The smallest degree that fits all ' + known + ' known terms is ' + r.deg + ', which leaves ' + fit.confirms + ' term' + (fit.confirms === 1 ? '' : 's') + ' as confirmation.');
  if (fit.confirms === 1) r.warnings.push('Only one term confirms the degree. Any ' + (r.deg + 2) + ' numbers are fitted by some polynomial of degree ' + (r.deg + 1) + ', so add more terms for a reliable test.');
  if (r.filled.length) r.warnings.push(r.filled.length + ' missing term' + (r.filled.length === 1 ? ' was' : 's were') + ' filled in from the polynomial through the known terms.');
  if (r.deg === 1) r.warnings.push('Degree 1 means a constant first difference: this is an arithmetic sequence (see Mode 02).');
  return r;
}
/* ---------- Build from coefficients ---------- */
function fromFormula(o) {
  o = o || {}; var c = common(o); if (c.error) return { ok: false, error: c.error, field: c.field };
  var keys = ['c4', 'c3', 'c2', 'c1', 'c0'], coef = [], fr = false, dc = false, i;
  for (i = 0; i < 5; i++) { var raw = o[keys[i]], v = parseOne(raw); if (v && v.error) return { ok: false, error: 'Coefficient of ' + (['n⁴', 'n³', 'n²', 'n', 'the constant'][i]) + ': ' + v.error, field: keys[i] }; coef.unshift(v || ZERO); if (v && /\//.test(String(raw))) fr = true; if (v && /[.eE]/.test(String(raw))) dc = true; }
  var st = fr && !dc ? 'fraction' : (dc && !fr ? 'decimal' : (fr ? 'fraction' : 'integer'));
  coef = trim(coef); var deg = coef.length - 1;
  var count = o.count === undefined || o.count === '' ? 10 : Number(o.count);
  if (!isFinite(count) || Math.floor(count) !== count || count < 2 || count > MAXTERMS) return { ok: false, error: 'The number of terms must be a whole number from 2 to ' + MAXTERMS + '.', field: 'count' };
  var fv = findNOf(o, c.n0, count); if (fv.error) return { ok: false, error: fv.error, field: fv.field };
  var len = Math.max(count, deg + 2), F = []; for (i = 0; i < len; i++) F.push(horner(coef, Q(c.n0 + i)));
  var r = build(coef, c.n0, F, null, fv.v, nextN(o), st, { fromFormula: true, shown: count });
  r.steps.unshift('The polynomial you entered is ' + r.formulaN + ', so its terms from index ' + c.n0 + ' are ' + F.slice(0, Math.min(len, 8)).map(function (x) { return fq(x, st); }).join(', ') + ', …');
  if (len > count) r.warnings.push('The difference table uses ' + len + ' terms (degree + 2) so that the constant row and the zero row below it are visible.');
  return r;
}
return { fromList: fromList, fromFormula: fromFormula, parseTerms: parseTerms, parseOne: parseOne, fmtQ: fmtQ, fq: fq, Q: Q, horner: horner, VERSION: '1.0.0-mode05' };
});
