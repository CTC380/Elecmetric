/* Elecmetric GCF Calculator: exact engine for Mode 03 (Euclidean Algorithm).
   Modulo-based Euclidean algorithm in BigInt (no floating-point loss), 2 to 20 integers, applied one number at a time:
   GCF(a, b, c) = GCF(GCF(a, b), c). Extended Euclidean algorithm gives Bezout coefficients with c1*n1 + c2*n2 + ... = GCF.
   Conventions: GCF is non-negative; signs are ignored for the GCF (GCF(-24, 36) = 12); GCF(0, n) = |n|; GCF(0, ..., 0) is undefined.
   Works in Node (module.exports) and in the browser (global EUC). */
(function (root) {
  'use strict';
  var MAX_TERMS = 20, MAX_DIGITS = 500, MINUS = ['\u2212', '\u2013', '\u2014', '\u2012'];

  function abs(x) { return x < 0n ? -x : x; }
  function cut(s) { s = String(s); return s.length > 40 ? s.slice(0, 18) + '\u2026' + s.slice(-18) + ' (' + s.length + ' digits)' : s; }
  function fail(msg, idx) { return { ok: false, error: msg, termIndex: idx === undefined ? -1 : idx }; }

  function tokens(text) {
    var s = String(text === undefined || text === null ? '' : text);
    MINUS.forEach(function (c) { s = s.split(c).join('-'); });
    s = s.replace(/\u00a0/g, ' ').replace(/\band\b/gi, ' ');
    return s.split(/[\s,;]+/).filter(function (t) { return t !== ''; });
  }
  function parseList(text) {
    var tk = tokens(text), out = [], i, t;
    if (tk.length === 0) return { ok: false, empty: true, error: 'Type two or more whole numbers, separated by commas, for example 48, 18.' };
    if (tk.length < 2) return { ok: false, empty: true, error: 'Enter at least two whole numbers.' };
    if (tk.length > MAX_TERMS) return fail('Use at most ' + MAX_TERMS + ' numbers.');
    for (i = 0; i < tk.length; i++) {
      t = tk[i];
      if (!/^[+-]?\d+$/.test(t)) return fail('"' + t.slice(0, 30) + '" is not a whole number. Use integers only; separate numbers with commas, spaces or new lines (write 1000, not 1,000).', i);
      if (t.replace(/^[+-]/, '').length > MAX_DIGITS) return fail('Number ' + (i + 1) + ' has more than ' + MAX_DIGITS + ' digits.', i);
      out.push(BigInt(t));
    }
    return { ok: true, nums: out };
  }

  /* Division form of the algorithm for a >= b >= 0: rows a = b x q + r until r = 0. */
  function euclid(a, b) {
    var rows = [], subs = 0n, q, r;
    while (b !== 0n) { q = a / b; r = a % b; rows.push({ a: a, b: b, q: q, r: r }); subs += q; a = b; b = r; }
    return { rows: rows, g: a, subs: subs };
  }
  /* Extended algorithm: a x + b y = g. Returns the g, x, y and the full table (i, q, r, x, y). */
  function egcd(a, b) {
    var r0 = a, r1 = b, s0 = 1n, s1 = 0n, t0 = 0n, t1 = 1n, q, t, table = [[0, null, r0, s0, t0], [1, null, r1, s1, t1]], i = 1;
    while (r1 !== 0n) {
      q = r0 / r1;
      t = r0 - q * r1; r0 = r1; r1 = t;
      t = s0 - q * s1; s0 = s1; s1 = t;
      t = t0 - q * t1; t0 = t1; t1 = t;
      i++; table.push([i, q, r1, s1, t1]);
    }
    return { g: r0, x: s0, y: t0, table: table };
  }
  function digits(x) { return String(x).length; }
  function sgn(v) { return v < 0n ? -1n : 1n; }

  function solve(opts) {
    opts = opts || {};
    var nums;
    if (opts.nums) nums = opts.nums.map(function (v) { return BigInt(v); });
    else { var p = parseList(opts.text); if (!p.ok) return p; nums = p.nums; }
    var n = nums.length, A = nums.map(abs), zeros = A.filter(function (v) { return v === 0n; }).length, anyNeg = nums.some(function (v) { return v < 0n; });
    var entered = nums.map(String), steps = [], stages = [], notes = [], warnings = [];

    if (zeros === n) {
      return { ok: true, status: 'undefined', count: n, entered: entered, gcf: null, valueText: 'GCF = undefined', sentence: 'GCF(' + entered.join(', ') + ') is undefined',
        stages: [], bezout: null, ext: null, verify: [['Every integer divides 0, so no greatest common divisor exists', true]], verifyOk: true,
        steps: ['Every integer divides 0, so GCF(0, 0, ..., 0) has no greatest value.', 'The GCF is therefore undefined; enter at least one non-zero number.'],
        warnings: ['GCF of all zeros is undefined.'], notes: [], rows: [['Numbers entered', entered.join(', '), n + ' numbers'], ['GCF (GCD, HCF)', 'undefined', 'every integer divides 0']],
        summary: 'GCF(' + entered.join(', ') + ') is undefined', divisions: 0, subtractions: '0' };
    }
    if (anyNeg) notes.push('Negative numbers: the GCF depends only on absolute values, so the signs are ignored in the division steps.');

    /* chain: g, then the next number */
    var g = A[0], C = [1n], i, divisions = 0, subs = 0n, m, hi, lo, e, d, st, ext = null, swapped;
    for (i = 1; i < n; i++) {
      m = A[i];
      swapped = g < m; hi = swapped ? m : g; lo = swapped ? g : m;
      d = lo === 0n ? { rows: [], g: hi, subs: 0n } : euclid(hi, lo);
      divisions += d.rows.length; subs += d.subs;
      e = egcd(g, m);
      if (n === 2) ext = e;
      C = C.map(function (c) { return c * e.x; }).concat([e.y]);
      st = { label: 'GCF(' + cut(g) + ', ' + cut(m) + ')', a: String(hi), b: String(lo), swapped: swapped && lo !== 0n, result: String(d.g),
        rows: d.rows.map(function (r) { return [String(r.a), String(r.b), String(r.q), String(r.r)]; }), zeroCase: lo === 0n, subs: String(d.subs) };
      stages.push(st);
      if (lo === 0n) steps.push(st.label + ': one number is 0, so the GCF is the other number, ' + d.g + '.');
      else {
        steps.push(st.label + ': ' + (st.swapped ? 'put the larger number first (' + cut(hi) + ', ' + cut(lo) + '), then divide' : 'divide the larger by the smaller') + ' and keep the remainder, using GCF(a, b) = GCF(b, a mod b).');
        d.rows.forEach(function (r, k) { steps.push('Step ' + (k + 1) + ': ' + r.a + ' = ' + r.b + ' \u00d7 ' + r.q + ' + ' + r.r + (r.r === 0n ? '  (remainder 0, stop)' : '')); });
        steps.push('The last non-zero remainder is ' + d.g + ', so ' + st.label + ' = ' + d.g + '.');
      }
      g = d.g;
    }
    if (n > 2) steps.push('Chaining the pairs gives GCF(' + entered.map(cut).join(', ') + ') = ' + g + '.');

    var coef = C.map(function (c, k) { return nums[k] < 0n ? -c : c; });
    var identity = coef.map(function (c, k) { return '(' + c + ') \u00d7 (' + nums[k] + ')'; }).join(' + ') + ' = ' + g;
    var bez = { coef: coef.map(String), identity: identity };
    if (n === 2) steps.push('Extended Euclid: ' + coef[0] + ' \u00d7 ' + nums[0] + ' + ' + coef[1] + ' \u00d7 ' + nums[1] + ' = ' + g + ' (B\u00e9zout identity).');
    else steps.push(identity.length > 400 ? 'B\u00e9zout coefficients found (listed in the results).' : 'B\u00e9zout combination: ' + identity);

    /* checks (independent of how the answer was reached) */
    var verify = [], qs = A.map(function (v) { return v / g; });
    verify.push(['The GCF ' + g + ' divides every number entered', A.every(function (v) { return v % g === 0n; })]);
    var qg = 0n; qs.forEach(function (v) { var a = qg, b = v; while (b !== 0n) { var t = a % b; a = b; b = t; } qg = a; });
    verify.push(['The numbers divided by the GCF share no factor above 1, so no larger common factor exists', qg === 1n]);
    var rev = A[n - 1]; for (i = n - 2; i >= 0; i--) { var x1 = rev, y1 = A[i]; while (y1 !== 0n) { var tt = x1 % y1; x1 = y1; y1 = tt; } rev = x1; }
    verify.push(['The result is the same when the numbers are taken in reverse order', rev === g]);
    var sum = 0n; coef.forEach(function (c, k) { sum += c * nums[k]; });
    verify.push(['B\u00e9zout identity holds: the coefficients combine the numbers to exactly ' + g, sum === g]);
    verify.push(['Each remainder is smaller than the previous divisor (the algorithm always ends)', stages.every(function (s) { return s.rows.every(function (r) { return BigInt(r[3]) < BigInt(r[1]); }); })]);
    verify.push(['Lam\u00e9 bound: no stage needs more than 5 \u00d7 (digits of the smaller number) divisions', stages.every(function (s) { return s.zeroCase || s.rows.length <= 5 * digits(s.b); })]);
    var verifyOk = verify.every(function (v) { return v[1] === true; });

    var rows = [['Numbers entered', entered.map(cut).join(', '), n + ' numbers'], ['GCF (GCD, HCF)', String(g), g === 1n ? 'the numbers are relatively prime' : 'last non-zero remainder'],
      ['Division steps', String(divisions), 'modulo method'], ['Subtraction steps avoided', String(subs), 'sum of the quotients: the repeated-subtraction method would need this many']];
    if (n === 2) rows.push(['B\u00e9zout coefficients', 'x = ' + coef[0] + ', y = ' + coef[1], 'x \u00d7 ' + nums[0] + ' + y \u00d7 ' + nums[1] + ' = ' + g]);
    if (g === 1n) warnings.push('The GCF is 1, so these numbers are relatively prime (coprime).');
    var sentence = 'GCF(' + entered.map(cut).join(', ') + ') = ' + g;
    return { ok: true, status: g === 1n ? 'coprime' : 'ok', count: n, entered: entered, gcf: String(g), valueText: 'GCF = ' + g, sentence: sentence, stages: stages,
      bezout: bez, ext: n === 2 ? { table: e0(ext, A) } : null, verify: verify, verifyOk: verifyOk, steps: steps, warnings: warnings, notes: notes, rows: rows,
      divisions: divisions, subtractions: String(subs), coprime: g === 1n,
      summary: sentence + '\nDivision steps: ' + divisions + (n === 2 ? '\nB\u00e9zout: ' + coef[0] + ' \u00d7 ' + nums[0] + ' + ' + coef[1] + ' \u00d7 ' + nums[1] + ' = ' + g : '') };
  }
  function e0(ext, A) { return ext.table.map(function (r) { return [String(r[0]), r[1] === null ? '\u2013' : String(r[1]), String(r[2]), String(r[3]), String(r[4])]; }); }

  var api = { solve: solve, parseList: parseList, euclid: euclid, egcd: egcd, tokens: tokens, MAX_TERMS: MAX_TERMS, MAX_DIGITS: MAX_DIGITS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EUC = api;
})(typeof self !== 'undefined' ? self : this);
