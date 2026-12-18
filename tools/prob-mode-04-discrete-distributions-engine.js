// Elecmetric Probability & Distribution Analysis Suite
// prob-mode-04-discrete-distributions engine: DOM-free and self-contained (includes the shared exact-fraction core).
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
// ===== Mode 04: discrete distributions =====
function parseNonNeg(txt) {
  var t = String(txt == null ? '' : txt).trim().replace(/\s+/g, ''), r;
  if (t === '') return { empty: true };
  var parts = t.split('/');
  if (parts.length > 2) return { err: 'is not a number' };
  if (parts.length === 2) { var a = parseDec(parts[0]), b = parseDec(parts[1]); if (!a || !b) return { err: 'is not a number' }; if (isZero(b)) return { err: 'has a zero denominator' }; r = div(a, b); }
  else { r = parseDec(t); if (!r) return { err: 'is not a number' }; }
  if (cmp(r, ZERO) < 0) return { err: 'cannot be negative' };
  return { r: r };
}
function bigC(n, k) { n = big(n); k = big(k); if (k < 0n || k > n) return 0n; if (k > n - k) k = n - k; var c = 1n, i; for (i = 0n; i < k; i++) c = c * (n - i) / (i + 1n); return c; }
function cText(n, k) { return binomCoefText(n, k); }
function qpowF(lq, q, m) { return q === 0 ? (m === 0 ? 1 : 0) : Math.exp(m * lq); }

// ---- Poisson numerics
function poisRaw(x, lam) { if (x < 0) return 0; if (lam === 0) return x === 0 ? 1 : 0; if (x === 0) return Math.exp(-lam); return Math.exp(-stirlerr(x) - bd0(x, lam)) / Math.sqrt(2 * Math.PI * x); }
function poisSum(lam, a, b) {
  if (a < 0) a = 0; if (b < a) return 0;
  if (lam === 0) return a <= 0 ? 1 : 0;
  var m = Math.floor(lam), s = m < a ? a : (m > b ? b : m), t = poisRaw(s, lam), tot = t, term = t, k, c = 0;
  for (k = s; k < b; k++) { term *= lam / (k + 1); if (++c % 200 === 0) term = poisRaw(k + 1, lam); tot += term; if (term === 0 || (term < tot * 1e-19 && k + 1 > lam)) break; }
  term = t; c = 0;
  for (k = s; k > a; k--) { term *= k / lam; if (++c % 200 === 0) term = poisRaw(k - 1, lam); tot += term; if (term === 0 || term < tot * 1e-19) break; }
  return tot;
}
// ---- hypergeometric numerics
function pmfH(x, N, K, n) {
  var lo = Math.max(0, n - (N - K)), hi = Math.min(K, n);
  if (x < lo || x > hi) return 0;
  var p = n / N, q = (N - n) / N;
  return pmfRaw(x, K, p, q) * pmfRaw(n - x, N - K, p, q) / pmfRaw(n, N, p, q);
}
function hyperSum(N, K, n, a, b) {
  var lo = Math.max(0, n - (N - K)), hi = Math.min(K, n);
  if (a < lo) a = lo; if (b > hi) b = hi;
  if (a > b) return 0;
  var m = Math.floor((n + 1) * (K + 1) / (N + 2)), s = m < a ? a : (m > b ? b : m), t = pmfH(s, N, K, n), tot = t, term = t, k, c = 0;
  for (k = s; k < b; k++) { term *= ((K - k) * (n - k)) / ((k + 1) * (N - K - n + k + 1)); if (++c % 200 === 0) term = pmfH(k + 1, N, K, n); tot += term; if (term === 0 || term < tot * 1e-19) break; }
  term = t; c = 0;
  for (k = s; k > a; k--) { term *= (k * (N - K - n + k)) / ((K - k + 1) * (n - k + 1)); if (++c % 200 === 0) term = pmfH(k - 1, N, K, n); tot += term; if (term === 0 || term < tot * 1e-19) break; }
  return tot;
}
function exactRangeH(N, K, n, a, b) {
  var lo = Math.max(0, n - (N - K)), hi = Math.min(K, n);
  if (a < lo) a = lo; if (b > hi) b = hi;
  if (a > b) return ZERO;
  if (N > 3000) return null;
  var term = bigC(K, a) * bigC(N - K, n - a), tot = 0n, k;
  for (k = a; k <= b; k++) { tot += term; if (k < b) term = term * big(K - k) * big(n - k) / (big(k + 1) * big(N - K - n + k + 1)); }
  return R(tot, bigC(N, n));
}
function clampWin(lo, hi, extra) {
  if (hi - lo > 120) { var c = Math.round((lo + hi) / 2); lo = Math.max(lo, c - 60); hi = lo + 120; }
  if (extra && Math.max(hi, extra[1]) - Math.min(lo, extra[0]) <= 120) { lo = Math.min(lo, extra[0]); hi = Math.max(hi, extra[1]); }
  return [lo, hi];
}
function vr_(v, r) { return { v: v, r: r || null }; }

// ---- distribution objects
function mkBernoulli(pr) {
  var q = sub(ONE, pr), p = num(pr), qf = num(q), pq = p * qf;
  return {
    id: 'bernoulli', title: 'Bernoulli(p = ' + d(pr) + ')', supLo: 0, supHi: 1, kName: 'x',
    params: [['p', 'Probability of success on the single trial', d(pr)], ['X', 'Equals 1 for a success and 0 for a failure', 'support {0, 1}']],
    range: function (a, b) { a = Math.max(a, 0); b = Math.min(b, 1); if (a > b) return vr_(0, ZERO); var r = ZERO; if (a <= 0) r = add(r, q); if (b >= 1) r = add(r, pr); return vr_(num(r), r); },
    pmfAt: function (k) { return k === 0 ? qf : k === 1 ? p : 0; },
    mean: vr_(p, pr), variance: vr_(pq, mul(pr, q)), sd: Math.sqrt(pq),
    modes: cmp(pr, R(1, 2)) > 0 ? [1] : cmp(pr, R(1, 2)) < 0 ? [0] : [0, 1],
    skew: pq > 0 ? (1 - 2 * p) / Math.sqrt(pq) : null, kurt: pq > 0 ? (1 - 6 * pq) / pq : null,
    win: function () { return [0, 1]; }, enumRange: [0, 1],
    formula: function (k) { return ['P(X = x) = p^x (1 − p)^(1 − x) = ' + d(pr) + '^' + k + ' × ' + d(q) + '^' + (1 - k) + ' = ' + fmt(k === 1 ? p : qf)]; },
    notes: ['A Bernoulli variable is a binomial with n = 1.'], extra: function () { return []; }, method: 'exact'
  };
}
function mkBinomial(n, pr) {
  var mo = moments(n, pr), q = sub(ONE, pr), pf = num(pr), qf = num(q);
  var D = {
    id: 'binomial', title: 'Binomial(n = ' + n + ', p = ' + d(pr) + ')', supLo: 0, supHi: n, kName: 'k',
    params: [['n', 'Number of independent trials', String(n)], ['p', 'Probability of success on each trial', d(pr)], ['k', 'Number of successes counted', 'support 0 to ' + n]],
    range: function (a, b) { return rangeProb(n, pr, a, b); },
    pmfAt: function (k) { return pmfRaw(k, n, pf, qf); },
    mean: vr_(num(mo.mean), mo.mean), variance: vr_(num(mo.variance), mo.variance), sd: mo.sd, modes: mo.modes, skew: mo.skew, kurt: mo.exKurt,
    win: function (extra) { var m = num(mo.mean), lo, hi; if (n <= 80) { lo = 0; hi = n; } else { lo = Math.max(0, Math.floor(m - 4.5 * mo.sd) - 1); hi = Math.min(n, Math.ceil(m + 4.5 * mo.sd) + 1); } return clampWin(lo, hi, extra); },
    enumRange: n <= 5000 ? [0, n] : null,
    formula: function (k) { return ['P(X = k) = C(n, k) p^k (1 − p)^(n − k) = C(' + n + ', ' + k + ') × ' + d(pr) + '^' + k + ' × ' + d(q) + '^' + (n - k) + ', with C(' + n + ', ' + k + ') = ' + cText(n, k) + ' = ' + fmt(pmfRaw(k, n, pf, qf))]; },
    notes: ['The binomial needs a fixed number of independent trials with the same p each time. See Mode 03 for repeated events, trials needed and scenario comparison.'], extra: function () { return []; }
  };
  return D;
}
function mkPoisson(LR) {
  var L = num(LR), sd = Math.sqrt(L), isInt = LR.d === 1n && L >= 1;
  return {
    id: 'poisson', title: 'Poisson(λ = ' + fmt(L) + ')', supLo: 0, supHi: Infinity, kName: 'k',
    params: [['λ', 'Expected number of events in the interval (rate × interval length)', fmt(L)], ['k', 'Number of events observed in that interval', 'support 0, 1, 2, …']],
    range: function (a, b) { if (a < 0) a = 0; if (b < a) return vr_(0, ZERO); return vr_(Math.min(1, poisSum(L, a, b))); },
    pmfAt: function (k) { return poisRaw(k, L); },
    mean: vr_(L, LR), variance: vr_(L, LR), sd: sd, modes: isInt ? [L - 1, L] : [Math.floor(L)], skew: 1 / sd, kurt: 1 / L,
    win: function (extra) { var lo = Math.max(0, Math.floor(L - 4.5 * sd) - 1), hi = Math.max(Math.ceil(L + 4.5 * sd) + 1, lo + 8); return clampWin(lo, hi, extra); },
    enumRange: L <= 5000 ? [0, Math.ceil(L + 14 * sd + 60)] : null,
    formula: function (k) { var f = k <= 12 ? (function () { var x = 1, i; for (i = 2; i <= k; i++) x *= i; return String(x); })() : null; return ['P(X = k) = e^(−λ) λ^k ÷ k! = e^(−' + fmt(L) + ') × ' + fmt(L) + '^' + k + ' ÷ ' + k + '!' + (f ? ' (' + k + '! = ' + f + ')' : '') + ' = ' + fmt(poisRaw(k, L))]; },
    notes: ['Poisson assumptions: events occur independently, at a constant average rate, and one at a time. For counts that vary much more than their mean (variance well above λ), the Poisson model is not appropriate.', 'Poisson probabilities involve e^(−λ), so they are decimal approximations, not exact fractions.'],
    extra: function () { return []; }
  };
}
function mkGeometric(pr, conv) {
  var p = num(pr), q = sub(ONE, pr), qf = num(q), lq = Math.log1p(-p), off = conv === 'fail' ? 1 : 0;
  var meanR = conv === 'fail' ? div(q, pr) : div(ONE, pr), varR = div(q, mul(pr, pr)), sdv = Math.sqrt(num(varR));
  var medY = qf === 0 ? 1 : Math.max(1, Math.ceil(Math.log(0.5) / lq - 1e-12));
  var supLo = off ? 0 : 1;
  var D = {
    id: 'geometric', title: 'Geometric(p = ' + d(pr) + ', counting ' + (off ? 'failures before' : 'trials up to and including') + ' the first success)', supLo: supLo, supHi: Infinity, kName: off ? 'k' : 'k',
    params: [['p', 'Probability of success on each independent trial', d(pr)], ['X', off ? 'Number of failures before the first success' : 'Trial number on which the first success occurs', 'support ' + supLo + ', ' + (supLo + 1) + ', …']],
    range: function (a, b) {
      var ya = Math.max(a + off, 1), yb = b + off;
      if (!(ya <= yb)) return vr_(0, ZERO);
      var nmax = isFinite(yb) ? yb : ya;
      if (nmax <= 100000 && pOK(q, nmax)) { var r = sub(ratPow(q, ya - 1), isFinite(yb) ? ratPow(q, yb) : ZERO); return vr_(num(r), r); }
      if (qf === 0) return vr_(ya <= 1 && yb >= 1 ? 1 : 0);
      var f = Math.exp((ya - 1) * lq) * (isFinite(yb) ? -Math.expm1((yb - ya + 1) * lq) : 1);
      return vr_(Math.min(1, f));
    },
    pmfAt: function (k) { var y = k + off; if (y < 1) return 0; if (qf === 0) return y === 1 ? 1 : 0; return Math.exp((y - 1) * lq) * p; },
    mean: vr_(num(meanR), meanR), variance: vr_(num(varR), varR), sd: sdv, modes: [supLo], skew: qf > 0 ? (2 - p) / Math.sqrt(qf) : null, kurt: qf > 0 ? 6 + p * p / qf : null, median: medY - off,
    win: function (extra) { var hi = supLo + Math.min(59, Math.max(9, Math.ceil(num(meanR) + 4.5 * sdv))); return clampWin(supLo, hi, extra); },
    enumRange: p >= 0.01 ? [supLo, supLo + Math.ceil(50 / p)] : null,
    formula: function (k) { var y = k + off; return [off ? 'P(X = k) = (1 − p)^k p = ' + d(q) + '^' + k + ' × ' + d(pr) + ' = ' + fmt(D.pmfAt(k)) : 'P(X = k) = (1 − p)^(k − 1) p = ' + d(q) + '^' + (y - 1) + ' × ' + d(pr) + ' = ' + fmt(D.pmfAt(k)), 'Closed forms: P(X > k) = (1 − p)^' + (off ? '(k + 1)' : 'k') + ' and P(X ≤ k) = 1 − (1 − p)^' + (off ? '(k + 1)' : 'k')]; },
    notes: ['Memoryless property: having already failed j times does not change the chance of success on the next trial.', 'Median ' + (off ? 'number of failures' : 'trial') + ' = ' + (medY - off) + ' (the smallest k whose cumulative probability reaches 50%).'],
    extra: function () { return []; }
  };
  return D;
}
function mkHyper(N, K, n) {
  var supLo = Math.max(0, n - (N - K)), supHi = Math.min(K, n), exact = N <= 3000;
  var meanR = R(n * K, N), varR = N > 1 ? R(big(n) * big(K) * big(N - K) * big(N - n), big(N) * big(N) * big(N - 1)) : ZERO, sd = Math.sqrt(num(varR));
  var mm = (n + 1) * (K + 1), md = N + 2, modeV = Math.floor(mm / md), tie = mm % md === 0;
  var modes = (tie ? [modeV - 1, modeV] : [modeV]).filter(function (x) { return x >= supLo && x <= supHi; });
  var skew = (N > 2 && sd > 0) ? (N - 2 * K) * Math.sqrt(N - 1) * (N - 2 * n) / (Math.sqrt(n * K * (N - K) * (N - n)) * (N - 2)) : null;
  var D = {
    id: 'hypergeometric', title: 'Hypergeometric(N = ' + N + ', K = ' + K + ', n = ' + n + ')', supLo: supLo, supHi: supHi, kName: 'k',
    params: [['N', 'Population size', String(N)], ['K', 'Number of successes in the population', String(K)], ['n', 'Sample size (drawn without replacement)', String(n)], ['k', 'Number of successes in the sample', 'support ' + supLo + ' to ' + supHi]],
    range: function (a, b) { if (a < supLo) a = supLo; if (b > supHi) b = supHi; if (a > b) return vr_(0, ZERO); var r = exactRangeH(N, K, n, a, b); if (r) return vr_(num(r), r); return vr_(Math.min(1, hyperSum(N, K, n, a, b))); },
    pmfAt: function (k) { if (k < supLo || k > supHi) return 0; if (exact) { var r = exactRangeH(N, K, n, k, k); return num(r); } return pmfH(k, N, K, n); },
    mean: vr_(num(meanR), meanR), variance: vr_(num(varR), varR), sd: sd, modes: modes, skew: skew, kurt: null,
    win: function (extra) { var lo, hi; if (supHi - supLo <= 80) { lo = supLo; hi = supHi; } else { var m = num(meanR); lo = Math.max(supLo, Math.floor(m - 4.5 * sd) - 1); hi = Math.min(supHi, Math.ceil(m + 4.5 * sd) + 1); } return clampWin(lo, hi, extra); },
    enumRange: supHi - supLo <= 5000 ? [supLo, supHi] : null,
    formula: function (k) { return ['P(X = k) = C(K, k) C(N − K, n − k) ÷ C(N, n) = C(' + K + ', ' + k + ') × C(' + (N - K) + ', ' + (n - k) + ') ÷ C(' + N + ', ' + n + ') = ' + cText(K, k) + ' × ' + cText(N - K, n - k) + ' ÷ ' + cText(N, n) + ' = ' + fmt(D.pmfAt(k))]; },
    notes: ['Sampling is without replacement, so draws are not independent. The variance is the binomial variance multiplied by the finite-population correction (N − n) ÷ (N − 1) = ' + (N > 1 ? fmt((N - n) / (N - 1)) : 'n/a') + '.'],
    extra: function (a, b) {
      if (n > 1000000 || K === 0 || K === N) return [];
      var br = rangeProb(n, R(K, N), a, b);
      return [{ label: 'Same range if sampled WITH replacement (binomial, p = K ÷ N)', x: br }];
    }
  };
  return D;
}

// ---- generic analysis
var TN = { eq: 'P(X = k)', lt: 'P(X < k)', le: 'P(X ≤ k)', gt: 'P(X > k)', ge: 'P(X ≥ k)', bw: 'P(k₁ ≤ X ≤ k₂)' };
function rangeOf(D, type, k, k2) {
  var hiB = D.supHi, lo = D.supLo;
  switch (type) { case 'eq': return [k, k]; case 'lt': return [lo, k - 1]; case 'le': return [lo, k]; case 'gt': return [k + 1, hiB]; case 'ge': return [k, hiB]; default: return [k, k2]; }
}
function analyze(D, type, k, k2) {
  var bw = type === 'bw';
  if (!(k >= D.supLo) || (isFinite(D.supHi) && k > D.supHi)) return bad((bw ? 'k₁' : 'k') + ' must be a whole number from ' + D.supLo + (isFinite(D.supHi) ? ' to ' + D.supHi : ' upwards') + ' for this distribution');
  if (bw && !(k2 >= k && (!isFinite(D.supHi) || k2 <= D.supHi))) return bad('k₂ must be a whole number from k₁ (' + k + ')' + (isFinite(D.supHi) ? ' to ' + D.supHi : ' upwards'));
  var res = {}, steps = [], checks = [], rg = rangeOf(D, type, k, k2);
  ['eq', 'lt', 'le', 'gt', 'ge'].forEach(function (t) { var r = rangeOf(D, t, k, k2); res[t] = D.range(r[0], r[1]); });
  if (bw) res.bw = D.range(k, k2);
  var sel = bw ? res.bw : res[type], exact = res.eq.r !== null;
  steps = steps.concat(['Model: ' + D.title]).concat(D.formula(k));
  steps.push('P(X < k) = ' + fmt(res.lt.v) + ';  P(X ≤ k) = ' + fmt(res.le.v) + ';  P(X > k) = ' + fmt(res.gt.v) + ';  P(X ≥ k) = ' + fmt(res.ge.v));
  if (bw) steps.push('P(' + k + ' ≤ X ≤ ' + k2 + ') = Σ P(X = i), i = ' + k + ' to ' + k2 + ' = ' + fmt(res.bw.v));
  steps.push('Mean = ' + fmt(D.mean.v) + ';  variance = ' + fmt(D.variance.v) + ';  standard deviation = ' + fmt(D.sd) + ';  mode = ' + D.modes.join(' and '));
  steps.push(exact ? 'Computed in exact rational arithmetic, then rounded for display.' : 'Computed with numerically stable algorithms; each tail is summed directly from its own end, never as 1 − (other tail), so very small tails keep their precision.');
  var tol = function (a, b) { return Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)); };
  checks.push({ ok: res.eq.v >= 0 && res.eq.v <= 1 && res.le.v <= 1 + 1e-12 && res.ge.v <= 1 + 1e-12, t: 'Every probability lies between 0 and 1' });
  checks.push({ ok: tol(res.le.v + res.gt.v, 1), t: 'P(X ≤ k) + P(X > k) = 1' });
  checks.push({ ok: tol(res.lt.v + res.ge.v, 1), t: 'P(X < k) + P(X ≥ k) = 1' });
  checks.push({ ok: tol(res.lt.v + res.eq.v, res.le.v), t: 'P(X < k) + P(X = k) = P(X ≤ k)' });
  checks.push({ ok: tol(D.range(D.supLo, D.supHi).v, 1), t: 'The whole distribution adds to 1' });
  if (exact && res.le.r && res.gt.r) checks.push({ ok: eq(add(res.le.r, res.gt.r), ONE), t: 'Exact check: P(X ≤ k) + P(X > k) = 1 as fractions' });
  if (D.enumRange) {
    var s0 = 0, s1 = 0, s2 = 0, i, a = D.enumRange[0], b = D.enumRange[1], pm = [];
    for (i = a; i <= b; i++) { var pv = D.pmfAt(i); pm.push(pv); s0 += pv; s1 += i * pv; }
    for (i = a; i <= b; i++) s2 += (i - D.mean.v) * (i - D.mean.v) * pm[i - a];
    checks.push({ ok: Math.abs(s1 - D.mean.v) <= 1e-8 * Math.max(1, Math.abs(D.mean.v)), t: 'Mean computed from Σ k·P(X = k) matches the formula' });
    checks.push({ ok: Math.abs(s2 - D.variance.v) <= 1e-7 * Math.max(1, D.variance.v), t: 'Variance computed from Σ (k − mean)²·P(X = k) matches the formula' });
  }
  return { ok: true, D: D, res: res, sel: sel, type: type, k: k, k2: k2, rg: rg, exact: exact, steps: steps, checks: checks, extra: D.extra(rg[0], isFinite(rg[1]) ? rg[1] : D.supHi) };
}
function seriesOf(D, lo, hi) {
  var pm = [], cdf = [], c = lo > D.supLo ? D.range(D.supLo, lo - 1).v : 0, k;
  for (k = lo; k <= hi; k++) { var v = D.pmfAt(k); pm.push(v); c += v; cdf.push(Math.min(1, c)); }
  return { pm: pm, cdf: cdf };
}

root.ProbDiscrete = { R: R, ZERO: ZERO, ONE: ONE, add: add, sub: sub, mul: mul, div: div, cmp: cmp, eq: eq, num: num, fmt: fmt, pct: pct, frac: frac, decStr: decStr, parseProb: parseProb, parseNonNeg: parseNonNeg, mkBernoulli: mkBernoulli, mkBinomial: mkBinomial, mkPoisson: mkPoisson, mkGeometric: mkGeometric, mkHyper: mkHyper, analyze: analyze, seriesOf: seriesOf, poisSum: poisSum, poisRaw: poisRaw, hyperSum: hyperSum, exactRangeH: exactRangeH, pmfH: pmfH, lgamma: lgamma, TN: TN, bigC: bigC, rangeProb: rangeProb };
})(typeof window !== 'undefined' ? window : globalThis);
