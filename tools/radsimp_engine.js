/* Elecmetric Root Calculator: exact engine for Mode 04 (Root Simplification).
   Simplifies the expression  c × root_k(x)  where the coefficient c and the radicand x are exact rational numbers (whole numbers, decimals, scientific notation,
   fractions a/b and mixed numbers, all read by the Quadratic parser) and the index k is a whole number from 1 to 1000. It builds on the Mode 03 root engine
   (tools/nthroot_engine.js), so the radical of x is simplified the same way: every prime factor repeated k times comes out of the root, a denominator is rationalised,
   and the index is lowered when every exponent under the root shares a factor with it (root_4(9) = root_2(3)). On top of that it
   (1) multiplies the coefficient into the part that came out, so 3 root_2(72) = 18 root_2(2);
   (2) recognises perfect powers: for the radicand it lists which indices 2 to 12 give an exact root and writes the radicand as base^e with the largest e;
   (3) writes the answer as one entire radical, root_k(|c|^k x), for the reverse direction (3 root_2(2) = root_2(18));
   (4) gives a decimal that is correctly rounded from an integer root of |c|^k x, never from a floating-point value, and marks it approximate when it is;
   (5) checks the result by raising it back to the index exactly. Odd index: a negative radicand has a real root with its sign. Even index: a negative radicand has
   no real result and the principal complex root is named. Index 0 is undefined; a negative or fractional index is refused with advice.
   Works in Node (module.exports) and in the browser (global RadSimp, after Quad and NthRoot). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var Nr = typeof require === 'function' && typeof module !== 'undefined' ? require('./nthroot_engine.js') : root.NthRoot;
  var R = Q.R, O = Q.ops, rs = Q.rs, gcd = Q.gcd;
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  var MAXDIGITS = 20000, MAXTERM = 100, TABLE_MAX = 12;

  function sup(n) { return String(n).split('').map(function (c) { return SUP[c]; }).join(''); }
  function pw(b, e) { return e === 1 ? String(b) : b + sup(e); }
  function sym(k) { return k === 2 ? '√' : k === 3 ? '∛' : sup(k) + '√'; }
  function U(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d∛√(⁰¹²³⁴⁵⁶⁷⁸⁹])/g, '$1\u2212'); }
  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function bigTxt(s) { s = String(s); return s.length > 24 ? s.slice(0, 10) + '…' + s.slice(-4) + ' (' + s.length + ' digits)' : s; }
  function factText(f) { return f.map(function (x) { return pw(bigTxt(x[0]), x[1]); }).join(' × '); }
  function pk(k) {
    if (k === 2) return 'square'; if (k === 3) return 'cube';
    var t = k % 100, sf = t >= 11 && t <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[k % 10] || 'th');
    return k + sf + ' power';
  }
  function parsePlaces(v) {
    if (v === undefined || v === null || v === '' || v === 'auto') return Nr.DEFPLACES;
    var p = Number(v);
    if (!isFinite(p) || p !== Math.floor(p) || p < 0 || p > Nr.MAXPLACES) return null;
    return p;
  }
  function scaledText(v, pp) { var s = String(v); if (pp) { s = '0'.repeat(Math.max(0, pp + 1 - s.length)) + s; s = s.slice(0, s.length - pp) + '.' + s.slice(s.length - pp); } return s; }
  /* decimal of an exact rational q > 0: the whole decimal when it ends (up to MAXTERM places), otherwise rounded half up to p places (more if that would show 0) */
  function ratDecimal(q, p) {
    var n = q.n, d = q.d, t = d, a = 0, b = 0;
    while (t % 2n === 0n) { t /= 2n; a++; } while (t % 5n === 0n) { t /= 5n; b++; }
    if (t === 1n && Math.max(a, b) <= MAXTERM) { var pl = Math.max(a, b), v0 = n * 10n ** BigInt(pl) / d; return { text: scaledText(v0, pl), exact: true, places: pl, scaled: v0, extended: false }; }
    function at(pl) { var S = 10n ** BigInt(pl); return (n * S * 2n + d) / (d * 2n); }
    var pp = p, v = at(pp), ext = false;
    if (v === 0n) { ext = true; while (v < 1000000000n && pp < 4000) { pp += 1 + Math.floor(pp / 8); v = at(pp); } }
    return { text: scaledText(v, pp), exact: false, places: pp, scaled: v, extended: ext };
  }
  function fixedRaw(num, den, p) {
    var neg = num < 0n; if (neg) num = -num;
    var S = 10n ** BigInt(p), sc = (num * S * 2n + den) / (den * 2n), ip = sc / S, fp = String(sc % S);
    fp = p ? '0'.repeat(Math.max(0, p - fp.length)) + fp : '';
    var ips = String(ip); if (ips.length > 40) ips = ips.slice(0, 12) + '…(' + ips.length + ' digits)';
    return (neg && sc !== 0n ? '-' : '') + ips + (p ? '.' + fp : '');
  }
  function sciRaw(num, den) {
    if (num === 0n) return '0';
    if (num < 0n) num = -num;
    var e = num.toString().length - den.toString().length, i;
    function sc(ee) { return ee >= 0 ? [num, den * 10n ** BigInt(ee)] : [num * 10n ** BigInt(-ee), den]; }
    for (i = 0; i < 4; i++) { var r = sc(e); if (r[0] >= r[1] * 10n) e++; else if (r[0] < r[1]) e--; else break; }
    var mt = sc(e), P = 1000n, v = (mt[0] * P * 2n + mt[1]) / (mt[1] * 2n);
    if (v >= P * 10n) { v /= 10n; e++; }
    var t = String(v); return t[0] + '.' + t.slice(1) + '×10' + (e < 0 ? '⁻' : '') + sup(Math.abs(e));
  }
  /* the coefficient as text in front of a radical: '' for 1, '−' for -1, '3·' for 3, '(3/2)·' for a fraction */
  function coefPrefix(c, neg) {
    var a = c.n < 0n ? O.neg(c) : c;
    if (a.n === 1n && a.d === 1n) return neg ? '-' : '';
    return (neg ? '-' : '') + (a.d === 1n ? a.n + '·' : '(' + rs(a) + ')·');
  }

  /* the radicand |x| = n/d as base^e with the largest whole e >= 2, from its prime factors; null when it is not a perfect power of anything but itself or is too large to factor */
  function basePower(n, d) {
    if (n === 1n && d === 1n) return { one: true };
    var fn = Nr.factorAtoms(n), fd = Nr.factorAtoms(d);
    if (!(fn.full && fd.full)) return null;
    var g = 0n; fn.atoms.concat(fd.atoms).forEach(function (x) { g = gcd(g, BigInt(x[1])); });
    if (g < 2n) return { e: 1 };
    var e = Number(g), bn = 1n, bd = 1n;
    fn.atoms.forEach(function (x) { bn *= x[0] ** BigInt(x[1] / e); });
    fd.atoms.forEach(function (x) { bd *= x[0] ** BigInt(x[1] / e); });
    return { e: e, base: R(bn, bd) };
  }

  function solve(input) {
    input = input || {};
    var places = parsePlaces(input.places);
    if (places === null) return fail('Decimal places must be a whole number from 0 to ' + Nr.MAXPLACES + '.');
    var cText = String(input.coeff === undefined || input.coeff === null ? '' : input.coeff).trim();
    var c = R(1n), cp = null;
    if (cText !== '') { cp = Q.parseNum(cText); if (cp.error) return fail('Coefficient: ' + cp.error.replace(/^Enter a value\.$/, 'Enter a number.'), { badCoeff: true }); c = cp.v; }
    var core = Nr.solve({ radicand: input.radicand, index: input.index, places: places });
    if (!core.ok) {
      if (core.noReal) { var r0 = {}; for (var kk in core) r0[kk] = core[kk]; r0.title = U(coefPrefix(c, O.sgn(c) < 0) + core.title); return r0; }
      return core;
    }
    var k = core.index, K = BigInt(k), x = Q.parseNum(core.radicand).v, negX = core.negative, absX = negX ? O.neg(x) : x;
    var absC = O.sgn(c) < 0 ? O.neg(c) : c, zeroC = c.n === 0n, zero = zeroC || x.n === 0n, negC = O.sgn(c) < 0;
    if (!zero && String(absC.n).length * k > MAXDIGITS) return fail('The coefficient is too large for this index: raising it to the power ' + k + ' would have more than ' + MAXDIGITS.toLocaleString('en-US') + ' digits. Use a smaller coefficient or a lower index.', { badCoeff: true });
    var neg = !zero && (negC !== negX);
    var base = U(coefPrefix(c, negC) + core.title);
    var title = base;
    var perfect = zero || core.perfect, intIn = absX.d === 1n;
    var steps = [], verify = [], warnings = core.warnings.slice(), ok = true;
    function chk(label, v) { verify.push([label, !!v]); if (!v) ok = false; }

    /* ---------- the value ---------- */
    var total, a, m = 1n, j = k, exact, radical = null;
    if (zero) { total = R(0n); exact = '0'; }
    else if (core.perfect) { total = O.mul(absC, Q.parseNum(core.rational).v); if (total.n < 0n) total = O.neg(total); exact = (neg ? '-' : '') + rs(total); }
    else {
      a = Q.parseNum(core.coeff).v; if (a.n < 0n) a = O.neg(a);
      m = BigInt(core.under); j = core.radIndex; total = O.mul(absC, a);
      radical = (neg ? '-' : '') + Nr.radText(total, m, j); exact = radical;
    }
    /* decimal: integer root of |c|^k |x| (exact rational), or the exact decimal of a rational result */
    var dec;
    if (zero) dec = { text: '0', exact: true, places: 0, scaled: 0n, extended: false };
    else if (core.perfect) dec = ratDecimal(total, places);
    else {
      var W = R(absC.n ** K * absX.n, absC.d ** K * absX.d);
      var cd = Nr.rootDecimal(W, k, places); dec = { text: cd.text, exact: false, places: cd.places, scaled: cd.scaled, extended: cd.extended };
    }
    var decText = (neg ? '-' : '') + dec.text, irrational = !perfect;
    var reduced = !perfect && j !== k, kn = sym(k);

    /* ---------- the entire radical |c|^k |x| under one root ---------- */
    var entire = null;
    if (!zero && !perfect && !(absC.n === 1n && absC.d === 1n)) {
      var We = R(absC.n ** K * absX.n, absC.d ** K * absX.d);
      if (String(We.n).length + String(We.d).length <= 40) entire = { radicand: (negX ? '-' : '') + rs(We), text: (negC && !negX ? '-' : negC && negX ? '-' : '') + '' };
      if (entire) { var wr = rs(We); entire.text = (neg ? '-' : '') + kn + (We.d === 1n ? wr : '(' + wr + ')'); entire.value = wr; }
    }

    /* ---------- perfect-power detection for the radicand ---------- */
    var powers = [];
    if (absX.n !== 0n) for (var t = 2; t <= TABLE_MAX; t++) {
      var rn = Nr.iroot(absX.n, t), rd = Nr.iroot(absX.d, t), pf = rn ** BigInt(t) === absX.n && rd ** BigInt(t) === absX.d;
      var oddNeg = negX && t % 2 === 1;
      powers.push({ k: t, perfect: pf && (!negX || t % 2 === 1), root: pf ? (oddNeg ? '-' : '') + rs(R(rn, rd)) : null, noReal: negX && t % 2 === 0 });
    }
    var bp = absX.n === 0n ? null : basePower(absX.n, absX.d);

    /* ---------- working ---------- */
    var fn = Nr.factorAtoms(absX.n === 0n ? 1n : absX.n), fd = Nr.factorAtoms(absX.d);
    var kept = core.steps.filter(function (s) { return !/^Decimal/.test(s) && !/^More than/.test(s); });
    if (!(absC.n === 1n && absC.d === 1n) || negC) steps.push('The expression is ' + U(coefPrefix(c, negC) + kn + '(' + rs(x) + ')') + ': a coefficient ' + rs(c) + ' multiplied by the real ' + k + (k === 2 ? 'nd' : k === 3 ? 'rd' : 'th') + ' root of ' + rs(x) + '. The coefficient stays outside the root and is multiplied by whatever comes out.');
    kept.forEach(function (s) { steps.push(s); });
    if (zeroC) steps.push('The coefficient is zero, so the whole expression is 0 for any radicand.'); else if (zero) steps.push('The radicand is zero, so the whole expression is 0.');
    else if (!core.perfect && !(absC.n === 1n && absC.d === 1n)) steps.push('Multiply the coefficient ' + rs(absC) + ' by the number that came out, ' + core.coeff.replace(/^-/, '') + ': ' + rs(absC) + ' × ' + core.coeff.replace(/^-/, '') + ' = ' + rs(total) + '.');
    else if (core.perfect && !(absC.n === 1n && absC.d === 1n)) steps.push('The root is exact, so multiply the coefficient ' + rs(absC) + ' by it: ' + rs(absC) + ' × ' + core.rational.replace(/^-/, '') + ' = ' + rs(total) + '.');
    if (!zero && (negC || negX)) steps.push(negC && negX ? 'The coefficient is negative and the odd root of the negative radicand is negative too, so the two minus signs cancel and the result is positive.' : negC ? 'The coefficient is negative, so the result is negative.' : 'The odd root of the negative radicand is negative, so the result is negative.');
    if (!zero) steps.push('Therefore ' + base + ' = ' + exact + (perfect ? '' : ', the simplified radical') + '.');
    if (entire && !zero) steps.push('Written the other way, as one entire radical, the coefficient goes back under the root as its ' + pk(k) + ': ' + rs(absC) + ' × ' + kn + '(' + rs(absX) + ') = ' + kn + '(' + rs(absC) + sup(k) + ' × ' + rs(absX) + ') = ' + kn + '(' + entire.value + ').');
    steps.push('Decimal' + (perfect ? '' : ' (rounded to ' + dec.places + ' place' + (dec.places === 1 ? '' : 's') + ')') + ': ' + base + (perfect && dec.exact ? ' = ' : ' ≈ ') + decText + '.');
    if (dec.extended) steps.push('More than ' + places + ' places are shown because the value is so small that ' + places + ' places would round it to 0.');

    /* ---------- exact checks ---------- */
    chk('The root of the radicand passes its own exact checks (the root raised to the index returns the radicand, and the radical is in simplest form)', core.verifyOk);
    var Cs = neg ? O.neg(total) : total, lhsN = Cs.n ** K, lhsD = Cs.d ** K;
    if (!perfect && !zero) lhsN *= m ** BigInt(k / j);
    var rhsN = c.n ** K * x.n, rhsD = c.d ** K * x.d;
    var backOk = lhsN * rhsD === rhsN * lhsD;
    chk('Raising the exact result to the power ' + k + ' gives back the coefficient to the power ' + k + ' times the radicand: (' + exact + ')' + sup(k) + ' = ' + (backOk ? rs(R(rhsN, rhsD)).replace(/^(.{0,38}).*$/, function (mm, g1) { return mm.length > 40 ? bigTxt(mm) : mm; }) : 'mismatch'), backOk);
    if (!perfect) {
      var fm = Nr.factorAtoms(m), noRep = fm.atoms.every(function (xx) { return xx[1] < j; });
      chk('The radicand ' + bigTxt(m) + ' has no prime factor repeated ' + j + ' times, so nothing more can come out of the root' + (fm.full ? '' : ' (as far as the factoring reaches)'), noRep);
      chk('The coefficient ' + rs(total) + ' is in lowest terms and no root is left in a denominator', gcd(total.n, total.d) === 1n);
      var Wc = R(absC.n ** K * absX.n, absC.d ** K * absX.d), s2 = 2n * dec.scaled, P2 = 2n * 10n ** BigInt(dec.places), s2k = s2 ** K, P2k = P2 ** K, hi = (s2 + 1n) ** K, lo = (s2 - 1n) ** K;
      var diffN = s2k * Wc.d - Wc.n * P2k, absN = diffN < 0n ? -diffN : diffN, boundN = (hi - s2k) * Wc.d, den = P2k * Wc.d;
      chk('Raising the rounded decimal ' + decText + ' to the power ' + k + ' gives ' + (neg && k % 2 === 1 ? '−' : '') + fixedRaw(s2k, P2k, Math.min(dec.places + 4, 60)) + ', which differs from ' + (k % 2 === 1 && neg ? '−' : '') + 'the ' + pk(k) + ' of the result by ' + sciRaw(absN, den) + ', within the rounding bound ' + sciRaw(boundN, den), absN <= boundN);
      chk('The decimal is the correctly rounded value: the true value is within half a unit of the last place (' + (neg ? '−' : '') + fixedRaw(dec.scaled * 2n - 1n, P2, dec.places + 1) + ' to ' + (neg ? '−' : '') + fixedRaw(dec.scaled * 2n + 1n, P2, dec.places + 1) + ')', lo * Wc.d <= Wc.n * P2k && Wc.n * P2k <= hi * Wc.d);
    } else {
      chk('The decimal ' + decText + ' ' + (dec.exact ? 'is the exact value of ' + exact : 'is rounded from ' + exact), zero || !dec.exact || dec.scaled * total.d === total.n * 10n ** BigInt(dec.places));
    }
    chk(zero ? 'The result is zero' : neg ? 'The sign of the result is negative: ' + (negC && !negX ? 'the coefficient is negative' : 'the odd root of the negative radicand is negative') : 'The sign of the result is positive: ' + (negC && negX ? 'the two minus signs cancel' : 'the coefficient and the root are positive'), zero ? true : (neg ? Cs.n < 0n : Cs.n > 0n));

    /* ---------- rows ---------- */
    var rows = [];
    rows.push(['Expression', base, 'Coefficient × ' + (k === 2 ? 'square' : k === 3 ? 'cube' : k + 'th') + ' root of the radicand']);
    rows.push(['Simplified', exact, perfect ? 'Exact: ' + (zero ? (zeroC ? 'the coefficient is zero' : 'the radicand is zero') : 'the radicand is a perfect ' + pk(k)) : 'Simplest radical form']);
    rows.push(['Decimal', (perfect && dec.exact ? '' : '≈ ') + decText, perfect && dec.exact ? 'Exact, it ends' : 'Rounded to ' + dec.places + ' place' + (dec.places === 1 ? '' : 's') + (irrational ? '; an irrational number never ends' : '')]);
    rows.push(['Type', zero ? 'Zero' : perfect ? (total.d === 1n ? 'Whole number' : 'Rational') : 'Irrational', perfect ? 'No radical is left' : 'The radicand ' + m + ' is not a perfect ' + pk(j)]);
    if (!perfect) {
      rows.push(['Outside the root', rs(neg ? O.neg(total) : total), 'The coefficient after multiplying by what came out' + (absC.n === 1n && absC.d === 1n ? '' : ' of the root')]);
      rows.push(['Inside the root', String(m), 'The part that cannot be taken out']);
      rows.push(['Index', reduced ? k + ' → ' + j : String(j), reduced ? 'Lowered: every exponent under the root shares the factor ' + (k / j) + ' with the index' : 'Unchanged']);
    }
    rows.push(['Exponent form', U((absC.n === 1n && absC.d === 1n ? '' : rs(c) + ' × ') + (x.d === 1n && x.n >= 0n ? rs(x) : '(' + rs(x) + ')') + '^(1/' + k + ')'), 'The ' + k + (k === 2 ? 'nd' : k === 3 ? 'rd' : 'th') + ' root is the power 1/' + k]);
    if (entire && !zero) rows.push(['As one radical', entire.text, 'The coefficient put back under the root as its ' + pk(k)]);
    if (absX.n !== 0n && k >= 2) {
      rows.push(['Radicand factors', (absX.d === 1n ? rs(absX) + ' = ' + (absX.n === 1n ? '1' : factText(fn.atoms)) : rs(absX) + ': numerator ' + rs(R(absX.n)) + ' = ' + (absX.n === 1n ? '1' : factText(fn.atoms)) + ', denominator ' + rs(R(absX.d)) + ' = ' + (absX.d === 1n ? '1' : factText(fd.atoms))), fn.full && fd.full ? 'Prime factors of the size of the radicand' : 'As far as trial division reaches']);
      rows.push(['Perfect power form', bp === null ? 'not factored completely' : bp.one ? '1 = 1ⁿ for every n' : bp.e === 1 ? 'not a perfect power of any whole number' : (absX.d === 1n ? rs(absX) : '(' + rs(absX) + ')') + ' = ' + (bp.base.d === 1n ? bp.base.n : '(' + rs(bp.base) + ')') + sup(bp.e), bp && bp.e > 1 ? 'The largest exponent e with the radicand equal to base^e' : 'Perfect-power test on the size of the radicand']);
    }
    rows.push(['Power-back', '(' + exact + ')' + sup(k) + ' = ' + (backOk ? (c.n === 1n && c.d === 1n ? rs(x) : rs(R(rhsN, rhsD))) : 'mismatch'), 'Raising the result to the index returns ' + (c.n === 1n && c.d === 1n ? 'the radicand' : 'the coefficient to the power ' + k + ' times the radicand')]);

    var sentence = base + ' = ' + exact + (perfect ? '' : ' ≈ ' + decText);
    var lines = ['Simplify ' + base, base + ' = ' + exact, (perfect && dec.exact ? 'Decimal: ' : 'Decimal (' + dec.places + ' places, rounded): ') + (perfect && dec.exact ? '' : '≈ ') + decText, perfect ? 'Exact: no radical is left' : 'Irrational: yes (the radicand ' + m + ' is not a perfect ' + pk(j) + ')'];
    if (entire && !zero) lines.push('As one radical: ' + entire.text);
    lines.push('Check: (' + exact + ')' + sup(k) + ' = ' + (backOk ? rs(R(rhsN, rhsD)) : 'mismatch'));
    return {
      ok: true, coeff: rs(c), radicand: core.radicand, index: k, title: title, places: places, perfect: perfect, irrational: irrational, zero: zero, negative: neg, reduced: reduced,
      exact: exact, radical: radical, outside: perfect ? null : rs(neg ? O.neg(total) : total), under: perfect ? null : String(m), radIndex: perfect ? null : j, rational: perfect ? (zero ? '0' : (neg ? '-' : '') + rs(total)) : null,
      decimal: decText, decimalExact: perfect && dec.exact, decimalPlaces: dec.places, extended: dec.extended, entire: entire ? entire.text : null,
      powers: powers, basePower: bp === null ? null : bp.one ? { one: true } : { e: bp.e, base: bp.e > 1 ? rs(bp.base) : null },
      valueText: exact, valueSub: perfect && dec.exact ? 'exact' : '≈ ' + decText, sentence: sentence,
      rows: rows, steps: steps, verify: verify, verifyOk: ok, warnings: warnings, summary: U(lines.join('\n')),
      notes: [perfect ? 'The result is exact: no radical is left.' : 'The exact answer is the radical ' + exact + '; the decimal is an approximation.']
    };
  }

  var api = { solve: solve, parseIndex: Nr.parseIndex, isBlank: Nr.isBlank, MAXPLACES: Nr.MAXPLACES, DEFPLACES: Nr.DEFPLACES, MAXINDEX: Nr.MAXINDEX, TABLE_MAX: TABLE_MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RadSimp = api;
})(typeof self !== 'undefined' ? self : this);
