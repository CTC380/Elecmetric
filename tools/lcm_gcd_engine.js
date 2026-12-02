/* Elecmetric LCM Calculator: exact engine for Mode 03 (Combined LCM & GCD).
   Reads numbers with the Mode 01 parser (tools/lcm_engine.js), so the same inputs are accepted: whole numbers, signs ignored, up to 50 numbers of up to 100 digits.
   Returns the GCD and the LCM together. Two numbers: GCD by the Euclidean algorithm (every division shown), LCM(a, b) = a x b / GCD(a, b) computed as a / GCD x b,
   Bezout coefficients from the extended Euclidean algorithm (a x s + b x t = GCD) and the identity GCD x LCM = a x b. Three or more numbers: both values are folded
   one number at a time and the running GCD and LCM are shown after each number; GCD x LCM is then NOT the product of the numbers and the page says so.
   Conventions: GCD(0, n) = |n|, GCD(0, 0) = 0; LCM is 0 whenever an input is 0 (the LCM of the other numbers is also shown); repeated numbers are used once.
   Checked by routes that do not use the fold: divisibility both ways, coprime quotients, reverse order, Bezout identity, and prime exponents (min for GCD, max for LCM)
   when every number is at most 10^12. Works in Node and in the browser (global LcmGcd, which needs the global Lcm loaded first). */
(function (root) {
  'use strict';
  var Lc = (typeof module !== 'undefined' && module.exports) ? require('./lcm_engine.js') : root.Lcm;
  var abs = function (n) { return n < 0n ? -n : n; };
  function show(n) { var s = n.toString(); return s.length <= 40 ? s : s.slice(0, 10) + '\u2026' + s.slice(-6) + ' (' + s.length + ' digits)'; }
  function egcd(a, b) { var r0 = a, r1 = b, s0 = 1n, s1 = 0n, t0 = 0n, t1 = 1n, q, t; while (r1 !== 0n) { q = r0 / r1; t = r0 - q * r1; r0 = r1; r1 = t; t = s0 - q * s1; s0 = s1; s1 = t; t = t0 - q * t1; t0 = t1; t1 = t; } return { g: r0, s: s0, t: t0 }; }
  function distinct(list) { var seen = {}, out = []; list.forEach(function (v) { var a = abs(v), k = a.toString(); if (a !== 0n && !seen[k]) { seen[k] = 1; out.push(a); } }); return out; }
  function sgn(x) { return x < 0n ? '\u2212 ' + show(-x) : '+ ' + show(x); }

  function calc(opts) {
    opts = opts || {}; var view = opts.view || 'steps';
    if (['steps', 'brief'].indexOf(view) < 0) return { ok: false, error: 'Unknown view ' + view + '.', termIndex: -1 };
    var pr = Lc.parse(opts.text); if (!pr.ok) return pr;
    var vals = pr.vals, n = vals.length, absAll = vals.map(abs), used = distinct(vals), hasZero = absAll.some(function (x) { return x === 0n; }), neg = vals.some(function (x) { return x < 0n; });
    var steps = [], notes = [], pairs = [], rows = [], verify = [], i;
    var G = Lc.foldGcd(absAll), Lnz = used.length ? Lc.foldLcm(used) : 0n, L = hasZero ? 0n : Lnz;
    var shown = n <= 8 ? vals.map(show).join(', ') : vals.slice(0, 6).map(show).join(', ') + ', \u2026 (' + n + ' numbers)';
    if (neg) steps.push('The sign does not matter for a GCD or an LCM, so negative numbers are replaced by their absolute values: ' + vals.map(function (v, j) { return v < 0n ? '|' + show(v) + '| = ' + show(absAll[j]) : null; }).filter(Boolean).join(', ') + '.');
    var dupN = (hasZero ? vals.filter(function (v) { return v !== 0n; }).length : n) - used.length;
    if (dupN > 0) steps.push('Repeated values are used once, because a repeated number cannot change the GCD or the LCM. ' + used.length + ' distinct non-zero value' + (used.length === 1 ? ' is' : 's are') + ' left: ' + used.map(show).join(', ') + '.');
    if (hasZero) steps.push('At least one number is 0. GCD(0, n) = |n|, so a zero does not change the GCD. The only multiple of 0 is 0, so by the usual convention LCM = 0.' + (used.length ? ' The LCM of the non-zero numbers is ' + show(Lnz) + '.' : ' Every input is 0, so GCD(0, 0) = 0 by convention.'));
    var bez = null, two = used.length === 2, eu = null;
    if (used.length >= 1) {
      var g = used[0], l = used[0];
      pairs.push({ add: show(used[0]), g: g.toString(), l: l.toString() });
      for (i = 1; i < used.length; i++) {
        var y = used[i], ng = Lc.gcd(g, y), nl = l / Lc.gcd(l, y) * y;
        pairs.push({ add: show(y), g: ng.toString(), l: nl.toString() });
        g = ng; l = nl;
      }
    }
    if (two) {
      var A = used[0], B = used[1], hi = A >= B ? A : B, lo = A >= B ? B : A, E = Lc.euclid(A, B), ex = egcd(A, B);
      eu = E; bez = { x: ex.s.toString(), y: ex.t.toString(), a: A.toString(), b: B.toString() };
      steps.push('Euclidean algorithm for GCD(' + show(A) + ', ' + show(B) + '): ' + E.lines.join('; ') + '. The last non-zero remainder is the GCD, ' + show(E.g) + '.');
      steps.push('Divide first to keep the numbers small: LCM = ' + show(hi) + ' \u00f7 ' + show(E.g) + ' \u00d7 ' + show(lo) + ' = ' + show(hi / E.g * lo) + '. The same result from the product: ' + show(A) + ' \u00d7 ' + show(B) + ' \u00f7 ' + show(E.g) + ' = ' + show(A * B / E.g) + '.');
      steps.push('Check the identity GCD \u00d7 LCM = a \u00d7 b: ' + show(E.g) + ' \u00d7 ' + show(L) + ' = ' + show(E.g * L) + ' = ' + show(A) + ' \u00d7 ' + show(B) + '.');
      if (view === 'steps') steps.push('Bezout form from the extended Euclidean algorithm: ' + show(A) + ' \u00d7 (' + show(ex.s) + ') ' + sgn(ex.t) + ' \u00d7 ' + show(B) + ' = ' + show(ex.g) + '. A multiple of the GCD can always be written as a combination of the two numbers like this.');
    } else if (used.length > 2) {
      steps.push('Fold both values one number at a time: GCD(a, b, c) = GCD(GCD(a, b), c) and LCM(a, b, c) = LCM(LCM(a, b), c). The running values after each number are in the table below.');
      for (i = 1; i < used.length; i++) {
        var pg = BigInt(pairs[i - 1].g), pl = BigInt(pairs[i - 1].l), e2 = Lc.euclid(pg, used[i]);
        if (view === 'steps' || i < 4) steps.push('Add ' + show(used[i]) + ': GCD(' + show(pg) + ', ' + show(used[i]) + ') = ' + show(e2.g) + ' (' + e2.lines.join('; ') + '). LCM = ' + show(pl) + ' \u00f7 ' + show(Lc.gcd(pl, used[i])) + ' \u00d7 ' + show(used[i]) + ' = ' + show(BigInt(pairs[i].l)) + '.');
      }
      if (view === 'brief' && used.length > 4) steps.push('\u2026 the remaining numbers are folded in the same way (see the table).');
    } else if (used.length === 1) steps.push('Only one distinct non-zero number is left, ' + show(used[0]) + ', so its GCD and its LCM are the number itself.');
    if (used.length) steps.push('Result: GCD = ' + show(G) + ' and LCM = ' + show(L) + (hasZero ? ' (0 by convention; ' + show(Lnz) + ' without the zeros)' : '') + '.');

    var coprime = used.length >= 2 && G === 1n, reduced = two ? [(used[0] / G).toString(), (used[1] / G).toString()] : null;
    if (used.length) {
      verify.push(['The GCD ' + show(G) + ' divides every number (remainder 0 each time)', absAll.every(function (v) { return v % (G === 0n ? 1n : G) === 0n; })]);
      if (G !== 0n) verify.push(['The quotients number \u00f7 GCD have GCD 1, so no larger common divisor exists', Lc.foldGcd(used.map(function (v) { return v / G; })) === 1n]);
      verify.push(['The LCM of the non-zero numbers, ' + show(Lnz) + ', is divisible by every number', used.every(function (v) { return Lnz % v === 0n; })]);
      verify.push(['The quotients LCM \u00f7 number have GCD 1, so no smaller common multiple exists', Lc.foldGcd(used.map(function (v) { return Lnz / v; })) === 1n]);
      verify.push(['Folding the numbers in the reverse order gives the same GCD and LCM', Lc.foldGcd(used.slice().reverse()) === Lc.foldGcd(used) && Lc.foldLcm(used.slice().reverse()) === Lnz]);
      if (two) { verify.push(['GCD \u00d7 LCM equals the product of the two numbers (' + show(G) + ' \u00d7 ' + show(Lnz) + ' = ' + show(used[0] * used[1]) + ')', G * Lnz === used[0] * used[1]]);
        verify.push(['Bezout identity: ' + show(used[0]) + ' \u00d7 (' + show(BigInt(bez.x)) + ') + ' + show(used[1]) + ' \u00d7 (' + show(BigInt(bez.y)) + ') = ' + show(G), used[0] * BigInt(bez.x) + used[1] * BigInt(bez.y) === G]); }
      if (used.every(function (v) { return v <= 1000000000000n; })) {
        var mx = {};
        used.forEach(function (v) { Lc.factor(Number(v)).forEach(function (p) { mx[p[0]] = Math.max(mx[p[0]] || 0, p[1]); }); });
        var facs = used.map(function (v) { var o = {}; Lc.factor(Number(v)).forEach(function (p) { o[p[0]] = p[1]; }); return o; }), pg2 = 1n, pl2 = 1n;
        Object.keys(mx).forEach(function (k) { var lo2 = Math.min.apply(null, facs.map(function (o) { return o[k] || 0; })); pg2 *= BigInt(k) ** BigInt(lo2); pl2 *= BigInt(k) ** BigInt(mx[k]); });
        verify.push(['Prime exponents agree: the lowest powers multiply to the GCD and the highest powers to the LCM', pg2 === G && pl2 === Lnz]);
      }
    }
    if (hasZero) { verify.push(['Convention applied: the LCM of numbers that include 0 is 0', L === 0n]); verify.push(['GCD(0, n) = |n|: the zeros do not change the GCD', G === Lc.foldGcd(used)]); }
    if (!used.length) verify.push(['Every input is 0, so GCD = 0 and LCM = 0', G === 0n && L === 0n]);
    var verifyOk = verify.every(function (v) { return v[1] === true; });
    rows.push(['GCD', G.toString(), hasZero && !used.length ? 'GCD(0, 0) = 0 by convention' : 'Greatest common divisor of the numbers']);
    rows.push(['LCM', L.toString(), hasZero ? 'By convention, because an input is 0' : 'Least common multiple of the numbers']);
    if (hasZero && used.length) rows.push(['LCM without the zeros', Lnz.toString(), 'LCM of ' + used.map(show).join(', ')]);
    if (two) { rows.push(['Product of the two numbers', (used[0] * used[1]).toString(), 'GCD \u00d7 LCM = ' + (G * Lnz).toString()]); rows.push(['Numbers \u00f7 GCD', reduced.join(' : '), 'The two numbers in lowest terms, ' + (G === 1n ? 'already coprime' : 'both divided by ' + show(G))]); }
    if (used.length >= 2) rows.push(['Coprime', coprime ? 'Yes' : 'No', coprime ? 'GCD is 1, so the LCM of two such numbers is their product' : 'The numbers share a common factor ' + show(G)]);
    rows.push(['Numbers read', String(n), used.length + ' distinct non-zero value' + (used.length === 1 ? '' : 's')]);
    if (L !== 0n) rows.push(['Digits in the LCM', String(L.toString().length), '']);
    if (used.length > 2) notes.push('For three or more numbers, GCD \u00d7 LCM is not the product of the numbers. That identity holds for two numbers only.');
    if (used.length === 1 && !hasZero) notes.push('A single number is its own GCD and LCM. Add a second number to compare.');
    if (neg) notes.push('Signs are ignored: the GCD and LCM are never negative.');
    notes.push('A comma separates numbers, so type 1000, not 1,000.');
    var sentence = 'GCD(' + shown + ') = ' + show(G) + ' and LCM(' + shown + ') = ' + show(L);
    var summary = ['LCM & GCD Calculator (Elecmetric)', 'Numbers: ' + vals.map(String).join(', '), 'GCD = ' + G, 'LCM = ' + L, '', 'Working:'].concat(steps.map(function (s, j) { return (j + 1) + '. ' + s; })).concat(['', 'Checks: ' + (verifyOk ? 'all ' + verify.length + ' passed' : 'a check failed')]).join('\n');
    return { ok: true, n: n, values: vals.map(String), distinct: used.map(String), gcd: G.toString(), lcm: L.toString(), withoutZero: hasZero && used.length ? Lnz.toString() : null, zero: hasZero, negative: neg, coprime: coprime, reduced: reduced, bezout: bez, euclid: eu ? eu.lines : null, pairs: pairs,
      view: view, steps: steps, rows: rows, verify: verify, verifyOk: verifyOk, notes: notes, warnings: [], sentence: sentence, summary: summary,
      quotients: (!hasZero && used.length) ? used.map(function (v) { return { n: v.toString(), g: (G === 0n ? 0n : v / G).toString(), l: (L / v).toString() }; }) : [] };
  }
  var api = { calc: calc, egcd: egcd, parse: Lc.parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LcmGcd = api;
})(typeof window !== 'undefined' ? window : this);
