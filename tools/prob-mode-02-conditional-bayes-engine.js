// Elecmetric Probability & Distribution Analysis Suite
// prob-mode-02-conditional-bayes engine: DOM-free and self-contained (includes the shared exact-fraction core).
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

// ---- Conditional probability
function cond(mode, v) {
  var steps = [], checks = [], rows = [], cards = [], q, I = v.I, A = v.A, B = v.B;
  function chk(c, t) { checks.push({ ok: c, t: t }); }
  var inR = function (x) { return cmp(x, ZERO) >= 0 && cmp(x, ONE) <= 0; };
  if (mode === 'a' || mode === 'b') {
    var den = mode === 'a' ? B : A, dn = mode === 'a' ? 'P(B)' : 'P(A)', tn = mode === 'a' ? 'P(A | B)' : 'P(B | A)', cn = mode === 'a' ? 'P(A′ | B)' : 'P(B′ | A)';
    if (isZero(den)) return bad(tn + ' is undefined because ' + dn + ' = 0');
    if (cmp(I, den) > 0) return bad('P(A∩B) cannot exceed ' + dn + ' (' + d(I) + ' is more than ' + d(den) + ')');
    q = div(I, den);
    steps.push(tn + ' = P(A∩B) ÷ ' + dn + ' = ' + d(I) + ' ÷ ' + d(den) + ' = ' + d(q));
    steps.push(cn + ' = 1 − ' + tn + ' = ' + d(sub(ONE, q)));
    rows = [['P(A∩B)', I], [dn, den], [tn, q], [cn, sub(ONE, q)]];
    cards = [[tn, q, 1], [cn, sub(ONE, q)]];
    chk(inR(q), tn + ' lies between 0 and 1');
    chk(eq(mul(q, den), I), tn + ' × ' + dn + ' gives back P(A∩B)');
    chk(eq(add(q, sub(ONE, q)), ONE), tn + ' + ' + cn + ' = 1');
  } else if (mode === 'c') {
    var Q = v.Q, J = mul(A, Q);
    steps.push('P(A∩B) = P(A) × P(B | A) = ' + d(A) + ' × ' + d(Q) + ' = ' + d(J));
    steps.push('P(A and not B) = P(A) × (1 − P(B | A)) = ' + d(A) + ' × ' + d(sub(ONE, Q)) + ' = ' + d(mul(A, sub(ONE, Q))));
    if (isZero(A)) steps.push('Note: with P(A) = 0, P(B | A) is not defined by the data; the product is 0 whatever value is entered.');
    rows = [['P(A)', A], ['P(B | A)', Q], ['P(A∩B)', J], ['P(A and not B)', mul(A, sub(ONE, Q))]];
    cards = [['P(A∩B)', J, 1], ['P(A and not B)', mul(A, sub(ONE, Q))]];
    chk(inR(J), 'P(A∩B) lies between 0 and 1');
    chk(cmp(J, A) <= 0, 'P(A∩B) does not exceed P(A)');
    chk(eq(add(J, mul(A, sub(ONE, Q))), A), 'P(A∩B) + P(A and not B) = P(A)');
  } else {
    var lo = sub(add(A, B), ONE); if (cmp(lo, ZERO) < 0) lo = ZERO;
    var hi = cmp(A, B) < 0 ? A : B;
    if (cmp(I, lo) < 0 || cmp(I, hi) > 0) return bad('These values are impossible together: with P(A) = ' + d(A) + ' and P(B) = ' + d(B) + ', P(A∩B) must lie between ' + d(lo) + ' and ' + d(hi));
    var AgB = isZero(B) ? null : div(I, B), BgA = isZero(A) ? null : div(I, A);
    var nB = sub(ONE, B), nA = sub(ONE, A);
    var AgnB = isZero(nB) ? null : div(sub(A, I), nB), BgnA = isZero(nA) ? null : div(sub(B, I), nA);
    var AB = mul(A, B), indep = eq(I, AB), lift = isZero(AB) ? null : div(I, AB);
    steps.push('P(A | B) = P(A∩B) ÷ P(B) = ' + (AgB ? d(I) + ' ÷ ' + d(B) + ' = ' + d(AgB) : 'undefined (P(B) = 0)'));
    steps.push('P(B | A) = P(A∩B) ÷ P(A) = ' + (BgA ? d(I) + ' ÷ ' + d(A) + ' = ' + d(BgA) : 'undefined (P(A) = 0)'));
    steps.push('P(A | B′) = (P(A) − P(A∩B)) ÷ P(B′) = ' + (AgnB ? '(' + d(A) + ' − ' + d(I) + ') ÷ ' + d(nB) + ' = ' + d(AgnB) : 'undefined (P(B′) = 0)'));
    steps.push('P(B | A′) = (P(B) − P(A∩B)) ÷ P(A′) = ' + (BgnA ? '(' + d(B) + ' − ' + d(I) + ') ÷ ' + d(nA) + ' = ' + d(BgnA) : 'undefined (P(A′) = 0)'));
    steps.push('Independence test: P(A) × P(B) = ' + d(AB) + (indep ? ' equals P(A∩B), so A and B are independent' : ' differs from P(A∩B) = ' + d(I) + ', so A and B are dependent'));
    if (lift) steps.push('P(A∩B) ÷ (P(A) P(B)) = ' + d(lift) + (cmp(lift, ONE) > 0 ? ': A and B occur together more often than independence predicts' : cmp(lift, ONE) < 0 ? ': A and B occur together less often than independence predicts' : ''));
    rows = [['P(A)', A], ['P(B)', B], ['P(A∩B)', I], ['P(A | B)', AgB], ['P(A′ | B)', AgB ? sub(ONE, AgB) : null], ['P(B | A)', BgA], ['P(B′ | A)', BgA ? sub(ONE, BgA) : null], ['P(A | B′)', AgnB], ['P(B | A′)', BgnA]];
    cards = [['P(A | B)', AgB, 1], ['P(B | A)', BgA], ['Independent?', indep ? 'Yes' : 'No'], ['Lift P(A∩B)/(P(A)P(B))', lift ? fmt(num(lift)) : 'n/a']];
    chk(!AgB || eq(mul(AgB, B), I), 'P(A | B) × P(B) = P(A∩B)');
    chk(!BgA || eq(mul(BgA, A), I), 'P(B | A) × P(A) = P(A∩B)');
    chk(!(AgB && BgA) || eq(AgB, div(mul(BgA, A), B)), 'Reversal: P(A | B) = P(B | A) P(A) ÷ P(B)');
    chk(!AgnB || !AgB || eq(A, add(mul(AgB, B), mul(AgnB, nB))), 'Total probability: P(A) = P(A | B) P(B) + P(A | B′) P(B′)');
    chk(!BgA || !BgnA || eq(B, add(mul(BgA, A), mul(BgnA, nA))), 'Total probability: P(B) = P(B | A) P(A) + P(B | A′) P(A′)');
  }
  return { ok: true, cards: cards, rows: rows, steps: steps, checks: checks };
}

// ---- Bayes, one hypothesis against its complement
function pw(x, k) { var r = ONE, i; for (i = 0; i < k; i++) r = mul(r, x); return r; }
function bayes2(prior, sens, fpr, n, ev) {
  if (!(n >= 1 && n <= 20)) return bad('The number of repeated results must be from 1 to 20');
  var pos = ev === 'pos', L1 = pos ? sens : sub(ONE, sens), L0 = pos ? fpr : sub(ONE, fpr);
  var l1 = pw(L1, n), l0 = pw(L0, n), pN = sub(ONE, prior), t1 = mul(prior, l1), t0 = mul(pN, l0), pE = add(t1, t0), steps = [], checks = [];
  if (isZero(pE)) return bad('This evidence has probability 0 under both hypotheses, so the posterior is undefined');
  var post = div(t1, pE), postN = div(t0, pE);
  var LR = isZero(L0) ? null : div(L1, L0), prOdds = isZero(pN) ? null : div(prior, pN), poOdds = isZero(t0) ? null : div(t1, t0);
  var en = pos ? 'positive evidence' : 'negative evidence', rep = n > 1 ? n + ' independent ' + en + ' results in a row' : en;
  var s1 = n > 1 ? '(' + d(L1) + ')^' + n : d(L1), s0 = n > 1 ? '(' + d(L0) + ')^' + n : d(L0);
  steps.push('Prior P(H) = ' + d(prior) + ', P(not H) = ' + d(pN) + '. Likelihoods for ' + en + ': P(E | H) = ' + d(L1) + ', P(E | not H) = ' + d(L0));
  steps.push('Law of total probability: P(E) = P(E | H) P(H) + P(E | not H) P(not H) = ' + s1 + ' × ' + d(prior) + ' + ' + s0 + ' × ' + d(pN) + ' = ' + d(t1) + ' + ' + d(t0) + ' = ' + d(pE));
  steps.push("Bayes' theorem: P(H | E) = P(E | H) P(H) ÷ P(E) = " + d(t1) + ' ÷ ' + d(pE) + ' = ' + d(post));
  steps.push('P(not H | E) = ' + d(t0) + ' ÷ ' + d(pE) + ' = ' + d(postN));
  steps.push('Likelihood ratio = P(E | H) ÷ P(E | not H) = ' + (LR ? d(L1) + ' ÷ ' + d(L0) + ' = ' + d(LR) : 'infinite (P(E | not H) = 0)') + '; prior odds = ' + (prOdds ? d(prOdds) : 'infinite') + '; posterior odds = ' + (poOdds ? d(poOdds) : 'infinite'));
  var N = 10000, cnt = function (r) { return num(mul(r, R(N))); };
  var nE = sub(ONE, l1), nE0 = sub(ONE, l0);
  var freq = [['Has H and shows the evidence', cnt(t1)], ['Does not have H but shows the evidence', cnt(t0)], ['Has H, evidence does not occur', cnt(mul(prior, nE))], ['Does not have H, evidence does not occur', cnt(mul(pN, nE0))]];
  steps.push('Natural frequencies, out of ' + N + ': ' + fmt(cnt(t1), 5) + ' with H and the evidence, ' + fmt(cnt(t0), 5) + ' without H but with the evidence, so ' + fmt(cnt(t1), 5) + ' ÷ ' + fmt(cnt(add(t1, t0)), 5) + ' = ' + d(post) + ' of those showing the evidence have H');
  var other = null;
  if (n === 1) {
    var o1 = sub(ONE, L1), o0 = sub(ONE, L0), u1 = mul(prior, o1), u0 = mul(pN, o0), uE = add(u1, u0);
    if (!isZero(uE)) other = { label: pos ? 'P(H | negative evidence)' : 'P(H | positive evidence)', v: div(u1, uE) };
  }
  checks.push({ ok: eq(add(post, postN), ONE), t: 'P(H | E) + P(not H | E) = 1' });
  checks.push({ ok: cmp(post, ZERO) >= 0 && cmp(post, ONE) <= 0, t: 'Posterior lies between 0 and 1' });
  checks.push({ ok: eq(add(t1, t0), pE), t: 'P(E) equals the sum of the two joint probabilities' });
  if (LR && prOdds && poOdds) checks.push({ ok: eq(poOdds, mul(prOdds, pw(LR, n))), t: 'Posterior odds = prior odds × (likelihood ratio)' + (n > 1 ? '^' + n : '') });
  return { ok: true, post: post, postN: postN, pE: pE, prior: prior, LR: LR, prOdds: prOdds, poOdds: poOdds, freq: freq, other: other, steps: steps, checks: checks, rep: rep, n: n, pos: pos, t1: t1, t0: t0 };
}

// ---- Bayes with several hypotheses
function bayesMulti(rows) {
  var n = rows.length, i, sum = ZERO, pE = ZERO, steps = [], checks = [];
  if (n < 2) return bad('Enter at least two hypotheses');
  if (n > 20) return bad('Enter at most 20 hypotheses');
  rows.forEach(function (r) { sum = add(sum, r.prior); });
  if (!eq(sum, ONE)) return bad('The prior probabilities must add to exactly 1 (they add to ' + d(sum) + '). Use fractions such as 1/3 if needed.');
  var joint = rows.map(function (r) { var j = mul(r.prior, r.like); pE = add(pE, j); return j; });
  if (isZero(pE)) return bad('The evidence has probability 0 under every hypothesis, so the posteriors are undefined');
  var post = joint.map(function (j) { return div(j, pE); }), best = 0;
  post.forEach(function (p, k) { if (cmp(p, post[best]) > 0) best = k; });
  steps.push('Law of total probability: P(E) = Σ P(E | Hᵢ) P(Hᵢ) = ' + (n <= 6 ? rows.map(function (r) { return d(r.like) + ' × ' + d(r.prior); }).join(' + ') + ' = ' : '') + d(pE));
  rows.forEach(function (r, k) { steps.push("Bayes' theorem: P(" + r.name + ' | E) = ' + d(r.like) + ' × ' + d(r.prior) + ' ÷ ' + d(pE) + ' = ' + d(post[k])); });
  var ps = post.reduce(function (a, b) { return add(a, b); }, ZERO);
  checks.push({ ok: eq(ps, ONE), t: 'Posterior probabilities add to 1' });
  checks.push({ ok: eq(sum, ONE), t: 'Prior probabilities add to 1' });
  checks.push({ ok: eq(joint.reduce(function (a, b) { return add(a, b); }, ZERO), pE), t: 'P(E) equals the sum of the joint probabilities' });
  return { ok: true, pE: pE, joint: joint, post: post, best: best, steps: steps, checks: checks };
}

// ---- Probability tree (indented text, any depth up to 4)
function parseTree(text, mode) {
  var lines = String(text).split(/\r?\n/), stack = [], roots = [], i, leaves = 0;
  for (i = 0; i < lines.length; i++) {
    var raw = lines[i].replace(/\t/g, '    ');
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    var ind = /^ */.exec(raw)[0].length, body = raw.trim();
    var m = /^(.*?)[\s,:]+([^\s,:]+)$/.exec(body);
    if (!m || !m[1].trim()) return { err: 'Line ' + (i + 1) + ': write a label and then a probability, for example  Positive 0.9' };
    var pr = parseProb(m[2], mode);
    if (pr.err) return { err: 'Line ' + (i + 1) + ': probability “' + m[2] + '” ' + pr.err };
    while (stack.length && stack[stack.length - 1].ind >= ind) stack.pop();
    if (stack.length >= 4) return { err: 'Line ' + (i + 1) + ': the tree can have at most 4 stages' };
    var node = { label: m[1].trim(), p: pr.r, children: [], depth: stack.length, line: i + 1 };
    if (stack.length) stack[stack.length - 1].node.children.push(node); else roots.push(node);
    stack.push({ ind: ind, node: node });
  }
  if (!roots.length) return { empty: true };
  var err = null;
  function sumCheck(list, parent) {
    var s = list.reduce(function (a, n) { return add(a, n.p); }, ZERO);
    if (!eq(s, ONE) && !err) err = 'The branches under ' + (parent ? '“' + parent + '”' : 'the start') + ' add to ' + d(s) + ', but they must add to exactly 1';
    list.forEach(function (n) { if (n.children.length) sumCheck(n.children, n.label); });
  }
  sumCheck(roots, null);
  if (err) return { err: err };
  (function cnt(list) { list.forEach(function (n) { if (n.children.length) cnt(n.children); else leaves++; }); })(roots);
  if (leaves > 64) return { err: 'The tree has ' + leaves + ' end points; the limit is 64' };
  return { roots: roots };
}
function tree(roots, given) {
  var leaves = [], steps = [], checks = [], order = [], seen = {}, key = function (s) { return s.trim().toLowerCase(); };
  (function walk(list, path, ps, joint) {
    list.forEach(function (n) {
      var p2 = path.concat([n.label]), q2 = ps.concat([n.p]), j2 = mul(joint, n.p);
      if (!seen[key(n.label)]) { seen[key(n.label)] = 1; order.push(n.label); }
      if (n.children.length) walk(n.children, p2, q2, j2); else leaves.push({ path: p2, ps: q2, joint: j2 });
    });
  })(roots, [], [], ONE);
  var total = leaves.reduce(function (a, l) { return add(a, l.joint); }, ZERO);
  leaves.forEach(function (l) { steps.push(l.path.join(' → ') + ':  ' + l.ps.map(d).join(' × ') + ' = ' + d(l.joint)); });
  checks.push({ ok: eq(total, ONE), t: 'The joint probabilities of all end points add to 1' });
  checks.push({ ok: true, t: 'Branches from every node add to 1' });
  var has = function (l, k) { return l.path.some(function (x) { return key(x) === k; }); };
  var labels = order.map(function (lab) { var k = key(lab), p = ZERO; leaves.forEach(function (l) { if (has(l, k)) p = add(p, l.joint); }); return { label: lab, k: k, p: p }; });
  var out = { ok: true, leaves: leaves, labels: labels, total: total, steps: steps, checks: checks, given: null };
  if (given && given.trim()) {
    var gk = key(given), g = labels.filter(function (x) { return x.k === gk; })[0];
    if (!g) return bad('The label “' + given.trim() + '” is not in the tree. Labels are: ' + order.join(', '));
    if (isZero(g.p)) return bad('“' + g.label + '” has probability 0, so conditional probabilities given it are undefined');
    out.given = g;
    steps.push('Law of total probability: P(' + g.label + ') = sum of the joint probabilities of the end points that include it = ' + d(g.p));
    var sumPost = ZERO;
    labels.forEach(function (x) {
      var pi = ZERO; leaves.forEach(function (l) { if (has(l, x.k) && has(l, gk)) pi = add(pi, l.joint); });
      x.pi = pi; x.post = div(pi, g.p);
      if (x.k !== gk) steps.push("Bayes' theorem: P(" + x.label + ' | ' + g.label + ') = P(' + x.label + ' ∩ ' + g.label + ') ÷ P(' + g.label + ') = ' + d(pi) + ' ÷ ' + d(g.p) + ' = ' + d(x.post));
    });
    var roots1 = labels.filter(function (x) { return roots.some(function (r) { return key(r.label) === x.k; }); });
    var s1 = roots1.reduce(function (a, x) { return add(a, x.post); }, ZERO);
    checks.push({ ok: eq(s1, ONE), t: 'First-stage posteriors given “' + g.label + '” add to 1' });
    checks.push({ ok: labels.every(function (x) { return cmp(x.post, ZERO) >= 0 && cmp(x.post, ONE) <= 0; }), t: 'Every conditional probability lies between 0 and 1' });
  }
  return out;
}

root.ProbCond = { R: R, ZERO: ZERO, ONE: ONE, add: add, sub: sub, mul: mul, div: div, cmp: cmp, eq: eq, num: num, fmt: fmt, pct: pct, frac: frac, decStr: decStr, parseProb: parseProb, cond: cond, bayes2: bayes2, bayesMulti: bayesMulti, parseTree: parseTree, tree: tree };
})(typeof window !== 'undefined' ? window : globalThis);
