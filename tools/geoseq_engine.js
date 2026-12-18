/* Elecmetric Number Sequence Calculator, Mode 03: Geometric Sequence & Series, engine.
   Exact rational arithmetic on BigInt (no floating point, no tolerance). Browser: window.GeoSeq. Node: require().
     fromList({text, n0, findN})  a list of terms (? = missing): finds r, fills gaps, a1, formula, nth term, finite and infinite sums
     solve({a1, r, n, an, sn})    any three or more of the five quantities: solves for the rest
   Relations:  aₙ = a₁·rⁿ⁻¹    Sₙ = a₁(1 − rⁿ)/(1 − r)  (r ≠ 1),  Sₙ = n·a₁  (r = 1),  S∞ = a₁/(1 − r)  (|r| < 1)  */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.GeoSeq = factory(); })(typeof self !== 'undefined' ? self : this, function () {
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
/* ---------- geometric core ---------- */
var BIGDIG = 3000;
function dg(x) { return (x < 0n ? -x : x).toString().length; }
function absQ(a) { return a.n < 0n ? neg(a) : a; }
function cmpQ(a, b) { var d = sub(a, b); return d.n < 0n ? -1 : (d.n > 0n ? 1 : 0); }
var MONE = Q(-1);
function unitR(r) { return isZ(r) || eq(r, ONE) || eq(r, MONE); }
function powQ(a, k) { var r = ONE, b = a, e = B(k); while (e > 0n) { if (e & 1n) r = mul(r, b); b = mul(b, b); e >>= 1n; } return r; }
function pw(r, e) { e = B(e); if (e === 0n) return ONE; if (isZ(r)) return ZERO; if (eq(r, ONE)) return ONE; if (eq(r, MONE)) return e % 2n === 0n ? ONE : MONE; return powQ(r, e); }
function powOK(r, e) { return unitR(r) || Number(e) * Math.max(dg(r.n), dg(r.d)) <= BIGDIG; }
function logBig(x) { var s = (x < 0n ? -x : x).toString(); if (s.length <= 15) return Math.log10(Number(s)); return Math.log10(Number(s.slice(0, 15))) + (s.length - 15); }
function logQ(x) { return logBig(x.n) - logBig(x.d); }
function sciApprox(lg, neg_) { var ex = Math.floor(lg), mant = Math.pow(10, lg - ex); return (neg_ ? '−' : '') + mant.toFixed(6) + '×10' + supInt(ex); }
function txt(x, style) { return x.q ? fmtQ(x.q, style) : x.text; }
function geoTerm(a1, r, e) { /* a₁·rᵉ, e = steps from the first term */
  e = B(e); if (isZ(a1)) return { q: ZERO };
  if (powOK(r, e)) return { q: mul(a1, pw(r, e)) };
  var lg = logQ(absQ(a1)) + logQ(absQ(r)) * Number(e), sg = (a1.n < 0n) !== (r.n < 0n && e % 2n === 1n);
  if (lg < -4) return { approx: true, text: '≈ 0 (about ' + (sg ? '−' : '') + '10' + supInt(Math.floor(lg)) + ')' };
  return { approx: true, text: '≈ ' + sciApprox(lg, sg) };
}
function geoSum(a1, r, cnt, style) { /* a₁ + a₁r + … for cnt terms */
  cnt = B(cnt); if (isZ(a1)) return { q: ZERO };
  if (eq(r, ONE)) return { q: mul(a1, Q(cnt)) };
  if (eq(r, MONE)) return { q: cnt % 2n === 1n ? a1 : ZERO };
  if (isZ(r)) return { q: a1 };
  if (powOK(r, cnt)) return { q: mul(a1, div(sub(ONE, pw(r, cnt)), sub(ONE, r))) };
  var lr = logQ(absQ(r));
  if (lr < 0) return { approx: true, text: '≈ ' + fmtQ(div(a1, sub(ONE, r)), style, { plain: true }) + ' (the sum is within 10⁻³⁰⁰ of a₁/(1 − r))' };
  var lg = logQ(absQ(a1)) + lr * Number(cnt) - logQ(absQ(sub(r, ONE))), sg = (a1.n < 0n) !== (r.n < 0n && cnt % 2n === 1n) !== (r.n < 0n);
  return { approx: true, text: '≈ ' + sciApprox(lg, sg) };
}
function infSum(a1, r) { if (isZ(a1)) return { conv: true, q: ZERO }; if (isZ(r)) return { conv: true, q: a1 }; if (absQ(r).n < r.d) return { conv: true, q: div(a1, sub(ONE, r)) }; return { conv: false }; }
function kindOf(a1, r) {
  if (isZ(a1)) return 'all terms zero'; if (isZ(r)) return 'zero after the first term'; if (eq(r, ONE)) return 'constant'; if (eq(r, MONE)) return 'alternating, constant size';
  var big = absQ(r).n > r.d; return (r.n < 0n ? 'alternating ' : '') + (big ? 'growth' : 'decay');
}
function expTxt(n0) { return 'ⁿ' + (n0 === 0 ? '' : (n0 > 0 ? '⁻' + supInt(n0) : '⁺' + supInt(-n0))); }
function formulaOf(a1, r, n0, style) {
  if (isZ(a1)) return 'aₙ = 0'; if (isZ(r)) return 'a' + subs(n0) + ' = ' + fq(a1, style) + ', every later term is 0'; if (eq(r, ONE)) return 'aₙ = ' + fq(a1, style);
  var bs = r.n < 0n || r.d !== 1n ? '(' + fq(r, style) + ')' : fq(r, style), c = eq(a1, ONE) ? '' : (eq(a1, MONE) ? '−' : fq(a1, style) + ' × ');
  return 'aₙ = ' + c + bs + expTxt(n0);
}
function iroot(n, m) { if (n < 2n) return n; var lo = 0n, hi = 1n << B(Math.ceil(n.toString(2).length / m) + 1); while (lo < hi) { var mid = (lo + hi + 1n) >> 1n; if (mid ** B(m) <= n) lo = mid; else hi = mid - 1n; } return lo; }
function rootQ(q, m) { /* exact rational m-th roots of q: none, one or two */
  if (isZ(q)) return [ZERO]; var ng = q.n < 0n; if (ng && m % 2 === 0) return [];
  var an = ng ? -q.n : q.n, rn = iroot(an, m), rd = iroot(q.d, m);
  if (rn ** B(m) !== an || rd ** B(m) !== q.d) return [];
  var r = Q(ng ? -rn : rn, rd); return m % 2 === 0 ? [r, neg(r)] : [r];
}
/* ---------- From a list of terms ---------- */
function fromList(o) {
  o = o || {}; var p = parseTerms(o.text);
  if (p.error) return { ok: false, error: p.error, empty: !!p.empty };
  var n0 = o.n0 === undefined || o.n0 === '' ? 1 : Number(o.n0);
  if (!isFinite(n0) || Math.floor(n0) !== n0 || n0 < -1000 || n0 > 1000) return { ok: false, error: 'The index of the first term must be a whole number from −1000 to 1000.' };
  var T = p.terms, style = p.style, n = T.length, known = [], i, k;
  for (i = 0; i < n; i++) if (T[i]) known.push(i);
  if (known.length < 2) return { ok: false, error: 'Give at least two known terms; a ? marks a term to be filled in.' };
  var findN = o.findN === undefined || o.findN === '' ? n0 + n - 1 + 5 : Number(o.findN);
  if (!isFinite(findN) || Math.floor(findN) !== findN) return { ok: false, error: 'The term number n must be a whole number.' };
  if (findN < n0) return { ok: false, error: 'The term number n must be at least ' + n0 + ', the index of the first term.' };
  if (findN > 1000000000) return { ok: false, error: 'The term number n can be at most 1,000,000,000.' };
  /* candidate (a₁, r) pairs from the first two known terms */
  var cands = [], allZero = known.every(function (x) { return isZ(T[x]); });
  if (allZero) cands.push({ a1: ZERO, r: ZERO, any: true });
  else if (!isZ(T[known[0]])) {
    var ii = known[0], jj = known[1], qq = div(T[jj], T[ii]), roots = rootQ(qq, jj - ii);
    roots.forEach(function (r) { if (isZ(r)) { if (ii === 0) cands.push({ a1: T[ii], r: r }); } else cands.push({ a1: div(T[ii], pw(r, ii)), r: r }); });
  }
  var valid = cands.filter(function (c) { var cur = c.a1; for (var x = 0; x < n; x++) { if (T[x] && !eq(T[x], cur)) return false; cur = mul(cur, c.r); } return true; });
  if (!valid.length) {
    var ratios = null, msg;
    if (known.length === n) { ratios = []; for (var t = 0; t + 1 < n; t++) ratios.push(isZ(T[t]) ? null : div(T[t + 1], T[t])); msg = 'This is not a geometric sequence: the ratios between neighbouring terms are not all equal (' + ratios.map(function (x) { return x ? fmtQ(x, style, { plain: true }) : 'undefined'; }).join(', ') + ').'; }
    else msg = 'The known terms do not lie on one geometric sequence: no common ratio fits all of them.';
    return { ok: false, notGeometric: true, error: msg, ratios: ratios, style: style };
  }
  var c0 = valid[0], a1 = c0.a1, r = c0.r, F = [], cur = a1, filled = [];
  for (i = 0; i < n; i++) { F.push(cur); if (!T[i]) filled.push(i); cur = mul(cur, r); }
  var cnt = findN - n0 + 1, nthV = geoTerm(a1, r, B(findN - n0)), sumV = geoSum(a1, r, B(cnt), style);
  var showNext = o.next === undefined ? 5 : Math.max(0, Math.min(20, Number(o.next) | 0)), next = [], last = F[n - 1];
  for (i = 0; i < showNext; i++) { last = mul(last, r); next.push(last); }
  var all = F.concat(next), run = ZERO, rows = [];
  for (i = 0; i < all.length; i++) { run = add(run, all[i]); rows.push({ n: n0 + i, term: all[i], sum: run, given: i < n && !!T[i], filled: i < n && !T[i], next: i >= n }); }
  var inf = infSum(a1, r), A = function (x) { return 'a' + subs(x); }, par = function (x) { return x.n < 0n ? '(' + fq(x, style) + ')' : fq(x, style); }, steps = [];
  var ki = known[0] + n0, kj = known[1] + n0;
  if (c0.any) steps.push('Every known term is 0, so the sequence is 0, 0, 0, … and the ratio is not defined.');
  else {
    steps.push('Common ratio from ' + A(ki) + ' = ' + fq(T[known[0]], style) + ' and ' + A(kj) + ' = ' + fq(T[known[1]], style) + ': r' + (kj - ki === 1 ? '' : supInt(kj - ki)) + ' = ' + A(kj) + ' / ' + A(ki) + ' = ' + fq(div(T[known[1]], T[known[0]]), style) + (kj - ki === 1 ? '' : ', so r = ' + valid.map(function (v) { return fq(v.r, style); }).join(' or ')) + (valid.length === 1 ? ' → r = ' + fq(r, style) : ''));
    if (known[0] !== 0) steps.push('First term: ' + A(n0) + ' = ' + A(ki) + ' / r' + (known[0] === 1 ? '' : supInt(known[0])) + ' = ' + fq(a1, style));
    steps.push(known.length === 2 ? 'Check: with only two known terms there is nothing left to test the rule against.' : 'Check: the other ' + (known.length - 2) + ' known term' + (known.length - 2 === 1 ? ' fits' : 's all fit') + ' the rule with r = ' + fq(r, style) + '.');
  }
  if (filled.length) steps.push('Missing term' + (filled.length > 1 ? 's' : '') + ' filled in: ' + filled.map(function (x) { return A(n0 + x) + ' = ' + fq(F[x], style); }).join(', ') + '.');
  steps.push('Formula: ' + formulaOf(a1, r, n0, style) + '.');
  steps.push(A(findN) + ' = ' + A(n0) + ' × r' + supInt(findN - n0) + ' = ' + fq(a1, style) + ' × ' + par(r) + supInt(findN - n0) + ' = ' + txt(nthV, style));
  steps.push('Series sum of the ' + cnt + ' term' + (cnt === 1 ? '' : 's') + ' from index ' + n0 + ' to ' + findN + (eq(r, ONE) ? ': S = n·a = ' + cnt + ' × ' + fq(a1, style) : (isZ(r) || eq(r, MONE) || isZ(a1) ? ': computed directly (r = ' + fq(r, style) + ')' : ': S = a(1 − r^' + cnt + ')/(1 − r) = ' + fq(a1, style) + ' × (1 − ' + par(r) + supInt(cnt) + ')/(1 − ' + par(r) + ')')) + ' = ' + txt(sumV, style));
  var warnings = [];
  if (known.length === 2) warnings.push('Two known terms always lie on a geometric sequence (when both are non-zero), so nothing has checked this rule. Add a third known term to test it.');
  else if (known.length === 3 && n === 3) warnings.push('Three terms are only one check on the rule. More terms make it more reliable.');
  if (valid.length > 1) warnings.push('More than one geometric sequence fits: ratios ' + valid.map(function (v) { return fq(v.r, style); }).join(' and ') + ' give the same known terms. The first is shown; the other would fill the missing terms as ' + F.map(function (_, x) { return fq(mul(valid[1].a1, pw(valid[1].r, x)), style); }).join(', ') + '.');
  if (isZ(r) && !c0.any) warnings.push('The ratio is 0, so every term after the first is 0.');
  if (eq(r, ONE)) warnings.push('The ratio is 1, so every term equals ' + fq(a1, style) + ' (a constant sequence, which is both arithmetic and geometric).');
  return {
    ok: true, mode: 'list', style: style, n0: n0, n: n, terms: F, given: T, knownCount: known.length, filled: filled, checked: known.length - 2,
    r: r, rUndefined: !!c0.any, a1: a1, kind: kindOf(a1, r), formulaN: formulaOf(a1, r, n0, style), findN: findN, count: cnt, nth: nthV, sum: sumV, next: next, rows: rows, steps: steps, warnings: warnings,
    alt: valid.slice(1).map(function (v) { return { a1: v.a1, r: v.r }; }), inf: inf, infinite: inf.conv ? 'Converges to ' + fmtQ(inf.q, style) + ' (since |r| < 1' + (isZ(a1) ? ', every term is 0' : '') + ').' : (eq(r, MONE) ? 'Does not converge: the partial sums alternate.' : 'Diverges: |r| is 1 or more.'), lastSum: rows[n - 1].sum
  };
}
/* ---------- Solve from known values ---------- */
var KEYS = ['a1', 'r', 'n', 'an', 'sn'], NAME = { a1: 'a₁', r: 'r', n: 'n', an: 'aₙ', sn: 'Sₙ' };
function okN(v) { return v && isInt(v) && v.n >= 1n && v.n <= MAXN; }
function badN(w) { return { error: w }; }
function expSearch(r, target) { /* smallest e ≥ 0 with rᵉ = target, for r not 0, 1, −1 and target ≠ 0; null if none */
  var cur = ONE, at = absQ(target), big = absQ(r).n > r.d;
  for (var e = 0; e <= 20000; e++) { if (eq(cur, target)) return e; var c = cmpQ(absQ(cur), at); if (big ? c > 0 : c < 0) return null; cur = mul(cur, r); if (dg(cur.n) > 6000 || dg(cur.d) > 6000) return null; }
  return null;
}
function divisors(x) { x = x < 0n ? -x : x; if (x === 0n || x > 10n ** 14n) return null; var out = [1n], p = 2n, v = x, f = []; while (p * p <= v && p < 10000001n) { if (v % p === 0n) { var c = 0; while (v % p === 0n) { v /= p; c++; } f.push([p, c]); } p += p === 2n ? 1n : 2n; } if (v > 1n) { if (v > 10n ** 14n) return null; f.push([v, 1]); } f.forEach(function (pc) { var cur = out.slice(), m = 1n; for (var i = 0; i < pc[1]; i++) { m *= pc[0]; cur.forEach(function (d) { out.push(d * m); }); } }); return out; }
function full(A, R, N, L, S, ap) { return { a1: A, r: R, n: N, an: L, sn: S, approx: ap || null }; }
function fromARN(A, R, N, st) { var L = geoTerm(A, R, N.n - 1n), S = geoSum(A, R, N.n, st); if (L.approx || S.approx) return full(A, R, N, null, null, { an: L.approx ? L.text : null, sn: S.approx ? S.text : null, anq: L.q, snq: S.q }); return full(A, R, N, L.q, S.q); }
function trySolve(key, k, st) {
  var A = k.a1, R = k.r, N = k.n, L = k.an, S = k.sn, steps = [], f = function (x) { return fq(x, st); }, pr = function (x) { return x.n < 0n ? '(' + f(x) + ')' : f(x); };
  var needN = function () { return okN(N) ? null : badN('The number of terms n must be a whole number from 1 to 1,000,000,000.'); }, e;
  switch (key) {
  case 'a1,r,n': { if ((e = needN())) return e; var s = fromARN(A, R, N, st);
    steps.push('aₙ = a₁·rⁿ⁻¹ = ' + f(A) + ' × ' + pr(R) + supInt(Number(N.n) - 1) + ' = ' + (s.approx ? s.approx.an || f(s.an) : f(s.an)));
    steps.push(eq(R, ONE) ? 'r = 1, so Sₙ = n·a₁ = ' + f(N) + ' × ' + f(A) + ' = ' + f(s.sn) : 'Sₙ = a₁(1 − rⁿ)/(1 − r) = ' + (s.approx ? s.approx.sn || f(s.sn) : f(s.sn)));
    return { sols: [s], steps: steps }; }
  case 'a1,r,an': {
    if (isZ(A)) { if (isZ(L)) return { under: 'a₁ = 0 makes every term 0, so n can be any whole number.', partial: { a1: A, r: R, an: L } }; return badN('With a₁ = 0 every term is 0, so aₙ must be 0.'); }
    var q = div(L, A);
    if (isZ(R)) { if (eq(L, A)) { steps.push('r = 0: only the first term is non-zero, so aₙ = a₁ means n = 1'); return { sols: [fromARN(A, R, Q(1), st)], steps: steps }; } if (isZ(L)) return { under: 'r = 0 makes every term after the first 0, so n can be any whole number from 2.', partial: { a1: A, r: R, an: L } }; return badN('With r = 0 the terms are a₁, 0, 0, …, so aₙ must be a₁ or 0.'); }
    if (eq(R, ONE)) { if (!eq(L, A)) return badN('With r = 1 every term equals a₁, so aₙ must equal a₁.'); return { under: 'r = 1 makes every term equal a₁, so n can be any whole number.', partial: { a1: A, r: R, an: L } }; }
    if (eq(R, MONE)) { if (eq(q, ONE)) return { under: 'With r = −1 the terms alternate a₁, −a₁, a₁, …; aₙ = a₁ means n is any odd number.', partial: { a1: A, r: R, an: L } }; if (eq(q, MONE)) return { under: 'With r = −1 the terms alternate a₁, −a₁, a₁, …; aₙ = −a₁ means n is any even number.', partial: { a1: A, r: R, an: L } }; return badN('With r = −1 every term is a₁ or −a₁.'); }
    e = expSearch(R, q); steps.push('rⁿ⁻¹ = aₙ/a₁ = ' + f(L) + '/' + pr(A) + ' = ' + f(q) + (e === null ? '' : ', and ' + pr(R) + supInt(e) + ' = ' + f(q) + ', so n − 1 = ' + e + ', n = ' + (e + 1)));
    if (e === null || e + 1 > 1000000000) return badN('No whole number of terms n gives aₙ = ' + f(L) + ': ' + f(q) + ' is not a whole power of ' + f(R) + '.');
    return { sols: [fromARN(A, R, Q(e + 1), st)], steps: steps }; }
  case 'a1,r,sn': {
    if (isZ(A)) { if (isZ(S)) return { under: 'a₁ = 0 makes every term 0, so n can be any whole number.', partial: { a1: A, r: R, sn: S } }; return badN('With a₁ = 0 every sum is 0, so Sₙ must be 0.'); }
    if (eq(R, ONE)) { var nn = div(S, A); steps.push('r = 1, so Sₙ = n·a₁ and n = Sₙ/a₁ = ' + f(S) + '/' + pr(A) + ' = ' + f(nn)); if (!okN(nn)) return badN('n = Sₙ/a₁ = ' + f(nn) + ' is not a whole number of 1 or more.'); return { sols: [fromARN(A, R, nn, st)], steps: steps }; }
    if (isZ(R)) { if (eq(S, A)) return { under: 'r = 0 gives Sₙ = a₁ for every n, so n can be any whole number.', partial: { a1: A, r: R, sn: S } }; return badN('With r = 0 the sum is always a₁, so Sₙ must equal a₁.'); }
    if (eq(R, MONE)) { if (eq(S, A)) return { under: 'With r = −1 the sum is a₁ for odd n, so n is any odd number.', partial: { a1: A, r: R, sn: S } }; if (isZ(S)) return { under: 'With r = −1 the sum is 0 for even n, so n is any even number.', partial: { a1: A, r: R, sn: S } }; return badN('With r = −1 every sum is a₁ or 0.'); }
    var P = sub(ONE, div(mul(sub(ONE, R), S), A)); steps.push('Sₙ = a₁(1 − rⁿ)/(1 − r) gives rⁿ = 1 − (1 − r)Sₙ/a₁ = ' + f(P));
    if (isZ(P) || eq(P, ONE)) return badN('No whole number of terms gives Sₙ = ' + f(S) + ' (rⁿ would be ' + f(P) + ').');
    e = expSearch(R, P); if (e === null || e < 1 || e > 1000000000) return badN('No whole number of terms gives Sₙ = ' + f(S) + ': rⁿ = ' + f(P) + ' is not a whole power of ' + f(R) + '.');
    steps.push(pr(R) + supInt(e) + ' = ' + f(P) + ', so n = ' + e); return { sols: [fromARN(A, R, Q(e), st)], steps: steps }; }
  case 'a1,n,an': {
    if ((e = needN())) return e; if (isZ(A)) { if (isZ(L)) return { under: 'a₁ = 0 makes every term 0, so r can be any value.', partial: { a1: A, n: N, an: L } }; return badN('With a₁ = 0 every term is 0, so aₙ must be 0.'); }
    if (N.n === 1n) { if (!eq(A, L)) return badN('With one term, aₙ is a₁, so they must be equal.'); return { under: 'With one term there is no ratio between terms, so r can be any value.', partial: { a1: A, n: N, an: L } }; }
    var q2 = div(L, A), m = Number(N.n) - 1; if (m > 5000) return badN('The ratio for n this large is not solved exactly here; enter r and solve for another value.');
    var rts = rootQ(q2, m); steps.push('rⁿ⁻¹ = aₙ/a₁ = ' + f(L) + '/' + pr(A) + ' = ' + f(q2) + ', so r = ' + (rts.length ? rts.map(f).join(' or ') : 'none (not a perfect ' + m + (m === 1 ? 'st' : (m === 2 ? 'nd' : (m === 3 ? 'rd' : 'th'))) + ' power of a fraction)'));
    if (!rts.length) return badN('No rational ratio r gives aₙ = ' + f(L) + ' after ' + m + ' steps from ' + f(A) + '.');
    return { sols: rts.map(function (x) { return fromARN(A, x, N, st); }), steps: steps }; }
  case 'a1,n,sn': {
    if ((e = needN())) return e; if (isZ(A)) { if (isZ(S)) return { under: 'a₁ = 0 makes every term 0, so r can be any value.', partial: { a1: A, n: N, sn: S } }; return badN('With a₁ = 0 every sum is 0, so Sₙ must be 0.'); }
    if (N.n === 1n) { if (!eq(S, A)) return badN('With one term, Sₙ is a₁, so they must be equal.'); return { under: 'With one term there is no ratio between terms, so r can be any value.', partial: { a1: A, n: N, sn: S } }; }
    var T2 = div(S, A), nI = Number(N.n); if (nI > 200) return badN('The ratio is solved exactly for up to 200 terms here; enter r instead and solve for another value.');
    steps.push('1 + r + r² + … + r' + supInt(nI - 1) + ' = Sₙ/a₁ = ' + f(T2));
    if (nI === 2) { var r2 = sub(T2, ONE); steps.push('For two terms r = Sₙ/a₁ − 1 = ' + f(r2)); return { sols: [fromARN(A, r2, N, st)], steps: steps }; }
    var cD = Q(T2.d), cst = sub(cD, Q(T2.n)), dP = divisors(cst.n === 0n ? 1n : cst.n), dQ = divisors(T2.d); if (!dP || !dQ || dP.length * dQ.length > 400000) return badN('These numbers are too large to search for a rational ratio exactly.');
    var seen = {}, sols = []; function evalp(rr) { var acc = ZERO; for (var j = 0; j < nI; j++) acc = add(mul(acc, rr), ONE); return acc; }
    var cand = [ZERO]; dP.forEach(function (pp) { dQ.forEach(function (qq2) { cand.push(Q(pp, qq2), Q(-pp, qq2)); }); });
    cand.forEach(function (rr) { var key2 = rr.n + '/' + rr.d; if (seen[key2]) return; seen[key2] = 1; if (eq(evalp(rr), T2)) sols.push(rr); });
    steps.push('Rational roots of ' + f(T2) + ' = 1 + r + … + r' + supInt(nI - 1) + ' (rational-root test): ' + (sols.length ? sols.map(f).join(', ') : 'none'));
    if (!sols.length) return badN('No rational ratio r gives Sₙ = ' + f(S) + ' for ' + nI + ' terms starting at ' + f(A) + '.');
    sols.sort(function (a, b) { return cmpQ(b, a); }); return { sols: sols.map(function (x) { return fromARN(A, x, N, st); }), steps: steps }; }
  case 'a1,an,sn': {
    if (eq(S, L)) { if (eq(A, L)) return { under: 'a₁ = aₙ = Sₙ fits n = 1 (any r) and also r = 0 with any n ≥ 2.', partial: { a1: A, an: L, sn: S } }; return badN('Sₙ = aₙ is only possible when a₁ = aₙ.'); }
    var rr = div(sub(S, A), sub(S, L)); steps.push('From Sₙ(1 − r) = a₁ − r·aₙ: r = (Sₙ − a₁)/(Sₙ − aₙ) = (' + f(S) + ' − ' + pr(A) + ')/(' + f(S) + ' − ' + pr(L) + ') = ' + f(rr));
    if (isZ(A)) return badN('With a₁ = 0 every term is 0.');
    var sub1 = trySolve('a1,r,an', { a1: A, r: rr, an: L }, st); if (!sub1.sols) return sub1.under ? { under: sub1.under, partial: { a1: A, an: L, sn: S, r: rr } } : sub1;
    return { sols: sub1.sols, steps: steps.concat(sub1.steps) }; }
  case 'r,n,an': {
    if ((e = needN())) return e;
    if (isZ(R)) { if (N.n === 1n) return { sols: [fromARN(L, R, N, st)], steps: ['r = 0 and n = 1, so a₁ = aₙ'] }; if (isZ(L)) return { under: 'r = 0 makes every term after the first 0, so a₁ can be any value.', partial: { r: R, n: N, an: L } }; return badN('With r = 0 and n ≥ 2 the last term is 0.'); }
    if (!powOK(R, N.n - 1n)) return badN('rⁿ⁻¹ is too large to compute exactly here.');
    var A3 = div(L, pw(R, N.n - 1n)); steps.push('a₁ = aₙ / rⁿ⁻¹ = ' + f(L) + ' / ' + pr(R) + supInt(Number(N.n) - 1) + ' = ' + f(A3)); return { sols: [fromARN(A3, R, N, st)], steps: steps }; }
  case 'r,n,sn': {
    if ((e = needN())) return e;
    if (eq(R, ONE)) { var a4 = div(S, N); steps.push('r = 1, so a₁ = Sₙ/n = ' + f(a4)); return { sols: [fromARN(a4, R, N, st)], steps: steps }; }
    if (eq(R, MONE)) { if (N.n % 2n === 1n) return { sols: [fromARN(S, R, N, st)], steps: ['r = −1 and n odd: Sₙ = a₁'] }; if (isZ(S)) return { under: 'r = −1 and even n give Sₙ = 0 for every a₁.', partial: { r: R, n: N, sn: S } }; return badN('With r = −1 and an even number of terms the sum is 0.'); }
    if (isZ(R)) return { sols: [fromARN(S, R, N, st)], steps: ['r = 0: Sₙ = a₁'] };
    if (!powOK(R, N.n)) return badN('rⁿ is too large to compute exactly here.');
    var a5 = div(mul(S, sub(ONE, R)), sub(ONE, pw(R, N.n))); steps.push('a₁ = Sₙ(1 − r)/(1 − rⁿ) = ' + f(S) + ' × (1 − ' + pr(R) + ')/(1 − ' + pr(R) + supInt(Number(N.n)) + ') = ' + f(a5)); return { sols: [fromARN(a5, R, N, st)], steps: steps }; }
  case 'r,an,sn': {
    if (eq(R, ONE)) { if (isZ(L)) { if (isZ(S)) return { under: 'r = 1 and aₙ = 0 make every term 0.', partial: { r: R, an: L, sn: S } }; return badN('With r = 1 and aₙ = 0 every sum is 0.'); } var n6 = div(S, L); steps.push('r = 1, so aₙ = a₁ and Sₙ = n·aₙ: n = ' + f(n6)); if (!okN(n6)) return badN('n = Sₙ/aₙ = ' + f(n6) + ' is not a whole number of 1 or more.'); return { sols: [fromARN(L, R, n6, st)], steps: steps }; }
    var a6 = add(mul(S, sub(ONE, R)), mul(R, L)); steps.push('From Sₙ(1 − r) = a₁ − r·aₙ: a₁ = Sₙ(1 − r) + r·aₙ = ' + f(S) + ' × (1 − ' + pr(R) + ') + ' + pr(R) + ' × ' + pr(L) + ' = ' + f(a6));
    var s7 = trySolve('a1,r,an', { a1: a6, r: R, an: L }, st); if (!s7.sols) return s7.under ? { under: s7.under, partial: { r: R, an: L, sn: S, a1: a6 } } : s7; return { sols: s7.sols, steps: steps.concat(s7.steps) }; }
  case 'n,an,sn': {
    if ((e = needN())) return e;
    if (N.n === 1n) { if (!eq(S, L)) return badN('With one term, Sₙ and aₙ both equal a₁, so they must be equal.'); return { under: 'With one term there is no ratio between terms, so r can be any value.', partial: { n: N, an: L, sn: S, a1: L } }; }
    if (N.n === 2n) { var a8 = sub(S, L); steps.push('For two terms a₁ = Sₙ − aₙ = ' + f(a8)); if (isZ(a8)) { if (isZ(L)) return { under: 'a₁ = 0 makes every term 0, so r can be any value.', partial: { n: N, an: L, sn: S } }; return badN('a₁ would be 0, which makes every term 0, but aₙ is not 0.'); } var r8 = div(L, a8); steps.push('r = aₙ/a₁ = ' + f(r8)); return { sols: [fromARN(a8, r8, N, st)], steps: steps }; }
    return badN('For three or more terms, a₁ and r cannot both be found exactly from only n, aₙ and Sₙ. Enter a₁ or r as well.'); }
  }
  return badN('Enter at least three of the five values.');
}
function combos(arr) { var o = []; for (var i = 0; i < arr.length; i++) for (var j = i + 1; j < arr.length; j++) for (var k = j + 1; k < arr.length; k++) o.push([arr[i], arr[j], arr[k]]); return o; }
function solve(o) {
  o = o || {}; var k = {}, given = [], i, fr = false, dc = false;
  for (i = 0; i < KEYS.length; i++) { var key = KEYS[i], raw = o[key], v = parseOne(raw); if (v && v.error) return { ok: false, error: NAME[key] + ': ' + v.error, field: key }; if (v) { k[key] = v; given.push(key); if (/\//.test(String(raw))) fr = true; if (/[.eE]/.test(String(raw))) dc = true; } }
  var style = fr && !dc ? 'fraction' : (dc && !fr ? 'decimal' : (fr ? 'fraction' : 'integer'));
  if (given.length < 3) return { ok: false, error: 'Enter at least three of the five values (you entered ' + given.length + ').', needMore: true };
  if (k.n && !okN(k.n)) return { ok: false, error: 'The number of terms n must be a whole number from 1 to 1,000,000,000.', field: 'n' };
  var tried = combos(given), best = null, under = null, firstErr = null;
  for (i = 0; i < tried.length; i++) {
    var trip = tried[i].slice().sort(function (a, b) { return KEYS.indexOf(a) - KEYS.indexOf(b); }), sub3 = {}; trip.forEach(function (x) { sub3[x] = k[x]; });
    var r = trySolve(trip.join(','), sub3, style);
    if (r.sols && !best) best = r; else if (r.under && !under) under = r; else if (r.error && !firstErr) firstErr = r;
  }
  if (!best && under) { var shown = []; for (var pk in under.partial) shown.push({ key: pk, name: NAME[pk], text: fmtQ(under.partial[pk], style) }); return { ok: true, mode: 'solve', underdetermined: true, message: under.under, partial: shown, style: style, given: given }; }
  if (!best) return { ok: false, error: firstErr ? firstErr.error : 'These values do not describe a geometric sequence.', noSolution: true };
  var good = best.sols.filter(function (s) { return given.every(function (g) { return !s[g] || eq(s[g], k[g]); }); });
  if (!good.length) { var s0 = best.sols[0], bad = given.filter(function (g) { return s0[g] && !eq(s0[g], k[g]); }).map(function (g) { return NAME[g] + ' = ' + fq(k[g], style) + ' (the other values give ' + fq(s0[g], style) + ')'; }); return { ok: false, error: 'These values are not consistent with one geometric sequence: ' + bad.join('; ') + '.', inconsistent: true }; }
  var solutions = good.map(function (s) {
    var cnt = s.n.n, shownN = cnt > 10n ? 10 : Number(cnt), terms = [], cur = s.a1, j, rows = [], run = ZERO, lim = cnt > 20n ? 20 : Number(cnt), curr = s.a1;
    for (j = 0; j < shownN; j++) { terms.push(cur); cur = mul(cur, s.r); }
    for (j = 0; j < lim; j++) { run = add(run, curr); rows.push({ n: j + 1, term: curr, sum: run }); curr = mul(curr, s.r); }
    var verified = true; if (!s.approx && cnt <= 2000n) { var acc = ZERO, t = s.a1; for (j = 0; j < Number(cnt); j++) { acc = add(acc, t); if (j === Number(cnt) - 1 && !eq(t, s.an)) verified = false; t = mul(t, s.r); } if (!eq(acc, s.sn)) verified = false; }
    var tx = { a1: fmtQ(s.a1, style), r: fmtQ(s.r, style), n: fmtQ(s.n, style), an: s.approx && s.approx.an ? s.approx.an : fmtQ(s.an, style), sn: s.approx && s.approx.sn ? s.approx.sn : fmtQ(s.sn, style) };
    return { a1: s.a1, r: s.r, n: s.n, an: s.an, sn: s.sn, approx: !!s.approx, terms: terms, tail: cnt > 10n ? [s.an] : [], rows: rows, rowsTruncated: cnt > 20n, formulaN: formulaOf(s.a1, s.r, 1, style), kind: kindOf(s.a1, s.r), inf: infSum(s.a1, s.r), verified: verified, text: tx };
  });
  var notes = []; if (given.length > 3) notes.push('You gave ' + given.length + ' values; the extra ' + (given.length === 4 ? 'one agrees' : 'ones agree') + ' with the solution.');
  if (solutions.length > 1) notes.push('More than one sequence fits the values you gave, so each is shown.');
  if (solutions.some(function (s) { return s.approx; })) notes.push('The numbers are too large to write out in full, so aₙ or Sₙ is shown as an approximation (marked ≈).');
  return { ok: true, mode: 'solve', style: style, given: given, solved: KEYS.filter(function (x) { return given.indexOf(x) < 0; }), solutions: solutions, steps: best.steps, notes: notes };
}
return { fromList: fromList, solve: solve, parseTerms: parseTerms, parseOne: parseOne, fmtQ: fmtQ, fmtCSV: fmtCSV, fq: fq, Q: Q, geoTerm: geoTerm, geoSum: geoSum, infSum: infSum, KEYS: KEYS, NAME: NAME, VERSION: '1.0.0-mode03' };
});
