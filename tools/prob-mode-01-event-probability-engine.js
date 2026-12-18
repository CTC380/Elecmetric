// Elecmetric Probability & Distribution Analysis Suite
// prob-mode-01-event-probability engine: DOM-free and self-contained (includes the shared exact-fraction core).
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
  var v = Number(q) * Math.pow(2, -s);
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

// ---- Single event
function basic(f, n) {
  if (n === 0n) return bad('Total outcomes must be at least 1');
  if (f > n) return bad('Favourable outcomes cannot exceed total outcomes');
  var p = R(f, n), q = sub(ONE, p), steps = [], checks = [];
  steps.push('P(A) = favourable ÷ total = ' + f + ' ÷ ' + n + ' = ' + (frac(p) || d(p)) + ' = ' + d(p) + ' = ' + pct(p));
  steps.push('P(A′) = 1 − P(A) = 1 − ' + d(p) + ' = ' + d(q));
  var oddsFor = f + ' : ' + (n - f), oddsAg = (n - f) + ' : ' + f;
  steps.push('Odds in favour = favourable : unfavourable = ' + oddsFor + '; odds against = ' + oddsAg);
  checks.push({ ok: cmp(p, ZERO) >= 0 && cmp(p, ONE) <= 0, t: '0 ≤ P(A) ≤ 1' });
  checks.push({ ok: eq(add(p, q), ONE), t: 'P(A) + P(A′) = 1' });
  return { ok: true, p: p, q: q, oddsFor: oddsFor, oddsAg: oddsAg, steps: steps, checks: checks };
}

// ---- Two events
function two(model, A, B, X) {
  var inter, steps = [], checks = [];
  if (model === 'ind') inter = mul(A, B);
  else if (model === 'mut') {
    if (cmp(add(A, B), ONE) > 0) return bad('Mutually exclusive events cannot have P(A) + P(B) greater than 1');
    inter = ZERO;
  } else if (model === 'cond-ba') {
    if (isZero(A)) return bad('P(B | A) is undefined when P(A) = 0');
    if (!X) return bad('Enter P(B | A)');
    inter = mul(A, X);
  } else if (model === 'cond-ab') {
    if (isZero(B)) return bad('P(A | B) is undefined when P(B) = 0');
    if (!X) return bad('Enter P(A | B)');
    inter = mul(B, X);
  } else if (model === 'joint') {
    if (!X) return bad('Enter P(A ∩ B)');
    inter = X;
  } else return bad('Unknown model');
  var s = add(A, B), lo = sub(s, ONE); if (cmp(lo, ZERO) < 0) lo = ZERO;
  var hi = cmp(A, B) < 0 ? A : B;
  if (cmp(inter, lo) < 0 || cmp(inter, hi) > 0)
    return bad('These values are impossible together: with P(A) = ' + d(A) + ' and P(B) = ' + d(B) + ', P(A∩B) must lie between ' + d(lo) + ' and ' + d(hi) + ', but the inputs give ' + d(inter));
  var uni = sub(s, inter), xor = sub(s, mul(TWO, inter)), nei = sub(ONE, uni);
  var aOnly = sub(A, inter), bOnly = sub(B, inter), Ac = sub(ONE, A), Bc = sub(ONE, B);
  var pAgB = isZero(B) ? null : div(inter, B), pBgA = isZero(A) ? null : div(inter, A);
  var indep = eq(inter, mul(A, B)), excl = isZero(inter);
  steps.push('Inputs: P(A) = ' + d(A) + ', P(B) = ' + d(B));
  if (model === 'ind') steps.push('Independent: P(A∩B) = P(A) × P(B) = ' + d(A) + ' × ' + d(B) + ' = ' + d(inter));
  else if (model === 'mut') steps.push('Mutually exclusive: P(A∩B) = 0');
  else if (model === 'cond-ba') steps.push('Dependent: P(A∩B) = P(A) × P(B | A) = ' + d(A) + ' × ' + d(X) + ' = ' + d(inter));
  else if (model === 'cond-ab') steps.push('Dependent: P(A∩B) = P(B) × P(A | B) = ' + d(B) + ' × ' + d(X) + ' = ' + d(inter));
  else steps.push('Given: P(A∩B) = ' + d(inter));
  steps.push('P(A′) = 1 − ' + d(A) + ' = ' + d(Ac) + ';  P(B′) = 1 − ' + d(B) + ' = ' + d(Bc));
  steps.push('P(A∪B) = P(A) + P(B) − P(A∩B) = ' + d(A) + ' + ' + d(B) + ' − ' + d(inter) + ' = ' + d(uni));
  steps.push('P(A△B) = P(A) + P(B) − 2 P(A∩B) = ' + d(A) + ' + ' + d(B) + ' − 2 × ' + d(inter) + ' = ' + d(xor));
  steps.push('P(neither) = 1 − P(A∪B) = 1 − ' + d(uni) + ' = ' + d(nei));
  steps.push('P(A only) = P(A) − P(A∩B) = ' + d(aOnly) + ';  P(B only) = P(B) − P(A∩B) = ' + d(bOnly));
  steps.push(pAgB ? 'P(A | B) = P(A∩B) ÷ P(B) = ' + d(inter) + ' ÷ ' + d(B) + ' = ' + d(pAgB) : 'P(A | B) is undefined because P(B) = 0');
  steps.push(pBgA ? 'P(B | A) = P(A∩B) ÷ P(A) = ' + d(inter) + ' ÷ ' + d(A) + ' = ' + d(pBgA) : 'P(B | A) is undefined because P(A) = 0');
  var regions = add(add(inter, aOnly), add(bOnly, nei));
  checks.push({ ok: [A, B, inter, uni, xor, nei, aOnly, bOnly].every(function (v) { return cmp(v, ZERO) >= 0 && cmp(v, ONE) <= 0; }), t: 'Every probability lies between 0 and 1' });
  checks.push({ ok: eq(regions, ONE), t: 'Four regions (A only, both, B only, neither) add to 1' });
  checks.push({ ok: eq(add(inter, add(aOnly, bOnly)), uni), t: 'P(A∪B) = A only + both + B only' });
  checks.push({ ok: eq(add(xor, mul(TWO, inter)), s), t: 'P(A△B) + 2 P(A∩B) = P(A) + P(B)' });
  checks.push({ ok: cmp(inter, lo) >= 0 && cmp(inter, hi) <= 0, t: 'P(A∩B) is within its possible range' });
  return { ok: true, A: A, B: B, Ac: Ac, Bc: Bc, inter: inter, uni: uni, xor: xor, nei: nei, aOnly: aOnly, bOnly: bOnly, pAgB: pAgB, pBgA: pBgA, indep: indep, excl: excl, steps: steps, checks: checks };
}

// ---- Several events
function multi(list, model, k) {
  var n = list.length;
  if (n < 1) return bad('Enter at least one probability');
  if (n > 40) return bad('Enter at most 40 events');
  if (k != null && (k < 0 || k > n)) return bad('k must be between 0 and ' + n);
  var dist = [], i, j, sum = ZERO, mean = ZERO, vr = ZERO, steps = [], checks = [];
  list.forEach(function (p) { sum = add(sum, p); mean = add(mean, p); vr = add(vr, mul(p, sub(ONE, p))); });
  if (model === 'mut') {
    if (cmp(sum, ONE) > 0) return bad('Mutually exclusive events cannot have probabilities adding to more than 1 (they add to ' + d(sum) + ')');
    for (i = 0; i <= n; i++) dist.push(ZERO);
    dist[0] = sub(ONE, sum); dist[1] = sum;
    vr = mul(sum, sub(ONE, sum));
    steps.push('Mutually exclusive: at most one event can occur, so P(at least one) = Σpᵢ = ' + d(sum));
    steps.push('P(none) = 1 − Σpᵢ = ' + d(dist[0]));
    steps.push(n > 1 ? 'P(all ' + n + ' occur) = 0 because two exclusive events cannot both happen' : 'P(all) = P(the one event) = ' + d(sum));
  } else {
    dist = [ONE];
    list.forEach(function (p) {
      var q = sub(ONE, p), nd = [];
      for (j = 0; j <= dist.length; j++) {
        var t = ZERO;
        if (j < dist.length) t = add(t, mul(dist[j], q));
        if (j > 0) t = add(t, mul(dist[j - 1], p));
        nd.push(t);
      }
      dist = nd;
    });
    steps.push('Independent: P(all ' + n + ') = ' + (n <= 6 ? list.map(d).join(' × ') : d(list[0]) + ' × ' + d(list[1]) + ' × … × ' + d(list[n - 1])) + ' = ' + d(dist[n]));
    steps.push('P(none) = ∏(1 − pᵢ) = ' + (n <= 6 ? list.map(function (p) { return d(sub(ONE, p)); }).join(' × ') : '…') + ' = ' + d(dist[0]));
    steps.push('P(at least one) = 1 − P(none) = 1 − ' + d(dist[0]) + ' = ' + d(sub(ONE, dist[0])));
    steps.push('P(exactly one) = Σ pᵢ ∏(1 − pⱼ), j ≠ i = ' + d(dist[1 <= n ? 1 : 0]));
  }
  var atLeastOne = sub(ONE, dist[0]);
  var total = dist.reduce(function (a, b) { return add(a, b); }, ZERO);
  var out = { ok: true, n: n, dist: dist, none: dist[0], all: dist[n], atLeastOne: atLeastOne, one: dist[1], mean: mean, variance: vr, sd: Math.sqrt(num(vr)), steps: steps, checks: checks, k: k };
  if (k != null) {
    out.exact = dist[k];
    out.atLeast = dist.slice(k).reduce(function (a, b) { return add(a, b); }, ZERO);
    out.atMost = dist.slice(0, k + 1).reduce(function (a, b) { return add(a, b); }, ZERO);
    steps.push('P(exactly ' + k + ') = ' + d(out.exact) + ';  P(at least ' + k + ') = ' + d(out.atLeast) + ';  P(at most ' + k + ') = ' + d(out.atMost));
  }
  steps.push('Expected number of events = Σpᵢ = ' + d(mean) + ';  variance = Σpᵢ(1 − pᵢ) = ' + d(vr));
  checks.push({ ok: eq(total, ONE), t: 'Probabilities of 0, 1, … ' + n + ' events add to 1' });
  checks.push({ ok: eq(add(dist[0], atLeastOne), ONE), t: 'P(none) + P(at least one) = 1' });
  var mm = ZERO; dist.forEach(function (p, c) { mm = add(mm, mul(p, R(c))); });
  checks.push({ ok: model === 'mut' ? eq(mm, mean) : eq(mm, mean), t: 'Mean of the count distribution = Σpᵢ' });
  return out;
}

// ---- Any-two solver (independent model, floating point)
var SKEYS = ['A', 'B', 'Ac', 'Bc', 'AB', 'AuB', 'AxB', 'N'];
var SNAME = { A: 'P(A)', B: 'P(B)', Ac: 'P(A′)', Bc: 'P(B′)', AB: 'P(A∩B)', AuB: 'P(A∪B)', AxB: 'P(A△B)', N: 'P(neither)' };
function allFrom(a, b) { var p = a * b; return { A: a, B: b, Ac: 1 - a, Bc: 1 - b, AB: p, AuB: a + b - p, AxB: a + b - 2 * p, N: (1 - a) * (1 - b) }; }
function solve(kn) {
  var keys = Object.keys(kn);
  if (keys.length !== 2) return bad('Enter exactly two values (you have entered ' + keys.length + ')');
  var i, a = null, b = null, sym = false, steps = [];
  for (i = 0; i < 2; i++) if (!(kn[keys[i]] >= 0 && kn[keys[i]] <= 1)) return bad(SNAME[keys[i]] + ' must be between 0 and 1');
  var inA = function (k) { return k === 'A' || k === 'Ac'; }, inB = function (k) { return k === 'B' || k === 'Bc'; };
  var aK = keys.filter(inA), bK = keys.filter(inB), oth = keys.filter(function (k) { return !inA(k) && !inB(k); });
  var val = function (k) { return (k === 'A' || k === 'B') ? kn[k] : 1 - kn[k]; };
  var coef = function (o, x) { // value = alpha + beta*y, x known
    if (o === 'AB') return [0, x];
    if (o === 'AuB') return [x, 1 - x];
    if (o === 'AxB') return [x, 1 - 2 * x];
    return [1 - x, -(1 - x)];
  };
  if (aK.length === 2) return bad('P(A) and P(A′) carry the same information. Enter a value for something else.');
  if (bK.length === 2) return bad('P(B) and P(B′) carry the same information. Enter a value for something else.');
  if (aK.length && bK.length) {
    a = val(aK[0]); b = val(bK[0]);
    steps.push('P(A) = ' + fmt(a) + ' and P(B) = ' + fmt(b) + ' follow directly from the two values entered');
  } else if (oth.length === 1 && (aK.length || bK.length)) {
    var known = aK.length ? 'A' : 'B', x = val(aK.length ? aK[0] : bK[0]), o = oth[0], c = coef(o, x), v = kn[o];
    if (Math.abs(c[1]) < 1e-12) return bad(SNAME[o] + ' does not depend on the other event when P(' + known + ') = ' + fmt(x) + ', so the other probability cannot be found');
    var y = (v - c[0]) / c[1];
    steps.push('P(' + known + ') = ' + fmt(x) + ' from the value entered');
    steps.push(SNAME[o] + ' = ' + fmt(c[0]) + ' + ' + fmt(c[1]) + ' × P(' + (known === 'A' ? 'B' : 'A') + ')  gives  P(' + (known === 'A' ? 'B' : 'A') + ') = (' + fmt(v) + ' − ' + fmt(c[0]) + ') ÷ ' + fmt(c[1]) + ' = ' + fmt(y));
    if (known === 'A') { a = x; b = y; } else { b = x; a = y; }
  } else if (oth.length === 2) {
    var L = { AB: [0, 1, 0], AuB: [1, -1, 0], AxB: [1, -2, 0], N: [-1, 1, 1] };
    var c1 = L[oth[0]], c2 = L[oth[1]], r1 = kn[oth[0]] - c1[2], r2 = kn[oth[1]] - c2[2];
    var det = c1[0] * c2[1] - c2[0] * c1[1];
    if (Math.abs(det) < 1e-12) return bad(SNAME[oth[0]] + ' and ' + SNAME[oth[1]] + ' are complements of each other, so together they do not fix P(A) and P(B)');
    var s = (r1 * c2[1] - r2 * c1[1]) / det, p = (c1[0] * r2 - c2[0] * r1) / det, disc = s * s - 4 * p;
    steps.push('Let s = P(A) + P(B) and p = P(A) P(B). The two values give s = ' + fmt(s) + ' and p = ' + fmt(p));
    if (disc < -1e-12) return bad('No real probabilities fit these two values under the independent model');
    disc = Math.max(0, disc);
    a = (s + Math.sqrt(disc)) / 2; b = (s - Math.sqrt(disc)) / 2; sym = disc > 1e-12;
    steps.push('P(A) and P(B) are the roots of t² − s t + p = 0: ' + fmt(a) + ' and ' + fmt(b));
  } else return bad('Could not combine these two values');
  var tol = 1e-9;
  if (a < -tol || a > 1 + tol || b < -tol || b > 1 + tol || !isFinite(a) || !isFinite(b)) return bad('These values cannot both hold: the solution would need a probability outside 0 to 1 (P(A) = ' + fmt(a) + ', P(B) = ' + fmt(b) + ')');
  a = Math.min(1, Math.max(0, a)); b = Math.min(1, Math.max(0, b));
  var all = allFrom(a, b), checks = [];
  keys.forEach(function (k) { checks.push({ ok: Math.abs(all[k] - kn[k]) <= 1e-9 * Math.max(1, Math.abs(kn[k])), t: 'Recomputed ' + SNAME[k] + ' = ' + fmt(all[k]) + ' matches the value entered' }); });
  checks.push({ ok: Math.abs(all.AB + (all.A - all.AB) + (all.B - all.AB) + all.N - 1) < 1e-12, t: 'Four regions add to 1' });
  checks.push({ ok: Math.abs(all.AuB - (all.A + all.B - all.AB)) < 1e-12, t: 'P(A∪B) = P(A) + P(B) − P(A∩B)' });
  steps.push('P(A∩B) = P(A) P(B) = ' + fmt(all.AB) + ';  P(A∪B) = ' + fmt(all.AuB) + ';  P(A△B) = ' + fmt(all.AxB) + ';  P(neither) = ' + fmt(all.N));
  return { ok: true, vals: all, known: keys, sym: sym, steps: steps, checks: checks };
}

root.ProbEvents = { R: R, ZERO: ZERO, ONE: ONE, add: add, sub: sub, mul: mul, div: div, cmp: cmp, eq: eq, num: num, fmt: fmt, pct: pct, frac: frac, decStr: decStr, parseProb: parseProb, basic: basic, two: two, multi: multi, solve: solve, SKEYS: SKEYS, SNAME: SNAME };
})(typeof window !== 'undefined' ? window : globalThis);
