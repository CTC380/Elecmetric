/* Elecmetric Rounding Calculator: exact engine for Mode 04 (Custom Multiple & Fraction Rounding).
   Rounds a number to the nearest multiple of an increment m (5, 0.25, 1/8, 1 1/2, 2.5e-1, any positive decimal or fraction) under any of the nine rounding rules: R = m * round(x / m).
   Everything is exact rational arithmetic in BigInt: x = s * N / 10^k, m = a / b, the quotient x / m = s * N * b / (10^k * a) is rounded to a whole number of multiples
   by the chosen rule, and R = K * a / b is shown as a decimal (exact when m terminates), as a reduced fraction and as a mixed number. No floating point.
   Built on the exact Mode 01 engine (tools/round_engine.js, global RND) for number parsing and rule names. Works in Node (module.exports) and in the browser (global RMU). */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('./round_engine.js') : root.RND;
  var MINUS = '\u2212', MAXD = 100, NEAREST = { away: 1, toward0: 1, even: 1, odd: 1, posinf: 1, neginf: 1 };
  var VULGAR = { '\u00bd': '1/2', '\u00bc': '1/4', '\u00be': '3/4', '\u2153': '1/3', '\u2154': '2/3', '\u215b': '1/8', '\u215c': '3/8', '\u215d': '5/8', '\u215e': '7/8' };
  var PRESETS = ['2', '5', '10', '50', '100', '0.01', '0.05', '0.1', '0.25', '0.5', '1/2', '1/4', '1/8', '1/16'];
  function fail(m) { return { ok: false, error: m }; }
  function P10(n) { return 10n ** BigInt(n); }
  function babs(x) { return x < 0n ? -x : x; }
  function gcd(a, b) { a = babs(a); b = babs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function cut(s) { s = String(s); return s.length > 40 ? s.slice(0, 18) + '\u2026' + s.slice(-18) + ' (' + s.length + ' characters)' : s; }
  function fmtScaled(v, c, trim) {
    var neg = v < 0n, str = babs(v).toString(), ip, fp = '';
    if (c > 0) { if (str.length < c + 1) str = new Array(c + 2 - str.length).join('0') + str; ip = str.slice(0, str.length - c); fp = str.slice(str.length - c); if (trim) fp = fp.replace(/0+$/, ''); } else ip = str;
    return (neg && v !== 0n ? '-' : '') + ip + (fp ? '.' + fp : '');
  }
  /* an exact rational n/d as decimal text when it terminates (denominator 2^i 5^j), else null; pad = decimals to keep */
  function termDec(n, d, pad, group) {
    var g = gcd(n, d); if (g === 0n) g = 1n; n /= g; d /= g; var i = 0, j = 0, t = d;
    while (t % 2n === 0n) { t /= 2n; i++; } while (t % 5n === 0n) { t /= 5n; j++; }
    if (t !== 1n) return null;
    var c = Math.max(i, j), v = n * (P10(c) / d), txt = fmtScaled(v, c, true);
    if (pad && pad > c) txt = fmtScaled(v * P10(pad - c), pad, false);
    if (group) { var neg = txt.charAt(0) === '-', parts = (neg ? txt.slice(1) : txt).split('.'); parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); txt = (neg ? '-' : '') + parts.join('.'); }
    return txt;
  }
  /* long division of n/d to `digits` decimals, truncated, for display of non-terminating values */
  function approx(n, d, digits) { var neg = n < 0n; n = babs(n); var v = n * P10(digits) / d; return fmtScaled(neg ? -v : v, digits, true); }
  function fracText(n, d) {
    var neg = n < 0n, a = babs(n), g = gcd(a, d); if (g === 0n) g = 1n; a /= g; d /= g;
    var w = a / d, r = a % d, sg = neg && a !== 0n ? MINUS : '';
    return { improper: d === 1n ? sg + w.toString() : sg + a + '/' + d, mixed: d === 1n ? sg + w.toString() : (w === 0n ? sg + r + '/' + d : sg + w + ' ' + r + '/' + d), num: neg ? -a : a, den: d, plain: (neg && a !== 0n ? '-' : '') + (d === 1n ? w.toString() : a + '/' + d) };
  }
  function parseInc(text) {
    var t = String(text === undefined || text === null ? '' : text).replace(/[\u2212\u2013\u2014\u2012]/g, '-').replace(/\u00a0/g, ' ').trim();
    if (t === '') return { ok: false, empty: true, error: 'Enter the increment.', hint: 'Enter the increment to round to, such as 5, 0.25, 1/8 or 1 1/2. Pick one of the buttons, or type your own.' };
    t = t.replace(/(\d)?\s*([\u00bd\u00bc\u00be\u2153\u2154\u215b\u215c\u215d\u215e])/, function (m, w, v) { return (w ? w + ' ' : '') + VULGAR[v]; });
    if (/^-/.test(t)) return fail('The increment must be positive. Use 5 to round to multiples of 5; the sign of the number is handled separately.');
    var m = /^(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(t), a, b;
    if (m) { b = BigInt(m[3]); a = BigInt(m[1]) * b + BigInt(m[2]); if (m[1].length > MAXD || m[2].length > MAXD || m[3].length > MAXD) return fail('The increment has too many digits. Use at most ' + MAXD + ' digits in each part.'); }
    else if ((m = /^(\d+)\s*\/\s*(\d+)$/.exec(t))) { a = BigInt(m[1]); b = BigInt(m[2]); if (m[1].length > MAXD || m[2].length > MAXD) return fail('The increment has too many digits. Use at most ' + MAXD + ' digits in each part.'); }
    else if (/\//.test(t)) return fail('Write a fraction as 1/8, or a mixed number as 1 1/2: whole numbers on both sides of the slash.');
    else {
      var p = R.parseNumber(t); if (!p.ok) return { ok: false, error: 'Increment: ' + p.error };
      if (p.s < 0) return fail('The increment must be positive. Use 5 to round to multiples of 5; the sign of the number is handled separately.');
      if (p.N.toString().length > MAXD || p.k > MAXD * 3) return fail('The increment has too many digits. Use at most ' + MAXD + ' digits.');
      a = p.N; b = P10(p.k);
    }
    if (b === 0n) return fail('A fraction cannot have a denominator of zero.');
    if (a === 0n) return fail('The increment cannot be zero: every number is a multiple of zero only if it is zero.');
    var g = gcd(a, b); a /= g; b /= g;
    var dm = /^[^eE\/]*\.(\d+)/.exec(t), pad = dm && !/[eE]/.test(t) ? dm[1].length : 0;
    return { ok: true, a: a, b: b, pad: pad, fraction: /\//.test(t), text: t };
  }
  /* integer multiples count: round |n|/d to a whole number by a rule; s is the sign of the number */
  function pickK(s, n, d, rule) {
    var q0 = n / d, r = n % d, exact = r === 0n, cmp = exact ? 'exact' : (2n * r < d ? 'below' : 2n * r > d ? 'above' : 'tie'), up;
    if (exact) up = false;
    else if (NEAREST[rule]) {
      if (cmp === 'below') up = false; else if (cmp === 'above') up = true;
      else up = rule === 'away' ? true : rule === 'toward0' ? false : rule === 'even' ? (q0 % 2n === 1n) : rule === 'odd' ? (q0 % 2n === 0n) : rule === 'posinf' ? s > 0 : s < 0;
    } else up = rule === 'ceiling' ? s > 0 : rule === 'floor' ? s < 0 : false;
    var mag = q0 + (up ? 1n : 0n);
    return { q0: q0, r: r, exact: exact, cmp: cmp, up: up, K: s < 0 ? -mag : mag, tie: cmp === 'tie' };
  }
  function evalOne(num, inc, rule, keepZeros, group) {
    var s = num.s, n = num.N * inc.b, d = P10(num.k) * inc.a, o = pickK(s, n, d, rule);
    var Rn = o.K * inc.a, Rd = inc.b, dec = termDec(Rn, Rd, keepZeros ? inc.pad : 0, group), fr = fracText(Rn, Rd);
    var xn = BigInt(s) * num.N, xd = P10(num.k), dn = Rn * xd - xn * Rd, dd = Rd * xd; // signed difference result - x = dn/dd
    return { o: o, K: o.K, Rn: Rn, Rd: Rd, dec: dec, fr: fr, dn: dn, dd: dd };
  }
  function ratText(n, d, trimTo) { var t = termDec(n, d, 0, false); if (t !== null) return t; var f = fracText(n, d); return f.plain + ' (\u2248 ' + approx(n, d, trimTo || 8) + ')'; }
  function solve(opts) {
    opts = opts || {};
    var num = R.parseNumber(opts.text); if (!num.ok) return num;
    var inc = parseInc(opts.inc); if (!inc.ok) return inc;
    var rule = opts.rule === undefined || opts.rule === null || opts.rule === '' ? 'away' : opts.rule; if (!R.RULE[rule]) return fail('Unknown rounding rule.');
    var keepZeros = opts.keepZeros === undefined ? true : !!opts.keepZeros, group = !!opts.group, RU = R.RULE[rule];
    var s = num.s, zero = num.N === 0n, neg = s < 0, xs = fmtScaled(BigInt(s) * num.N, num.k, true), ev = evalOne(num, inc, rule, keepZeros, group), o = ev.o;
    var incTxt = ratText(inc.a, inc.b), incFr = fracText(inc.a, inc.b), incDec = termDec(inc.a, inc.b, 0, false);
    var xn = BigInt(s) * num.N, xd = P10(num.k), Kf = o.q0, Kc = o.exact ? o.q0 : o.q0 + 1n;
    var lowK = neg ? -Kc : Kf, upK = neg ? -Kf : Kc; if (zero) { lowK = 0n; upK = 0n; }
    var lowN = lowK * inc.a, upN = upK * inc.a, between = !o.exact;
    var resText = ev.dec !== null ? ev.dec : ev.fr.plain + ' (\u2248 ' + approx(ev.Rn, ev.Rd, 10) + ')', resClean = ev.dec !== null ? ev.dec : ev.fr.plain;
    var absN = babs(ev.dn), diffTxt = ratText(absN, ev.dd), signed = (ev.dn > 0n ? '+' : ev.dn < 0n ? MINUS : '') + ratText(absN, ev.dd);
    var relTxt = '0'; if (ev.dn !== 0n && xn !== 0n) { var num2 = absN * 100n * xd, den2 = babs(xn) * ev.dd, cur = num2, t = 0; while (cur < den2 * 100000n) { cur *= 10n; t++; } relTxt = fmtScaled(cur / den2, t, true); }
    var dir = ev.dn > 0n ? 'up' : ev.dn < 0n ? 'down' : 'none';
    var notes = [], steps = [];
    if (zero) notes.push('Zero is a multiple of every increment, so it stays zero.');
    if (o.tie) notes.push('The number is exactly halfway between two multiples of ' + incTxt + ', a tie. The rounding rule decides: ' + RU.tie + '.');
    if (o.exact && !zero) notes.push('The number is already an exact multiple of ' + incTxt + ', so it does not change under any rule.');
    if (ev.dec === null) notes.push('The result is not a terminating decimal because the increment ' + incFr.plain + ' is not a sum of tenths. It is shown as an exact fraction with its decimal approximation.');
    /* quotient x/m as exact text */
    var qn = BigInt(s) * num.N * inc.b, qd = P10(num.k) * inc.a, qTxt = ratText(qn, qd, 10);
    steps.push('Read the number exactly: ' + cut(xs) + (neg ? ' (negative)' : '') + ', and the increment m = ' + (inc.fraction ? incFr.plain + (incDec !== null ? ' = ' + incDec : '') : incTxt) + '. Both are held as exact numbers, not binary floating-point values.');
    steps.push('Divide the number by the increment to find how many increments fit: x \u00f7 m = ' + cut(xs) + ' \u00f7 ' + incFr.plain + ' = ' + cut(qTxt) + '.');
    if (zero) steps.push('The quotient is zero, a whole number, so the result is zero.');
    else if (o.exact) steps.push('The quotient is a whole number, ' + cut(String(o.K)) + ', so the number is already a multiple of the increment and nothing is rounded.');
    else {
      steps.push('The two neighbouring whole numbers of multiples are ' + lowK + ' and ' + upK + ', so the number lies between ' + cut(ratText(lowN, inc.b)) + ' (' + lowK + ' \u00d7 ' + incFr.plain + ') and ' + cut(ratText(upN, inc.b)) + ' (' + upK + ' \u00d7 ' + incFr.plain + ').');
      if (NEAREST[rule]) steps.push('Compare the part of an increment beyond the lower multiple with half an increment: it is ' + (o.cmp === 'below' ? 'less than half, so the nearer multiple is the one closer to zero' : o.cmp === 'above' ? 'more than half, so the nearer multiple is the one further from zero' : 'exactly half, a tie. The rule \u201c' + RU.name + '\u201d decides: ' + RU.tie) + '.' + (neg ? ' (The comparison is made on the size, and the sign is put back at the end.)' : ''));
      else steps.push('The rule \u201c' + RU.name + '\u201d does not compare distances: ' + RU.tie + '. The number is not an exact multiple, so it goes to ' + (ev.K === upK ? 'the upper' : 'the lower') + ' neighbour.');
    }
    steps.push('The number of increments is ' + ev.K + ', so the result is R = ' + ev.K + ' \u00d7 ' + incFr.plain + ' = ' + cut(resClean) + (ev.dec !== null && ev.fr.den !== 1n ? ' = ' + ev.fr.mixed : '') + '.');
    steps.push('Difference from the original: |' + cut(resClean) + ' ' + MINUS + ' ' + (neg ? '(' + MINUS + cut(xs.replace('-', '')) + ')' : cut(xs)) + '| = ' + cut(diffTxt) + (zero ? '' : ', about ' + relTxt + ' % of the original') + '.');
    /* alternatives, presets */
    var alts = R.RULES.map(function (r) { var e = evalOne(num, inc, r[0], keepZeros, false); return { id: r[0], name: r[1], result: e.dec !== null ? e.dec : e.fr.plain, K: String(e.K), diff: ratText(babs(e.dn), e.dd), changed: e.dn !== 0n, current: r[0] === rule, tie: e.o.tie }; });
    var common = PRESETS.map(function (pt) { var pi = parseInc(pt), e = evalOne(num, pi, rule, true, false), f = fracText(pi.a, pi.b); return { inc: pt, incText: f.plain, result: e.dec !== null ? e.dec : e.fr.plain, mixed: e.fr.mixed, K: String(e.K), diff: ratText(babs(e.dn), e.dd), current: pt === String(opts.inc || '').trim() }; });
    /* checks */
    var verify = [], Rv = ev.Rn, Rdn = ev.Rd, mulOk = (Rv * inc.b) % (inc.a * Rdn) === 0n && (Rv * inc.b) / (inc.a * Rdn) === ev.K;
    verify.push(['The result is a whole number of increments: R = K \u00d7 m with K = ' + cut(String(ev.K)), mulOk]);
    var lowV = lowN * xd, upV = upN * xd, xv = xn * inc.b; // compare x*b*... : all over denominators: lowN/b <= xn/xd
    var withinNB = zero || (lowN * xd <= xn * inc.b && xn * inc.b <= upN * xd);
    verify.push(['The original lies between the two neighbouring multiples', withinNB]);
    verify.push(['The two neighbouring multiples are exactly one increment apart' + (between ? '' : ' (the number is itself a multiple, so they coincide)'), between ? (upN - lowN === inc.a) : lowN === upN]);
    var dLimit = NEAREST[rule] ? 'half an increment' : 'one increment', lim = NEAREST[rule] ? inc.a : 2n * inc.a;
    verify.push(['The rounding difference is within the largest error for this rule (' + dLimit + ')', zero || (absN * inc.b * 2n <= lim * ev.dd && true) || false]);
    var pick1 = true;
    if (!zero && between) { var rn = ev.Rn, hi = upN, lo = lowN; var nearHi = (hi * xd - xn * inc.b), nearLo = (xn * inc.b - lo * xd);
      if (NEAREST[rule]) pick1 = (rn === hi && nearHi <= nearLo) || (rn === lo && nearLo <= nearHi);
      else if (rule === 'ceiling') pick1 = rn === hi; else if (rule === 'floor') pick1 = rn === lo; else pick1 = rn === (babs(lo) < babs(hi) ? lo : hi) || (lo < 0n && hi > 0n && rn === 0n); }
    verify.push([NEAREST[rule] ? 'The result is the nearer neighbour (or a tie, settled by the rule)' : rule === 'ceiling' ? 'The result is the smallest multiple not below the original' : rule === 'floor' ? 'The result is the largest multiple not above the original' : 'The result is the neighbouring multiple closer to zero', pick1]);
    var again = pickK(ev.Rn < 0n ? -1 : 1, babs(ev.Rn) * inc.b, ev.Rd * inc.a, rule); verify.push(['Rounding the result to the same increment again gives the same result', again.exact && again.K === ev.K]);
    var MIR = R.MIRROR, mo = pickK(-s, n0(num, inc), d0(num, inc), MIR[rule]); verify.push(['Mirror check: the negative of the number under the mirrored rule gives the negative of the result', zero || mo.K === -ev.K]);
    var verifyOk = verify.every(function (v) { return v[1] === true; });
    var rows = [
      ['Original number', cut(xs), 'exact decimal as typed'], ['Increment', inc.fraction ? incFr.plain + (incDec !== null ? ' = ' + incDec : '') : incTxt, incFr.den !== 1n ? 'as a fraction ' + incFr.plain : 'whole-number increment'],
      ['Rounding rule', RU.name, RU.tie], ['Increments in the original (x \u00f7 m)', cut(qTxt), 'exact quotient'], ['Number of increments in the result (K)', cut(String(ev.K)), 'R = K \u00d7 m'],
      ['Rounded result', cut(ev.dec !== null && group ? ev.dec : resClean), ev.dec !== null ? 'decimal' : 'not a terminating decimal; exact fraction'], ['Result as a fraction', ev.fr.improper, ev.fr.den === 1n ? 'a whole number' : 'reduced'], ['Result as a mixed number', ev.fr.mixed, ''],
      ['Absolute rounding difference', cut(diffTxt), '|result \u2212 original|'], ['Relative rounding error', zero ? '0 %' : relTxt + ' %', 'first six digits'], ['Signed difference', cut(signed), 'result \u2212 original'],
      ['Direction', dir === 'none' ? 'unchanged' : dir, dir === 'none' ? 'no change' : 'the result is ' + (dir === 'up' ? 'larger' : 'smaller') + ' than the original'],
      ['Neighbouring multiples', between ? cut(ratText(lowN, inc.b)) + ' and ' + cut(ratText(upN, inc.b)) : 'none', between ? (o.tie ? 'the number is exactly halfway between them' : 'one increment apart') : 'the original is itself a multiple'],
      ['Largest error for this rule', NEAREST[rule] ? ratText(inc.a, 2n * inc.b) : incTxt, NEAREST[rule] ? 'half an increment' : 'one increment']
    ];
    var sentence = cut(xs) + ' \u2192 ' + cut(resClean) + '  (nearest multiple of ' + incFr.plain + (incDec !== null && inc.fraction ? ', ' + incDec : '') + ', ' + RU.name.toLowerCase() + ')';
    return { ok: true, x: xs, increment: incFr.plain, incrementDecimal: incDec, rule: rule, ruleName: RU.name, result: ev.dec !== null ? ev.dec : ev.fr.plain, resultShown: ev.dec !== null ? ev.dec : ev.fr.plain, resultText: resText, resultFraction: ev.fr.plain, resultImproper: ev.fr.improper, resultMixed: ev.fr.mixed, terminating: ev.dec !== null, multiples: String(ev.K), quotient: qTxt,
      absDiff: diffTxt, signedDiff: signed, relPercent: zero ? '0' : relTxt, direction: dir, tie: o.tie, exact: o.exact, cmp: o.exact ? 'exact' : o.cmp, lower: between ? ratText(lowN, inc.b) : null, upper: between ? ratText(upN, inc.b) : null,
      alts: alts, common: common, steps: steps, verify: verify, verifyOk: verifyOk, rows: rows, notes: notes, sentence: sentence,
      summary: ['Rounding Calculator, Mode 04 (Custom Multiple & Fraction Rounding)', 'Number: ' + cut(xs), 'Increment: ' + incFr.plain + (incDec !== null && inc.fraction ? ' = ' + incDec : ''), 'Rule: ' + RU.name, 'Rounded result: ' + cut(resClean), 'As a fraction: ' + ev.fr.mixed, 'Absolute rounding difference: ' + cut(diffTxt), 'Relative rounding error: ' + (zero ? '0' : relTxt) + ' %'].join('\n') };
  }
  function n0(num, inc) { return num.N * inc.b; } function d0(num, inc) { return P10(num.k) * inc.a; }
  function roundToMultiple(text, inc, rule) { var r = solve({ text: text, inc: inc, rule: rule, keepZeros: false }); return r.ok ? r.resultText : null; }
  var api = { solve: solve, parseInc: parseInc, roundToMultiple: roundToMultiple, PRESETS: PRESETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RMU = api;
})(typeof window !== 'undefined' ? window : this);
