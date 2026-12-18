// Elecmetric Probability & Distribution Analysis Suite
// prob-mode-03-binomial-repeated engine: DOM-free and self-contained (includes the shared exact-fraction core).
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
function binomial(n, pr, type, k, k2) {
  var err = checkNPK(n, k, k2, type);
  if (err) return bad(err);
  var q = sub(ONE, pr), steps = [], checks = [], rows = [], T = ['eq', 'lt', 'le', 'gt', 'ge'], res = {}, hasBw = k2 != null && k2 >= k;
  T.forEach(function (t) { var rg = typeRange(t, k, k2, n); res[t] = rangeProb(n, pr, rg[0], rg[1]); });
  if (hasBw) res.bw = rangeProb(n, pr, k, k2);
  var sel = type === 'bw' ? res.bw : res[type], mo = moments(n, pr), exact = res.eq.r !== null;
  steps.push('Model: X ~ Binomial(n = ' + n + ', p = ' + d(pr) + '): ' + n + ' independent trials, each succeeding with probability ' + d(pr));
  steps.push('P(X = k) = C(n, k) p^k (1 − p)^(n − k) = C(' + n + ', ' + k + ') × ' + d(pr) + '^' + k + ' × ' + d(q) + '^' + (n - k) + ' = ' + binomCoefText(n, k) + ' × … = ' + fmt(res.eq.v));
  steps.push('P(X < k) = ' + fmt(res.lt.v) + ';  P(X ≤ k) = ' + fmt(res.le.v) + ';  P(X > k) = ' + fmt(res.gt.v) + ';  P(X ≥ k) = ' + fmt(res.ge.v));
  if (hasBw) steps.push('P(' + k + ' ≤ X ≤ ' + k2 + ') = Σ P(X = i) for i = ' + k + ' to ' + k2 + ' = ' + fmt(res.bw.v));
  steps.push('Mean = n p = ' + d(moments(n, pr).mean) + ';  variance = n p (1 − p) = ' + d(mo.variance) + ';  standard deviation = ' + fmt(mo.sd));
  steps.push('Most likely number of successes (mode) = ' + mo.modes.join(' and '));
  steps.push(exact ? 'Computed in exact rational arithmetic, then rounded for display.' : 'Computed with a numerically stable saddle-point algorithm; each tail is summed directly from its own end, never as 1 − (other tail), so very small tails keep their precision.');
  var tol = function (a, b) { return Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)); };
  checks.push({ ok: res.eq.v >= 0 && res.eq.v <= 1 && res.le.v <= 1 + 1e-12, t: 'Every probability lies between 0 and 1' });
  checks.push({ ok: tol(res.le.v + res.gt.v, 1), t: 'P(X ≤ k) + P(X > k) = 1' });
  checks.push({ ok: tol(res.lt.v + res.ge.v, 1), t: 'P(X < k) + P(X ≥ k) = 1' });
  checks.push({ ok: tol(res.lt.v + res.eq.v, res.le.v), t: 'P(X < k) + P(X = k) = P(X ≤ k)' });
  var pk = num(pr), qk = num(q);
  if (n <= 5000) { var tot = sumRange(n, pk, qk, 0, n); checks.push({ ok: tol(tot, 1), t: 'All ' + (n + 1) + ' terms of the distribution add to 1' }); }
  if (n <= 5000) { var mm = 0, i; for (i = 0; i <= n; i++) mm += i * pmfRaw(i, n, pk, qk); checks.push({ ok: Math.abs(mm - n * pk) <= 1e-9 * Math.max(1, n * pk), t: 'Mean of the distribution = n p' }); }
  if (exact) checks.push({ ok: eq(add(res.le.r, res.gt.r), ONE), t: 'Exact check: P(X ≤ k) + P(X > k) = 1 as fractions' });
  return { ok: true, res: res, sel: sel, type: type, k: k, k2: k2, mo: mo, exact: exact, steps: steps, checks: checks, n: n, pr: pr };
}
// PMF window for charting and tables
function window_(n, pr, extra) {
  var mo = moments(n, pr), mu = num(mo.mean), sd = mo.sd, lo, hi;
  if (n <= 80) { lo = 0; hi = n; } else { lo = Math.max(0, Math.floor(mu - 4.5 * sd) - 1); hi = Math.min(n, Math.ceil(mu + 4.5 * sd) + 1); if (hi - lo > 100) { var c = Math.round(mu); lo = Math.max(0, c - 50); hi = Math.min(n, c + 50); } }
  if (extra && Math.max(hi, extra[1]) - Math.min(lo, extra[0]) <= 120) { lo = Math.min(lo, extra[0]); hi = Math.max(hi, extra[1]); }
  return [lo, hi];
}
function pmfSeries(n, pr, lo, hi) { var p = num(pr), q = num(sub(ONE, pr)), a = [], k; for (k = lo; k <= hi; k++) a.push(pmfRaw(k, n, p, q)); return a; }

// ---- repeated independent events
function repeated(pr, n) {
  if (!(n >= 1 && n <= 1000000000)) return bad('The number of trials must be a whole number from 1 to 1,000,000,000');
  var q = sub(ONE, pr), p = num(pr), qf = num(q), steps = [], checks = [], ex = pOK(q, n) || pOK(pr, n);
  var V = function (r, f) { return ex ? { r: r(), v: num(r()) } : { r: null, v: f() }; };
  var lq = Math.log1p(-p);
  var none = ex ? { r: ratPow(q, n), v: num(ratPow(q, n)) } : { r: null, v: qf === 0 ? 0 : Math.exp(n * Math.log(qf)) };
  var atLeast = ex ? { r: sub(ONE, none.r), v: num(sub(ONE, none.r)) } : { r: null, v: p === 1 ? 1 : -Math.expm1(n * lq) };
  var all = ex ? { r: ratPow(pr, n), v: num(ratPow(pr, n)) } : { r: null, v: p === 0 ? 0 : Math.exp(n * Math.log(p)) };
  var one = n <= 1000000 ? (ex && n <= 3000 ? (function () { var r = exactRange(n, pr, 1, 1); return r ? { r: r, v: num(r) } : null; })() : null) : null;
  if (!one) one = { r: null, v: n <= 1000000 ? pmfRaw(1, n, p, qf) : (p === 0 ? 0 : n * p * Math.exp((n - 1) * Math.log(qf))) };
  var first = isZero(pr) ? { r: ZERO, v: 0 } : ex ? { r: mul(ratPow(q, n - 1), pr), v: num(mul(ratPow(q, n - 1), pr)) } : { r: null, v: p * Math.exp((n - 1) * Math.log(qf)) };
  var mean = mul(R(n), pr), wait = isZero(pr) ? null : div(ONE, pr);
  steps.push('Each trial succeeds with probability p = ' + d(pr) + ' and the trials are independent, n = ' + n);
  steps.push('P(no success in ' + n + ' trials) = (1 − p)^n = ' + d(q) + '^' + n + ' = ' + fmt(none.v));
  steps.push('P(at least one success) = 1 − (1 − p)^n = 1 − ' + fmt(none.v) + ' = ' + fmt(atLeast.v) + (ex ? '' : '  (computed as −expm1(n ln(1 − p)) so a small result keeps its precision)'));
  steps.push('P(exactly one success) = n p (1 − p)^(n − 1) = ' + fmt(one.v));
  steps.push('P(every trial succeeds) = p^n = ' + fmt(all.v));
  steps.push('P(first success is on trial ' + n + ') = (1 − p)^(n − 1) p = ' + fmt(first.v));
  steps.push('Expected number of successes = n p = ' + d(mean) + ';  expected trials to the first success = 1 ÷ p = ' + (wait ? d(wait) : 'never (p = 0)'));
  var tol = function (a, b) { return Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)); };
  checks.push({ ok: tol(none.v + atLeast.v, 1), t: 'P(none) + P(at least one) = 1' });
  checks.push({ ok: all.v <= atLeast.v + 1e-15 && one.v <= atLeast.v + 1e-15, t: 'P(all succeed) and P(exactly one) do not exceed P(at least one)' });
  if (n <= 1000000) checks.push({ ok: Math.abs(pmfRaw(0, n, p, qf) - none.v) <= 1e-9 * Math.max(none.v, 1e-300) || none.v < 1e-300, t: 'Agrees with the binomial P(X = 0) from an independent algorithm' });
  var N = Math.min(Math.max(2 * n, 10), 200), curve = [], i;
  for (i = 0; i <= N; i++) curve.push(i === 0 ? 0 : (p === 1 ? 1 : -Math.expm1(i * lq)));
  return { ok: true, none: none, atLeast: atLeast, all: all, one: one, first: first, mean: mean, wait: wait, steps: steps, checks: checks, curve: curve, n: n, exact: ex };
}

// ---- how many trials, or what probability per trial
function tailGE(n, pr, k) { var r = rangeProb(n, pr, k, n); return r; }
function needTrials(pr, k, T) {
  if (isZero(pr)) return bad('With p = 0 the event never happens, so no number of trials is enough');
  if (isZero(T)) return bad('Choose a target probability greater than 0');
  if (k < 1 || k > 1000000) return bad('k must be a whole number from 1 to 1,000,000');
  var q = sub(ONE, pr), steps = [], checks = [];
  if (eq(T, ONE)) {
    if (eq(pr, ONE)) return { ok: true, n: k, at: { v: 1, r: ONE }, before: { v: 0, r: ZERO }, steps: ['With p = 1 every trial succeeds, so ' + k + ' trial(s) are certain to give ' + k + ' success(es)'], checks: [], k: k, T: T, pr: pr };
    return bad('A target of exactly 100% cannot be reached unless every trial is certain to succeed (p = 1)');
  }
  var pred, lq = Math.log1p(-num(pr)), tf = num(T);
  if (k === 1) pred = function (n) { if (pOK(q, n)) return cmp(sub(ONE, ratPow(q, n)), T) >= 0; return -Math.expm1(n * lq) >= tf * (1 - 1e-13); };
  else pred = function (n) { if (n < k) return false; var r = exactRange(n, pr, k, n); if (r) return cmp(r, T) >= 0; return sumRange(n, num(pr), num(q), k, n) >= tf * (1 - 1e-13); };
  var cap = k === 1 ? 1e12 : 2000000, hi = k, lo;
  if (eq(pr, ONE)) hi = k;
  else {
    if (k === 1) { hi = Math.max(1, Math.ceil(Math.log1p(-tf) / lq)); if (!isFinite(hi)) return bad('That target needs more trials than this tool handles'); }
    while (!pred(hi)) { hi *= 2; if (hi > cap) return bad('That needs more than ' + (k === 1 ? '10^12' : '2,000,000') + ' trials'); }
  }
  lo = k === 1 ? Math.max(0, Math.floor(hi / 2)) : k - 1;
  if (k === 1) { while (lo > 0 && pred(lo)) lo = Math.floor(lo / 2); }
  while (hi - lo > 1) { var mid = Math.floor((lo + hi) / 2); if (pred(mid)) hi = mid; else lo = mid; }
  if (!pred(hi)) hi++;
  var n = hi, at = n <= 1000000 ? tailGE(n, pr, k) : { v: -Math.expm1(n * lq), r: null };
  var before = n - 1 >= k && n - 1 <= 1000000 ? tailGE(n - 1, pr, k) : (k === 1 && n > 1 ? { v: n - 1 <= 1000000 ? tailGE(n - 1, pr, k).v : -Math.expm1((n - 1) * lq), r: null } : { v: 0, r: ZERO });
  steps.push('Goal: smallest n with P(at least ' + k + ' success' + (k > 1 ? 'es' : '') + ' in n trials) ≥ ' + d(T) + ', with p = ' + d(pr));
  if (k === 1) steps.push('Closed form for k = 1: n ≥ ln(1 − target) ÷ ln(1 − p) = ln(' + fmt(1 - tf) + ') ÷ ln(' + d(q) + ') = ' + fmt(Math.log1p(-tf) / lq) + ', rounded up and then confirmed exactly');
  else steps.push('P(X ≥ k) rises with n, so n was found by doubling and then halving the search range, each step evaluating the binomial tail');
  steps.push('With n = ' + n + ': P(X ≥ ' + k + ') = ' + fmt(at.v) + ' ≥ ' + d(T));
  if (n - 1 >= k || k === 1) steps.push('With n = ' + (n - 1) + ': P(X ≥ ' + k + ') = ' + fmt(before.v) + ' < ' + d(T) + ', so one fewer trial is not enough');
  steps.push('Expected successes in ' + n + ' trials = n p = ' + fmt(n * num(pr)));
  checks.push({ ok: at.v >= tf * (1 - 1e-9), t: 'The probability at n meets the target' });
  checks.push({ ok: n === k || before.v < tf * (1 + 1e-9), t: 'The probability at n − 1 falls short of the target (n is the minimum)' });
  return { ok: true, n: n, at: at, before: before, steps: steps, checks: checks, k: k, T: T, pr: pr };
}
function needP(n, k, T) {
  if (!(n >= 1 && n <= 1000000)) return bad('n must be a whole number from 1 to 1,000,000');
  if (!(k >= 1 && k <= n)) return bad('k must be a whole number from 1 to n (' + n + ')');
  if (isZero(T)) return bad('Choose a target probability greater than 0');
  var tf = num(T), lo = 0, hi = 1, i, f = function (p) { return k === 1 ? -Math.expm1(n * Math.log1p(-p)) : sumRange(n, p, 1 - p, k, n); };
  var steps = [], checks = [];
  if (eq(T, ONE)) return bad('A target of exactly 100% needs p = 1');
  var p;
  if (k === 1) p = -Math.expm1(Math.log1p(-tf) / n);
  else { for (i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (f(mid) >= tf) hi = mid; else lo = mid; if (hi - lo < 1e-16) break; } p = hi; }
  var at = f(p);
  steps.push('Goal: smallest p with P(at least ' + k + ' success' + (k > 1 ? 'es' : '') + ' in ' + n + ' trials) ≥ ' + d(T));
  steps.push(k === 1 ? 'Closed form for k = 1: p = 1 − (1 − target)^(1/n) = ' + fmt(p) : 'P(X ≥ k) rises with p, so p was found by bisection on the binomial tail: p = ' + fmt(p));
  steps.push('Check: with p = ' + fmt(p) + ', P(X ≥ ' + k + ') = ' + fmt(at));
  checks.push({ ok: Math.abs(at - tf) <= 1e-9 * Math.max(1, tf), t: 'The tail probability at this p equals the target' });
  checks.push({ ok: p > 0 && p < 1, t: 'p lies between 0 and 1' });
  return { ok: true, p: p, at: at, steps: steps, checks: checks, n: n, k: k, T: T };
}

root.ProbBinom = { R: R, ZERO: ZERO, ONE: ONE, add: add, sub: sub, mul: mul, div: div, cmp: cmp, eq: eq, num: num, fmt: fmt, pct: pct, frac: frac, decStr: decStr, parseProb: parseProb, lgamma: lgamma, pmfRaw: pmfRaw, sumRange: sumRange, exactRange: exactRange, rangeProb: rangeProb, moments: moments, binomial: binomial, window_: window_, pmfSeries: pmfSeries, repeated: repeated, needTrials: needTrials, needP: needP, TNAME: TNAME, TTEXT: TTEXT, checkNPK: checkNPK, typeRange: typeRange };
})(typeof window !== 'undefined' ? window : globalThis);
