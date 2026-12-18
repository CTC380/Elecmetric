// Elecmetric Probability & Distribution Analysis Suite
// prob-mode-06-combinations-permutations engine: DOM-free and self-contained (includes the shared exact-fraction core).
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

// ===== Mode 06: counting and probability from counting =====
var LN10 = Math.LN10, CAP = 100000, PCAP = 3000;
function lnFact(n) {
  if (n < 2) return 0;
  var i, s = 0;
  if (n <= 60) { for (i = 2; i <= n; i++) s += Math.log(i); return s; }
  var x = n;
  return (x + 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * x) - 1 / (360 * x * x * x) + 1 / (1260 * Math.pow(x, 5)) - 1 / (1680 * Math.pow(x, 7));
}
var sv = { n: 1, ps: [] };
function primesUpTo(n) {
  if (sv.n < n) {
    var m = Math.max(n, 2 * sv.n), s = new Uint8Array(m + 1), ps = [], i, j;
    for (i = 2; i <= m; i++) { if (!s[i]) { ps.push(i); for (j = i * i; j <= m; j += i) s[j] = 1; } }
    sv = { n: m, ps: ps };
  }
  var out = [], k; for (k = 0; k < sv.ps.length && sv.ps[k] <= n; k++) out.push(sv.ps[k]); return out;
}
function legendre(n, p) { var e = 0; while (n > 0) { n = Math.floor(n / p); e += n; } return e; }
function prodTree(a) { if (!a.length) return 1n; var i, nx; while (a.length > 1) { nx = []; for (i = 0; i < a.length; i += 2) nx.push(i + 1 < a.length ? a[i] * a[i + 1] : a[i]); a = nx; } return a[0]; }
function bigFromFact(plus, minus) {
  var mx = 2, i, k; plus.concat(minus).forEach(function (v) { if (v > mx) mx = v; });
  var ps = primesUpTo(mx), fac = [];
  for (k = 0; k < ps.length; k++) {
    var p = ps[k], e = 0;
    for (i = 0; i < plus.length; i++) e += legendre(plus[i], p);
    for (i = 0; i < minus.length; i++) e -= legendre(minus[i], p);
    if (e < 0) throw new Error('not an integer');
    if (e > 0) fac.push(e === 1 ? big(p) : big(p) ** big(e));
  }
  return prodTree(fac);
}
function lnCount(kind, n, r) {
  switch (kind) {
    case 'perm': return lnFact(n) - lnFact(n - r);
    case 'permRep': return r * Math.log(n);
    case 'comb': return lnFact(n) - lnFact(r) - lnFact(n - r);
    case 'combRep': return lnFact(n + r - 1) - lnFact(r) - lnFact(n - 1);
    case 'fact': return lnFact(n);
  }
}
function exactOf(kind, n, r) {
  switch (kind) {
    case 'perm': return bigFromFact([n], [n - r]);
    case 'permRep': return big(n) ** big(r);
    case 'comb': return bigFromFact([n], [r, n - r]);
    case 'combRep': return bigFromFact([n + r - 1], [r, n - 1]);
    case 'fact': return bigFromFact([n], []);
  }
}
// returns {exact: BigInt | null, l10: log10 of the value (−Infinity for 0)}
function count(kind, n, r) {
  r = r || 0;
  if (kind === 'perm' || kind === 'comb') { if (r > n) return { exact: 0n, l10: -Infinity }; }
  if (kind === 'permRep') { if (r === 0) return { exact: 1n, l10: 0 }; if (n === 0) return { exact: 0n, l10: -Infinity }; if (n === 1) return { exact: 1n, l10: 0 }; }
  if (kind === 'combRep') { if (r === 0) return { exact: 1n, l10: 0 }; if (n === 0) return { exact: 0n, l10: -Infinity }; }
  var l10 = lnCount(kind, n, r) / LN10;
  var big_ = Math.max(n, n + r);
  if (l10 <= CAP && big_ <= 2500000) { var e = exactOf(kind, n, r); return { exact: e, l10: e === 0n ? -Infinity : (e.toString().length > 15 ? (e.toString().length - 1) + Math.log10(Number('0.' + e.toString().slice(0, 15)) * 10) - 0 : Math.log10(Number(e))) }; }
  return { exact: null, l10: l10 };
}
function digitsOf(c) { return c.exact !== null ? (c.exact === 0n ? 1 : c.exact.toString().length) : Math.floor(c.l10) + 1; }
function groupDigits(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function sci(c) {
  if (c.exact !== null) { var s = c.exact.toString(); if (s.length <= 6) return s; return s[0] + '.' + s.slice(1, 6) + ' × 10^' + (s.length - 1); }
  var f = Math.floor(c.l10), m = Math.pow(10, c.l10 - f);
  return '≈ ' + m.toPrecision(5) + ' × 10^' + f;
}
function shortText(c) { if (c.exact !== null) { var s = c.exact.toString(); return s.length <= 16 ? groupDigits(s) : sci(c) + '  (' + s.length + ' digits)'; } return sci(c) + '  (≈ ' + digitsOf(c) + ' digits)'; }

function parseNat(txt, max, name) {
  var t = String(txt == null ? '' : txt).trim().replace(/[,_\s]/g, '');
  if (t === '') return { empty: true };
  if (!/^\d+$/.test(t)) return { err: name + ' must be a whole number, 0 or more' };
  if (t.length > 12) return { err: name + ' is too large' };
  var v = Number(t); if (v > max) return { err: name + ' must be at most ' + max.toLocaleString('en-US') };
  return { v: v };
}
function parseBigNat(txt, name) {
  var t = String(txt == null ? '' : txt).trim().replace(/[,_\s]/g, '');
  if (t === '') return { empty: true };
  if (!/^\d+$/.test(t)) return { err: name + ' must be a whole number, 0 or more' };
  if (t.length > PCAP) return { err: name + ' has more than ' + PCAP + ' digits' };
  return { b: big(t) };
}

var RULES = {
  perm: { order: true, rep: false, name: 'Permutation', sym: 'ⁿPᵣ', formula: 'n! ÷ (n − r)!', desc: 'order matters, no repetition (without replacement)' },
  permRep: { order: true, rep: true, name: 'Arrangement with repetition', sym: 'nʳ', formula: 'nʳ', desc: 'order matters, repetition allowed (with replacement)' },
  comb: { order: false, rep: false, name: 'Combination', sym: 'ⁿCᵣ', formula: 'n! ÷ (r! (n − r)!)', desc: 'order does not matter, no repetition (without replacement)' },
  combRep: { order: false, rep: true, name: 'Combination with repetition', sym: 'ⁿ⁺ʳ⁻¹Cᵣ', formula: '(n + r − 1)! ÷ (r! (n − 1)!)', desc: 'order does not matter, repetition allowed (with replacement)' }
};
function kindOf(order, rep) { return order ? (rep ? 'permRep' : 'perm') : (rep ? 'combRep' : 'comb'); }
function product(from, steps) { var a = [], i; for (i = 0; i < steps; i++) a.push(from - i); return a; }

// ---- brute-force enumeration (small sample spaces)
function enumerate(kind, n, r, limit) {
  var out = [], cur = [], total = 0, truncated = false, used = [], i;
  function rec(start) {
    if (truncated) return;
    if (cur.length === r) { total++; if (out.length < limit) out.push(cur.slice()); else truncated = true; return; }
    var from = (kind === 'comb' || kind === 'combRep') ? start : 0;
    for (var x = from; x < n; x++) {
      if ((kind === 'perm') && used[x]) continue;
      if (kind === 'perm') used[x] = true;
      cur.push(x); rec(kind === 'comb' ? x + 1 : x); cur.pop();
      if (kind === 'perm') used[x] = false;
      if (truncated) return;
    }
  }
  rec(0);
  return { list: out, truncated: truncated, shown: out.length };
}
function countByEnum(kind, n, r, K, cap) {
  // counts ordered sequences (perm / permRep) by number of special items (items 0..K-1)
  var by = [], i, total = 0, used = [], leaves = 0;
  for (i = 0; i <= r; i++) by.push(0);
  var tooBig = false;
  function rec(depth, sp) {
    if (tooBig) return;
    if (depth === r) { by[sp]++; total++; if (++leaves > cap) tooBig = true; return; }
    for (var x = 0; x < n; x++) {
      if (kind === 'perm' && used[x]) continue;
      if (kind === 'perm') used[x] = true;
      rec(depth + 1, sp + (x < K ? 1 : 0));
      if (kind === 'perm') used[x] = false;
      if (tooBig) return;
    }
  }
  rec(0, 0);
  return tooBig ? null : { by: by, total: total };
}
function lnComb(n, k) { return k < 0 || k > n ? -Infinity : lnFact(n) - lnFact(k) - lnFact(n - k); }
function cmb(n, k) { return (k < 0 || k > n) ? 0n : bigFromFact([n], [k, n - k]); }
function ratOf(f, t) { return R(f, t); }

// ---- probability scenarios
function probSelect(n, K, r, k, ev, rule) {
  if (K > n) return bad('The number of special items K cannot be larger than the population n');
  if (rule === 'without' && r > n) return bad('Without replacement you cannot draw more items (r = ' + r + ') than there are (n = ' + n + ')');
  if (k > r) return bad('The target number k cannot be larger than the number drawn r');
  var l10tot = rule === 'without' ? lnComb(n, r) / LN10 : r * Math.log10(Math.max(n, 1));
  if (l10tot > PCAP) return bad('The sample space has more than ' + PCAP.toLocaleString('en-US') + ' digits, too large for exact counting here. For large populations use the Discrete Distributions mode (hypergeometric or binomial).');
  var steps = [], checks = [], jlo, jhi, j;
  if (ev === 'eq') { jlo = k; jhi = k; } else if (ev === 'ge') { jlo = k; jhi = r; } else { jlo = 0; jhi = k; }
  function favFor(jj, rl) {
    if (rl === 'without') { if (jj > K || r - jj > n - K || jj < 0 || r - jj < 0) return 0n; return cmb(K, jj) * cmb(n - K, r - jj); }
    if (jj > r || jj < 0) return 0n;
    return cmb(r, jj) * (big(K) ** big(jj)) * (big(n - K) ** big(r - jj));
  }
  function totFor(rl) { return rl === 'without' ? cmb(n, r) : big(n) ** big(r); }
  function solve(rl) {
    var total = totFor(rl), fav = 0n, perJ = [];
    for (j = 0; j <= r; j++) perJ.push(favFor(j, rl));
    for (j = jlo; j <= jhi; j++) fav += perJ[j];
    return { total: total, fav: fav, perJ: perJ, rat: total === 0n ? null : ratOf(fav, total) };
  }
  var main = solve(rule);
  var evTxt = ev === 'eq' ? 'exactly ' + k : ev === 'ge' ? 'at least ' + k : 'at most ' + k;
  steps.push(rule === 'without' ? 'Rule: ' + r + ' items drawn WITHOUT replacement from ' + n + ' (' + K + ' special). Order is irrelevant to the event, so count unordered selections: sample space = C(' + n + ', ' + r + ') = ' + groupDigits(main.total.toString().length > 40 ? sci({ exact: main.total }) : main.total.toString()) :
    'Rule: ' + r + ' items drawn WITH replacement from ' + n + ' (' + K + ' special). The equally likely outcomes are ORDERED sequences: sample space = n^r = ' + n + '^' + r + ' = ' + (main.total.toString().length > 40 ? sci({ exact: main.total }) : groupDigits(main.total.toString())));
  var one = function (jj) { return rule === 'without' ? 'C(' + K + ', ' + jj + ') × C(' + (n - K) + ', ' + (r - jj) + ')' : 'C(' + r + ', ' + jj + ') × ' + K + '^' + jj + ' × ' + (n - K) + '^' + (r - jj); };
  if (jlo === jhi) steps.push('Favourable outcomes (' + evTxt + ' special): ' + one(jlo) + ' = ' + (main.fav.toString().length > 40 ? sci({ exact: main.fav }) : groupDigits(main.fav.toString())));
  else steps.push('Favourable outcomes (' + evTxt + ' special) = sum over j = ' + jlo + ' to ' + jhi + ' of ' + one('j') + ' = ' + (main.fav.toString().length > 40 ? sci({ exact: main.fav }) : groupDigits(main.fav.toString())));
  if (main.total === 0n) return bad('The sample space is empty for these values');
  steps.push('Probability = favourable ÷ total = ' + fmt(num(main.rat)) + (frac(main.rat) ? ' = ' + frac(main.rat) : '') + ' = ' + pct(main.rat));
  var other = rule === 'without' ? 'with' : 'without';
  var oth = null;
  if (!(other === 'without' && r > n)) { var l10o = other === 'without' ? lnComb(n, r) / LN10 : r * Math.log10(Math.max(n, 1)); if (l10o <= PCAP) oth = solve(other); }
  if (oth && oth.rat) steps.push('For comparison, ' + other + ' replacement the same event has probability ' + fmt(num(oth.rat)) + ': the replacement rule changes the sample space and the answer');
  // verification
  var sumAll = main.perJ.reduce(function (a, b) { return a + b; }, 0n);
  checks.push({ ok: sumAll === main.total, t: 'The favourable counts for k = 0 … r add up to the whole sample space' });
  checks.push({ ok: cmp(main.rat, ZERO) >= 0 && cmp(main.rat, ONE) <= 0, t: 'The probability lies between 0 and 1' });
  var tot = rule === 'without' ? count('perm', n, r) : count('permRep', n, r);
  if (tot.exact !== null && tot.exact <= 200000n) {
    var en = countByEnum(rule === 'without' ? 'perm' : 'permRep', n, r, K, 200000);
    if (en) {
      var fo = 0n; for (j = jlo; j <= jhi; j++) fo += big(en.by[j]);
      checks.push({ ok: eq(ratOf(fo, big(en.total)), main.rat), t: 'Brute-force listing of all ' + en.total.toLocaleString('en-US') + ' ordered outcomes gives the same probability' });
    }
  }
  return { ok: true, total: main.total, fav: main.fav, rat: main.rat, steps: steps, checks: checks, other: oth && oth.rat ? { rule: other, rat: oth.rat } : null, evTxt: evTxt, perJ: main.perJ };
}
function probSeq(n, r, rule, target) {
  if (rule === 'without' && r > n) return bad('Without replacement you cannot draw more items (r = ' + r + ') than there are (n = ' + n + ')');
  if (target === 'set' && r > n) return bad('A specific set of ' + r + ' different items needs n ≥ r');
  var l10 = rule === 'without' ? lnCount('perm', n, r) / LN10 : r * Math.log10(Math.max(n, 1));
  if (l10 > PCAP) return bad('The sample space has more than ' + PCAP.toLocaleString('en-US') + ' digits, too large for exact counting here.');
  var steps = [], checks = [], total = rule === 'without' ? count('perm', n, r).exact : big(n) ** big(r);
  if (total === 0n) return bad('The sample space is empty for these values');
  var fav = target === 'ordered' ? 1n : bigFromFact([r], []);
  var rat = ratOf(fav, total);
  steps.push('Rule: ' + r + ' draws ' + (rule === 'without' ? 'WITHOUT replacement' : 'WITH replacement') + ' from ' + n + ' distinct items, and ORDER MATTERS, so the equally likely outcomes are ordered sequences.');
  steps.push('Sample space = ' + (rule === 'without' ? 'ⁿPᵣ = ' + n + '!/(' + (n - r) + ')!' : 'n^r = ' + n + '^' + r) + ' = ' + (total.toString().length > 40 ? sci({ exact: total }) : groupDigits(total.toString())));
  steps.push(target === 'ordered' ? 'Favourable outcomes: exactly one specific ordered sequence = 1' : 'Favourable outcomes: the r = ' + r + ' chosen items in any order = r! = ' + groupDigits(fav.toString().length > 40 ? sci({ exact: fav }) : fav.toString()));
  steps.push('Probability = ' + fmt(num(rat)) + (frac(rat) ? ' = ' + frac(rat) : '') + ' = ' + pct(rat));
  if (rule === 'without' && target === 'set') { var cc = count('comb', n, r); if (cc.exact !== null) checks.push({ ok: eq(rat, ratOf(1n, cc.exact)), t: 'Equals 1 ÷ C(n, r): the unordered view gives the same probability' }); }
  var en = total <= 200000n ? enumerate(rule === 'without' ? 'perm' : 'permRep', n, r, 1) : null;
  if (en) { var c2 = 0, tot2 = 0; var t2 = countByEnum(rule === 'without' ? 'perm' : 'permRep', n, r, 0, 200000); if (t2) checks.push({ ok: big(t2.total) === total, t: 'Brute-force listing finds exactly ' + t2.total.toLocaleString('en-US') + ' ordered outcomes, matching the formula' }); }
  checks.push({ ok: cmp(rat, ZERO) > 0 && cmp(rat, ONE) <= 0, t: 'The probability lies between 0 and 1' });
  return { ok: true, total: total, fav: fav, rat: rat, steps: steps, checks: checks };
}
function probBirthday(n, r) {
  if (n < 1) return bad('There must be at least one possible value (n ≥ 1)');
  var l10 = r * Math.log10(n); if (l10 > PCAP) return bad('The sample space has more than ' + PCAP.toLocaleString('en-US') + ' digits, too large for exact counting here.');
  var total = big(n) ** big(r), distinct = r > n ? 0n : bigFromFact([n], [n - r]);
  var pd = ratOf(distinct, total), pr = sub(ONE, pd), steps = [], checks = [];
  steps.push('Each of the ' + r + ' draws is made WITH replacement from ' + n + ' possible values, and order matters: sample space = n^r = ' + n + '^' + r + ' = ' + (total.toString().length > 40 ? sci({ exact: total }) : groupDigits(total.toString())));
  steps.push('All draws different: ⁿPᵣ = ' + (r > n ? '0, because r > n forces a repeat (pigeonhole principle)' : n + '!/(' + (n - r) + ')! = ' + (distinct.toString().length > 40 ? sci({ exact: distinct }) : groupDigits(distinct.toString()))));
  steps.push('P(all different) = ⁿPᵣ ÷ n^r = ' + fmt(num(pd)) + ';  P(at least one repeat) = 1 − ' + fmt(num(pd)) + ' = ' + fmt(num(pr)));
  var p = 1, i, firstHalf = null;
  for (i = 1; i <= n + 1 && i < 100000; i++) { p *= (n - i + 1) / n; if (n - i + 1 <= 0) p = 0; if (1 - p >= 0.5) { firstHalf = i; break; } }
  if (firstHalf) steps.push('A repeat becomes more likely than not once r reaches ' + firstHalf + ' draws');
  if (total <= 200000n) { var en = countByEnum('permRep', n, r, 0, 200000), en2 = countByEnum('perm', n, r, 0, 200000); if (en && r <= n && en2) checks.push({ ok: big(en2.total) === distinct && big(en.total) === total, t: 'Brute-force listing confirms ' + en.total.toLocaleString('en-US') + ' outcomes and ' + en2.total.toLocaleString('en-US') + ' with no repeat' }); }
  checks.push({ ok: eq(add(pd, pr), ONE), t: 'P(all different) + P(at least one repeat) = 1' });
  return { ok: true, total: total, fav: distinct, pd: pd, pr: pr, rat: pr, firstHalf: firstHalf, steps: steps, checks: checks };
}
function probDirect(F, T) {
  if (T === 0n) return bad('The total number of outcomes must be at least 1');
  if (F > T) return bad('The favourable count cannot exceed the total count');
  var rat = ratOf(F, T), steps = [], checks = [];
  steps.push('Probability = favourable ÷ total = ' + groupDigits(F.toString().length > 40 ? sci({ exact: F }) : F.toString()) + ' ÷ ' + groupDigits(T.toString().length > 40 ? sci({ exact: T }) : T.toString()) + ' = ' + fmt(num(rat)) + (frac(rat) ? ' = ' + frac(rat) : ''));
  steps.push('This is valid only if every outcome in the total is equally likely. Check the counting rule (order, replacement) that produced your two counts.');
  checks.push({ ok: cmp(rat, ZERO) >= 0 && cmp(rat, ONE) <= 0, t: 'The probability lies between 0 and 1' });
  checks.push({ ok: eq(sub(ONE, rat), ratOf(T - F, T)), t: 'P(event) + P(not event) = 1 using exact counts' });
  return { ok: true, total: T, fav: F, rat: rat, steps: steps, checks: checks };
}

// ---- counting core with explanation and checks
function counting(order, rep, n, r) {
  var kind = kindOf(order, rep);
  if (!rep && r > n) return bad('Without repetition you cannot choose more items (r = ' + r + ') than there are (n = ' + n + '). Allow repetition if items can be used again.');
  var all = {}; ['perm', 'permRep', 'comb', 'combRep'].forEach(function (k) { all[k] = count(k, n, r); });
  var sel = all[kind], steps = [], checks = [];
  steps.push('Your choices: order ' + (order ? 'MATTERS' : 'does NOT matter') + ', repetition ' + (rep ? 'IS allowed (with replacement)' : 'is NOT allowed (without replacement)') + '  →  ' + RULES[kind].name + ' ' + RULES[kind].sym + ' = ' + RULES[kind].formula);
  var expand = '';
  if (kind === 'perm') { if (r === 0) expand = 'Choosing 0 items can be done in exactly 1 way'; else if (r <= 12) expand = 'ⁿPᵣ = ' + product(n, r).join(' × ') + ' = ' + shortText(sel); else expand = 'ⁿPᵣ = n × (n − 1) × … × (n − r + 1) = ' + shortText(sel); }
  if (kind === 'permRep') { expand = r === 0 ? 'Choosing 0 items can be done in exactly 1 way' : (r <= 12 ? 'nʳ = ' + Array(r).fill(n).join(' × ') + ' = ' + shortText(sel) : 'nʳ = ' + n + '^' + r + ' = ' + shortText(sel)); }
  if (kind === 'comb') { var kk = Math.min(r, n - r); if (kk === 0) expand = 'ⁿCᵣ = 1 (only one way to choose none, or all, of the items)'; else if (kk <= 10) expand = 'ⁿCᵣ = (' + product(n, kk).join(' × ') + ') ÷ (' + product(kk, kk).join(' × ') + ') = ' + shortText(sel) + '  (using the smaller of r and n − r)'; else expand = 'ⁿCᵣ = n! ÷ (r! (n − r)!) = ' + shortText(sel); }
  if (kind === 'combRep') { expand = 'Multiset count = C(n + r − 1, r) = C(' + (n + r - 1) + ', ' + r + ') = ' + shortText(sel); }
  steps.push(expand);
  if (!rep && n >= r) steps.push('Link between the two: ⁿPᵣ = ⁿCᵣ × r!. Each unordered selection can be arranged in r! = ' + (r <= 20 ? groupDigits(String(factSmall(r))) : 'r!') + ' orders.');
  if (rep) steps.push('With repetition an item may be chosen again, so r can exceed n and the counts are larger than without repetition.');
  // checks
  if (all.perm.exact !== null && all.comb.exact !== null && r <= n) checks.push({ ok: all.perm.exact === all.comb.exact * bigFromFact([r], []), t: 'ⁿPᵣ = ⁿCᵣ × r!' });
  if (all.comb.exact !== null && r <= n && n - r <= 2500000) { var c2 = count('comb', n, n - r); if (c2.exact !== null) checks.push({ ok: c2.exact === all.comb.exact, t: 'Symmetry: ⁿCᵣ = ⁿC(n − r)' }); }
  if (all.comb.exact !== null && n >= 1 && r >= 1 && r <= n - 1 && n <= 5000) { var a = count('comb', n - 1, r - 1).exact, b = count('comb', n - 1, r).exact; if (a !== null && b !== null) checks.push({ ok: a + b === all.comb.exact, t: "Pascal's rule: ⁿCᵣ = ⁿ⁻¹Cᵣ₋₁ + ⁿ⁻¹Cᵣ" }); }
  if (sel.exact !== null && sel.exact <= 300000n) { var en = enumerate(kind, n, r, 1); var ec = countAll(kind, n, r); checks.push({ ok: big(ec) === sel.exact, t: 'Brute-force listing finds exactly ' + ec.toLocaleString('en-US') + ' outcomes, matching the formula' }); }
  if (sel.exact === null) checks.push({ ok: true, t: 'Value is too large to list exactly; shown as a high-precision logarithmic approximation' });
  return { ok: true, kind: kind, all: all, sel: sel, steps: steps, checks: checks };
}
function factSmall(r) { var x = 1, i; for (i = 2; i <= r; i++) x *= i; return x; }
function countAll(kind, n, r) {
  var c = 0, used = [];
  function rec(d, start) {
    if (d === r) { c++; return; }
    var from = (kind === 'comb' || kind === 'combRep') ? start : 0;
    for (var x = from; x < n; x++) { if (kind === 'perm' && used[x]) continue; if (kind === 'perm') used[x] = true; rec(d + 1, kind === 'comb' ? x + 1 : x); if (kind === 'perm') used[x] = false; }
  }
  rec(0, 0); return c;
}
// ---- factorial
function trailingZeros(n) { return legendre(n, 5); }
function factorial(n) {
  var c = count('fact', n, 0), steps = [], checks = [], tz = trailingZeros(n);
  var l10 = lnFact(n) / LN10, st = n >= 1 ? Math.exp(0.5 * Math.log(2 * Math.PI * n) + n * (Math.log(n) - 1)) : 1;
  steps.push(n === 0 ? '0! = 1 by definition (there is exactly one way to arrange nothing)' : 'n! = n × (n − 1) × … × 2 × 1' + (n <= 15 ? ' = ' + product(n, n).join(' × ') + ' = ' + shortText(c) : ' = ' + shortText(c)));
  steps.push('Digits: ' + groupDigits(String(digitsOf(c))) + ';  trailing zeros: ' + groupDigits(String(tz)) + ' (the number of factors of 5 in 1 × 2 × … × n)');
  if (n >= 10) steps.push("Stirling's approximation √(2πn) (n/e)ⁿ has relative error about 1/(12n) = " + fmt(1 / (12 * n)) + '; ln(n!) = ' + fmt(lnFact(n)) + ', log₁₀(n!) = ' + fmt(l10));
  if (c.exact !== null && n >= 1) {
    checks.push({ ok: c.exact === big(n) * count('fact', n - 1, 0).exact, t: 'n! = n × (n − 1)!' });
    checks.push({ ok: c.exact.toString().length === Math.floor(l10 + 1e-9) + 1 || Math.abs(l10 - Math.floor(l10)) < 1e-9 || n < 2, t: 'Digit count agrees with the logarithm of n!' });
    var s = c.exact.toString(), z = 0; while (s[s.length - 1 - z] === '0') z++;
    checks.push({ ok: z === tz, t: 'Trailing zeros counted directly equal the Legendre count (' + tz + ')' });
  } else if (n === 0) checks.push({ ok: c.exact === 1n, t: '0! = 1' });
  // derangements
  var der = null;
  if (n <= 3000) { var d0 = 1n, d1 = 0n, i; if (n === 0) der = 1n; else { for (i = 2; i <= n; i++) { var d2 = big(i - 1) * (d1 + d0); d0 = d1; d1 = d2; } der = n === 1 ? 0n : d1; } }
  return { ok: true, c: c, tz: tz, l10: l10, stirling: st, der: der, steps: steps, checks: checks };
}
function arrangements(counts) {
  var tot = counts.reduce(function (a, b) { return a + b; }, 0), steps = [], checks = [];
  if (tot < 1) return bad('Enter at least one item');
  if (tot > 2500000) return bad('Too many items (limit 2,500,000)');
  var l10 = (lnFact(tot) - counts.reduce(function (a, b) { return a + lnFact(b); }, 0)) / LN10, c;
  if (l10 <= CAP) { var e = bigFromFact([tot], counts.slice()); c = { exact: e, l10: Math.log10(Number('0.' + e.toString().slice(0, 15)) * 10) + e.toString().length - 1 }; } else c = { exact: null, l10: l10 };
  steps.push('Total items N = ' + counts.join(' + ') + ' = ' + tot);
  steps.push('Distinct arrangements = N! ÷ (n₁! × n₂! × …) = ' + tot + '! ÷ (' + counts.map(function (x) { return x + '!'; }).join(' × ') + ') = ' + shortText(c));
  steps.push('If all N items were different there would be N! = ' + shortText(count('fact', tot, 0)) + ' orders; dividing by each group’s k! removes the orders that only swap identical items.');
  if (c.exact !== null && tot <= 9) { var seen = {}, items = [], gi = 0; counts.forEach(function (k, g) { for (var i = 0; i < k; i++) items.push(g); }); var cnt = 0; (function perm(arr, d) { if (d === arr.length) { var key = arr.join(''); if (!seen[key]) { seen[key] = 1; cnt++; } return; } for (var i = d; i < arr.length; i++) { var a = arr.slice(); var t = a[d]; a[d] = a[i]; a[i] = t; perm(a, d + 1); } })(items, 0); checks.push({ ok: big(cnt) === c.exact, t: 'Brute-force listing of all orders finds ' + cnt + ' distinct arrangements' }); }
  if (counts.length === 1 && c.exact !== null) checks.push({ ok: c.exact === 1n, t: 'All items identical gives exactly 1 arrangement' });
  if (c.exact !== null) checks.push({ ok: c.exact <= (count('fact', tot, 0).exact || c.exact), t: 'Never more than N! (the all-different case)' });
  return { ok: true, total: tot, c: c, steps: steps, checks: checks };
}
function listOutcomes(kind, n, r, limit) { var e = enumerate(kind, n, r, limit); return e; }
root.ProbCount = { R: R, ZERO: ZERO, ONE: ONE, add: add, sub: sub, mul: mul, div: div, cmp: cmp, eq: eq, num: num, fmt: fmt, pct: pct, frac: frac, count: count, digitsOf: digitsOf, groupDigits: groupDigits, sci: sci, shortText: shortText, parseNat: parseNat, parseBigNat: parseBigNat, RULES: RULES, kindOf: kindOf, counting: counting, factorial: factorial, arrangements: arrangements, probSelect: probSelect, probSeq: probSeq, probBirthday: probBirthday, probDirect: probDirect, listOutcomes: listOutcomes, lnFact: lnFact, bigFromFact: bigFromFact, countByEnum: countByEnum };
})(typeof window !== 'undefined' ? window : globalThis);
