/* Elecmetric Combinatorics Engine: shared exact-integer foundation for the Permutation & Combination Calculator (Modes 01 to 08).
   Everything is BigInt, so there is no floating-point rounding anywhere: a count is either exact or refused.
   Provided here: factorial, permutation nPr (order matters, no repetition), combination nCr (multiplicative, uses symmetry),
   permutation with repetition n^r, combination with repetition C(n+r-1, r), digit count, scientific notation, thousands grouping,
   and Mode 01 solve() with step-by-step working, independent self-checks and an arrangement preview.
   Later modes (combination, repetition, factorial, circular, multiset, binomial, probability) add their own solve() on top of these functions.
   Works in Node (module.exports) and in the browser (global COMBO). */
(function (root) {
  'use strict';
  var MAX_N = 5000;          /* configurable processing limit: 5000! has 16,326 digits and is computed in well under a second */
  var MAX_STEP_DIGITS = 60;  /* working lines show a number in full up to this many digits, then shorten it */
  var PREVIEW_MAX = 24;      /* largest number of arrangements listed in the preview */
  var TH = ['−', '–', '—', '‒'];

  function fail(msg, which) { return { ok: false, error: msg, field: which || '' }; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }

  /* ---- parsing ---- */
  /* One input box -> a non-negative integer, or an error message. Commas, spaces and underscores as thousands separators are accepted. */
  function parseCount(text, label) {
    var s = String(text === undefined || text === null ? '' : text);
    TH.forEach(function (c) { s = s.split(c).join('-'); });
    s = s.replace(/ /g, ' ').trim();
    if (s === '') return { empty: true };
    var t = s.replace(/[,_ ]/g, '');
    if (/^[+-]?\d+\.0*$/.test(t)) t = t.replace(/\.0*$/, '');
    if (/^-/.test(t) && /^-\d+$/.test(t)) return { error: label + ' cannot be negative. Counting uses whole numbers from 0 upward.' };
    if (/^[+-]?(\d+\.\d*|\.\d+)$/.test(t)) return { error: label + ' must be a whole number. “' + s.slice(0, 20) + '” has a fractional part.' };
    if (/^\d+\/\d+$/.test(t)) return { error: label + ' must be a whole number, not a fraction.' };
    if (!/^\+?\d+$/.test(t)) return { error: '“' + s.slice(0, 20) + '” is not a whole number. Use digits only for ' + label + '.' };
    t = t.replace(/^\+/, '').replace(/^0+(?=\d)/, '');
    if (t.length > 9) return { error: label + ' is too large. This calculator works exactly up to n = ' + MAX_N.toLocaleString('en-US') + '.' };
    return { value: BigInt(t) };
  }

  /* ---- exact arithmetic ---- */
  /* Product of the integers lo, lo+step, ... up to hi by binary splitting: balanced halves keep the big multiplications fast (about 100x quicker than a plain loop at 20000!). Exact. */
  function prodRange(lo, hi, step) { if (hi < lo) return 1n; if (hi - lo < 8 * step) { var x = BigInt(lo); for (var i = lo + step; i <= hi; i += step) x *= BigInt(i); return x; } var cnt = Math.floor((hi - lo) / step) + 1, mid = lo + Math.floor(cnt / 2) * step; return prodRange(lo, mid - step, step) * prodRange(mid, hi, step); }
  function fact(n) { n = Number(n); return n < 2 ? 1n : prodRange(2, n, 1); }
  /* nPr = n x (n-1) x ... x (n-r+1): r factors, no division. */
  function perm(n, r) { n = BigInt(n); r = BigInt(r); if (r < 0n || r > n) return 0n; var x = 1n; for (var i = 0n; i < r; i++) x *= (n - i); return x; }
  /* nCr by the multiplicative rule, using nCr = nC(n-r) so the loop is at most min(r, n-r) long. Each partial product is itself a binomial coefficient, so every division is exact. */
  function comb(n, r) { n = BigInt(n); r = BigInt(r); if (r < 0n || r > n) return 0n; if (r > n - r) r = n - r; var x = 1n; for (var i = 1n; i <= r; i++) x = x * (n - r + i) / i; return x; }
  function permRep(n, r) { n = BigInt(n); r = BigInt(r); return n ** r; }
  function combRep(n, r) { n = BigInt(n); r = BigInt(r); if (r === 0n) return 1n; if (n === 0n) return 0n; return comb(n + r - 1n, r); }

  /* ---- presentation ---- */
  function group(s) { s = String(s); var neg = s[0] === '-'; if (neg) s = s.slice(1); var f = s.length % 3 || 3, o = [s.slice(0, f)]; for (var i = f; i < s.length; i += 3) o.push(s.slice(i, i + 3)); return (neg ? '-' : '') + o.join(','); }
  function digits(x) { return String(x).replace('-', '').length; }
  /* Scientific notation from the exact digit string, rounded half up to `sig` significant figures; never used as the answer, only as a companion. */
  function sci(x, sig) {
    sig = sig || 6; var s = String(x).replace('-', ''); if (s === '0') return '0';
    if (s.length <= sig) return s;
    var exp = s.length - 1, m = s.slice(0, sig + 1), head = BigInt(m.slice(0, sig)), nxt = m.charCodeAt(sig) - 48;
    if (nxt >= 5) head += 1n; var hs = String(head);
    if (hs.length > sig) { hs = hs.slice(0, sig); exp += 1; }
    hs = hs.replace(/0+$/, ''); var mant = hs[0] + (hs.length > 1 ? '.' + hs.slice(1) : '');
    return mant + ' × 10^' + exp;
  }
  function cut(s, keep) { s = String(s); keep = keep || MAX_STEP_DIGITS; return s.length > keep ? s.slice(0, Math.floor(keep / 2) - 3) + '…' + s.slice(-(Math.floor(keep / 2) - 3)) + ' (' + s.length + ' digits)' : s; }
  function cutg(x, keep) { var g = group(x); return g.length > (keep || MAX_STEP_DIGITS) + 20 ? cut(String(x), keep) : g; }

  /* ---- arrangement preview: the first `limit` r-length ordered selections of the n labels, in dictionary order ---- */
  function labels(n) { var L = []; for (var i = 0; i < n; i++) L.push(i < 26 ? String.fromCharCode(65 + i) : 'x' + (i + 1)); return L; }
  function previewPerm(n, r, limit) {
    var L = labels(n), out = [], used = [], cur = [];
    limit = limit || PREVIEW_MAX;
    (function go() {
      if (out.length >= limit) return;
      if (cur.length === r) { out.push(cur.join(n <= 26 ? '' : ' ')); return; }
      for (var i = 0; i < n && out.length < limit; i++) { if (used[i]) continue; used[i] = true; cur.push(L[i]); go(); cur.pop(); used[i] = false; }
    })();
    return out;
  }

  /* ---- Mode 01: nPr ---- */
  function solve(inp) {
    var a = inp.n !== undefined && typeof inp.n === 'bigint' ? { value: inp.n } : parseCount(inp.n, 'n');
    var b = inp.r !== undefined && typeof inp.r === 'bigint' ? { value: inp.r } : parseCount(inp.r, 'r');
    if (a.error) return fail(a.error, 'n'); if (b.error) return fail(b.error, 'r');
    if (a.empty && b.empty) return hint('Enter the total number of items (n) and how many you arrange (r), for example n = 10 and r = 3.');
    if (a.empty) return fail('Enter the total number of items, n.', 'n');
    if (b.empty) return fail('Enter the number of items you arrange, r.', 'r');
    var n = a.value, r = b.value;
    if (n > BigInt(MAX_N)) return fail('n can be at most ' + MAX_N.toLocaleString('en-US') + ' in this calculator, so that every result stays exact and the page stays fast.', 'n');
    if (r > n) return fail('r cannot be larger than n. You cannot arrange ' + r + ' different items from only ' + n + '. For ordered choices that may repeat items, use Permutations with Repetition (n^r).', 'r');
    var N = Number(n), R = Number(r), v = perm(n, r), g = group(v), dg = digits(v);
    var steps = [], i;
    steps.push('Order matters and each item can be used once, so this is a permutation without repetition: nPr = n! / (n − r)!.');
    steps.push('n = ' + N + ', r = ' + R + ', n − r = ' + (N - R) + '.');
    if (R === 0) {
      steps.push('r = 0: there is exactly one way to arrange nothing (the empty arrangement), so ' + N + 'P0 = 1.');
    } else {
      steps.push(N + 'P' + R + ' = ' + N + '! / ' + (N - R) + '!');
      var tl = [], k;
      if (R <= 8) { for (k = 0; k < R; k++) tl.push(String(N - k)); }
      else { tl = [String(N), String(N - 1), String(N - 2), '…', String(N - R + 1)]; }
      steps.push('The factors of ' + (N - R) + '! cancel against ' + N + '!, leaving the r = ' + R + ' largest factors: ' + N + 'P' + R + ' = ' + tl.join(' × ') + '.');
      if (R >= 2 && R <= 6) {
        var run = BigInt(N), parts = [String(N)];
        for (k = 1; k < R; k++) { run *= BigInt(N - k); parts.push(cutg(run)); }
        steps.push('Multiplying step by step: ' + parts.join(' → ') + '.');
      }
      steps.push('Result: ' + N + 'P' + R + ' = ' + cutg(v) + ' arrangements.');
    }
    if (R === 1) steps.push('With r = 1 there are n ways: ' + N + 'P1 = ' + N + '.');
    if (R === N && N > 0) steps.push('When r = n the arrangement uses every item, so nPn = n! (here ' + N + '! = ' + cutg(v) + ').');

    var nc = comb(n, r), rf = fact(r), nrep = permRep(n, r), crep = combRep(n, r);
    var compare = [
      ['Permutation, no repetition (this mode)', 'nPr = n! / (n − r)!', v],
      ['Combination, no repetition', 'nCr = nPr / r!', nc],
      ['Permutation with repetition', 'n^r', nrep],
      ['Combination with repetition', 'C(n + r − 1, r)', crep]
    ];
    var factors = { n: fact(n), r: rf, nr: fact(n - r) };

    /* Independent self-checks. Each uses a different route from perm(). */
    var chk = [];
    chk.push(['nPr = nCr × r!', nc * rf === v]);
    if (N <= 400) chk.push(['nPr × (n − r)! = n!', v * factors.nr === factors.n]);
    if (R >= 1) chk.push(['Recurrence: nPr = n × (n−1)P(r−1)', BigInt(N) * perm(N - 1, R - 1) === v]);
    if (R >= 1 && N >= 1) chk.push(['Pascal-type split: nPr = (n−1)Pr + r × (n−1)P(r−1)', (R <= N - 1 ? perm(N - 1, R) : 0n) + BigInt(R) * perm(N - 1, R - 1) === v]);
    chk.push(['nPr is divisible by every factor from n − r + 1 to n', (function () { for (var j = N - R + 1; j <= N; j++) { if (j > 0 && v % BigInt(j) !== 0n) return false; } return true; })()]);
    chk.push(['nPr ≥ nCr (order can only add arrangements)', v >= nc]);
    chk.push(['r = n gives n!, r = n − 1 gives n! too', N === 0 || (perm(N, N) === fact(N) && (N < 1 || perm(N, N - 1) === fact(N)))]);
    var ok = chk.every(function (c) { return c[1]; });

    var pv = null;
    if (v <= BigInt(PREVIEW_MAX) || (v > 0n && N <= 40 && R <= 6)) { pv = previewPerm(N, R, PREVIEW_MAX); }
    return {
      ok: true, mode: 'nPr', n: String(n), r: String(r), value: String(v), grouped: g, digits: dg, sci: sci(v, 6), exactSci: dg > 15,
      sentence: N + 'P' + R + ' = ' + g, valueText: 'P(' + N + ', ' + R + ') = ' + g,
      steps: steps, compare: compare.map(function (c) { return [c[0], c[1], String(c[2]), group(c[2])]; }),
      factorials: { n: String(factors.n), r: String(factors.r), nr: String(factors.nr) },
      combination: String(nc), rFactorial: String(rf), ratioNote: 'nPr = nCr × r! = ' + cutg(nc) + ' × ' + cutg(rf) + ' = ' + cutg(v),
      preview: pv, previewTotal: String(v), verify: chk, verifyOk: ok
    };
  }

  /* ---- arrangement preview for combinations: the first `limit` r-subsets in dictionary order ---- */
  function previewComb(n, r, limit) {
    var L = labels(n), out = [], cur = [];
    limit = limit || PREVIEW_MAX;
    (function go(start) {
      if (out.length >= limit) return;
      if (cur.length === r) { out.push(cur.join(n <= 26 ? '' : ' ')); return; }
      for (var i = start; i <= n - (r - cur.length) && out.length < limit; i++) { cur.push(L[i]); go(i + 1); cur.pop(); }
    })(0);
    return out;
  }
  function readNR(inp) {
    var a = typeof inp.n === 'bigint' ? { value: inp.n } : parseCount(inp.n, 'n');
    var b = typeof inp.r === 'bigint' ? { value: inp.r } : parseCount(inp.r, 'r');
    if (a.error) return fail(a.error, 'n'); if (b.error) return fail(b.error, 'r');
    if (a.empty && b.empty) return hint('Enter the total number of items (n) and how many you choose (r), for example n = 10 and r = 3.');
    if (a.empty) return fail('Enter the total number of items, n.', 'n');
    if (b.empty) return fail('Enter the number of items you choose, r.', 'r');
    if (a.value > BigInt(MAX_N)) return fail('n can be at most ' + MAX_N.toLocaleString('en-US') + ' in this calculator, so that every result stays exact and the page stays fast.', 'n');
    if (b.value > a.value) return fail('r cannot be larger than n. You cannot choose ' + b.value + ' different items from only ' + a.value + '. If items may be chosen again, use Combinations with Repetition, C(n + r − 1, r).', 'r');
    return { ok: true, n: a.value, r: b.value };
  }

  /* ---- Mode 02: nCr ---- */
  function solveComb(inp) {
    var q = readNR(inp); if (!q.ok) return q;
    var n = q.n, r = q.r, N = Number(n), R = Number(r), K = Math.min(R, N - R), v = comb(n, r), g = group(v), dg = digits(v), steps = [], i;
    steps.push('Order does not matter and each item is used once, so this is a combination without repetition: nCr = n! / (r! (n − r)!).');
    steps.push('n = ' + N + ', r = ' + R + ', n − r = ' + (N - R) + '.');
    if (K === 0) {
      steps.push('Choosing ' + (R === 0 ? 'nothing' : 'all ' + N + ' items') + ' can be done in exactly one way, so ' + N + 'C' + R + ' = 1.');
    } else {
      if (K !== R) steps.push('Symmetry: ' + N + 'C' + R + ' = ' + N + 'C' + K + ', because choosing ' + R + ' items to take is the same as choosing the ' + K + ' to leave out. Use the smaller r = ' + K + ' so there are fewer factors.');
      var top = [], bot = [], k;
      if (K <= 6) { for (k = 0; k < K; k++) top.push(String(N - k)); for (k = K; k >= 1; k--) bot.push(String(k)); }
      else { top = [String(N), String(N - 1), '…', String(N - K + 1)]; bot = [String(K), String(K - 1), '…', '1']; }
      steps.push(N + 'C' + K + ' = (' + top.join(' × ') + ') / (' + bot.join(' × ') + ').');
      if (K >= 2 && K <= 6) {
        var num = perm(n, BigInt(K)), den = fact(K);
        steps.push('Numerator ' + top.join(' × ') + ' = ' + cutg(num) + '; denominator ' + bot.join(' × ') + ' = ' + cutg(den) + '.');
        steps.push('Cancelling: ' + cutg(num) + ' / ' + cutg(den) + ' = ' + cutg(v) + '.');
        var run = 1n, parts = [];
        for (k = 1; k <= K; k++) { run = run * BigInt(N - K + k) / BigInt(k); parts.push('C(' + (N - K + k) + ', ' + k + ') = ' + cutg(run)); }
        steps.push('Step-by-step cancellation, multiplying then dividing at each stage so every value stays a whole number: ' + parts.join(' → ') + '.');
      } else if (K > 6) steps.push('The calculator multiplies by (n − K + i) and divides by i for i = 1 to ' + K + '. Every partial result is itself a binomial coefficient, so each division is exact.');
      steps.push('Result: ' + N + 'C' + R + ' = ' + cutg(v) + ' combinations.');
    }
    var np = perm(n, r), rf = fact(r), nrep = permRep(n, r), crep = combRep(n, r);
    var compare = [['Permutation, no repetition', 'nPr = n! / (n − r)!', np], ['Combination, no repetition (this mode)', 'nCr = n! / (r! (n − r)!)', v], ['Permutation with repetition', 'n^r', nrep], ['Combination with repetition', 'C(n + r − 1, r)', crep]];
    var chk = [];
    chk.push(['Symmetry: nCr = nC(n − r)', comb(n, n - r) === v]);
    chk.push(['nCr × r! = nPr', v * rf === np]);
    if (N <= 400) chk.push(['nCr × r! × (n − r)! = n!', v * rf * fact(n - r) === fact(n)]);
    if (N >= 1 && R >= 1) chk.push(['Pascal: nCr = (n−1)C(r−1) + (n−1)Cr', comb(N - 1, R - 1) + comb(N - 1, R) === v]);
    if (R >= 1) chk.push(['Absorption: r × nCr = n × (n−1)C(r−1)', BigInt(R) * v === BigInt(N) * comb(N - 1, R - 1)]);
    if (N <= 400) chk.push(['Row sum: nC0 + nC1 + … + nCn = 2^n', (function () { var t = 0n, x = 1n; for (var j = 0; j <= N; j++) { t += x; x = x * BigInt(N - j) / BigInt(j + 1); } return t === 2n ** BigInt(N); })()]);
    chk.push(['nCr ≤ nPr and nCr ≥ 1', v >= 1n && v <= np]);
    var pv = null; if (v <= BigInt(PREVIEW_MAX) || (N <= 40 && R <= 8)) pv = previewComb(N, R, PREVIEW_MAX);
    return { ok: true, mode: 'nCr', n: String(n), r: String(r), k: K, value: String(v), grouped: g, digits: dg, sci: sci(v, 6), sentence: N + 'C' + R + ' = ' + g,
      steps: steps, compare: compare.map(function (c) { return [c[0], c[1], String(c[2]), group(c[2])]; }),
      factorials: { n: String(fact(n)), r: String(rf), nr: String(fact(n - r)) }, permutation: String(np), rFactorial: String(rf),
      symmetry: N + 'C' + R + ' = ' + N + 'C' + (N - R) + ' = ' + g, ratioNote: 'nCr = nPr / r! = ' + cutg(np) + ' / ' + cutg(rf) + ' = ' + cutg(v),
      preview: pv, previewTotal: String(v), verify: chk, verifyOk: chk.every(function (c) { return c[1]; }) };
  }

  /* ---- Mode 03: permutations and combinations with repetition ---- */
  var MAX_R_REP = 5000;
  function previewWords(n, r, limit) { /* ordered, repeats allowed: dictionary order */
    var L = labels(n), out = [], cur = [];
    (function go() { if (out.length >= limit) return; if (cur.length === r) { out.push(cur.join(n <= 26 ? '' : ' ')); return; } for (var i = 0; i < n && out.length < limit; i++) { cur.push(L[i]); go(); cur.pop(); } })();
    return out;
  }
  function previewMulti(n, r, limit) { /* unordered, repeats allowed: non-decreasing label order */
    var L = labels(n), out = [], cur = [];
    (function go(st) { if (out.length >= limit) return; if (cur.length === r) { out.push(cur.join(n <= 26 ? '' : ' ')); return; } for (var i = st; i < n && out.length < limit; i++) { cur.push(L[i]); go(i); cur.pop(); } })(0);
    return out;
  }
  function solveRep(inp) {
    var a = typeof inp.n === 'bigint' ? { value: inp.n } : parseCount(inp.n, 'n');
    var b = typeof inp.r === 'bigint' ? { value: inp.r } : parseCount(inp.r, 'r');
    if (a.error) return fail(a.error, 'n'); if (b.error) return fail(b.error, 'r');
    if (a.empty && b.empty) return hint('Enter the number of item types (n) and how many you pick (r), for example n = 5 and r = 3.');
    if (a.empty) return fail('Enter the number of item types, n.', 'n');
    if (b.empty) return fail('Enter how many items you pick, r.', 'r');
    if (a.value > BigInt(MAX_N)) return fail('n can be at most ' + MAX_N.toLocaleString('en-US') + ' in this calculator, so that every result stays exact and the page stays fast.', 'n');
    if (b.value > BigInt(MAX_R_REP)) return fail('r can be at most ' + MAX_R_REP.toLocaleString('en-US') + ' in this calculator. With repetition r may be larger than n, but it is limited so results stay exact and fast.', 'r');
    var n = a.value, r = b.value, N = Number(n), R = Number(r), w = inp.which || 'both';
    var pr = permRep(n, r), cr = combRep(n, r), steps = [], k;
    steps.push('Repetition is allowed, so an item can be chosen more than once and r may be larger than n. n = ' + N + ' item types, r = ' + R + ' picks.');
    if (w !== 'comb') {
      steps.push('Ordered picks (permutation with repetition): each of the r positions can be filled in n ways, independently, so the count is n^r.');
      if (R === 0) steps.push('r = 0: one way to pick nothing, ' + N + '^0 = 1.');
      else if (N === 0) steps.push('n = 0: there is nothing to pick from, so ' + N + '^' + R + ' = 0.');
      else steps.push(N + '^' + R + ' = ' + (R <= 8 ? Array(R).fill(N).join(' × ') : N + ' × ' + N + ' × … × ' + N + ' (' + R + ' factors)') + ' = ' + cutg(pr) + '.');
    }
    if (w !== 'perm') {
      steps.push('Unordered picks (combination with repetition, multisets): arrange r stars (picks) and n − 1 bars (dividers between item types). The count is the number of ways to place the r stars among r + n − 1 slots: C(n + r − 1, r).');
      if (R === 0) steps.push('r = 0: one way to pick nothing, so the count is 1.');
      else if (N === 0) steps.push('n = 0: no item types to pick from, so the count is 0.');
      else { steps.push('C(' + N + ' + ' + R + ' − 1, ' + R + ') = C(' + (N + R - 1) + ', ' + R + ')' + (R > N - 1 ? ' = C(' + (N + R - 1) + ', ' + (N - 1) + ') by symmetry' : '') + ' = ' + cutg(cr) + '.'); }
    }
    var compare = [['Permutation, no repetition', 'nPr', N >= R ? perm(n, r) : 0n], ['Combination, no repetition', 'nCr', N >= R ? comb(n, r) : 0n], ['Permutation with repetition' + (w === 'comb' ? '' : ' (this mode)'), 'n^r', pr], ['Combination with repetition' + (w === 'perm' ? '' : ' (this mode)'), 'C(n + r − 1, r)', cr]];
    var chk = [];
    if (N >= 1) { chk.push(['n^r by repeated multiplication equals n^r by powering', (function () { var x = 1n; for (var j = 0; j < R; j++) x *= n; return x === pr; })()]); }
    if (N >= 1) chk.push(['Stars and bars, other form: C(n + r − 1, n − 1) = C(n + r − 1, r)', comb(N + R - 1, N - 1) === cr]);
    if (N >= 1) chk.push(['Rising factorial: n(n+1)…(n+r−1) / r! = C(n + r − 1, r)', (function () { var x = 1n; for (var j = 0; j < R; j++) x *= BigInt(N + j); return x / fact(r) === cr && x % fact(r) === 0n; })()]);
    if (N >= 2 && R >= 1) chk.push(['Recurrence: Crep(n, r) = Crep(n−1, r) + Crep(n, r−1)', combRep(N - 1, R) + combRep(N, R - 1) === cr]);
    if (N >= 1 && R >= 1) chk.push(['Recurrence: n^r = n × n^(r−1)', n * permRep(n, R - 1) === pr]);
    chk.push(['Unordered count never exceeds ordered count (Crep ≤ n^r)', cr <= pr || (N === 0 && R > 0 && cr === 0n)]);
    if (N >= 1) chk.push(['Every unordered pick can be ordered at most r! ways: n^r ≤ Crep × r!', pr <= cr * fact(r)]);
    var pvP = null, pvC = null;
    if (w !== 'comb' && (pr <= BigInt(PREVIEW_MAX) || (N <= 10 && R <= 6 && N >= 1))) pvP = previewWords(N, R, PREVIEW_MAX);
    if (w !== 'perm' && (cr <= BigInt(PREVIEW_MAX) || (N <= 12 && R <= 8 && N >= 1))) pvC = previewMulti(N, R, PREVIEW_MAX);
    return { ok: true, mode: 'rep', which: w, n: String(n), r: String(r), perm: String(pr), permGrouped: group(pr), permDigits: digits(pr), permSci: sci(pr, 6), comb: String(cr), combGrouped: group(cr), combDigits: digits(cr), combSci: sci(cr, 6),
      steps: steps, compare: compare.map(function (c) { return [c[0], c[1], String(c[2]), group(c[2])]; }), previewPerm: pvP, previewComb: pvC, verify: chk, verifyOk: chk.every(function (c) { return c[1]; }),
      sentence: (w === 'comb' ? '' : N + '^' + R + ' = ' + group(pr)) + (w === 'both' ? ' · ' : '') + (w === 'perm' ? '' : 'C(' + (N + R - 1) + ', ' + R + ') = ' + group(cr)) };
  }

  /* ---- Mode 04: factorial ---- */
  var MAX_FACT = 20000;      /* 20000! has 77,338 digits and is computed in well under a second */
  function dfact(n) { n = Number(n); return n < 2 ? 1n : prodRange(n % 2 === 0 ? 2 : 3, n, 2); }
  function trailingZeros(n) { var z = 0, p = 5; n = Number(n); while (p <= n) { z += Math.floor(n / p); p *= 5; } return z; }
  function isPrime(n) { if (n < 2) return false; if (n % 2 === 0) return n === 2; for (var i = 3; i * i <= n; i += 2) if (n % i === 0) return false; return true; }
  /* Stirling: ln n! ~ n ln n - n + 0.5 ln(2 pi n) + 1/(12 n). Returned only as an approximate companion; relative error is taken against the exact digits. */
  function stirling(N, exact) {
    if (N < 1) return null;
    var ln = N * Math.log(N) - N + 0.5 * Math.log(2 * Math.PI * N) + 1 / (12 * N), l10 = ln / Math.LN10, e = Math.floor(l10), m = Math.pow(10, l10 - e);
    var s = String(exact), ex = Number(s.slice(0, 15).replace(/^(\d)/, '$1.')) , dm = s.length > 1 ? Number(s[0] + '.' + s.slice(1, 15)) : Number(s);
    return { text: (Math.round(m * 1e5) / 1e5) + ' × 10^' + e, relErr: s.length > 1 ? Math.abs(m - dm) / dm : 0 };
  }
  function solveFact(inp) {
    var a = typeof inp.n === 'bigint' ? { value: inp.n } : parseCount(inp.n, 'n');
    var hasR = !(inp.r === undefined || inp.r === null || String(inp.r).trim() === '');
    var b = hasR ? (typeof inp.r === 'bigint' ? { value: inp.r } : parseCount(inp.r, 'r')) : { empty: true };
    if (a.error) return fail(a.error, 'n'); if (b.error) return fail(b.error, 'r');
    if (a.empty) return hint('Enter a whole number n to find n!, for example 10 or 52.');
    if (a.value > BigInt(MAX_FACT)) return fail('n can be at most ' + MAX_FACT.toLocaleString('en-US') + ' in this calculator, so that the exact value (up to 77,338 digits) stays fast.', 'n');
    if (hasR && b.value > a.value) return fail('r cannot be larger than n. To get r! and (n − r)! together, r must satisfy 0 ≤ r ≤ n.', 'r');
    var n = a.value, N = Number(n), v = fact(n), s = String(v), dg = s.length, tz = trailingZeros(N), steps = [], k, i, f1 = N >= 1 ? fact(N - 1) : 1n;
    steps.push('n! is the product of every whole number from 1 to n: n! = n × (n − 1) × … × 2 × 1. By definition 0! = 1 (the empty product, one way to arrange nothing).');
    if (N <= 1) steps.push('For n = ' + N + ' there is nothing left to multiply, so ' + N + '! = 1.');
    else if (N <= 12) {
      var parts = []; for (k = N; k >= 1; k--) parts.push(String(k));
      var run = 1n, prog = []; for (k = N; k >= 2; k--) { run *= BigInt(k); prog.push(run.toString()); }
      steps.push(N + '! = ' + parts.join(' × ') + '.'); steps.push('Running product from the top: ' + prog.join(' → ') + '.');
    } else steps.push(N + '! = ' + N + ' × ' + (N - 1) + ' × ' + (N - 2) + ' × … × 2 × 1, multiplied exactly in whole-number arithmetic (' + (N - 1) + ' multiplications).');
    steps.push('Result: ' + N + '! = ' + cutg(v, 80) + (dg > 6 ? ' (' + dg + ' digits, about ' + sci(v, 6) + ')' : '') + '.');
    steps.push('Trailing zeros: each zero needs a factor 10 = 2 × 5, and factors of 2 are plentiful, so count the factors of 5: ⌊' + N + '/5⌋ + ⌊' + N + '/25⌋ + ⌊' + N + '/125⌋ + … = ' + tz + '.');
    var res = { ok: true, mode: 'fact', n: String(n), value: s, grouped: group(v), digits: dg, sci: sci(v, 6), trailingZeros: tz, steps: steps };
    res.sentence = N + '! = ' + cutg(v, 60);
    res.doubleFactorial = String(dfact(n)); res.doubleSci = sci(res.doubleFactorial, 6);
    res.log10 = N >= 2 ? Math.round(((function () { var t = 0; for (var j = 2; j <= N; j++) t += Math.log10(j); return t; })()) * 1e6) / 1e6 : 0;
    res.stirling = stirling(N, s);
    res.prev = N >= 1 ? String(f1) : null;
    if (hasR) {
      var R = Number(b.value), rf = fact(b.value), nrf = fact(n - b.value), cc = comb(n, b.value), pp = perm(n, b.value);
      res.r = String(b.value); res.rFact = String(rf); res.nrFact = String(nrf); res.comb = String(cc); res.perm = String(pp);
      steps.push('r = ' + R + ': r! = ' + cutg(rf, 60) + ' and (n − r)! = ' + (N - R) + '! = ' + cutg(nrf, 60) + '.');
      steps.push('These give nPr = n! / (n − r)! = ' + cutg(pp, 60) + ' and nCr = n! / (r! (n − r)!) = ' + cutg(cc, 60) + '.');
    }
    var chk = [];
    chk.push(['n! = n × (n − 1)!', N === 0 || n * fact(n - 1n) === v]);
    chk.push(['Product taken from the bottom (1 × 2 × … × n) gives the same value', (function () { var x = 1n; for (var j = 2; j <= N; j++) x *= BigInt(j); return x === v; })()]);
    chk.push(['n!! × (n − 1)!! = n! (double factorials split n!)', N === 0 || dfact(n) * dfact(n - 1n) === v]);
    chk.push(['Trailing zeros counted from the digits equal the factors-of-5 count', (s.length - s.replace(/0+$/, '').length) === tz]);
    chk.push(['Digit count agrees with the sum of base-10 logarithms (within 1)', (function () { var t = 0; for (var j = 2; j <= N; j++) t += Math.log10(j); return Math.abs(Math.floor(t) + 1 - dg) <= 1; })()]);
    if (N >= 2) chk.push(['Wilson check on (n − 1)! mod n: ' + (isPrime(N) ? 'n is prime, so it is n − 1' : N === 4 ? 'n = 4 gives 2' : 'n is composite, so it is 0'), (function () { var m = f1 % n; return isPrime(N) ? m === n - 1n : N === 4 ? m === 2n : m === 0n; })()]);
    chk.push(['n! is divisible by every whole number from 1 to min(n, 60)', (function () { for (var j = 2; j <= Math.min(N, 60); j++) if (v % BigInt(j) !== 0n) return false; return true; })()]);
    if (hasR) { chk.push(['r! × (n − r)! × nCr = n!', rf * nrf * cc === v]); chk.push(['(n − r)! × nPr = n!', nrf * pp === v]); }
    res.verify = chk; res.verifyOk = chk.every(function (c) { return c[1]; });
    return res;
  }

  /* ---- Mode 05: circular permutations ---- */
  /* Canonical listing: an arrangement is written starting from its smallest label, which removes rotations; for bracelets the second label must also be smaller than the last, which removes reflections. */
  function previewCirc(n, r, bracelet, limit) {
    var L = labels(n), out = [], cur = [], used = [];
    function go() {
      if (out.length >= limit) return;
      if (cur.length === r) { if (bracelet && r >= 3 && !(cur[1] < cur[r - 1])) return; out.push(cur.map(function (i) { return L[i]; }).join(n <= 26 ? '' : ' ')); return; }
      for (var i = cur.length ? cur[0] + 1 : 0; i < n && out.length < limit; i++) { if (used[i]) continue; used[i] = true; cur.push(i); go(); cur.pop(); used[i] = false; }
    }
    go(); return out;
  }
  function solveCirc(inp) {
    var a = typeof inp.n === 'bigint' ? { value: inp.n } : parseCount(inp.n, 'n');
    var hasR = !(inp.r === undefined || inp.r === null || String(inp.r).trim() === ''), hasK = !(inp.k === undefined || inp.k === null || String(inp.k).trim() === '');
    var b = hasR ? (typeof inp.r === 'bigint' ? { value: inp.r } : parseCount(inp.r, 'r')) : { empty: true };
    var kk = hasK ? (typeof inp.k === 'bigint' ? { value: inp.k } : parseCount(inp.k, 'k')) : { empty: true };
    var type = inp.type === 'bracelet' ? 'bracelet' : 'circular';
    if (a.error) return fail(a.error, 'n'); if (b.error) return fail(b.error, 'r'); if (kk.error) return fail(kk.error, 'k');
    if (a.empty) return hint('Enter the number of different items to seat around the circle, n, for example 6.');
    if (a.value > BigInt(MAX_N)) return fail('n can be at most ' + MAX_N.toLocaleString('en-US') + ' in this calculator, so that every result stays exact and the page stays fast.', 'n');
    var n = a.value, N = Number(n), R = hasR ? Number(b.value) : N, r = BigInt(R);
    if (hasR && b.value > n) return fail('r cannot be larger than n. You cannot seat ' + b.value + ' different items from only ' + n + '.', 'r');
    var K = hasK ? Number(kk.value) : 0;
    if (hasK) {
      if (R !== N) return fail('The “k must sit together” option needs everyone seated, so leave r empty or set r = n.', 'k');
      if (K < 1 || K > N) return fail('k must be between 1 and n (the number of items that must sit together).', 'k');
    }
    var steps = [], lin = perm(n, r), circ, rep = (type === 'bracelet');
    steps.push('Arrangements around a circle are equal when one is a rotation of the other, so we fix one item to remove the rotations: for r items placed in a circle the count is nPr / r.');
    if (R === 0) { circ = 1n; steps.push('r = 0: there is exactly one (empty) arrangement.'); }
    else if (hasK) {
      circ = K === N ? fact(N - 1) : fact(N - K) * fact(K);
      steps.push('Everyone is seated, so the full circle has (n − 1)! = ' + cutg(fact(N - 1), 50) + ' arrangements.');
      steps.push(K === N ? 'All ' + N + ' items must sit together, which is the whole circle: (n − 1)! = ' + cutg(circ, 60) + '.' : 'Treat the ' + K + ' items that must sit together as one block. The block and the other ' + (N - K) + ' items make ' + (N - K + 1) + ' units in a circle, giving (' + (N - K + 1) + ' − 1)! = ' + (N - K) + '! circular orders, and the block can be arranged inside in ' + K + '! ways: ' + (N - K) + '! × ' + K + '! = ' + cutg(circ, 60) + '.');
    } else {
      circ = lin / r;
      steps.push('nPr = ' + N + 'P' + R + ' = ' + cutg(lin, 60) + ' linear arrangements, so circular = ' + cutg(lin, 40) + ' / ' + R + ' = ' + cutg(circ, 60) + '.');
      if (R === N) steps.push('With r = n this is (n − 1)! = ' + (N - 1) + '! = ' + cutg(circ, 60) + '.');
    }
    var val = circ;
    if (rep) {
      if (R >= 3) { val = circ / 2n; steps.push('Necklace or bracelet: it can be turned over, so an arrangement and its mirror image are the same. For r ≥ 3 different items no arrangement equals its own mirror image, so every one is paired with exactly one other and the count is halved: ' + cutg(circ, 40) + ' / 2 = ' + cutg(val, 60) + '.'); }
      else steps.push('With r = ' + R + ' there is no mirror image different from the original, so the count is not halved.');
    }
    steps.push('Result: ' + (rep ? 'bracelet' : 'circular') + (hasK ? ' with ' + K + ' together' : '') + ' arrangements = ' + cutg(val, 60) + '.');
    var g = group(val), dg = digits(val);
    var cmpRows = [['Linear (row), r of n', 'nPr', lin], ['Circular, rotations equal', 'nPr / r', R === 0 ? 1n : lin / (R === 0 ? 1n : r)], ['Bracelet, rotations and reflections equal', 'nPr / (2r), r ≥ 3', R >= 3 ? lin / (2n * r) : (R === 0 ? 1n : lin / r)]];
    var chk = [];
    if (!hasK) {
      if (R >= 1) chk.push(['Circular × r = nPr', circ * r === lin]);
      if (R >= 1) chk.push(['Choose the items, then arrange them in a circle: nCr × (r − 1)! = circular', comb(n, r) * fact(R - 1) === circ]);
      if (R === N && N >= 1) chk.push(['Full circle: (n − 1)! × n = n!', fact(N - 1) * n === fact(N)]);
    } else {
      if (K < N) chk.push(['Probability form: together × C(n − 1, k) = (n − k) × (n − 1)!', circ * comb(N - 1, K) === BigInt(N - K) * fact(N - 1)]);
      chk.push(['Together count never exceeds the full circle (n − 1)!', circ <= fact(N - 1)]);
      if (K < N) chk.push(['Block \u00d7 inside arrangements: k! divides the count', circ % fact(K) === 0n]);
    }
    if (rep) chk.push(['Bracelet × 2 = circular (r ≥ 3)', R < 3 || val * 2n === circ]);
    chk.push(['Circular ≤ linear, and bracelet ≤ circular', circ <= (R === 0 ? 1n : lin) && val <= circ]);
    var pv = null;
    if (!hasK && R >= 1 && (val <= BigInt(PREVIEW_MAX) || (N <= 12 && R <= 7))) pv = previewCirc(N, R, rep, PREVIEW_MAX);
    return { ok: true, mode: 'circ', type: type, n: String(n), r: String(R), k: hasK ? String(K) : '', value: String(val), grouped: g, digits: dg, sci: sci(val, 6), steps: steps,
      sentence: (rep ? 'Bracelets' : 'Circular') + (hasK ? ' (' + K + ' together)' : '') + ': ' + (hasK ? '' : N + ' items, r = ' + R + ' → ') + g, linear: String(lin), circular: String(circ),
      compare: cmpRows.map(function (c) { return [c[0], c[1], String(c[2]), group(c[2])]; }), preview: pv, previewTotal: String(val), verify: chk, verifyOk: chk.every(function (c) { return c[1]; }) };
  }

  /* ---- Mode 06: permutations of a multiset (repeated letters or items) ---- */
  var MAX_MULTI_TEXT = 5000, MAX_GROUPS = 300, MAX_R_MULTI_N = 200;
  function foldChar(ch) { var u = ch.toUpperCase(); return Array.from(u).length === 1 ? u : ch; }
  /* Reads either a word/phrase (each character is an item) or group sizes such as "4,4,2,1". Returns groups [{label, count}] in first-seen order. */
  function parseMulti(inp) {
    var raw = inp.text === undefined || inp.text === null ? '' : String(inp.text), groups = [], i;
    if (inp.mode === 'counts') {
      var t = raw.replace(/[−–—]/g, '-').trim(); if (t === '') return { empty: true };
      var parts = t.split(/[\s,;+]+/).filter(function (x) { return x !== ''; });
      for (i = 0; i < parts.length; i++) {
        var q = parseCount(parts[i], 'Group sizes'); if (q.error) return { error: q.error }; if (q.empty) continue;
        if (q.value > BigInt(MAX_N)) return { error: 'A group size can be at most ' + MAX_N.toLocaleString('en-US') + '.' };
        if (q.value === 0n) continue; groups.push({ label: '', count: Number(q.value) });
      }
      if (parts.length > MAX_GROUPS * 4 || groups.length > MAX_GROUPS) return { error: 'At most ' + MAX_GROUPS + ' groups can be used.' };
      if (!groups.length) return { error: 'Enter at least one group size above zero, for example 4, 4, 2, 1.' };
      groups.forEach(function (g, j) { g.label = j < 26 ? String.fromCharCode(65 + j) : 'G' + (j + 1); });
      return { groups: groups, ignored: 0 };
    }
    if (raw.trim() === '') return { empty: true };
    var chars = Array.from(raw);
    if (chars.length > MAX_MULTI_TEXT) return { error: 'The text can be at most ' + MAX_MULTI_TEXT.toLocaleString('en-US') + ' characters.' };
    var map = Object.create(null), order = [], ignored = 0;
    chars.forEach(function (ch) {
      if (!inp.keepOther && !/[\p{L}\p{N}]/u.test(ch)) { ignored++; return; }
      var k = inp.caseSensitive ? ch : foldChar(ch);
      if (map[k] === undefined) { map[k] = 0; order.push(k); } map[k]++;
    });
    if (!order.length) return { error: 'No letters or digits were found to arrange. Add letters, or tick the option to count spaces and punctuation.' };
    order.forEach(function (k) { groups.push({ label: k === ' ' ? '␣' : k, count: map[k], raw: k }); });
    return { groups: groups, ignored: ignored };
  }
  /* distinct arrangements of the multiset, dictionary order by label, first `limit` only */
  function previewMulti2(groups, limit) {
    var g = groups.map(function (x) { return { l: x.raw !== undefined ? x.raw : x.label, c: x.count }; }).sort(function (a, b) { return a.l < b.l ? -1 : a.l > b.l ? 1 : 0; }), n = g.reduce(function (t, x) { return t + x.c; }, 0), cur = [], out = [], single = g.every(function (x) { return Array.from(x.l).length === 1; });
    (function go() { if (out.length >= limit) return; if (cur.length === n) { out.push(cur.join(single ? '' : ' ')); return; } for (var i = 0; i < g.length && out.length < limit; i++) { if (g[i].c === 0) continue; g[i].c--; cur.push(g[i].l); go(); cur.pop(); g[i].c++; } })();
    return out;
  }
  /* number of sequences of length r from the multiset (each type used at most its count): choose positions type by type */
  function multisetLen(counts, r) {
    var dp = [1n], s, j; for (s = 1; s <= r; s++) dp.push(0n);
    var size = 0;
    counts.forEach(function (m) {
      var nd = []; for (s = 0; s <= r; s++) nd.push(0n);
      for (s = 0; s <= Math.min(r, size + m); s++) { var acc = 0n; for (j = 0; j <= Math.min(m, s); j++) { if (dp[s - j] !== 0n) acc += comb(s, j) * dp[s - j]; } nd[s] = acc; }
      dp = nd; size += m;
    });
    return dp[r];
  }
  function solveMulti(inp) {
    var pm = parseMulti(inp);
    if (pm.empty) return hint(inp.mode === 'counts' ? 'Enter the size of each group of identical items, for example 4, 4, 2, 1.' : 'Enter a word or phrase, for example MISSISSIPPI.');
    if (pm.error) return fail(pm.error, 'text');
    var G = pm.groups, N = G.reduce(function (t, g) { return t + g.count; }, 0), K = G.length, i;
    if (N > MAX_N) return fail('The total number of items can be at most ' + MAX_N.toLocaleString('en-US') + ' in this calculator, so that every result stays exact and fast. You entered ' + N.toLocaleString('en-US') + '.', 'text');
    var hasR = !(inp.r === undefined || inp.r === null || String(inp.r).trim() === ''), R = null;
    if (hasR) {
      var b = typeof inp.r === 'bigint' ? { value: inp.r } : parseCount(inp.r, 'r'); if (b.error) return fail(b.error, 'r');
      if (b.value > BigInt(N)) return fail('r cannot be larger than the total number of items, ' + N + '.', 'r');
      if (N > MAX_R_MULTI_N) return fail('Arrangements of r items are available for up to ' + MAX_R_MULTI_N + ' items in total. You have ' + N + '.', 'r');
      R = Number(b.value);
    }
    /* main count: product of binomials C(n, n1) x C(n - n1, n2) x ... */
    var v = 1n, left = N, den = 1n, facts = [], dens = [];
    G.forEach(function (g) { v *= comb(left, g.count); left -= g.count; });
    G.forEach(function (g) { var f = fact(g.count); den *= f; dens.push(f); });
    var nf = fact(N), g1 = group(v), dg = digits(v), steps = [];
    var parts = G.map(function (g) { return g.count + '!'; });
    steps.push('Some items are identical, so swapping two identical items does not make a new arrangement. For n items with groups of identical items of sizes n₁, n₂, …, nₖ the number of distinct arrangements is n! / (n₁! × n₂! × … × nₖ!).');
    steps.push('Groups found: ' + G.map(function (g) { return (g.label === '' ? '?' : g.label) + ' × ' + g.count; }).join(', ') + '. Total n = ' + N + ' items in k = ' + K + ' group' + (K === 1 ? '' : 's') + '.');
    steps.push('Divisor: ' + (K <= 12 ? parts.join(' × ') : parts.slice(0, 6).join(' × ') + ' × … × ' + parts[K - 1]) + ' = ' + cutg(den, 60) + '.');
    steps.push(N + '! / ' + cutg(den, 40) + ' = ' + cutg(nf, 40) + ' / ' + cutg(den, 40) + ' = ' + cutg(v, 60) + '.');
    if (K > 1) steps.push('The same count as a product of choices: ' + (K <= 6 ? (function () { var l = N; return G.map(function (g) { var t = 'C(' + l + ', ' + g.count + ')'; l -= g.count; return t; }).join(' × '); })() : 'choose the positions for each group in turn') + ' = ' + cutg(v, 60) + '.');
    if (K === 1) steps.push('All items are identical, so there is only 1 arrangement.');
    if (K === N) steps.push('All items are different, so this is the ordinary n! = ' + cutg(nf, 60) + '.');
    var rv = null;
    if (hasR) {
      rv = multisetLen(G.map(function (g) { return g.count; }), R);
      steps.push('Arrangements of r = ' + R + ' items chosen from the multiset: choose positions for one group at a time, never using more than its available count, and add over the ways to split r among the groups. Result: ' + cutg(rv, 60) + '.');
    }
    var together = fact(K);
    var cmpRows = [['All items treated as different', 'n!', nf], ['Identical items not counted twice (this mode)', 'n! / (n₁! × … × nₖ!)', v], ['Each group kept as one block', 'k!', together]];
    var chk = [];
    chk.push(['Result × (n₁! × … × nₖ!) = n!', v * den === nf]);
    chk.push(['n! / divisor divides exactly (no remainder)', nf % den === 0n && nf / den === v]);
    chk.push(['Order of the groups does not change the count (taking them largest first)', (function () { var s2 = G.map(function (g) { return g.count; }).sort(function (a, b) { return b - a; }), l = N, x = 1n; s2.forEach(function (m) { x *= comb(l, m); l -= m; }); return x === v; })()]);
    chk.push(['Group sizes add up to n', G.reduce(function (t, g) { return t + g.count; }, 0) === N]);
    chk.push(['1 ≤ count ≤ n!', v >= 1n && v <= nf]);
    if (K >= 2) chk.push(['Removing one item from the largest group: count × (largest) = n × count of the smaller multiset', (function () { var s3 = G.map(function (g) { return g.count; }), mi = s3.indexOf(Math.max.apply(null, s3)), big = s3[mi]; var l = N - 1, x = 1n; s3[mi] = big - 1; s3.forEach(function (m) { if (m > 0) { x *= comb(l, m); l -= m; } }); return v * BigInt(big) === BigInt(N) * x; })()]);
    if (hasR) { chk.push(['r-item count never exceeds k^r', rv <= BigInt(K) ** BigInt(R)]); if (R === N) chk.push(['With r = n the r-item count equals the main count', rv === v]); if (R === 1) chk.push(['With r = 1 the count is k, the number of different items', rv === BigInt(K)]); if (R === 0) chk.push(['With r = 0 the count is 1', rv === 1n]); }
    var pv = (N <= 60 || v <= 24n) ? previewMulti2(G, PREVIEW_MAX) : null;
    return { ok: true, mode: 'multi', n: N, k: K, groups: G.map(function (g) { return { label: g.label, count: g.count, factorial: String(fact(g.count)) }; }), ignored: pm.ignored, value: String(v), grouped: g1, digits: dg, sci: sci(v, 6),
      divisor: String(den), nFactorial: String(nf), together: String(together), r: R === null ? '' : String(R), rValue: rv === null ? '' : String(rv), steps: steps,
      sentence: N + ' items, ' + K + ' group' + (K === 1 ? '' : 's') + ' → ' + g1, compare: cmpRows.map(function (c) { return [c[0], c[1], String(c[2]), group(c[2])]; }), preview: pv, previewTotal: String(v), verify: chk, verifyOk: chk.every(function (c) { return c[1]; }) };
  }

  /* ---- Mode 07: binomial coefficients and Pascal's triangle ---- */
  var MAX_ROW = 100, MAX_TRI = 30, MAX_EXPAND = 20, MAX_VANDER = 200;
  /* row n of Pascal's triangle by the multiplicative rule c(j+1) = c(j) x (n - j) / (j + 1): every division is exact */
  function pascalRow(n) { n = Number(n); var r = [1n], j; for (j = 0; j < n; j++) r.push(r[j] * BigInt(n - j) / BigInt(j + 1)); return r; }
  function popcount(n) { var c = 0; while (n > 0) { c += n & 1; n = Math.floor(n / 2); } return c; }
  function expandText(n) {
    var row = pascalRow(n), out = [], k;
    for (k = 0; k <= n; k++) {
      var c = row[k] === 1n && n > 0 ? '' : String(row[k]), a = n - k, b = k, t = c;
      if (a > 0) t += 'x' + (a > 1 ? '^' + a : ''); if (b > 0) t += (a > 0 ? ' ' : '') + 'y' + (b > 1 ? '^' + b : '');
      out.push(t === '' ? '1' : t);
    }
    return out.join(' + ');
  }
  function solveBinom(inp) {
    var a = typeof inp.n === 'bigint' ? { value: inp.n } : parseCount(inp.n, 'n');
    var hasK = !(inp.k === undefined || inp.k === null || String(inp.k).trim() === '');
    var b = hasK ? (typeof inp.k === 'bigint' ? { value: inp.k } : parseCount(inp.k, 'k')) : { empty: true };
    if (a.error) return fail(a.error, 'n'); if (b.error) return fail(b.error, 'k');
    if (a.empty) return hint('Enter n, the row number (rows start at 0), and optionally k, the position in the row, for example n = 10 and k = 3.');
    if (a.value > BigInt(MAX_N)) return fail('n can be at most ' + MAX_N.toLocaleString('en-US') + ' in this calculator, so that every result stays exact and the page stays fast.', 'n');
    if (hasK && b.value > a.value) return fail('k cannot be larger than n. Row n of Pascal’s triangle has entries k = 0 to n, so C(' + a.value + ', ' + b.value + ') is not in the triangle (it counts as 0 only by convention).', 'k');
    var n = a.value, N = Number(n), K = hasK ? Number(b.value) : null, res = { ok: true, mode: 'binom', n: String(n), k: hasK ? String(K) : '' }, steps = [], i;
    steps.push('The binomial coefficient C(n, k), also written nCk or “n choose k”, is the entry in row n, position k of Pascal’s triangle (both counted from 0). Formula: C(n, k) = n! / (k! (n − k)!).');
    var row = N <= MAX_ROW ? pascalRow(n) : null, mid = comb(n, BigInt(Math.floor(N / 2)));
    res.middle = String(mid); res.middleIndex = Math.floor(N / 2); res.middleDigits = digits(mid); res.rowSum = String(2n ** n); res.rowSumDigits = digits(2n ** n);
    res.oddCount = String(2 ** popcount(N) > 9e15 ? 2n ** BigInt(popcount(N)) : 2 ** popcount(N));
    var chk = [];
    if (hasK) {
      var v = comb(n, b.value), kk = Math.min(K, N - K);
      res.value = String(v); res.grouped = group(v); res.digits = digits(v); res.sci = sci(v, 6); res.sentence = 'C(' + N + ', ' + K + ') = ' + group(v);
      if (kk === 0) steps.push('k = ' + K + (K === 0 ? ' is the left edge' : ' = n is the right edge') + ' of the triangle, where every entry is 1: C(' + N + ', ' + K + ') = 1.');
      else {
        if (kk !== K) steps.push('Symmetry: C(' + N + ', ' + K + ') = C(' + N + ', ' + (N - K) + '), so use the smaller k = ' + kk + '.');
        var top = [], bot = [], j; if (kk <= 6) { for (j = 0; j < kk; j++) top.push(String(N - j)); for (j = kk; j >= 1; j--) bot.push(String(j)); } else { top = [String(N), String(N - 1), '…', String(N - kk + 1)]; bot = [String(kk), String(kk - 1), '…', '1']; }
        steps.push('C(' + N + ', ' + kk + ') = (' + top.join(' × ') + ') / (' + bot.join(' × ') + ') = ' + cutg(v, 60) + '.');
        if (N >= 1 && K >= 1 && K <= N - 1) { var p1 = comb(N - 1, K - 1), p2 = comb(N - 1, K); steps.push('Pascal’s rule: each entry is the sum of the two above it. C(' + N + ', ' + K + ') = C(' + (N - 1) + ', ' + (K - 1) + ') + C(' + (N - 1) + ', ' + K + ') = ' + cutg(p1, 30) + ' + ' + cutg(p2, 30) + ' = ' + cutg(v, 40) + '.'); res.parents = [String(p1), String(p2)]; }
      }
      steps.push('Result: C(' + N + ', ' + K + ') = ' + cutg(v, 60) + (res.digits > 6 ? ' (' + res.digits + ' digits, about ' + res.sci + ')' : '') + '.');
      /* identities */
      var hs = 0n, ci; for (ci = K; ci <= N; ci++) hs += comb(ci, K);
      res.hockey = { sum: String(hs), target: String(comb(N + 1, K + 1)), terms: N - K + 1 };
      chk.push(['Symmetry: C(n, k) = C(n, n − k)', comb(n, n - b.value) === v]);
      chk.push(['C(n, k) × k! × (n − k)! = n!', v * fact(K) * fact(N - K) === fact(N)]);
      if (N >= 1 && K >= 1) chk.push(['Pascal’s rule: C(n, k) = C(n−1, k−1) + C(n−1, k)', comb(N - 1, K - 1) + (K <= N - 1 ? comb(N - 1, K) : 0n) === v]);
      if (K >= 1) chk.push(['Absorption: k × C(n, k) = n × C(n−1, k−1)', BigInt(K) * v === n * comb(N - 1, K - 1)]);
      chk.push(['Hockey stick: C(k, k) + C(k+1, k) + … + C(n, k) = C(n+1, k+1)', hs === comb(N + 1, K + 1)]);
      chk.push(['Product form: n(n−1)…(n−k+1) / k! = C(n, k)', perm(n, b.value) / fact(K) === v && perm(n, b.value) % fact(K) === 0n]);
    }
    if (N <= 400) {
      var rr = N <= MAX_ROW ? row : pascalRow(N), t = 0n, alt = 0n; rr.forEach(function (x, ix) { t += x; alt += ix % 2 === 0 ? x : -x; });
      chk.push(['Row sum: C(n, 0) + … + C(n, n) = 2^n', t === 2n ** n]); chk.push(['Alternating row sum is 0 for n ≥ 1 (and 1 for n = 0)', alt === (N === 0 ? 1n : 0n)]);
      chk.push(['Row is symmetric and rises to the middle', rr.every(function (x, ix) { return x === rr[N - ix]; }) && rr.slice(0, Math.floor(N / 2) + 1).every(function (x, ix, arr) { return ix === 0 || x >= arr[ix - 1]; })]);
      var odd = 0; rr.forEach(function (x) { if (x % 2n === 1n) odd++; }); chk.push(['Odd entries in row n number 2^(number of 1s in binary n) (Lucas)', odd === 2 ** popcount(N)]);
    }
    if (N <= MAX_VANDER) { var sq = 0n; pascalRow(N).forEach(function (x) { sq += x * x; }); chk.push(['Vandermonde: C(n,0)² + C(n,1)² + … + C(n,n)² = C(2n, n)', sq === comb(2 * N, N)]); }
    res.row = row ? row.map(String) : null;
    var tri = [], tr = Math.min(N, MAX_TRI); for (i = 0; i <= tr; i++) tri.push(pascalRow(i).map(String)); res.triangle = tri; res.triangleRows = tr;
    res.expansion = N <= MAX_EXPAND ? expandText(N) : null;
    steps.push('Row ' + N + ' of Pascal’s triangle sums to 2^' + N + ' = ' + cutg(2n ** n, 40) + ', the number of subsets of an ' + N + '-element set. Its largest entry is the middle one, C(' + N + ', ' + res.middleIndex + ') = ' + cutg(mid, 40) + '.');
    res.steps = steps; res.verify = chk; res.verifyOk = chk.every(function (c) { return c[1]; });
    return res;
  }

  /* ---- Mode 08: combinatorial probability (exact rational arithmetic) ---- */
  var MAX_HYPER = 2000, MAX_BINOM = 1000, MAX_DICE_M = 100, MAX_DICE_F = 100, MAX_BDAY = 5000, MAX_BDAY_D = 1000000, MAX_RATIO_DIGITS = 300, ROWS_SHOWN = 61;
  function gcdB(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function reduceFrac(num, den) { if (digits(den) > 2500) return { num: num, den: den, reduced: false }; var g = gcdB(num, den); if (g > 1n) { num /= g; den /= g; } return { num: num, den: den, reduced: true }; }
  /* decimal string of num/den to sig significant digits: positional for 1e-4 <= value, else m x 10^e */
  function fmtDec(num, den, sig) {
    if (num === 0n) return '0';
    var e = digits(num) - digits(den), A = num, B = den, q;
    function adj() { A = num; B = den; if (e >= 0) B = den * 10n ** BigInt(e); else A = num * 10n ** BigInt(-e); }
    adj(); while (A < B) { e--; adj(); } while (A >= B * 10n) { e++; adj(); }
    q = (A * 10n ** BigInt(sig - 1) * 2n + B) / (2n * B);
    if (q >= 10n ** BigInt(sig)) { q = 10n ** BigInt(sig - 1); e++; }
    var D = String(q);
    if (e < -4) { var m = D[0] + (D.slice(1).replace(/0+$/, '') ? '.' + D.slice(1).replace(/0+$/, '') : ''); return m + ' × 10^' + e; }
    var ip, fp; if (e >= 0) { ip = D.slice(0, e + 1); while (ip.length < e + 1) ip += '0'; fp = D.slice(e + 1); } else { ip = '0'; fp = '0'.repeat(-e - 1) + D; }
    fp = fp.replace(/0+$/, ''); return ip + (fp ? '.' + fp : '');
  }
  function fmtPct(num, den) { return fmtDec(num * 100n, den, 8) + '%'; }
  function oneIn(num, den) { if (num === 0n) return null; var r = (den + num / 2n) / num; return { text: group(r), exact: den % num === 0n }; }
  function parseProb(text) {
    var s = String(text === undefined || text === null ? '' : text).replace(/ /g, ' ').trim().replace(/,/g, '');
    if (s === '') return { empty: true };
    var m, n, d;
    if ((m = /^(\d{1,15})\s*\/\s*(\d{1,15})$/.exec(s))) { n = BigInt(m[1]); d = BigInt(m[2]); if (d === 0n) return { error: 'The denominator of the probability cannot be 0.' }; }
    else if ((m = /^(\d*)\.?(\d*)\s*(%?)$/.exec(s)) && (m[1] !== '' || m[2] !== '')) { if (m[2].length > 12) return { error: 'Use at most 12 decimal places for p, or enter p as a fraction such as 1/6.' }; n = BigInt((m[1] || '0') + m[2]); d = 10n ** BigInt(m[2].length); if (m[3] === '%') d *= 100n; }
    else return { error: '“' + s.slice(0, 20) + '” is not a probability. Enter p as a fraction (1/6), a decimal (0.25) or a percent (25%).' };
    if (n > d) return { error: 'A probability cannot be more than 1 (100%). Enter p between 0 and 1.' };
    var g = gcdB(n, d); if (g > 1n) { n /= g; d /= g; } return { num: n, den: d };
  }
  function bigField(text, label, maxDigits) {
    var s = String(text === undefined || text === null ? '' : text).replace(/ /g, ' ').trim(); if (s === '') return { empty: true };
    var t = s.replace(/[,_ ]/g, ''); if (/^\d+\.0*$/.test(t)) t = t.replace(/\.0*$/, '');
    if (/^-\d+(\.\d*)?$/.test(t)) return { error: label + ' cannot be negative.' };
    if (/^\d*\.\d+$/.test(t)) return { error: label + ' must be a whole number.' };
    if (!/^\+?\d+$/.test(t)) return { error: '“' + s.slice(0, 20) + '” is not a whole number. Use digits only for ' + label + '.' };
    t = t.replace(/^\+/, '').replace(/^0+(?=\d)/, ''); if (t.length > maxDigits) return { error: label + ' is too large (more than ' + maxDigits + ' digits).' };
    return { value: BigInt(t) };
  }
  function small(text, label, max) { var a = bigField(text, label, 9); if (a.error || a.empty) return a; if (a.value > BigInt(max)) return { error: label + ' can be at most ' + max.toLocaleString('en-US') + ' for this kind of problem, so that every result stays exact and fast.' }; return { value: Number(a.value) }; }
  function evLabel(ev, k, X) { return X + (ev === 'ge' ? ' ≥ ' : ev === 'le' ? ' ≤ ' : ' = ') + k; }
  function evWords(ev) { return ev === 'ge' ? 'at least' : ev === 'le' ? 'at most' : 'exactly'; }
  /* shared finishing: counts[i] is the count for x = lo + i, total is the closed-form denominator, k the target, ev the event */
  function finishProb(res, o) {
    var counts = o.counts, lo = o.lo, total = o.total, ev = o.ev, k = o.k, i, x, hit = function (v) { return ev === 'ge' ? v >= k : ev === 'le' ? v <= k : v === k; };
    var yes = 0n, no = 0n, mx = 0n; counts.forEach(function (c, ix) { if (hit(lo + ix)) yes += c; else no += c; if (c > mx) mx = c; });
    var fr = reduceFrac(yes, total), cf = reduceFrac(total - yes, total);
    res.eventCount = String(yes); res.totalCount = String(total); res.num = String(fr.num); res.den = String(fr.den); res.reducedFrac = fr.reduced;
    res.fraction = cutg(fr.num, 40) + ' / ' + cutg(fr.den, 40); res.decimal = fmtDec(yes, total, 12); res.percent = fmtPct(yes, total);
    var o1 = oneIn(yes, total); res.oneIn = o1 ? (o1.exact ? 'exactly 1 in ' + o1.text : 'about 1 in ' + o1.text) : 'never (probability 0)';
    res.complement = { decimal: fmtDec(total - yes, total, 12), percent: fmtPct(total - yes, total), fraction: cutg(cf.num, 40) + ' / ' + cutg(cf.den, 40) };
    res.oddsFor = yes === 0n ? '0 : 1' : (total - yes === 0n ? '1 : 0' : cutg(yes, 20) + ' : ' + cutg(total - yes, 20));
    var hi = lo + counts.length - 1, from = lo, to = hi, c0 = Math.min(Math.max(k, lo), hi);
    if (counts.length > ROWS_SHOWN) { from = Math.max(lo, c0 - 30); to = Math.min(hi, from + ROWS_SHOWN - 1); from = Math.max(lo, to - ROWS_SHOWN + 1); }
    res.dist = []; for (x = from; x <= to; x++) { var c = counts[x - lo]; res.dist.push({ x: x, count: String(c), decimal: fmtDec(c, total, 8), percent: fmtPct(c, total), bar: mx === 0n ? 0 : Number(c * 1000n / mx) / 10, hit: hit(x) }); }
    res.distFrom = from; res.distTo = to; res.distLo = lo; res.distHi = hi; res.distTotalRows = counts.length; res.mode = 'prob';
    res.sentence = 'P(' + evLabel(ev, k, o.X) + ') = ' + res.fraction + ' ≈ ' + res.decimal;
    return { yes: yes, no: no };
  }
  function solveProb(inp) {
    var kind = inp.kind, ev = inp.ev || 'eq', chk = [], steps = [], res = { ok: true, kind: kind, ev: ev }, X;
    if (['hyper', 'binom', 'birthday', 'dice', 'ratio'].indexOf(kind) < 0) return fail('Choose a kind of problem.', 'kind');
    if (['eq', 'ge', 'le'].indexOf(ev) < 0) ev = 'eq'; res.ev = ev;
    var a, b, c, d;
    if (kind === 'hyper') {
      a = small(inp.a, 'The population size N', MAX_HYPER); b = small(inp.b, 'The number of wanted items K', MAX_HYPER); c = small(inp.c, 'The number drawn n', MAX_HYPER); d = small(inp.d, 'The target count k', MAX_HYPER);
      var L = [a, b, c, d], f = ['a', 'b', 'c', 'd'], q; for (q = 0; q < 4; q++) if (L[q].error) return fail(L[q].error, f[q]);
      if (a.empty || b.empty || c.empty || d.empty) return hint('Enter N (how many items in all), K (how many are of the wanted kind), n (how many you draw) and k (the count you want among those drawn), for example 52, 4, 5 and 1.');
      var N = a.value, K = b.value, n = c.value, k = d.value;
      if (K > N) return fail('K cannot be larger than N. You cannot have more wanted items than items in all.', 'b'); if (n > N) return fail('You cannot draw more items than there are: n cannot be larger than N.', 'c'); if (k > n) return fail('k cannot be larger than n. You cannot get more wanted items than you draw.', 'd');
      X = 'X'; var lo = Math.max(0, n - (N - K)), hi = Math.min(n, K), t = comb(K, lo) * comb(N - K, n - lo), counts = [t], j;
      for (j = lo; j < hi; j++) { t = t * BigInt(K - j) * BigInt(n - j) / (BigInt(j + 1) * BigInt(N - K - n + j + 1)); counts.push(t); }
      var total = 0n; counts.forEach(function (v) { total += v; });
      var r = finishProb(res, { counts: counts, lo: lo, total: total, ev: ev, k: k, X: X });
      res.params = { N: N, K: K, n: n, k: k }; res.name = 'Drawing ' + n + ' from ' + N + ' without replacement, ' + K + ' of them wanted';
      steps.push('Drawing without replacement. X is the number of wanted items among the ' + n + ' drawn from ' + N + ' (of which ' + K + ' are wanted). Every set of ' + n + ' items is equally likely, so P(X = j) = C(K, j) × C(N − K, n − j) / C(N, n).');
      steps.push('Total equally likely draws: C(' + N + ', ' + n + ') = ' + cutg(total, 50) + '.');
      var kk = Math.min(Math.max(k, lo), hi);
      steps.push('For j = ' + k + ': C(' + K + ', ' + k + ') × C(' + (N - K) + ', ' + (n - k) + ') = ' + cutg(comb(K, k), 30) + ' × ' + cutg(comb(N - K, n - k), 30) + ' = ' + cutg(k >= lo && k <= hi ? counts[k - lo] : 0n, 40) + ' draws.');
      if (ev !== 'eq') steps.push('Event “' + evWords(ev) + ' ' + k + '”: add the counts for j = ' + (ev === 'ge' ? k + ' to ' + hi : lo + ' to ' + k) + ' (' + cutg(r.yes, 40) + ' draws in all).');
      steps.push('Probability = ' + cutg(r.yes, 40) + ' / ' + cutg(total, 40) + ' = ' + res.fraction + ' ≈ ' + res.decimal + ' (' + res.percent + ').');
      chk.push(['All terms add up to C(N, n) (Vandermonde)', total === comb(N, n)]);
      chk.push(['Direct formula for X = k: C(K, k) C(N − K, n − k) / C(N, n)', (k >= lo && k <= hi ? counts[k - lo] : 0n) === comb(K, k) * comb(N - K, n - k)]);
      var mean = 0n; counts.forEach(function (v, ix) { mean += BigInt(lo + ix) * v; }); chk.push(['Mean number of wanted items is n K / N', mean * BigInt(N) === BigInt(n) * BigInt(K) * total]);
      chk.push(['P(event) + P(not event) = 1', r.yes + r.no === total]);
      chk.push(['Fraction and decimal agree', res.num !== undefined && BigInt(res.num) * total === r.yes * BigInt(res.den)]);
      chk.push(['Symmetry: swapping wanted and unwanted gives the same terms', counts.every(function (v, ix) { var jj = lo + ix; return v === comb(N - K, n - jj) * comb(K, jj); })]);
    } else if (kind === 'binom') {
      a = small(inp.a, 'The number of trials n', MAX_BINOM); b = parseProb(inp.b); c = small(inp.c, 'The target count k', MAX_BINOM);
      if (a.error) return fail(a.error, 'a'); if (b.error) return fail(b.error, 'b'); if (c.error) return fail(c.error, 'c');
      if (a.empty || b.empty || c.empty) return hint('Enter n (number of trials), p (chance of success each time, such as 1/6, 0.25 or 25%) and k (the number of successes you want), for example 10, 0.5 and 3.');
      var n2 = a.value, k2 = c.value, pn = b.num, pd = b.den, qn = pd - pn; if (k2 > n2) return fail('k cannot be larger than n. You cannot have more successes than trials.', 'c');
      var pa = [1n], pq = [1n], i2; for (i2 = 1; i2 <= n2; i2++) { pa.push(pa[i2 - 1] * pn); pq.push(pq[i2 - 1] * qn); }
      var counts2 = [], j2; for (j2 = 0; j2 <= n2; j2++) counts2.push(comb(n2, j2) * pa[j2] * pq[n2 - j2]); var total2 = pd ** BigInt(n2);
      var r2 = finishProb(res, { counts: counts2, lo: 0, total: total2, ev: ev, k: k2, X: 'X' });
      res.params = { n: n2, p: String(pn) + '/' + String(pd), k: k2 }; res.name = n2 + ' independent trials, success probability ' + pn + '/' + pd; res.pText = pn + ' / ' + pd + ' = ' + fmtDec(pn, pd, 8);
      steps.push('Independent trials with replacement. p = ' + pn + '/' + pd + ' (' + fmtDec(pn, pd, 8) + '), so q = 1 − p = ' + qn + '/' + pd + '. X is the number of successes in ' + n2 + ' trials: P(X = j) = C(n, j) p^j q^(n − j).');
      steps.push('For j = ' + k2 + ': C(' + n2 + ', ' + k2 + ') = ' + cutg(comb(n2, k2), 30) + ', p^' + k2 + ' = ' + cutg(pa[k2], 20) + ' / ' + cutg(pd ** BigInt(k2), 20) + ', q^' + (n2 - k2) + ' = ' + cutg(pq[n2 - k2], 20) + ' / ' + cutg(pd ** BigInt(n2 - k2), 20) + '.');
      steps.push('P(X = ' + k2 + ') = ' + cutg(counts2[k2], 40) + ' / ' + cutg(total2, 40) + ' = ' + fmtDec(counts2[k2], total2, 10) + '.');
      if (ev !== 'eq') steps.push('Event “' + evWords(ev) + ' ' + k2 + '”: add the terms for j = ' + (ev === 'ge' ? k2 + ' to ' + n2 : '0 to ' + k2) + '.');
      steps.push('Probability = ' + res.fraction + ' ≈ ' + res.decimal + ' (' + res.percent + ').');
      var s0 = 0n, m0 = 0n; counts2.forEach(function (v, ix) { s0 += v; m0 += BigInt(ix) * v; });
      chk.push(['All terms add up to 1: sum of C(n, j) p^j q^(n − j) = (p + q)^n', s0 === total2 && (pn + qn) === pd]);
      chk.push(['Direct formula for X = k: C(n, k) p^k q^(n − k)', counts2[k2] === comb(n2, k2) * pn ** BigInt(k2) * qn ** BigInt(n2 - k2)]);
      chk.push(['Mean number of successes is n p', m0 * pd === BigInt(n2) * pn * total2]);
      chk.push(['P(event) + P(not event) = 1', r2.yes + r2.no === total2]);
      chk.push(['Fraction and decimal agree', BigInt(res.num) * total2 === r2.yes * BigInt(res.den)]);
      chk.push(['Consecutive terms obey (j + 1) q P(j + 1) = (n \u2212 j) p P(j)', counts2.every(function (v, ix) { return ix === 0 || counts2[ix] * BigInt(ix) * qn === counts2[ix - 1] * BigInt(n2 - ix + 1) * pn; })]);
    } else if (kind === 'dice') {
      a = small(inp.a, 'The number of dice', MAX_DICE_M); b = small(inp.b, 'The number of faces', MAX_DICE_F); c = bigField(inp.c, 'The target sum', 7);
      if (a.error) return fail(a.error, 'a'); if (b.error) return fail(b.error, 'b'); if (c.error) return fail(c.error, 'c');
      if (a.empty || b.empty || c.empty) return hint('Enter the number of dice, the number of faces on each die (6 for an ordinary die) and the sum you are interested in, for example 2, 6 and 7.');
      var m = a.value, F = b.value, S = Number(c.value); if (m < 1) return fail('Use at least 1 die.', 'a'); if (F < 2) return fail('A die needs at least 2 faces.', 'b');
      var w = [1n], sm, y; for (i2 = 0; i2 < m; i2++) { var pre = [0n]; w.forEach(function (v) { pre.push(pre[pre.length - 1] + v); }); var nw = [], len = w.length + F; for (sm = 0; sm < len; sm++) { var hi3 = Math.min(sm - 1, w.length - 1), lo3 = Math.max(0, sm - F); nw.push(hi3 < lo3 ? 0n : pre[hi3 + 1] - pre[lo3]); } w = nw; }
      var counts3 = w.slice(m), total3 = BigInt(F) ** BigInt(m); /* sums m .. m*F */
      var r3 = finishProb(res, { counts: counts3, lo: m, total: total3, ev: ev, k: S, X: 'S' });
      res.params = { dice: m, faces: F, sum: S }; res.name = m + (m === 1 ? ' die' : ' dice') + ' with ' + F + ' faces';
      steps.push('Each of the ' + m + ' ' + (m === 1 ? 'die has' : 'dice has') + ' ' + F + ' equally likely faces, so there are ' + F + '^' + m + ' = ' + cutg(total3, 50) + ' equally likely outcomes. S is the sum of the faces, between ' + m + ' and ' + (m * F) + '.');
      steps.push('The number of outcomes with sum s is found by adding one die at a time: ways(s) after a die is the sum of the previous ' + F + ' ways(s − 1) to ways(s − ' + F + ').');
      var wk = S >= m && S <= m * F ? counts3[S - m] : 0n; steps.push('Outcomes with S = ' + S + ': ' + cutg(wk, 40) + ' of ' + cutg(total3, 40) + (S < m || S > m * F ? ' (this sum is impossible with these dice)' : '') + '.');
      if (ev !== 'eq') steps.push('Event “' + evWords(ev) + ' ' + S + '”: add the counts for ' + (ev === 'ge' ? 'sums ' + S + ' up to ' + (m * F) : 'sums ' + m + ' up to ' + S) + ' (' + cutg(r3.yes, 40) + ' outcomes).');
      steps.push('Probability = ' + res.fraction + ' ≈ ' + res.decimal + ' (' + res.percent + ').');
      var s3 = 0n, m3 = 0n; counts3.forEach(function (v, ix) { s3 += v; m3 += BigInt(m + ix) * v; });
      chk.push(['All counts add up to faces^dice', s3 === total3]);
      var ie = 0n; if (S >= m && S <= m * F) { for (i2 = 0; i2 <= m; i2++) { var top = S - F * i2 - 1; if (top < m - 1) break; ie += (i2 % 2 ? -1n : 1n) * comb(m, i2) * comb(top, m - 1); } }
      chk.push(['Inclusion–exclusion formula for the count at S = ' + S, ie === wk]);
      chk.push(['Mean sum is m (faces + 1) / 2', 2n * m3 === BigInt(m) * BigInt(F + 1) * total3]);
      chk.push(['Counts are symmetric about the mean sum', counts3.every(function (v, ix) { return v === counts3[counts3.length - 1 - ix]; })]);
      chk.push(['P(event) + P(not event) = 1', r3.yes + r3.no === total3]);
      chk.push(['Fraction and decimal agree', BigInt(res.num) * total3 === r3.yes * BigInt(res.den)]);
      if (total3 <= 300000n) { var bf = new Array(m * F + 1).fill(0), cnt = [], idx = new Array(m).fill(1), tot = 0; (function rec(dd, sum) { if (dd === m) { bf[sum]++; return; } for (var fc = 1; fc <= F; fc++) rec(dd + 1, sum + fc); })(0, 0); chk.push(['Brute-force enumeration of every outcome agrees', counts3.every(function (v, ix) { return v === BigInt(bf[m + ix]); })]); }
    } else if (kind === 'birthday') {
      a = small(inp.a, 'The number of people', MAX_BDAY); b = small(inp.b === '' || inp.b === undefined ? '365' : inp.b, 'The number of days', MAX_BDAY_D);
      if (a.error) return fail(a.error, 'a'); if (b.error) return fail(b.error, 'b'); if (a.empty) return hint('Enter the number of people in the group. The number of days in the year defaults to 365.');
      var P = a.value, D = b.value; if (D < 1) return fail('Use at least 1 day.', 'b');
      var distinct = perm(D, P), tot4 = BigInt(D) ** BigInt(P), shared = tot4 - distinct;
      var fr4 = reduceFrac(shared, tot4), fd = reduceFrac(distinct, tot4);
      res.mode = 'prob'; res.eventCount = String(shared); res.totalCount = String(tot4); res.num = String(fr4.num); res.den = String(fr4.den); res.reducedFrac = fr4.reduced;
      res.fraction = cutg(fr4.num, 40) + ' / ' + cutg(fr4.den, 40); res.decimal = fmtDec(shared, tot4, 12); res.percent = fmtPct(shared, tot4);
      var o4 = oneIn(shared, tot4); res.oneIn = o4 ? (o4.exact ? 'exactly 1 in ' + o4.text : 'about 1 in ' + o4.text) : 'never (probability 0)';
      res.complement = { decimal: fmtDec(distinct, tot4, 12), percent: fmtPct(distinct, tot4), fraction: cutg(fd.num, 40) + ' / ' + cutg(fd.den, 40) };
      res.oddsFor = shared === 0n ? '0 : 1' : distinct === 0n ? '1 : 0' : cutg(shared, 20) + ' : ' + cutg(distinct, 20);
      res.dist = null; res.params = { people: P, days: D }; res.name = P + ' people, ' + D + ' equally likely days'; res.sentence = 'P(at least two of ' + P + ' people share a day) = ' + res.fraction + ' ≈ ' + res.decimal;
      var th = null; if (D <= 100000) { var dd2 = 1n, tt2 = 1n, np; for (np = 1; np <= Math.min(D + 1, MAX_BDAY); np++) { dd2 *= BigInt(Math.max(0, D - np + 1)); tt2 *= BigInt(D); if (2n * dd2 <= tt2) { th = np; break; } } }
      res.threshold = th;
      steps.push('Assume each of the ' + P + ' people is equally likely to have any of ' + D + ' days. There are ' + D + '^' + P + ' = ' + cutg(tot4, 40) + ' equally likely assignments of days to people.');
      steps.push('Assignments in which everyone has a different day: ' + D + ' × ' + (D - 1) + ' × … × ' + (D - P + 1 > 0 ? (D - P + 1) : 0) + ' = P(' + D + ', ' + P + ') = ' + cutg(distinct, 40) + '.');
      steps.push('P(all different) = ' + cutg(fd.num, 40) + ' / ' + cutg(fd.den, 40) + ' \u2248 ' + res.complement.decimal + '. So P(at least two share a day) = 1 \u2212 that = ' + res.decimal + ' (' + res.percent + ').');
      if (P > D) steps.push('With more people than days, two must share a day (pigeonhole principle), so the probability is 1.');
      if (th) steps.push('The smallest group with a better than even chance (at least 50%) of a shared day has ' + th + ' people.');
      chk.push(['P(all different) = C(days, people) × people! / days^people', comb(D, P) * fact(P) === distinct]);
      chk.push(['P(shared) + P(all different) = 1', shared + distinct === tot4]);
      var seq = 1n, seqd = 1n, g; for (g = 0; g < P; g++) { seq *= BigInt(Math.max(0, D - g)); seqd *= BigInt(D); } chk.push(['Step-by-step product (1 − 0/D)(1 − 1/D)… equals the closed form', seq === distinct && seqd === tot4]);
      if (P > D) chk.push(['More people than days: probability is exactly 1', shared === tot4]); else chk.push(['Probability is between 0 and 1', shared >= 0n && shared <= tot4]);
      res.pigeon = P > D;
    } else {
      a = bigField(inp.a, 'The number of favourable outcomes', MAX_RATIO_DIGITS); b = bigField(inp.b, 'The number of possible outcomes', MAX_RATIO_DIGITS);
      if (a.error) return fail(a.error, 'a'); if (b.error) return fail(b.error, 'b'); if (a.empty || b.empty) return hint('Enter the number of favourable outcomes and the total number of equally likely outcomes, for example 4 and 52.');
      var Fv = a.value, T = b.value; if (T < 1n) return fail('The number of possible outcomes must be at least 1.', 'b'); if (Fv > T) return fail('Favourable outcomes cannot outnumber all possible outcomes.', 'a');
      var fr5 = reduceFrac(Fv, T), cf5 = reduceFrac(T - Fv, T);
      res.mode = 'prob'; res.eventCount = String(Fv); res.totalCount = String(T); res.num = String(fr5.num); res.den = String(fr5.den); res.reducedFrac = fr5.reduced;
      res.fraction = cutg(fr5.num, 40) + ' / ' + cutg(fr5.den, 40); res.decimal = fmtDec(Fv, T, 12); res.percent = fmtPct(Fv, T);
      var o5 = oneIn(Fv, T); res.oneIn = o5 ? (o5.exact ? 'exactly 1 in ' + o5.text : 'about 1 in ' + o5.text) : 'never (probability 0)';
      res.complement = { decimal: fmtDec(T - Fv, T, 12), percent: fmtPct(T - Fv, T), fraction: cutg(cf5.num, 40) + ' / ' + cutg(cf5.den, 40) };
      res.oddsFor = Fv === 0n ? '0 : 1' : Fv === T ? '1 : 0' : cutg(Fv, 20) + ' : ' + cutg(T - Fv, 20);
      res.dist = null; res.params = {}; res.name = 'Favourable over possible outcomes'; res.sentence = 'P = ' + cutg(Fv, 30) + ' / ' + cutg(T, 30) + ' = ' + res.fraction + ' ≈ ' + res.decimal;
      steps.push('When all outcomes are equally likely, probability = favourable outcomes / possible outcomes = ' + cutg(Fv, 40) + ' / ' + cutg(T, 40) + '.');
      steps.push(fr5.reduced ? (fr5.num === Fv ? 'The fraction is already in lowest terms.' : 'Divide top and bottom by their greatest common divisor to reduce it: ' + res.fraction + '.') : 'The fraction is too long to reduce on the page; the decimal below is exact to 12 digits.');
      steps.push('As a decimal ' + res.decimal + ', as a percentage ' + res.percent + ', and the chance of the event not happening is ' + res.complement.decimal + '.');
      chk.push(['Fraction equals the favourable / possible ratio (cross-multiplication)', fr5.num * T === Fv * fr5.den]);
      if (fr5.reduced) chk.push(['Fraction is in lowest terms (gcd of top and bottom is 1)', gcdB(fr5.num, fr5.den) === 1n]);
      chk.push(['P(event) + P(not event) = 1', Fv + (T - Fv) === T]);
      chk.push(['Probability is between 0 and 1', Fv >= 0n && Fv <= T]);
    }
        if (res.fraction.length > 50) res.sentence = res.sentence.replace(' = ' + res.fraction + ' \u2248', ' \u2248');
res.steps = steps; res.verify = chk; res.verifyOk = chk.every(function (v) { return v[1]; });
    return res;
  }

  var api = { MAX_N: MAX_N, MAX_STEP_DIGITS: MAX_STEP_DIGITS, PREVIEW_MAX: PREVIEW_MAX, parseCount: parseCount, fact: fact, perm: perm, comb: comb, permRep: permRep, combRep: combRep,
    group: group, digits: digits, sci: sci, cut: cut, cutg: cutg, labels: labels, previewPerm: previewPerm, previewComb: previewComb, readNR: readNR, solve: solve, solveComb: solveComb, solveRep: solveRep, solveFact: solveFact, solveCirc: solveCirc, solveMulti: solveMulti, solveBinom: solveBinom, solveProb: solveProb, fmtDec: fmtDec, fmtPct: fmtPct, MAX_HYPER: MAX_HYPER, MAX_BINOM: MAX_BINOM, MAX_DICE_M: MAX_DICE_M, MAX_DICE_F: MAX_DICE_F, MAX_BDAY: MAX_BDAY, MAX_BDAY_D: MAX_BDAY_D, ROWS_SHOWN: ROWS_SHOWN, pascalRow: pascalRow, expandText: expandText, MAX_ROW: MAX_ROW, MAX_TRI: MAX_TRI, MAX_EXPAND: MAX_EXPAND, MAX_VANDER: MAX_VANDER, parseMulti: parseMulti, multisetLen: multisetLen, MAX_MULTI_TEXT: MAX_MULTI_TEXT, MAX_GROUPS: MAX_GROUPS, MAX_R_MULTI_N: MAX_R_MULTI_N, previewCirc: previewCirc, MAX_FACT: MAX_FACT, dfact: dfact, trailingZeros: trailingZeros, MAX_R_REP: MAX_R_REP, previewWords: previewWords, previewMulti: previewMulti };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.COMBO = api;
})(typeof window !== 'undefined' ? window : this);
