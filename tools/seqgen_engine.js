/* Elecmetric Number Sequence Calculator, Mode 06: Sequence Generator & Visualiser, engine.
   Exact rational arithmetic on BigInt. Browser: window.Gen. Node: require().
     generate({type: arith|geo|rec|poly, a1, d | a1, r | a0, a1, p, q | c4..c0, n0, count, precision, findN})
       -> terms, running sums, first differences, formula, any term n, with values shown at a chosen decimal precision (or Exact)
     toTSV / toList / toCSV / toXLSX  exports: clipboard text, comma list, UTF-8 CSV, a real .xlsx (stored ZIP, no library) */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Gen = factory(); })(typeof self !== 'undefined' ? self : this, function () {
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
/* ---------- generator core ---------- */
var MAXCOUNT = 500, DIGCAP = 25000, GEODIG = 3000, MAXN = 1000000000;
function dg(x) { return (x < 0n ? -x : x).toString().length; }
function absQ(a) { return a.n < 0n ? neg(a) : a; }
function supN(j) { return j === 0 ? '' : (j === 1 ? 'n' : 'n' + supInt(j)); }
function expTxt(n0) { return 'ⁿ' + (n0 === 0 ? '' : (n0 > 0 ? '⁻' + supInt(n0) : '⁺' + supInt(-n0))); }
function horner(coef, x) { var r = ZERO; for (var i = coef.length - 1; i >= 0; i--) r = add(mul(r, x), coef[i]); return r; }
function trim(c) { var a = c.slice(); while (a.length > 1 && isZ(a[a.length - 1])) a.pop(); return a; }
function par(a, st) { var t = fq(a, st); return a.n < 0n ? '(' + t + ')' : t; }
var MONE = Q(-1);
function powQ(a, k) { var r = ONE, b = a, e = B(k); while (e > 0n) { if (e & 1n) r = mul(r, b); b = mul(b, b); e >>= 1n; } return r; }
function pw(r, e) { e = B(e); if (e === 0n) return ONE; if (isZ(r)) return ZERO; if (eq(r, ONE)) return ONE; if (eq(r, MONE)) return e % 2n === 0n ? ONE : MONE; return powQ(r, e); }
function powOK(r, e) { return isZ(r) || eq(r, ONE) || eq(r, MONE) || Number(e) * Math.max(dg(r.n), dg(r.d)) <= GEODIG; }
function geoFormula(a1, r, n0, st) {
  if (isZ(a1)) return 'aₙ = 0'; if (isZ(r)) return 'a' + subs(n0) + ' = ' + fq(a1, st) + ', every later term is 0'; if (eq(r, ONE)) return 'aₙ = ' + fq(a1, st);
  var bs = r.n < 0n || r.d !== 1n ? '(' + fq(r, st) + ')' : fq(r, st), c = eq(a1, ONE) ? '' : (eq(a1, MONE) ? '−' : fq(a1, st) + ' × ');
  return 'aₙ = ' + c + bs + expTxt(n0);
}
/* matrix power for the recurrence: state (aₖ₊₁, aₖ, Sₖ) */
function mm(A, Bm) { var C = [], i, j, k, s; for (i = 0; i < 3; i++) { C.push([]); for (j = 0; j < 3; j++) { s = ZERO; for (k = 0; k < 3; k++) if (!isZ(A[i][k]) && !isZ(Bm[k][j])) s = add(s, mul(A[i][k], Bm[k][j])); if (Math.max(dg(s.n), dg(s.d)) > DIGCAP) throw new Error('big'); C[i].push(s); } } return C; }
function mpow(M, e) { var R = [[ONE, ZERO, ZERO], [ZERO, ONE, ZERO], [ZERO, ZERO, ONE]], b = M; e = B(e); while (e > 0n) { if (e & 1n) R = mm(R, b); e >>= 1n; if (e > 0n) b = mm(b, b); } return R; }
function recAt(p, q, a0, a1, k) { if (k === 0) return a0; var P = mpow([[p, q, ZERO], [ONE, ZERO, ZERO], [ONE, ZERO, ONE]], k); return add(mul(P[1][0], a1), mul(P[1][1], a0)); }
/* ---------- number text at a chosen precision ---------- */
function fixed(a, places) { var ng = a.n < 0n, N = ng ? -a.n : a.n, scale = 10n ** B(places), v = (N * scale * 2n + a.d) / (a.d * 2n), t = v.toString(); while (t.length <= places) t = '0' + t; return (ng && v !== 0n ? '−' : '') + t.slice(0, t.length - places) + (places ? '.' + t.slice(t.length - places) : ''); }
function fmtP(a, prec) {
  if (prec === 'exact' || prec === undefined || prec === null) return fmtQ(a, 'decimal', { plain: true });
  var ip = (a.n < 0n ? -a.n : a.n) / a.d; if (ip.toString().length > 40) return sciQ(a, 10);
  var s = fixed(a, prec), t = s.replace('−', ''); if (/^0(\.0*)?$/.test(t)) s = t; return s;   /* no “−0.00” */
}
function csvNum(a, prec) { var s = fmtP(a, prec); if (s.indexOf('×10') >= 0) return s.replace('×10', 'E').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/, function (m) { return m.split('').map(function (c) { return c === '⁻' ? '-' : SUP.indexOf(c); }).join(''); }).replace('−', '-'); return s.replace('−', '-'); }
/* ---------- generate ---------- */
var TYPES = { arith: 'Arithmetic', geo: 'Geometric', rec: 'Fibonacci / second-order recurrence', poly: 'Polynomial' };
var FIELDS = { arith: [['a1', 'first term'], ['d', 'common difference']], geo: [['a1', 'first term'], ['r', 'common ratio']], rec: [['a0', 'initial term 1'], ['a1', 'initial term 2'], ['p', 'coefficient p'], ['q', 'coefficient q']], poly: [['c4', 'n⁴ coefficient', 1], ['c3', 'n³ coefficient', 1], ['c2', 'n² coefficient', 1], ['c1', 'n coefficient', 1], ['c0', 'constant', 1]] };
function generate(o) {
  o = o || {}; var type = o.type; if (!TYPES[type]) return { ok: false, error: 'Choose a sequence type.', field: 'type' };
  var v = {}, fr = false, dc = false, i, fl = FIELDS[type];
  for (i = 0; i < fl.length; i++) { var key = fl[i][0], raw = o[key], x = parseOne(raw); if (x === null) { if (fl[i][2]) x = ZERO; else return { ok: false, error: 'Enter the ' + fl[i][1] + '.', field: key }; } else if (x.error) return { ok: false, error: fl[i][1].charAt(0).toUpperCase() + fl[i][1].slice(1) + ': ' + x.error, field: key }; v[key] = x; if (raw !== undefined && /\//.test(String(raw))) fr = true; if (raw !== undefined && /[.eE]/.test(String(raw))) dc = true; }
  var st = fr && !dc ? 'fraction' : (dc && !fr ? 'decimal' : (fr ? 'fraction' : 'integer'));
  var n0 = o.n0 === undefined || o.n0 === '' ? 1 : Number(o.n0); if (!isFinite(n0) || Math.floor(n0) !== n0 || n0 < -1000 || n0 > 1000) return { ok: false, error: 'The starting index must be a whole number from −1000 to 1000.', field: 'n0' };
  var count = o.count === undefined || o.count === '' ? 20 : Number(o.count); if (!isFinite(count) || Math.floor(count) !== count || count < 2 || count > MAXCOUNT) return { ok: false, error: 'The number of terms must be a whole number from 2 to ' + MAXCOUNT + '.', field: 'count' };
  var prec = o.precision === undefined || o.precision === '' || o.precision === 'exact' ? 'exact' : Number(o.precision); if (prec !== 'exact' && (!isFinite(prec) || Math.floor(prec) !== prec || prec < 0 || prec > 12)) return { ok: false, error: 'The decimal precision must be a whole number from 0 to 12, or Exact.', field: 'precision' };
  var findN = o.findN === undefined || o.findN === '' ? n0 + count - 1 : Number(o.findN); if (!isFinite(findN) || Math.floor(findN) !== findN) return { ok: false, error: 'The term number n must be a whole number.', field: 'findN' };
  if (findN < n0) return { ok: false, error: 'The term number n must be at least ' + n0 + ', the starting index.', field: 'findN' }; if (findN - n0 > MAXN) return { ok: false, error: 'The term number n can be at most ' + (n0 + MAXN).toLocaleString('en-US') + ' for this starting index.', field: 'findN' };
  var T = [], k = findN - n0, nth = null, nthNote = null, formulaN, formulaG, params, cur, coef;
  if (type === 'arith') { var a1 = v.a1, d = v.d; for (i = 0; i < count; i++) T.push(add(a1, mul(Q(i), d))); nth = add(a1, mul(Q(k), d)); formulaG = 'aₙ = a' + subs(n0) + ' + (n − ' + (n0 < 0 ? '(' + n0 + ')' : n0) + ')d'; formulaN = 'aₙ = ' + linearText(d, sub(a1, mul(Q(n0), d)), st); params = 'first term ' + fq(a1, st) + ', common difference ' + fq(d, st); }
  else if (type === 'geo') { var g1 = v.a1, r = v.r; cur = g1; for (i = 0; i < count; i++) { T.push(cur); cur = mul(cur, r); if (Math.max(dg(cur.n), dg(cur.d)) > DIGCAP) return { ok: false, error: 'The terms become larger than ' + DIGCAP.toLocaleString('en-US') + ' digits before term ' + count + '. Use fewer terms or a smaller ratio.', field: 'count' }; }
    if (powOK(r, k)) nth = mul(g1, pw(r, k)); else nthNote = 'Term ' + findN + ' has too many digits to show exactly here (more than about ' + GEODIG + '); use the Geometric Sequence Calculator (Mode 03), which gives an approximation.';
    formulaG = 'aₙ = a' + subs(n0) + ' × rⁿ' + (n0 === 0 ? '' : (n0 > 0 ? '⁻' + supInt(n0) : '⁺' + supInt(-n0))); formulaN = geoFormula(g1, r, n0, st); params = 'first term ' + fq(g1, st) + ', common ratio ' + fq(r, st); }
  else if (type === 'rec') { var b0 = v.a0, b1 = v.a1, p = v.p, q = v.q; T = [b0, b1]; for (i = 2; i < count; i++) { T.push(add(mul(p, T[i - 1]), mul(q, T[i - 2]))); if (Math.max(dg(T[i].n), dg(T[i].d)) > DIGCAP) return { ok: false, error: 'The terms become larger than ' + DIGCAP.toLocaleString('en-US') + ' digits before term ' + count + '. Use fewer terms.', field: 'count' }; } T = T.slice(0, count);
    try { nth = recAt(p, q, b0, b1, k); } catch (e) { nthNote = 'Term ' + findN + ' has more than ' + DIGCAP.toLocaleString('en-US') + ' digits for these values, so it is not shown exactly.'; }
    formulaG = 'aₙ = p·aₙ₋₁ + q·aₙ₋₂'; formulaN = 'aₙ = ' + polyText([[p, 'aₙ₋₁'], [q, 'aₙ₋₂']], st); params = 'initial terms ' + fq(b0, st) + ', ' + fq(b1, st) + '; p = ' + fq(p, st) + ', q = ' + fq(q, st); }
  else { coef = trim([v.c0, v.c1, v.c2, v.c3, v.c4]); for (i = 0; i < count; i++) T.push(horner(coef, Q(n0 + i))); nth = horner(coef, Q(findN)); var list = []; for (i = coef.length - 1; i >= 0; i--) list.push([coef[i], supN(i)]); formulaN = 'aₙ = ' + polyText(list, st); formulaG = 'aₙ = c₄n⁴ + c₃n³ + c₂n² + c₁n + c₀'; params = 'polynomial ' + formulaN.slice(5); }
  var rows = [], run = ZERO;
  for (i = 0; i < count; i++) { run = add(run, T[i]); rows.push({ n: n0 + i, term: T[i], sum: run, diff: i > 0 ? sub(T[i], T[i - 1]) : null }); }
  return { ok: true, type: type, typeName: TYPES[type], style: st, n0: n0, count: count, precision: prec, findN: findN, terms: T, rows: rows, total: run, nth: nth, nthNote: nthNote, formulaN: formulaN, formulaG: formulaG, params: params,
    summary: TYPES[type] + ', ' + params + ', index ' + n0 + ', ' + count + ' terms' };
}
/* ---------- exports ---------- */
var HEAD = ['n', 'aₙ', 'Sₙ (running sum)', 'Δaₙ (first difference)'];
function cells(res) { return res.rows.map(function (r) { return [String(r.n), fmtP(r.term, res.precision), fmtP(r.sum, res.precision), r.diff ? fmtP(r.diff, res.precision) : '']; }); }
function toTSV(res) { return [HEAD.join('\t')].concat(cells(res).map(function (c) { return c.join('\t'); })).join('\n'); }
function toList(res) { return res.rows.map(function (r) { return fmtP(r.term, res.precision); }).join(', '); }
function csvq(s) { return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function csvRows(res) { return res.rows.map(function (r) { return [String(r.n), csvNum(r.term, res.precision), csvNum(r.sum, res.precision), r.diff ? csvNum(r.diff, res.precision) : '']; }); }
function toCSV(res) { return '\uFEFF' + [HEAD.map(csvq).join(',')].concat(csvRows(res).map(function (c) { return c.join(','); })).join('\r\n') + '\r\n'; }
/* minimal .xlsx (a ZIP with no compression): numbers stay numbers, very long values stay text */
var CRCT = null;
function crc32(u) { if (!CRCT) { CRCT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRCT.push(c >>> 0); } } var c2 = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c2 = CRCT[(c2 ^ u[i]) & 255] ^ (c2 >>> 8); return (c2 ^ 0xFFFFFFFF) >>> 0; }
function enc(s) { return new TextEncoder().encode(s); }
function zip(files) {
  var parts = [], central = [], off = 0, le = function (v, n) { var a = []; for (var i = 0; i < n; i++) a.push((v >>> (8 * i)) & 255); return a; };
  files.forEach(function (f) { var name = enc(f[0]), data = typeof f[1] === 'string' ? enc(f[1]) : f[1], crc = crc32(data);
    var lh = [].concat(le(0x04034b50, 4), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x5A21, 2), le(crc, 4), le(data.length, 4), le(data.length, 4), le(name.length, 2), le(0, 2));
    parts.push(new Uint8Array(lh), name, data);
    central.push([].concat(le(0x02014b50, 4), le(20, 2), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x5A21, 2), le(crc, 4), le(data.length, 4), le(data.length, 4), le(name.length, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(off, 4)), Array.prototype.slice.call(name));
    off += lh.length + name.length + data.length; });
  var cd = []; central.forEach(function (c) { cd = cd.concat(c); }); parts.push(new Uint8Array(cd));
  parts.push(new Uint8Array([].concat(le(0x06054b50, 4), le(0, 2), le(0, 2), le(files.length, 2), le(files.length, 2), le(cd.length, 4), le(off, 4), le(0, 2))));
  var total = 0; parts.forEach(function (p) { total += p.length; }); var out = new Uint8Array(total), pos = 0; parts.forEach(function (p) { out.set(p, pos); pos += p.length; }); return out;
}
function xe(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function col(i) { return String.fromCharCode(65 + i); }
function cellX(ref, text, bold) { var plain = text.replace('−', '-'); if (/^-?\d+(\.\d+)?$/.test(plain) && plain.replace(/[-.]/g, '').replace(/^0+/, '').length <= 15) return '<c r="' + ref + '"><v>' + plain + '</v></c>'; if (text === '') return ''; return '<c r="' + ref + '" t="inlineStr"' + (bold ? ' s="1"' : '') + '><is><t>' + xe(text) + '</t></is></c>'; }
function toXLSX(res) {
  var rowsX = '<row r="1">' + HEAD.map(function (h, i) { return '<c r="' + col(i) + '1" t="inlineStr" s="1"><is><t>' + xe(h) + '</t></is></c>'; }).join('') + '</row>';
  csvRows(res).forEach(function (r, i) { rowsX += '<row r="' + (i + 2) + '">' + r.map(function (t, c) { return cellX(col(c) + (i + 2), t); }).join('') + '</row>'; });
  var info = [['Sequence type', res.typeName], ['Parameters', res.params], ['Formula', res.formulaN], ['General form', res.formulaG], ['Starting index', String(res.n0)], ['Number of terms', String(res.count)], ['Decimal precision', res.precision === 'exact' ? 'Exact (non-terminating values to 12 decimals)' : String(res.precision)], ['Generated by', 'Elecmetric Number Sequence Calculator, Mode 06']];
  var infoX = info.map(function (r, i) { return '<row r="' + (i + 1) + '"><c r="A' + (i + 1) + '" t="inlineStr" s="1"><is><t>' + xe(r[0]) + '</t></is></c><c r="B' + (i + 1) + '" t="inlineStr"><is><t>' + xe(r[1]) + '</t></is></c></row>'; }).join('');
  var NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', REL = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  return zip([
    ['[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', X + '<workbook ' + NS + ' ' + REL + '><sheets><sheet name="Sequence" sheetId="1" r:id="rId1"/><sheet name="Details" sheetId="2" r:id="rId2"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', X + '<styleSheet ' + NS + '><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
    ['xl/worksheets/sheet1.xml', X + '<worksheet ' + NS + '><cols><col min="1" max="1" width="8" customWidth="1"/><col min="2" max="4" width="24" customWidth="1"/></cols><sheetData>' + rowsX + '</sheetData></worksheet>'],
    ['xl/worksheets/sheet2.xml', X + '<worksheet ' + NS + '><cols><col min="1" max="1" width="20" customWidth="1"/><col min="2" max="2" width="70" customWidth="1"/></cols><sheetData>' + infoX + '</sheetData></worksheet>']
  ]);
}
return { generate: generate, toTSV: toTSV, toList: toList, toCSV: toCSV, toXLSX: toXLSX, fmtP: fmtP, fmtQ: fmtQ, fq: fq, parseOne: parseOne, crc32: crc32, TYPES: TYPES, FIELDS: FIELDS, Q: Q, VERSION: '1.0.0-mode06' };
});
