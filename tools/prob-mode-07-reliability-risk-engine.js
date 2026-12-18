// Elecmetric Probability & Distribution Analysis Suite
// prob-mode-07-reliability-risk engine: DOM-free and self-contained (includes the shared exact-fraction core).
// Browser: <script src="...">. Node: run inside vm / new Function; the API attaches to window or globalThis.
(function (root) {
'use strict';
var big = BigInt;
function babs(x) { return x < 0n ? -x : x; }
function gcd(a, b) { a = babs(a); b = babs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
function R(n, d) { n = big(n); d = d === undefined ? 1n : big(d); if (d === 0n) throw new Error('Division by zero'); if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; }
var ZERO = R(0), ONE = R(1), TWO = R(2);
function add(a, b) { return R(a.n * b.d + b.n * a.d, a.d * b.d); }
function sub(a, b) { return R(a.n * b.d - b.n * a.d, a.d * b.d); }
function mul(a, b) { return R(a.n * b.n, a.d * b.d); }
function div(a, b) { return R(a.n * b.d, a.d * b.n); }
function cmp(a, b) { var x = a.n * b.d, y = b.n * a.d; return x < y ? -1 : x > y ? 1 : 0; }
function eq(a, b) { return cmp(a, b) === 0; }
function isZero(a) { return a.n === 0n; }
function bl(x) { return x === 0n ? 0 : x.toString(2).length; }
function num(a) {
  if (a.n === 0n) return 0;
  var neg = a.n < 0n, n = neg ? -a.n : a.n, s = bl(a.d) - bl(n) + 64, q;
  q = s >= 0 ? (n << big(s)) / a.d : n / (a.d << big(-s));
  var h = Math.trunc(s / 2), v = Number(q) * Math.pow(2, -h) * Math.pow(2, -(s - h));
  return neg ? -v : v;
}
function fmt(x, sig) {
  sig = sig || 6;
  if (x === 0) return '0';
  if (!isFinite(x)) return String(x);
  return String(Number(x.toPrecision(sig)));
}
function pct(r) { return fmt(num(mul(r, R(100)))) + '%'; }
function frac(r) {
  if (r.d === 1n) return r.n.toString();
  if (r.d.toString().length > 12 || babs(r.n).toString().length > 12) return null;
  return r.n.toString() + '/' + r.d.toString();
}
function decStr(r) {
  var x = num(r), s = String(Number(x.toPrecision(12)));
  if (/e/i.test(s)) s = x.toFixed(20).replace(/0+$/, '').replace(/\.$/, '');
  return s;
}
function parseDec(t) {
  var m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(t);
  if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) return null;
  var f = m[3] || '', n = big((m[2] + f) || '0'), e = (m[4] ? parseInt(m[4], 10) : 0) - f.length;
  if (Math.abs(e) > 400) return null;
  var r = e >= 0 ? R(n * big(10) ** big(e)) : R(n, big(10) ** big(-e));
  return m[1] === '-' ? R(-r.n, r.d) : r;
}
// Parse one probability. mode: 'dec' | 'pct'. Returns {empty}|{err}|{r}
function parseProb(txt, mode) {
  var t = String(txt == null ? '' : txt).trim().replace(/\s+/g, '');
  if (t === '') return { empty: true };
  var isPct = mode === 'pct', r;
  if (/%$/.test(t)) { isPct = true; t = t.slice(0, -1); }
  var parts = t.split('/');
  if (parts.length > 2) return { err: 'is not a number' };
  if (parts.length === 2) {
    var a = parseDec(parts[0]), b = parseDec(parts[1]);
    if (!a || !b) return { err: 'is not a number' };
    if (isZero(b)) return { err: 'has a zero denominator' };
    r = div(a, b);
    if (isPct && /%/.test(txt)) r = div(r, R(100));
  } else {
    r = parseDec(t);
    if (!r) return { err: 'is not a number' };
    if (isPct) r = div(r, R(100));
  }
  if (cmp(r, ZERO) < 0 || cmp(r, ONE) > 0) return { err: 'must be between 0 and 1 (0% to 100%)' };
  return { r: r };
}
function bad(m) { return { ok: false, error: m }; }
function d(r) { return fmt(num(r)); }

// ---- numerics for the binomial distribution
var LN_SQRT_2PI = 0.918938533204672741780329736406;
var LGC = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1; var a = LGC[0], t = x + 7.5, i;
  for (i = 1; i < 9; i++) a += LGC[i] / (x + i);
  return LN_SQRT_2PI + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function stirlerr(n) {
  var S0 = 1 / 12, S1 = 1 / 360, S2 = 1 / 1260, S3 = 1 / 1680, S4 = 1 / 1188, nn;
  if (n <= 15) { if (n === 0) return 0; return lgamma(n + 1) - (n + 0.5) * Math.log(n) + n - LN_SQRT_2PI; }
  nn = n * n;
  if (n > 500) return (S0 - S1 / nn) / n;
  if (n > 80) return (S0 - (S1 - S2 / nn) / nn) / n;
  if (n > 35) return (S0 - (S1 - (S2 - S3 / nn) / nn) / nn) / n;
  return (S0 - (S1 - (S2 - (S3 - S4 / nn) / nn) / nn) / nn) / n;
}
function bd0(x, np) {
  if (Math.abs(x - np) < 0.1 * (x + np)) {
    var v = (x - np) / (x + np), s = (x - np) * v, ej, s1, j;
    if (Math.abs(s) < 2.2250738585072014e-308) return s;
    ej = 2 * x * v; v = v * v;
    for (j = 1; j < 1000; j++) { ej *= v; s1 = s + ej / (2 * j + 1); if (s1 === s) return s1; s = s1; }
  }
  return x * Math.log(x / np) + np - x;
}
// P(X = x) for Binomial(n, p), q = 1 - p supplied separately for accuracy
function pmfRaw(x, n, p, q) {
  if (x < 0 || x > n) return 0;
  if (p === 0) return x === 0 ? 1 : 0;
  if (q === 0) return x === n ? 1 : 0;
  var lc;
  if (x === 0) { if (n === 0) return 1; lc = p < 0.1 ? -bd0(n, n * q) - n * p : n * Math.log(q); return Math.exp(lc); }
  if (x === n) { lc = q < 0.1 ? -bd0(n, n * p) - n * q : n * Math.log(p); return Math.exp(lc); }
  lc = stirlerr(n) - stirlerr(x) - stirlerr(n - x) - bd0(x, n * p) - bd0(n - x, n * q);
  return Math.exp(lc - 0.5 * (2 * Math.PI > 0 ? Math.log(2 * Math.PI) + Math.log(x) + Math.log1p(-x / n) : 0));
}
// sum of P(X = k) for k in [a, b], summed outward from the largest term
function sumRange(n, p, q, a, b) {
  if (a < 0) a = 0; if (b > n) b = n;
  if (a > b) return 0;
  if (p === 0) return a <= 0 ? 1 : 0;
  if (q === 0) return b >= n ? 1 : 0;
  var m = Math.floor((n + 1) * p); if (m > n) m = n;
  var s = m < a ? a : m > b ? b : m, t = pmfRaw(s, n, p, q), tot = t, k, term, c = 0;
  term = t;
  for (k = s; k < b; k++) {
    term *= (n - k) / (k + 1) * (p / q);
    if (++c % 200 === 0) term = pmfRaw(k + 1, n, p, q);
    tot += term;
    if (term < tot * 1e-19) break;
  }
  term = t; c = 0;
  for (k = s; k > a; k--) {
    term *= k / (n - k + 1) * (q / p);
    if (++c % 200 === 0) term = pmfRaw(k - 1, n, p, q);
    tot += term;
    if (term < tot * 1e-19) break;
  }
  return tot;
}
// exact rational sum of P(X = k), k in [a, b]; null when the numbers would be too large
function exactRange(n, pr, a, b) {
  if (a < 0) a = 0; if (b > n) b = n;
  if (a > b) return ZERO;
  var dn = pr.d, pn = pr.n, qn = dn - pn;
  if (n > 3000 || dn.toString().length * n > 40000) return null;
  var pp = [1n], qq = [1n], k;
  for (k = 1; k <= n; k++) { pp.push(pp[k - 1] * pn); qq.push(qq[k - 1] * qn); }
  var C = 1n, num_ = 0n;
  for (k = 0; k <= b; k++) {
    if (k >= a) num_ += C * pp[k] * qq[n - k];
    C = C * big(n - k) / big(k + 1);
  }
  return R(num_, dn ** big(n));
}
function ratPow(x, n) {
  if (x.n === 0n) return n === 0 ? ONE : ZERO;
  return R(x.n ** big(n), x.d ** big(n));
}
function pOK(pr, n) { return pr.d.toString().length * n <= 40000 && n <= 100000; }
// probability that the number of successes lies in [a, b]; {v: float, r: Rat | null}
function rangeProb(n, pr, a, b) {
  if (a < 0) a = 0; if (b > n) b = n;
  if (a > b) return { v: 0, r: ZERO };
  var r = exactRange(n, pr, a, b);
  if (r) return { v: num(r), r: r };
  var p = num(pr), q = num(sub(ONE, pr));
  return { v: Math.min(1, sumRange(n, p, q, a, b)), r: null };
}
function binomCoefText(n, k) {
  if (n <= 4000) { var kk = Math.min(k, n - k), c = 1n, i; for (i = 0; i < kk; i++) c = c * big(n - i) / big(i + 1); var s = c.toString(); return s.length <= 22 ? s : s[0] + '.' + s.slice(1, 7) + ' × 10^' + (s.length - 1); }
  var l = (lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1)) / Math.LN10; return '≈ ' + Math.pow(10, l - Math.floor(l)).toPrecision(6) + ' × 10^' + Math.floor(l);
}
function typeRange(type, k, k2, n) {
  switch (type) {
    case 'eq': return [k, k];
    case 'lt': return [0, k - 1];
    case 'le': return [0, k];
    case 'gt': return [k + 1, n];
    case 'ge': return [k, n];
    default: return [k, k2];
  }
}
var TNAME = { eq: 'P(X = k)', lt: 'P(X < k)', le: 'P(X ≤ k)', gt: 'P(X > k)', ge: 'P(X ≥ k)', bw: 'P(k₁ ≤ X ≤ k₂)' };
var TTEXT = { eq: 'exactly k', lt: 'fewer than k', le: 'at most k', gt: 'more than k', ge: 'at least k', bw: 'between k₁ and k₂' };
function checkNPK(n, k, k2, type) {
  if (!(n >= 1 && n <= 1000000)) return 'The number of trials n must be a whole number from 1 to 1,000,000';
  if (!(k >= 0 && k <= n)) return 'k must be a whole number from 0 to n (' + n + ')';
  if (type === 'bw' && !(k2 >= k && k2 <= n)) return 'k₂ must be a whole number from k₁ (' + k + ') to n (' + n + ')';
  return null;
}
function moments(n, pr) {
  var q = sub(ONE, pr), mean = mul(R(n), pr), vr = mul(mean, q), pn = num(pr), qn = num(q), sd = Math.sqrt(num(vr));
  var modes, m;
  if (isZero(pr)) modes = [0]; else if (eq(pr, ONE)) modes = [n];
  else {
    var x = mul(R(n + 1), pr), fl = x.n / x.d; m = Number(fl);
    modes = x.d === 1n ? [m - 1, m] : [m];
  }
  return { mean: mean, variance: vr, sd: sd, modes: modes, skew: sd > 0 ? (1 - 2 * pn) / sd : null, exKurt: sd > 0 ? (1 - 6 * pn * qn) / (sd * sd) : null };
}
// ===== Mode 05: continuous distributions =====
var SQ2PI = Math.sqrt(2 * Math.PI), LN2 = Math.LN2;
function poisRaw(x, lam) { if (x < 0) return 0; if (lam === 0) return x === 0 ? 1 : 0; if (x === 0) return Math.exp(-lam); return Math.exp(-stirlerr(x) - bd0(x, lam)) / Math.sqrt(2 * Math.PI * x); }
function parsePos(txt) {
  var t = String(txt == null ? '' : txt).trim().replace(/\s+/g, '');
  if (t === '') return { empty: true };
  var parts = t.split('/'), r;
  if (parts.length > 2) return { err: 'is not a number' };
  if (parts.length === 2) { var a = parseDec(parts[0]), b = parseDec(parts[1]); if (!a || !b) return { err: 'is not a number' }; if (isZero(b)) return { err: 'has a zero denominator' }; r = div(a, b); }
  else { r = parseDec(t); if (!r) return { err: 'is not a number' }; }
  return { r: r, v: num(r) };
}
function parseReal(txt) { var r = parsePos(txt); return r; }
function lbeta(a, b) {
  var p = Math.min(a, b), q = Math.max(a, b), corr;
  if (p >= 10) { corr = stirlerr(p) + stirlerr(q) - stirlerr(p + q); return Math.log(q) * -0.5 + LN_SQRT_2PI + corr + (p - 0.5) * Math.log(p / (p + q)) + q * Math.log1p(-p / (p + q)); }
  if (q >= 10) { corr = stirlerr(q) - stirlerr(p + q); return lgamma(p) + corr + p - p * Math.log(p + q) + (q - 0.5) * Math.log1p(-p / (p + q)); }
  return lgamma(p) + lgamma(q) - lgamma(p + q);
}
// regularized incomplete gamma: {lo: P(a, x), up: Q(a, x)}, the smaller one computed directly
function gammaPQ(a, x) {
  if (!(x > 0)) return { lo: 0, up: 1 };
  if (!isFinite(x)) return { lo: 1, up: 0 };
  var pre = poisRaw(a, x), n, term, sum, lo;
  if (x < a + 1) {
    term = 1; sum = 1;
    for (n = 1; n < 20000000; n++) { term *= x / (a + n); sum += term; if (term < sum * 1e-17) break; }
    lo = Math.min(1, pre * sum); return { lo: lo, up: 1 - lo };
  }
  var tiny = 1e-300, b = x + 1 - a, c = 1 / tiny, dd = 1 / b, h = dd, i, an, del;
  for (i = 1; i < 20000000; i++) {
    an = -i * (i - a); b += 2; dd = an * dd + b; if (Math.abs(dd) < tiny) dd = tiny;
    c = b + an / c; if (Math.abs(c) < tiny) c = tiny; dd = 1 / dd; del = dd * c; h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  var up = Math.min(1, a * pre * h); return { lo: 1 - up, up: up };
}
function betacf(x, a, b) {
  var tiny = 1e-300, qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap, h, m, m2, aa, del;
  if (Math.abs(d) < tiny) d = tiny; d = 1 / d; h = d;
  for (m = 1; m < 5000000; m++) {
    m2 = 2 * m; aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny; c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny; c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny; d = 1 / d; del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return h;
}
// regularized incomplete beta I_x(a, b); x and xc = 1 - x supplied separately
function betaPQ(x, xc, a, b) {
  if (!(x > 0)) return { lo: 0, up: 1 };
  if (!(xc > 0)) return { lo: 1, up: 0 };
  var lx = x > 0.5 ? Math.log1p(-xc) : Math.log(x), lxc = xc > 0.5 ? Math.log1p(-x) : Math.log(xc);
  var pre = Math.exp(a * lx + b * lxc - lbeta(a, b)), v;
  if (x < (a + 1) / (a + b + 2)) { v = Math.min(1, pre * betacf(x, a, b) / a); return { lo: v, up: 1 - v }; }
  v = Math.min(1, pre * betacf(xc, b, a) / b); return { lo: 1 - v, up: v };
}
// ---- normal
function normPQ(z) {
  if (z === 0) return { lo: 0.5, up: 0.5 };
  if (!isFinite(z)) return z > 0 ? { lo: 1, up: 0 } : { lo: 0, up: 1 };
  var a = Math.abs(z), tail = 0.5 * gammaPQ(0.5, a * a / 2).up;
  return z > 0 ? { lo: 1 - tail, up: tail } : { lo: tail, up: 1 - tail };
}
var AK = { a: [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00], b: [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01], c: [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00], d: [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00] };
function zLow(p) { // z with Phi(z) = p, for 0 < p <= 0.5
  var x, q, r, a = AK.a, b = AK.b, c = AK.c, d = AK.d, i;
  if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else { q = p - 0.5; r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  for (i = 0; i < 4; i++) { var e = normPQ(x).lo - p, u = e * SQ2PI * Math.exp(x * x / 2); x = x - u / (1 + x * u / 2); }
  return x;
}
function zOf(p, pc) { return p <= 0.5 ? zLow(p) : -zLow(pc); }
// ---- bracketed root finder on a tail function of a distribution
function solveTail(D, target, upper) {
  var g = function (x) { var v = D.pq(x); return upper ? target - v.up : v.lo - target; }; // increasing in x
  var a = D.b0, b = D.b1, i;
  for (i = 0; i < 2000 && g(a) > 0; i++) { if (isFinite(D.supLo) && a <= D.supLo) break; a = a < 0 ? a * 2 : (a === 0 ? -1 : a / 2); }
  for (i = 0; i < 2000 && g(b) < 0; i++) { b = b > 0 ? b * 2 : (b === 0 ? 1 : b / 2); }
  var m, k;
  for (k = 0; k < 400; k++) { m = (a + b) / 2; if (g(m) < 0) a = m; else b = m; if (Math.abs(b - a) <= 1e-16 * Math.max(Math.abs(a), Math.abs(b), 1e-300)) break; }
  return (a + b) / 2;
}
function simpson(f, a, b, n) { if (!(b > a)) return 0; n = n || 4000; var h = (b - a) / n, s = f(a) + f(b), i; for (i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; }

function mkCommon(D) {
  D.quantileLower = D.quantileLower || function (p, pc) { return p <= 0.5 ? solveTail(D, p, false) : solveTail(D, pc, true); };
  D.quantileUpper = D.quantileUpper || function (a, ac) { return a <= 0.5 ? solveTail(D, a, true) : solveTail(D, ac, false); };
  D.cdf = function (x) { return D.pq(x).lo; }; D.sf = function (x) { return D.pq(x).up; };
  D.median = D.quantileLower(0.5, 0.5);
  return D;
}
function mkNormal(mu, sd, std) {
  var D = {
    id: std ? 'z' : 'normal', std: !!std, mu: mu, sigma: sd, supLo: -Infinity, supHi: Infinity, light: true,
    title: std ? 'Standard normal distribution, Z ~ N(0, 1)' : 'Normal distribution, N(μ = ' + fmt(mu) + ', σ = ' + fmt(sd) + ')',
    params: std ? [['μ', 'Mean (fixed at 0)', '0'], ['σ', 'Standard deviation (fixed at 1)', '1'], ['z', 'Number of standard deviations from the mean', 'any real number']] : [['μ', 'Mean: the centre of the bell curve', fmt(mu)], ['σ', 'Standard deviation: the spread', fmt(sd)], ['x', 'The value measured', 'any real number']],
    pq: function (x) { return normPQ((x - mu) / sd); },
    pdf: function (x) { var z = (x - mu) / sd; return Math.exp(-z * z / 2) / (sd * SQ2PI); },
    quantileLower: function (p, pc) { return mu + sd * zOf(p, pc); },
    quantileUpper: function (a, ac) { return mu - sd * zOf(a, ac); },
    mean: mu, variance: sd * sd, sd: sd, mode: mu, skew: 0, kurt: 0, b0: mu - sd, b1: mu + sd,
    cdfForm: 'F(x) = Φ((x − μ) ÷ σ)',
    view: function () { return [mu - 4 * sd, mu + 4 * sd]; }
  };
  return mkCommon(D);
}
function mkUniform(a, b) {
  var w = b - a, D = {
    id: 'uniform', supLo: a, supHi: b, light: true, a: a, b: b,
    title: 'Uniform distribution, U(a = ' + fmt(a) + ', b = ' + fmt(b) + ')',
    params: [['a', 'Lower end of the interval', fmt(a)], ['b', 'Upper end of the interval', fmt(b)], ['f(x)', 'Constant density 1 ÷ (b − a)', fmt(1 / w)]],
    pq: function (x) { if (x <= a) return { lo: 0, up: 1 }; if (x >= b) return { lo: 1, up: 0 }; return { lo: (x - a) / w, up: (b - x) / w }; },
    pdf: function (x) { return x >= a && x <= b ? 1 / w : 0; },
    quantileLower: function (p) { return a + p * w; }, quantileUpper: function (al) { return b - al * w; },
    mean: (a + b) / 2, variance: w * w / 12, sd: w / Math.sqrt(12), mode: 'any value from ' + fmt(a) + ' to ' + fmt(b), skew: 0, kurt: -1.2, b0: a, b1: b,
    cdfForm: 'F(x) = (x − a) ÷ (b − a) for a ≤ x ≤ b',
    view: function () { return [a - 0.15 * w, b + 0.15 * w]; }
  };
  return mkCommon(D);
}
function mkExp(lam) {
  var D = {
    id: 'exponential', supLo: 0, supHi: Infinity, light: true, lam: lam,
    title: 'Exponential distribution, λ = ' + fmt(lam) + ' (mean ' + fmt(1 / lam) + ')',
    params: [['λ', 'Rate: events (or failures) per unit of time', fmt(lam)], ['θ = 1 ÷ λ', 'Mean time to the event (for failures: MTBF)', fmt(1 / lam)], ['t', 'Elapsed time, t ≥ 0', 'support 0 to ∞']],
    pq: function (x) { if (x <= 0) return { lo: 0, up: 1 }; return { lo: -Math.expm1(-lam * x), up: Math.exp(-lam * x) }; },
    pdf: function (x) { return x < 0 ? 0 : lam * Math.exp(-lam * x); },
    quantileLower: function (p, pc) { return -Math.log(pc) / lam; }, quantileUpper: function (a) { return -Math.log(a) / lam; },
    mean: 1 / lam, variance: 1 / (lam * lam), sd: 1 / lam, mode: 0, skew: 2, kurt: 6, b0: 0, b1: 1 / lam,
    cdfForm: 'F(t) = 1 − e^(−λt)',
    view: function () { return [0, 7 / lam]; }
  };
  return mkCommon(D);
}
function mkT(nu) {
  var lb = lbeta(nu / 2, 0.5);
  var D = {
    id: 't', supLo: -Infinity, supHi: Infinity, nu: nu, light: nu >= 10,
    title: "Student's t distribution, ν = " + fmt(nu) + ' degrees of freedom',
    params: [['ν', 'Degrees of freedom (sample size − 1 for a single mean)', fmt(nu)], ['t', 'The t statistic', 'any real number']],
    pq: function (t) {
      if (t === 0) return { lo: 0.5, up: 0.5 };
      var a = Math.abs(t), t2 = a * a, tail;
      if (!isFinite(t2)) tail = 0; else { var B = betaPQ(nu / (nu + t2), t2 / (nu + t2), nu / 2, 0.5); tail = 0.5 * B.lo; }
      return t > 0 ? { lo: 1 - tail, up: tail } : { lo: tail, up: 1 - tail };
    },
    pdf: function (t) { return Math.exp(-lb - 0.5 * Math.log(nu) - (nu + 1) / 2 * Math.log1p(t * t / nu)); },
    mean: nu > 1 ? 0 : null, variance: nu > 2 ? nu / (nu - 2) : null, sd: nu > 2 ? Math.sqrt(nu / (nu - 2)) : null, mode: 0, skew: nu > 3 ? 0 : null, kurt: nu > 4 ? 6 / (nu - 4) : null, b0: -2, b1: 2,
    cdfForm: 'F(t) = 1 − ½ I_x(ν/2, ½), x = ν ÷ (ν + t²), for t ≥ 0',
    undefinedNote: nu <= 1 ? 'The mean does not exist for ν ≤ 1, and the variance does not exist for ν ≤ 2.' : nu <= 2 ? 'The variance is infinite for 1 < ν ≤ 2.' : null,
    view: function () { var q = Math.min(D.quantileUpper(0.001, 0.999), 40); return [-q, q]; }
  };
  return mkCommon(D);
}
function mkChi(nu) {
  var k = nu / 2;
  var D = {
    id: 'chisq', supLo: 0, supHi: Infinity, nu: nu, light: true, singular: nu < 2,
    title: 'Chi-square distribution, ν = ' + fmt(nu) + ' degrees of freedom',
    params: [['ν', 'Degrees of freedom', fmt(nu)], ['x', 'The chi-square statistic, x ≥ 0', 'support 0 to ∞']],
    pq: function (x) { return gammaPQ(k, x / 2); },
    pdf: function (x) { if (x < 0) return 0; if (x === 0) return nu < 2 ? Infinity : (nu === 2 ? 0.5 : 0); return Math.exp((k - 1) * Math.log(x) - x / 2 - k * LN2 - lgamma(k)); },
    mean: nu, variance: 2 * nu, sd: Math.sqrt(2 * nu), mode: Math.max(nu - 2, 0), skew: Math.sqrt(8 / nu), kurt: 12 / nu, b0: 0, b1: nu + 2,
    cdfForm: 'F(x) = P(ν/2, x/2), the regularized lower incomplete gamma function',
    view: function () { return [0, D.quantileUpper(0.001, 0.999)]; }
  };
  return mkCommon(D);
}
function mkF(d1, d2) {
  var lb = lbeta(d1 / 2, d2 / 2);
  var D = {
    id: 'f', supLo: 0, supHi: Infinity, d1: d1, d2: d2, light: d2 >= 30, singular: d1 < 2,
    title: 'F distribution, d₁ = ' + fmt(d1) + ', d₂ = ' + fmt(d2),
    params: [['d₁', 'Numerator degrees of freedom', fmt(d1)], ['d₂', 'Denominator degrees of freedom', fmt(d2)], ['x', 'The F statistic (a ratio of variances), x ≥ 0', 'support 0 to ∞']],
    pq: function (x) { if (!(x > 0)) return { lo: 0, up: 1 }; var s = d1 * x + d2; return betaPQ(d1 * x / s, d2 / s, d1 / 2, d2 / 2); },
    pdf: function (x) { if (x < 0) return 0; if (x === 0) return d1 < 2 ? Infinity : (d1 === 2 ? 1 : 0); return Math.exp(-lb + (d1 / 2) * Math.log(d1 / d2) + (d1 / 2 - 1) * Math.log(x) - (d1 + d2) / 2 * Math.log1p(d1 * x / d2)); },
    mean: d2 > 2 ? d2 / (d2 - 2) : null, variance: d2 > 4 ? 2 * d2 * d2 * (d1 + d2 - 2) / (d1 * (d2 - 2) * (d2 - 2) * (d2 - 4)) : null, mode: d1 > 2 ? (d1 - 2) / d1 * d2 / (d2 + 2) : 0,
    skew: d2 > 6 ? (2 * d1 + d2 - 2) * Math.sqrt(8 * (d2 - 4)) / ((d2 - 6) * Math.sqrt(d1 * (d1 + d2 - 2))) : null, kurt: null, b0: 0, b1: 2,
    cdfForm: 'F(x) = I_y(d₁/2, d₂/2), y = d₁x ÷ (d₁x + d₂)',
    undefinedNote: d2 <= 2 ? 'The mean does not exist for d₂ ≤ 2.' : d2 <= 4 ? 'The variance does not exist for d₂ ≤ 4.' : null,
    view: function () { return [0, Math.min(D.quantileUpper(0.005, 0.995), 40)]; }
  };
  D.sd = D.variance == null ? null : Math.sqrt(D.variance);
  return mkCommon(D);
}

// ---- queries
var QN = { below: 'P(X < x)', above: 'P(X > x)', between: 'P(a < X < b)', outside: 'P(X < a or X > b)', pctl: 'Percentile (value for a cumulative probability)', crit: 'Critical value (value for an upper-tail probability)' };
function evalQuery(D, q, x1, x2, p) {
  var steps = [], checks = [], res = { ok: true, q: q, x1: x1, x2: x2 }, tol = function (a, b) { return Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)); };
  var Fz = D.std || D.id === 'normal', zf = function (x) { return (x - D.mu) / D.sigma; };
  steps.push('Model: ' + D.title);
  steps.push('Cumulative distribution: ' + D.cdfForm);
  var regions = [], prob = null, value = null, pa, pb;
  if (q === 'below') {
    pa = D.pq(x1); prob = pa.lo; regions = [[-Infinity, x1]];
    steps.push((Fz && !D.std ? 'z = (x − μ) ÷ σ = (' + fmt(x1) + ' − ' + fmt(D.mu) + ') ÷ ' + fmt(D.sigma) + ' = ' + fmt(zf(x1)) + '; ' : '') + 'P(X < ' + fmt(x1) + ') = F(' + fmt(x1) + ') = ' + fmt(prob));
  } else if (q === 'above') {
    pa = D.pq(x1); prob = pa.up; regions = [[x1, Infinity]];
    steps.push((Fz && !D.std ? 'z = ' + fmt(zf(x1)) + '; ' : '') + 'P(X > ' + fmt(x1) + ') = 1 − F(' + fmt(x1) + ') = 1 − ' + fmt(pa.lo) + ' = ' + fmt(prob) + ' (the upper tail is computed directly, not as 1 − F, so small tails keep their precision)');
  } else if (q === 'between' || q === 'outside') {
    if (!(x1 < x2)) return { ok: false, error: 'The lower bound a must be smaller than the upper bound b' };
    pa = D.pq(x1); pb = D.pq(x2);
    var btw = pa.lo > 0.5 ? pa.up - pb.up : pb.lo - pa.lo;
    if (btw < 0) btw = 0;
    if (q === 'between') { prob = btw; regions = [[x1, x2]]; steps.push((Fz && !D.std ? 'z₁ = ' + fmt(zf(x1)) + ', z₂ = ' + fmt(zf(x2)) + '; ' : '') + 'P(' + fmt(x1) + ' < X < ' + fmt(x2) + ') = F(' + fmt(x2) + ') − F(' + fmt(x1) + ') = ' + fmt(pb.lo) + ' − ' + fmt(pa.lo) + ' = ' + fmt(prob)); }
    else { prob = pa.lo + pb.up; regions = [[-Infinity, x1], [x2, Infinity]]; steps.push('P(X < ' + fmt(x1) + ' or X > ' + fmt(x2) + ') = F(' + fmt(x1) + ') + [1 − F(' + fmt(x2) + ')] = ' + fmt(pa.lo) + ' + ' + fmt(pb.up) + ' = ' + fmt(prob)); res.between = btw; }
  } else if (q === 'pctl' || q === 'crit') {
    if (!(p > 0 && p < 1)) return { ok: false, error: 'The probability must be strictly between 0 and 1' };
    var pc = 1 - p;
    if (q === 'pctl') { value = D.quantileLower(p.lo != null ? p.lo : p, pc); prob = p; regions = [[-Infinity, value]]; steps.push('Inverse of the CDF: x = F⁻¹(' + fmt(p) + ') = ' + fmt(value) + ', so ' + fmt(p * 100) + '% of values lie below it'); }
    else { value = D.quantileUpper(p, pc); prob = p; regions = [[value, Infinity]]; steps.push('Critical value: the x with P(X > x) = ' + fmt(p) + ' is x = ' + fmt(value)); }
    if (!D.std && D.id === 'normal') steps.push('z = ' + fmt(zf(value)) + ';  x = μ + z σ = ' + fmt(D.mu) + ' + ' + fmt(zf(value)) + ' × ' + fmt(D.sigma) + ' = ' + fmt(value));
    pa = D.pq(value);
  }
  res.prob = prob; res.value = value; res.regions = regions;
  // verification
  checks.push({ ok: prob >= 0 && prob <= 1 + 1e-15, t: 'The probability lies between 0 and 1' });
  var xs = q === 'between' || q === 'outside' ? [x1, x2] : [q === 'pctl' || q === 'crit' ? value : x1];
  checks.push({ ok: xs.every(function (x) { var v = D.pq(x); return tol(v.lo + v.up, 1); }), t: 'F(x) + [1 − F(x)] = 1 at every bound' });
  if (q === 'pctl' || q === 'crit') {
    var back = q === 'pctl' ? D.pq(value).lo : D.pq(value).up;
    checks.push({ ok: Math.abs(back - p) <= 1e-9 * p, t: 'Round trip: the CDF evaluated at the answer gives back the probability you entered' });
  }
  // numerical integration of the density over the shaded region
  var canInt = !D.singular && (D.light || regions.every(function (r) { return isFinite(r[0]) && isFinite(r[1]); }));
  if (canInt && prob != null && q !== 'pctl' && q !== 'crit' || (canInt && (q === 'pctl' || q === 'crit'))) {
    var total = 0, ok = true, pr = q === 'pctl' || q === 'crit' ? prob : prob;
    regions.forEach(function (r) {
      var a = Math.max(r[0], isFinite(D.supLo) ? D.supLo : -Infinity), b = Math.min(r[1], isFinite(D.supHi) ? D.supHi : Infinity);
      if (!isFinite(a)) a = D.quantileLower(1e-13, 1 - 1e-13);
      if (!isFinite(b)) b = D.quantileUpper(1e-13, 1 - 1e-13);
      if (b > a) total += simpson(D.pdf, a, b, 6000);
    });
    checks.push({ ok: Math.abs(total - prob) <= 1e-7, t: 'Numerical integration of the density over the shaded region agrees with the CDF result (Simpson rule: ' + fmt(total) + ')' });
  }
  res.steps = steps; res.checks = checks;
  return res;
}

// ---- confidence intervals
function ciCalc(kind, side, xbar, s, n, conf) {
  var alpha = 1 - conf, steps = [], checks = [], tail = side === 'two' ? alpha / 2 : alpha, res = { ok: true };
  if (!(conf > 0 && conf < 1)) return { ok: false, error: 'The confidence level must be between 0 and 100% (not including either end)' };
  if (!(n >= 1) || Math.floor(n) !== n) return { ok: false, error: 'The sample size n must be a whole number' };
  var D, crit;
  if (kind === 'var') {
    if (n < 2) return { ok: false, error: 'The sample size must be at least 2' };
    if (!(s > 0)) return { ok: false, error: 'The sample standard deviation must be greater than 0' };
    D = mkChi(n - 1);
    var cl = D.quantileLower(alpha / 2, 1 - alpha / 2), cu = D.quantileUpper(alpha / 2, 1 - alpha / 2), q = (n - 1) * s * s;
    res.varLo = q / cu; res.varHi = q / cl; res.sdLo = Math.sqrt(res.varLo); res.sdHi = Math.sqrt(res.varHi); res.chiLo = cl; res.chiHi = cu; res.df = n - 1; res.D = D;
    steps.push('Degrees of freedom ν = n − 1 = ' + (n - 1) + ';  α = 1 − ' + fmt(conf) + ' = ' + fmt(alpha));
    steps.push('Chi-square critical values: χ²(α/2) = ' + fmt(cl) + ' (lower) and χ²(1 − α/2) = ' + fmt(cu) + ' (upper)');
    steps.push('Interval for σ²: [(n − 1)s² ÷ χ²upper, (n − 1)s² ÷ χ²lower] = [' + fmt(q) + ' ÷ ' + fmt(cu) + ', ' + fmt(q) + ' ÷ ' + fmt(cl) + '] = [' + fmt(res.varLo) + ', ' + fmt(res.varHi) + ']');
    steps.push('Interval for σ: square roots = [' + fmt(res.sdLo) + ', ' + fmt(res.sdHi) + ']');
    checks.push({ ok: Math.abs(D.pq(cu).lo - D.pq(cl).lo - conf) <= 1e-9, t: 'P(χ²lower < χ² < χ²upper) = the confidence level' });
    checks.push({ ok: res.varLo < s * s && s * s < res.varHi, t: 'The sample variance lies inside its own interval' });
    return Object.assign(res, { steps: steps, checks: checks, kind: kind });
  }
  if (kind === 'z') { D = mkNormal(0, 1, true); crit = D.quantileUpper(tail, 1 - tail); }
  else { if (n < 2) return { ok: false, error: 'The sample size must be at least 2 for a t interval' }; D = mkT(n - 1); crit = D.quantileUpper(tail, 1 - tail); }
  if (!(s >= 0)) return { ok: false, error: 'The standard deviation cannot be negative' };
  var se = s / Math.sqrt(n), me = crit * se;
  res.crit = crit; res.se = se; res.me = me; res.D = D; res.df = kind === 't' ? n - 1 : null;
  res.lo = side === 'upper' ? -Infinity : xbar - me; res.hi = side === 'lower' ? Infinity : xbar + me;
  steps.push('Confidence level ' + fmt(conf * 100) + '%, so α = ' + fmt(alpha) + (side === 'two' ? ' and each tail holds α/2 = ' + fmt(tail) : ' in one tail'));
  steps.push((kind === 'z' ? 'Critical value z* = Φ⁻¹(1 − ' + fmt(tail) + ') = ' : 'Critical value t* with ν = n − 1 = ' + (n - 1) + ' and upper-tail probability ' + fmt(tail) + ' is ') + fmt(crit));
  steps.push('Standard error = ' + (kind === 'z' ? 'σ' : 's') + ' ÷ √n = ' + fmt(s) + ' ÷ √' + n + ' = ' + fmt(se));
  steps.push('Margin of error = ' + (kind === 'z' ? 'z*' : 't*') + ' × SE = ' + fmt(crit) + ' × ' + fmt(se) + ' = ' + fmt(me));
  steps.push(side === 'two' ? 'Interval = x̄ ± margin = ' + fmt(xbar) + ' ± ' + fmt(me) + ' = [' + fmt(res.lo) + ', ' + fmt(res.hi) + ']' : side === 'lower' ? 'One-sided lower bound = x̄ − margin = ' + fmt(res.lo) + '  (the mean is at least this, with ' + fmt(conf * 100) + '% confidence)' : 'One-sided upper bound = x̄ + margin = ' + fmt(res.hi) + '  (the mean is at most this, with ' + fmt(conf * 100) + '% confidence)');
  if (side === 'two') checks.push({ ok: Math.abs(D.pq(crit).lo - D.pq(-crit).lo - conf) <= 1e-10, t: 'P(−critical value < statistic < critical value) = the confidence level' });
  else checks.push({ ok: Math.abs(D.pq(crit).lo - conf) <= 1e-10, t: 'The critical value leaves exactly the chosen probability in the tail' });
  checks.push({ ok: Math.abs((res.hi === Infinity ? xbar : res.hi) - (res.lo === -Infinity ? xbar : res.lo) - (side === 'two' ? 2 * me : me)) <= 1e-9 * Math.max(1, me), t: 'The interval width matches the margin of error' });
  return Object.assign(res, { steps: steps, checks: checks, kind: kind });
}
function buildDist(type, a, b) {
  switch (type) {
    case 'normal': if (!(b > 0)) return { error: 'σ must be greater than 0' }; return { D: mkNormal(a, b) };
    case 'z': return { D: mkNormal(0, 1, true) };
    case 'uniform': if (!(b > a)) return { error: 'b must be greater than a' }; return { D: mkUniform(a, b) };
    case 'exp': if (!(a > 0)) return { error: 'The rate λ must be greater than 0' }; return { D: mkExp(a) };
    case 't': if (!(a > 0 && a <= 1e6)) return { error: 'ν must be greater than 0 and at most 1,000,000' }; return { D: mkT(a) };
    case 'chisq': if (!(a > 0 && a <= 1e6)) return { error: 'ν must be greater than 0 and at most 1,000,000' }; return { D: mkChi(a) };
    case 'f': if (!(a > 0 && b > 0 && a <= 1e6 && b <= 1e6)) return { error: 'd₁ and d₂ must be greater than 0 and at most 1,000,000' }; return { D: mkF(a, b) };
  }
  return { error: 'Unknown distribution' };
}
// ===== Mode 07: engineering reliability and risk =====
var TUNIT = { hours: 1, days: 24, weeks: 168, months: 730, years: 8760 };
var RUNIT = { perhour: 1, per1000: 1e-3, permillion: 1e-6, fit: 1e-9, peryear: 1 / 8760 };
function rlog(R, F) { return F < 0.5 ? Math.log1p(-F) : Math.log(R); }   // log of a reliability, accurate for small F

// ---- reliability tree: nodes {type: 'leaf'|'series'|'parallel'|'kofn', k, children, name, id, ex (Rat|null), lam, evalT}
function leafVal(nd, t) {
  if (nd.ex) { return { R: num(nd.ex), F: num(sub(ONE, nd.ex)) }; }
  if (nd.lam != null) { var x = nd.lam * t; return { R: Math.exp(-x), F: -Math.expm1(-x) }; }
  return { R: nd.rf, F: nd.ff };
}
function evalF(nd, ov, t) {
  if (nd.type === 'leaf') return ov && ov[nd.id] ? ov[nd.id] : leafVal(nd, t);
  var ch = nd.children.map(function (c) { return evalF(c, ov, t); }), i;
  if (nd.type === 'series') {
    var s = 0;
    for (i = 0; i < ch.length; i++) { if (ch[i].R === 0) return { R: 0, F: 1 }; s += rlog(ch[i].R, ch[i].F); }
    return { R: Math.exp(s), F: -Math.expm1(s) };
  }
  if (nd.type === 'parallel') {
    var lf = 0;
    for (i = 0; i < ch.length; i++) { if (ch[i].F === 0) return { R: 1, F: 0 }; lf += Math.log(ch[i].F); }
    return { R: -Math.expm1(lf), F: Math.exp(lf) };
  }
  var dist = [1], j;
  for (i = 0; i < ch.length; i++) { var nd2 = []; for (j = 0; j <= dist.length; j++) nd2.push((j < dist.length ? dist[j] * ch[i].F : 0) + (j > 0 ? dist[j - 1] * ch[i].R : 0)); dist = nd2; }
  var up = 0, lo = 0; for (j = 0; j < dist.length; j++) { if (j >= nd.k) up += dist[j]; else lo += dist[j]; }
  return { R: Math.min(1, up), F: Math.min(1, lo) };
}
function evalR(nd) { // exact, returns Rat (reliability) or null when any leaf is not exact
  if (nd.type === 'leaf') return nd.ex || null;
  var ch = [], i, j;
  for (i = 0; i < nd.children.length; i++) { var v = evalR(nd.children[i]); if (v === null) return null; ch.push(v); }
  if (nd.type === 'series') return ch.reduce(function (a, b) { return mul(a, b); }, ONE);
  if (nd.type === 'parallel') return sub(ONE, ch.reduce(function (a, b) { return mul(a, sub(ONE, b)); }, ONE));
  var dist = [ONE];
  for (i = 0; i < ch.length; i++) { var f = sub(ONE, ch[i]), n2 = []; for (j = 0; j <= dist.length; j++) n2.push(add(j < dist.length ? mul(dist[j], f) : ZERO, j > 0 ? mul(dist[j - 1], ch[i]) : ZERO)); dist = n2; }
  var up = ZERO; for (j = nd.k; j < dist.length; j++) up = add(up, dist[j]); return up;
}
function leavesOf(nd, out) { out = out || []; if (nd.type === 'leaf') out.push(nd); else nd.children.forEach(function (c) { leavesOf(c, out); }); return out; }
function structOK(nd, up) { // boolean structure function, up[id] = true/false
  if (nd.type === 'leaf') return !!up[nd.id];
  var c = nd.children.map(function (x) { return structOK(x, up); }), s = c.filter(Boolean).length;
  return nd.type === 'series' ? s === c.length : nd.type === 'parallel' ? s >= 1 : s >= nd.k;
}
function bruteForce(root, t) {
  var lv = leavesOf(root), n = lv.length, up = {}, tot = 0, m, i, vals = lv.map(function (l) { return leafVal(l, t); });
  for (m = 0; m < (1 << n); m++) {
    var p = 1; for (i = 0; i < n; i++) { var u = (m >> i) & 1; up[lv[i].id] = !!u; p *= u ? vals[i].R : vals[i].F; }
    if (structOK(root, up)) tot += p;
  }
  return tot;
}
function parseLeafVal(tok, mode) {
  var t = tok.trim(), m;
  if ((m = /^(?:lam|lambda|λ)\s*=\s*(.+)$/i.exec(t))) { var l = parsePos(m[1]); if (l.err || l.empty || !(l.v >= 0)) return { err: 'the failure rate after λ= is not a valid number' }; return { lam: l.v }; }
  if ((m = /^fit\s*=\s*(.+)$/i.exec(t))) { var f = parsePos(m[1]); if (f.err || f.empty || !(f.v >= 0)) return { err: 'the FIT value is not a valid number' }; return { lam: f.v * 1e-9 }; }
  if ((m = /^(?:mttf|mtbf)\s*=\s*(.+)$/i.exec(t))) { var mt = parsePos(m[1]); if (mt.err || mt.empty || !(mt.v > 0)) return { err: 'the MTTF must be a number greater than 0 (hours)' }; return { lam: 1 / mt.v }; }
  if ((m = /^f\s*=\s*(.+)$/i.exec(t))) { var pf = parseProb(m[1], mode); if (pf.err || pf.empty) return { err: 'the failure probability after F= ' + (pf.err || 'is missing') }; return { ex: sub(ONE, pf.r) }; }
  if ((m = /^r\s*=\s*(.+)$/i.exec(t))) t = m[1];
  var p = parseProb(t, mode); if (p.err) return { err: 'the reliability ' + p.err }; if (p.empty) return { err: 'is missing a reliability value' };
  return { ex: p.r };
}
// indentation tree. Group lines: SERIES, PARALLEL, "2 of n" / "k-of-n 2". Leaf lines: "name value".
function parseTree7(text, mode) {
  var lines = String(text).split(/\r?\n/), stack = [], roots = [], id = 0, i, nodes = 0;
  for (i = 0; i < lines.length; i++) {
    var raw = lines[i].replace(/\t/g, '    ');
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    var ind = /^ */.exec(raw)[0].length, body = raw.trim().replace(/[:]+$/, ''), nd, m;
    if (/^series$/i.test(body)) nd = { type: 'series', children: [], line: i + 1 };
    else if (/^parallel$/i.test(body)) nd = { type: 'parallel', children: [], line: i + 1 };
    else if ((m = /^(?:(\d+)\s*[- ]?\s*(?:out\s*[- ]?\s*)?of\s*[- ]?\s*n|k\s*-?\s*of\s*-?\s*n\s+(\d+))$/i.exec(body))) { var kk = Number(m[1] || m[2]); if (!(kk >= 1)) return { err: 'Line ' + (i + 1) + ': k must be at least 1' }; nd = { type: 'kofn', k: kk, children: [], line: i + 1 }; }
    else {
      var mm = /^(.*?)[\s,]+(\S+)$/.exec(body);
      if (!mm || !mm[1].trim()) return { err: 'Line ' + (i + 1) + ': write a component name and then its value, for example  Controller 0.98  or  Lamp fit=200' };
      var lv = parseLeafVal(mm[2], mode); if (lv.err) return { err: 'Line ' + (i + 1) + ': ' + lv.err };
      nd = { type: 'leaf', name: mm[1].trim(), line: i + 1, ex: lv.ex || null, lam: lv.lam != null ? lv.lam : null, rf: lv.ex ? num(lv.ex) : null, ff: lv.ex ? num(sub(ONE, lv.ex)) : null };
    }
    while (stack.length && stack[stack.length - 1].ind >= ind) stack.pop();
    if (stack.length) { var par = stack[stack.length - 1].node; if (par.type === 'leaf') return { err: 'Line ' + (i + 1) + ': a component cannot contain other items; use SERIES, PARALLEL or k-of-n for a group' }; par.children.push(nd); }
    else roots.push(nd);
    if (stack.length >= 8) return { err: 'Line ' + (i + 1) + ': groups can be nested at most 8 levels' };
    nd.id = id++; if (++nodes > 250) return { err: 'The diagram has more than 250 items' };
    stack.push({ ind: ind, node: nd });
  }
  if (!roots.length) return { empty: true };
  var root = roots.length === 1 ? roots[0] : { type: 'series', children: roots, id: id++, line: 0, implicit: true };
  var err = null;
  (function chk(nd) { if (nd.type === 'leaf') return; if (!nd.children.length && !err) err = 'Line ' + nd.line + ': a ' + nd.type.toUpperCase() + ' group needs at least one item inside it (indent the items below it)'; if (nd.type === 'kofn' && nd.k > nd.children.length && !err) err = 'Line ' + nd.line + ': k = ' + nd.k + ' is larger than the number of items in the group (' + nd.children.length + ')'; nd.children.forEach(chk); })(root);
  if (err) return { err: err };
  var lv = leavesOf(root); if (lv.length > 120) return { err: 'The diagram has ' + lv.length + ' components; the limit is 120' };
  lv.forEach(function (l, k) { l.idx = k; });
  return { root: root, leaves: lv };
}
function analyzeTree(root, leaves, tHours) {
  var base = evalF(root, null, tHours), exact = evalR(root), steps = [], checks = [], t = tHours;
  var hasLam = leaves.some(function (l) { return l.lam != null; });
  var imp = leaves.map(function (l) {
    var up = evalF(root, (function () { var o = {}; o[l.id] = { R: 1, F: 0 }; return o; })(), t), dn = evalF(root, (function () { var o = {}; o[l.id] = { R: 0, F: 1 }; return o; })(), t), v = leafVal(l, t);
    return { name: l.name, R: v.R, F: v.F, birnbaum: up.R - dn.R, improve: up.R - base.R, raw: base.F > 0 ? dn.F / base.F : null, rrw: up.F > 0 ? base.F / up.F : Infinity, Rup: up.R, Rdn: dn.R, idx: l.idx };
  });
  imp.sort(function (a, b) { return b.birnbaum - a.birnbaum; });
  var depth = 0; (function d(n, k) { depth = Math.max(depth, k); if (n.children) n.children.forEach(function (c) { d(c, k + 1); }); })(root, 0);
  steps.push('Structure: ' + leaves.length + ' components in ' + (root.type === 'leaf' ? 'a single block' : 'a ' + (root.implicit ? 'SERIES (items listed at the top level)' : root.type === 'kofn' ? root.k + '-out-of-' + root.children.length : root.type.toUpperCase()) + ' system') + ', nested ' + depth + ' level' + (depth === 1 ? '' : 's') + ' deep. Components are assumed to fail independently.');
  if (hasLam) steps.push('Components given by failure rate use R(t) = e^(−λt) at the mission time t = ' + fmt(t) + ' hours.');
  function describe(nd, pad) {
    if (nd.type === 'leaf') return null;
    var v = evalF(nd, null, t), ex = evalR(nd);
    var lbl = nd.type === 'series' ? 'SERIES: R = ΠRᵢ' : nd.type === 'parallel' ? 'PARALLEL: R = 1 − Π(1 − Rᵢ)' : nd.k + '-OF-' + nd.children.length + ': R = P(at least ' + nd.k + ' work)';
    return pad + lbl + ' of ' + nd.children.map(function (c) { var cv = evalF(c, null, t); return (c.type === 'leaf' ? c.name : c.type.toUpperCase()) + ' (' + fmt(cv.R) + ')'; }).join(', ') + ' = ' + fmt(v.R);
  }
  (function walk(nd) { if (nd.type === 'leaf') return; nd.children.forEach(walk); steps.push(describe(nd, '')); })(root);
  steps.push('System reliability = ' + fmt(base.R) + ';  system failure probability = ' + fmt(base.F) + (exact ? '  (exact: ' + (frac(exact) || fmt(num(exact))) + ')' : ''));
  var topImp = imp[0]; if (topImp) steps.push('Most important component (largest Birnbaum importance ' + fmt(topImp.birnbaum) + '): ' + topImp.name + '. Improving it has the largest effect on system reliability.');
  var tol = function (a, b) { return Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)); };
  checks.push({ ok: base.R >= 0 && base.R <= 1 && base.F >= 0 && base.F <= 1, t: 'Reliability and failure probability lie between 0 and 1' });
  checks.push({ ok: tol(base.R + base.F, 1), t: 'R + F = 1' });
  if (exact) checks.push({ ok: Math.abs(num(exact) - base.R) <= 1e-12, t: 'The exact fraction and the floating-point result agree' });
  if (leaves.length <= 16) { var bf = bruteForce(root, t); checks.push({ ok: Math.abs(bf - base.R) <= 1e-10, t: 'Brute force over all ' + (1 << leaves.length).toLocaleString('en-US') + ' working/failed combinations gives the same reliability' }); }
  else checks.push({ ok: true, t: 'Brute-force check skipped (more than 16 components); the structure is evaluated by exact recursion' });
  checks.push({ ok: imp.every(function (x) { return x.Rdn <= base.R + 1e-12 && base.R <= x.Rup + 1e-12; }), t: 'For every component: system reliability with it failed ≤ actual ≤ with it perfect' });
  return { ok: true, R: base.R, F: base.F, exact: exact, imp: imp, steps: steps, checks: checks, hasLam: hasLam };
}
function timeCurve(root, leaves) {
  var hasLam = leaves.some(function (l) { return l.lam != null; });
  if (!hasLam) return null;
  var R = function (t) { return evalF(root, null, t).R; }, R0 = R(0), Tm = 1, i;
  var allLam = leaves.every(function (l) { return l.lam != null; }), floor = R(1e300 > 1e18 ? 1e18 : 1e18);
  for (i = 0; i < 80 && R(Tm) > 0.001 && R(Tm) - floor > 1e-9; i++) Tm *= 2;
  // refine so the plot ends where reliability is about 1%
  var lo = Tm / 2, hi = Tm; for (i = 0; i < 40; i++) { var mid = (lo + hi) / 2; if (R(mid) > 0.01) lo = mid; else hi = mid; }
  Tm = hi;
  var pts = [], N = 160; for (i = 0; i <= N; i++) { var t = Tm * i / N; pts.push([t, R(t)]); }
  var mttf = null;
  if (allLam) {
    var T1 = Tm; for (i = 0; i < 80 && R(T1) > 1e-10; i++) T1 *= 2;
    var n1 = 8000, h = T1 / n1, s = R(0) + R(T1), k; for (k = 1; k < n1; k++) s += R(k * h) * (k % 2 ? 4 : 2);
    mttf = s * h / 3;
  }
  return { pts: pts, Tmax: Tm, mttf: mttf, allLam: allLam };
}

// ---- simple list (series / parallel / k-of-n)
function listSystem(structure, k, comps) {
  var n = comps.length;
  if (n < 1) return bad('Enter at least one component');
  if (n > 120) return bad('At most 120 components');
  if (structure === 'kofn' && !(k >= 1 && k <= n)) return bad('k must be between 1 and the number of components (' + n + ')');
  var leaves = comps.map(function (c, i) { return { type: 'leaf', id: i, idx: i, name: c.name, ex: c.R, rf: num(c.R), ff: num(sub(ONE, c.R)), lam: null }; });
  var root = { type: structure === 'kofn' ? 'kofn' : structure, k: k, children: leaves, id: n };
  var a = analyzeTree(root, leaves, 0), alt = {};
  ['series', 'parallel'].forEach(function (s) { var r = { type: s, children: leaves, id: n }; alt[s] = { v: evalF(r, null, 0), ex: evalR(r) }; });
  if (n >= 2) { var kk = structure === 'kofn' ? k : Math.max(1, Math.ceil(n / 2)); alt.kofn = { v: evalF({ type: 'kofn', k: kk, children: leaves, id: n }, null, 0), ex: evalR({ type: 'kofn', k: kk, children: leaves, id: n }), k: kk }; }
  var steps = [], t = a.steps.slice(1);
  var Rs = comps.map(function (c) { return c.R; });
  if (structure === 'series') steps.push('Series: the system works only if every component works. R = R₁ × R₂ × … = ' + (n <= 8 ? comps.map(function (c) { return d(c.R); }).join(' × ') + ' = ' : '') + fmt(a.R) + (a.exact ? ' = ' + (frac(a.exact) || '') : ''));
  else if (structure === 'parallel') steps.push('Parallel: the system works if at least one component works. R = 1 − Π(1 − Rᵢ) = 1 − ' + (n <= 8 ? comps.map(function (c) { return '(' + d(sub(ONE, c.R)) + ')'; }).join(' × ') : 'Π(1 − Rᵢ)') + ' = ' + fmt(a.R) + (a.exact ? ' = ' + (frac(a.exact) || '') : ''));
  else steps.push(k + '-out-of-' + n + ': the system works if at least ' + k + ' of the ' + n + ' components work. R = Σ P(exactly j work) for j = ' + k + ' … ' + n + ' = ' + fmt(a.R) + (a.exact ? ' = ' + (frac(a.exact) || '') : ''));
  steps.push('System failure probability F = 1 − R = ' + fmt(a.F) + ' (computed directly, not by subtraction, so very small values stay accurate)');
  var checks = a.checks.slice();
  var mn = Math.min.apply(null, a.imp.map(function (x) { return x.R; })), mx = Math.max.apply(null, a.imp.map(function (x) { return x.R; }));
  if (structure === 'series') checks.push({ ok: a.R <= mn + 1e-15, t: 'A series system is never more reliable than its weakest component' });
  if (structure === 'parallel') checks.push({ ok: a.R >= mx - 1e-15, t: 'A parallel system is never less reliable than its best component' });
  return { ok: true, a: a, alt: alt, steps: steps, checks: checks, n: n, leaves: leaves };
}
// ---- common-cause (beta-factor) model for 1-out-of-n active redundancy
function commonCause(n, F, beta) {
  if (!(n >= 2 && n <= 50)) return bad('The number of redundant components must be from 2 to 50');
  var one = ONE, ind = ratPow(F, n), cc = mul(beta, F), indep = ratPow(mul(sub(one, beta), F), n);
  var Fsys = sub(one, mul(sub(one, cc), sub(one, indep)));
  var steps = [], checks = [], ratio = isZero(ind) ? null : div(Fsys, ind);
  steps.push('Each component fails with probability F = ' + d(F) + '. With the beta-factor model a fraction β = ' + d(beta) + ' of that failure probability is a common-cause event that fails all ' + n + ' components together; the rest, (1 − β)F = ' + d(mul(sub(one, beta), F)) + ', is independent.');
  steps.push('Independence assumption (β = 0): all ' + n + ' fail only if each fails separately, F_sys = F^n = ' + d(F) + '^' + n + ' = ' + fmt(num(ind)));
  steps.push('Common-cause part: βF = ' + d(cc) + ';  independent part: ((1 − β)F)^n = ' + fmt(num(indep)));
  steps.push('With common cause, the system fails if the common-cause event occurs OR all independent failures occur: F_sys = 1 − (1 − βF)(1 − ((1 − β)F)^n) = ' + fmt(num(Fsys)) + (frac(Fsys) ? ' = ' + frac(Fsys) : ''));
  steps.push('System reliability R_sys = ' + fmt(num(sub(one, Fsys))) + (ratio ? (cmp(Fsys, ind) >= 0 ? ';  the independence assumption understates the system failure probability by a factor of ' + fmt(num(ratio)) : ';  for this large F the comparison reverses (the independent part is reduced to (1 − β)F), so the independence value is not a safe bound here') : ''));
  checks.push({ ok: cmp(Fsys, cc) >= 0 && cmp(Fsys, indep) >= 0, t: 'The system fails at least as often as the common-cause event alone (βF) and as the independent part alone' });
  checks.push({ ok: cmp(Fsys, F) <= 0, t: 'The redundant system is never worse than a single component: F_sys ≤ F' });
  checks.push({ ok: isZero(beta) ? eq(Fsys, ind) : true, t: 'With β = 0 the result equals the independent-failure value F^n' });
  checks.push({ ok: eq(beta, ONE) ? eq(Fsys, F) : true, t: 'With β = 1 redundancy gives no benefit: F_sys = F' });
  var sens = [ZERO, R(1, 100), R(1, 50), R(1, 20), R(1, 10), R(1, 5), ONE].map(function (b) { var c2 = mul(b, F), i2 = ratPow(mul(sub(one, b), F), n); return { b: b, F: sub(one, mul(sub(one, c2), sub(one, i2))) }; });
  return { ok: true, Fsys: Fsys, Rsys: sub(one, Fsys), ind: ind, ratio: ratio, sens: sens, steps: steps, checks: checks };
}
// ---- standby (cold, imperfect switch)
function standby(n, lam, tH, rsw) {
  if (!(n >= 1 && n <= 20)) return bad('The number of units must be from 1 to 20');
  var x = lam * tH, steps = [], checks = [], j, term = 1, S = 0, fj = 1;
  var rs = num(rsw), pw = 1, sum = 0, e = Math.exp(-x), pj = 1;
  for (j = 0; j < n; j++) { if (j > 0) { pj *= x / j; pw *= rs; } sum += pw * pj; }
  var R_ = e * sum, Fs = 1 - R_, single = Math.exp(-x), active = -Math.expm1(n * Math.log(-Math.expm1(-x)));
  var Fstb = 0; // direct failure: 1 - R, computed as stable sum when x small
  var mttf = 0, pw2 = 1; for (j = 0; j < n; j++) { mttf += pw2; pw2 *= rs; } mttf = mttf / lam;
  if (x < 1e-3) { // stable complement via series 1 - e^{-x} * sum  (use expm1 on the dominant term)
    var Fd = 1 - R_; Fstb = Fd;
  }
  steps.push('Cold standby with ' + n + ' identical units: one unit runs; a dormant unit takes over when it fails and does not age while waiting. Failure rate λ = ' + fmt(lam) + ' per hour, mission time t = ' + fmt(tH) + ' hours, so λt = ' + fmt(x));
  steps.push('R(t) = e^(−λt) × Σ (Rsw)^j (λt)^j ÷ j!, j = 0 … ' + (n - 1) + ' = ' + fmt(R_) + ' (switch reliability Rsw = ' + d(rsw) + ')');
  steps.push('Compare: one unit alone R = e^(−λt) = ' + fmt(single) + ';  ' + n + ' units in ACTIVE parallel R = 1 − (1 − e^(−λt))^' + n + ' = ' + fmt(1 - active));
  steps.push('Mean time to failure = (1 ÷ λ) Σ (Rsw)^j = ' + fmt(mttf) + ' hours' + (cmp(rsw, ONE) === 0 ? ' = n ÷ λ' : ''));
  checks.push({ ok: R_ >= single - 1e-15, t: 'Standby is never less reliable than a single unit' });
  checks.push({ ok: R_ >= 0 && R_ <= 1 + 1e-15, t: 'Reliability lies between 0 and 1' });
  if (cmp(rsw, ONE) === 0) { var g = gammaPQ(n, x); checks.push({ ok: Math.abs(g.up - R_) <= 1e-9 * Math.max(R_, 1e-300) || Math.abs(g.up - R_) < 1e-14, t: 'With a perfect switch, R equals the Erlang survival function (an independent calculation)' }); }
  var sf = function (t) { var xx = lam * t, s_ = 0, p_ = 1, w = 1, jj; for (jj = 0; jj < n; jj++) { if (jj > 0) { p_ *= xx / jj; w *= rs; } s_ += w * p_; } return Math.exp(-xx) * s_; };
  var T = 40 / lam, N = 6000, h = T / N, ii, ss = sf(0) + sf(T); for (ii = 1; ii < N; ii++) ss += sf(ii * h) * (ii % 2 ? 4 : 2);
  checks.push({ ok: Math.abs(ss * h / 3 - mttf) <= 1e-6 * mttf, t: 'Numerical integration of R(t) reproduces the MTTF formula' });
  var curve = [], Tm = Math.max(tH * 2, mttf * 1.6), k; for (k = 0; k <= 120; k++) { var t = Tm * k / 120; curve.push([t, sf(t), Math.exp(-lam * t), 1 - Math.pow(-Math.expm1(-lam * t), n)]); }
  return { ok: true, R: R_, F: Fs, single: single, active: 1 - active, mttf: mttf, curve: curve, Tm: Tm, steps: steps, checks: checks };
}
// ---- component calculations
function compRate(lam, t, target) {
  var x = lam * t, steps = [], checks = [], R_ = Math.exp(-x), F = -Math.expm1(-x), mttf = 1 / lam;
  var res = { ok: true, lam: lam, t: t, R: R_, F: F, mttf: mttf, t50: Math.LN2 / lam, b10: -Math.log(0.9) / lam, x: x };
  if (target != null) { if (!(target > 0 && target < 1)) return bad('The target reliability must be between 0 and 1'); res.tTarget = -Math.log(target) / lam; res.target = target; }
  steps.push('Constant failure rate (exponential model): λ = ' + fmt(lam) + ' per hour, so MTTF = 1 ÷ λ = ' + fmt(mttf) + ' hours');
  steps.push('Mission time t = ' + fmt(t) + ' hours, so λt = ' + fmt(x));
  steps.push('Reliability R(t) = e^(−λt) = e^(−' + fmt(x) + ') = ' + fmt(R_));
  steps.push('Failure probability F(t) = 1 − e^(−λt) = −expm1(−λt) = ' + fmt(F) + ' (computed directly so small values keep their precision)');
  steps.push('Median life = ln 2 ÷ λ = ' + fmt(res.t50) + ' hours;  B10 life (10% have failed) = −ln(0.9) ÷ λ = ' + fmt(res.b10) + ' hours');
  steps.push('Only ' + fmt(Math.exp(-1) * 100) + '% of units survive to the MTTF: R(MTTF) = e^(−1). A long MTTF does not mean most units last that long.');
  if (res.tTarget != null) steps.push('Time for reliability to fall to ' + fmt(target) + ': t = −ln(R) ÷ λ = ' + fmt(res.tTarget) + ' hours');
  checks.push({ ok: Math.abs(R_ + F - 1) <= 1e-14, t: 'R(t) + F(t) = 1' });
  checks.push({ ok: Math.abs(R_ - Math.exp(-x)) <= 1e-15 && (x === 0 || Math.abs(mttf * lam - 1) <= 1e-12), t: 'MTTF × λ = 1' });
  checks.push({ ok: Math.abs(Math.exp(-lam * res.t50) - 0.5) <= 1e-12 && Math.abs(Math.exp(-lam * res.b10) - 0.9) <= 1e-12, t: 'Reliability is 50% at the median life and 90% at the B10 life' });
  var s = 0, N = 4000, T = mttf * 40, h = T / N, i; s = 1 + Math.exp(-lam * T); for (i = 1; i < N; i++) s += Math.exp(-lam * i * h) * (i % 2 ? 4 : 2);
  checks.push({ ok: Math.abs(s * h / 3 - mttf) <= 1e-6 * mttf, t: 'Numerical integration of R(t) over time reproduces the MTTF' });
  res.steps = steps; res.checks = checks; return res;
}
function betaLower(p, a, b) { // x with I_x(a, b) = p, 0 < p <= 0.5
  var lo = 0, hi = 1, i, x;
  for (i = 0; i < 500; i++) { x = (lo + hi) / 2; if (betaPQ(x, 1 - x, a, b).lo < p) lo = x; else hi = x; if (hi - lo <= 1e-17 * hi) break; }
  return (lo + hi) / 2;
}
function betaQ(p, pc, a, b) { // returns {x, xc}
  if (p <= 0.5) { var x = betaLower(p, a, b); return { x: x, xc: 1 - x }; }
  var xc = betaLower(pc, b, a); return { x: 1 - xc, xc: xc };
}
function binomCdfDirect(n, p, f) { return sumRange(n, p, 1 - p, 0, f); }
function testData(n, f, conf, side) {
  if (!(n >= 1 && n <= 100000000)) return bad('The number of tests n must be from 1 to 100,000,000');
  if (!(f >= 0 && f <= n)) return bad('The number of failures cannot exceed the number of tests');
  if (!(conf > 0 && conf < 1)) return bad('The confidence level must be between 0 and 100% (not including either end)');
  var alpha = 1 - conf, a2 = side === 'two' ? alpha / 2 : alpha, steps = [], checks = [], pL, pU, RU, RL;
  var ph = R(f, n);
  if (f === 0) { pL = 0; RU = 1; } else { var q = betaQ(a2, 1 - a2, f, n - f + 1); pL = q.x; RU = q.xc; }
  if (f === n) { pU = 1; RL = 0; } else { var q2 = side === 'two' ? betaQ(1 - a2, a2, f + 1, n - f) : betaQ(conf, alpha, f + 1, n - f); pU = q2.x; RL = q2.xc; }
  steps.push('Observed: ' + f + ' failure' + (f === 1 ? '' : 's') + ' in ' + n + ' tests, so the estimated failure probability is p̂ = ' + f + '/' + n + ' = ' + fmt(num(ph)) + ' and the estimated reliability is ' + fmt(num(sub(ONE, ph))));
  steps.push('Exact (Clopper–Pearson) limits use the beta distribution and do not rely on a normal approximation, so they stay valid for small n and for zero failures');
  steps.push(side === 'two' ? 'Two-sided ' + fmt(conf * 100) + '% interval for the failure probability: [' + fmt(pL) + ', ' + fmt(pU) + ']' : 'One-sided ' + fmt(conf * 100) + '% upper limit for the failure probability: ' + fmt(pU));
  steps.push('Corresponding reliability: ' + (side === 'two' ? '[' + fmt(RL) + ', ' + fmt(RU) + ']' : 'at least ' + fmt(RL) + ' with ' + fmt(conf * 100) + '% confidence'));
  if (f === 0) steps.push('With no failures, the one-sided upper limit is 1 − α^(1/n) = ' + fmt(1 - Math.pow(alpha, 1 / n)) + (n >= 30 ? ';  the “rule of three” approximation 3 ÷ n = ' + fmt(3 / n) + ' is close for 95% confidence' : ''));
  if (f > 0 && n <= 5000000) checks.push({ ok: Math.abs(1 - binomCdfDirect(n, pL, f - 1) - a2) <= 1e-7 * Math.max(a2, 1e-12) || Math.abs(1 - binomCdfDirect(n, pL, f - 1) - a2) < 1e-10, t: 'At the lower limit, P(X ≥ ' + f + ') equals ' + fmt(a2) + ' (checked with a direct binomial sum)' });
  if (f < n && n <= 5000000) checks.push({ ok: Math.abs(binomCdfDirect(n, pU, f) - a2) <= 1e-7 * Math.max(a2, 1e-12) || Math.abs(binomCdfDirect(n, pU, f) - a2) < 1e-10, t: 'At the upper limit, P(X ≤ ' + f + ') equals ' + fmt(a2) + ' (checked with a direct binomial sum)' });
  checks.push({ ok: pL <= num(ph) + 1e-15 && num(ph) <= pU + 1e-15, t: 'The point estimate lies inside its confidence limits' });
  return { ok: true, ph: ph, pL: pL, pU: pU, RL: RL, RU: RU, alpha: alpha, steps: steps, checks: checks, side: side };
}
function poisCdfDirect(f, mu) { var k, s = 0, lm = Math.log(mu); for (k = 0; k <= f; k++) s += Math.exp(-mu + k * lm - lgamma(k + 1)); return s; }
function fieldData(f, T, conf, side, mt) {
  if (!(T > 0)) return bad('The total operating time must be greater than 0');
  if (!(f >= 0 && f <= 10000000)) return bad('The number of failures must be from 0 to 10,000,000');
  if (!(conf > 0 && conf < 1)) return bad('The confidence level must be between 0 and 100% (not including either end)');
  var alpha = 1 - conf, a2 = side === 'two' ? alpha / 2 : alpha, steps = [], checks = [], lam = f / T, lamL = 0, lamU, muL = 0, muU;
  if (f > 0) { var Dl = mkChi(2 * f); muL = Dl.quantileLower(a2, 1 - a2) / 2; }
  var Du = mkChi(2 * f + 2); muU = side === 'two' ? Du.quantileLower(1 - a2, a2) / 2 : Du.quantileLower(conf, alpha) / 2;
  lamL = muL / T; lamU = muU / T;
  steps.push('Observed: ' + f + ' failure' + (f === 1 ? '' : 's') + ' over ' + fmt(T) + ' operating hours, so the estimated failure rate is λ̂ = f ÷ T = ' + fmt(lam) + ' per hour' + (f > 0 ? ' and MTBF = T ÷ f = ' + fmt(T / f) + ' hours' : ' (no failures yet, so the MTBF cannot be estimated, only bounded)'));
  steps.push('Exact limits for a constant failure rate use the chi-square distribution: λ_lower = χ²(α/2; 2f) ÷ 2T and λ_upper = χ²(1 − α/2; 2f + 2) ÷ 2T' + (side === 'upper' ? ' (here one-sided: the upper limit uses the full α)' : ''));
  steps.push(side === 'two' ? 'Two-sided ' + fmt(conf * 100) + '% interval for λ: [' + fmt(lamL) + ', ' + fmt(lamU) + '] per hour' : 'One-sided ' + fmt(conf * 100) + '% upper limit for λ: ' + fmt(lamU) + ' per hour');
  steps.push('MTBF ' + (side === 'two' ? 'interval: [' + (lamU > 0 ? fmt(1 / lamU) : '—') + ', ' + (lamL > 0 ? fmt(1 / lamL) : '∞') + '] hours' : 'lower limit: ' + fmt(1 / lamU) + ' hours'));
  var out = { ok: true, f: f, T: T, lam: lam, lamL: lamL, lamU: lamU, mtbf: f > 0 ? T / f : null, steps: steps, checks: checks, side: side, alpha: alpha };
  if (mt != null) { out.mt = mt; out.Rpoint = Math.exp(-lam * mt); out.Rcons = Math.exp(-lamU * mt); steps.push('Over a ' + fmt(mt) + ' hour mission: R = ' + fmt(out.Rpoint) + ' using λ̂, and at least ' + fmt(out.Rcons) + ' using the upper limit on λ (the conservative value)'); }
  if (f <= 200000) { checks.push({ ok: Math.abs(poisCdfDirect(f, muU) - a2) <= 1e-6 * a2, t: 'At the upper limit, P(N ≤ ' + f + ') equals ' + fmt(a2) + ' (checked with a direct Poisson sum)' }); if (f > 0) checks.push({ ok: Math.abs(1 - poisCdfDirect(f - 1, muL) - a2) <= 1e-6 * a2, t: 'At the lower limit, P(N ≥ ' + f + ') equals ' + fmt(a2) + ' (checked with a direct Poisson sum)' }); }
  checks.push({ ok: lamL <= lam + 1e-18 && lam <= lamU + 1e-18, t: 'The point estimate lies inside its confidence limits' });
  return out;
}
function convRate(v, unit) { return v * RUNIT[unit]; }
function convTime(v, unit) { return v * TUNIT[unit]; }
function parseConf(txt) {
  var t = String(txt).trim().replace(/\s+/g, ''), pctS = false;
  if (t === '') return { empty: true };
  if (/%$/.test(t)) { pctS = true; t = t.slice(0, -1); }
  var r = parsePos(t); if (r.err) return { err: 'is not a number' };
  var v = r.r; if (pctS || cmp(v, ONE) > 0) v = div(v, R(100));
  return { r: v, v: num(v) };
}
root.ProbRel = { R: R, ZERO: ZERO, ONE: ONE, add: add, sub: sub, mul: mul, div: div, cmp: cmp, eq: eq, num: num, fmt: fmt, pct: pct, frac: frac, decStr: decStr, parseProb: parseProb, parsePos: parsePos, parseConf: parseConf, parseTree7: parseTree7, analyzeTree: analyzeTree, timeCurve: timeCurve, evalF: evalF, evalR: evalR, leavesOf: leavesOf, leafVal: leafVal, listSystem: listSystem, commonCause: commonCause, standby: standby, compRate: compRate, testData: testData, fieldData: fieldData, convRate: convRate, convTime: convTime, TUNIT: TUNIT, RUNIT: RUNIT, betaQ: betaQ, gammaPQ: gammaPQ, binomCdfDirect: binomCdfDirect, poisCdfDirect: poisCdfDirect };
})(typeof window !== 'undefined' ? window : globalThis);
