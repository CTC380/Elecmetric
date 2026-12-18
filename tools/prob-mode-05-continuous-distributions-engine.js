// Elecmetric Probability & Distribution Analysis Suite
// prob-mode-05-continuous-distributions engine: DOM-free and self-contained (includes the shared exact-fraction core).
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
root.ProbCont = { R: R, ZERO: ZERO, ONE: ONE, add: add, sub: sub, mul: mul, div: div, cmp: cmp, eq: eq, num: num, fmt: fmt, pct: pct, frac: frac, decStr: decStr, parseProb: parseProb, parsePos: parsePos, gammaPQ: gammaPQ, betaPQ: betaPQ, normPQ: normPQ, zOf: zOf, lbeta: lbeta, mkNormal: mkNormal, mkUniform: mkUniform, mkExp: mkExp, mkT: mkT, mkChi: mkChi, mkF: mkF, evalQuery: evalQuery, ciCalc: ciCalc, buildDist: buildDist, simpson: simpson, QN: QN };
})(typeof window !== 'undefined' ? window : globalThis);
