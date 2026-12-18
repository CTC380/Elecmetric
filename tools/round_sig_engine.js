/* Elecmetric Rounding Calculator: exact engine for Mode 02 (Significant Figures).
   Rounds a decimal number to n significant figures (1 to 30) with an explicit rounding rule, counts the significant figures of the number as typed,
   and shows the result as a plain decimal and in scientific notation with all n digits preserved (1.5 to 4 figures is 1.500).
   It is built on the exact Mode 01 engine (tools/round_engine.js, global RND): a number is held as sign s, a non-negative integer N and a scale k,
   x = s * N / 10^k, all in BigInt, so there is no binary floating-point error. Rounding to n significant figures is rounding to p = n - 1 - e decimal places,
   where e is the power of ten of the first non-zero digit (x = d.ddd * 10^e). The rounding happens once, on the final value.
   A carry that adds a digit (999.5 to 3 figures is 1000, written 1.00 x 10^3) is detected and shown with exactly n digits.
   Works in Node (module.exports) and in the browser (global RSF, after round_engine.js). */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('./round_engine.js') : root.RND;
  var MAX_SF = 30, MINUS = '\u2212';
  var NEAREST = { away: 1, toward0: 1, even: 1, odd: 1, posinf: 1, neginf: 1 };
  var SUP = { '\u2070': '0', '\u00b9': '1', '\u00b2': '2', '\u00b3': '3', '\u2074': '4', '\u2075': '5', '\u2076': '6', '\u2077': '7', '\u2078': '8', '\u2079': '9', '\u207a': '+', '\u207b': '-' };

  function fail(msg) { return { ok: false, error: msg }; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function P10(n) { return 10n ** BigInt(n); }
  function babs(x) { return x < 0n ? -x : x; }
  function fdiv(a, b) { var q = a / b; if (a % b !== 0n && ((a < 0n) !== (b < 0n))) q -= 1n; return q; }
  function cut(s) { s = String(s); return s.length > 40 ? s.slice(0, 18) + '\u2026' + s.slice(-18) + ' (' + s.length + ' characters)' : s; }
  function fmtScaled(v, c, trim) {
    var neg = v < 0n, str = babs(v).toString(), ip, fp = '';
    if (c > 0) { if (str.length < c + 1) str = new Array(c + 2 - str.length).join('0') + str; ip = str.slice(0, str.length - c); fp = str.slice(str.length - c); if (trim) fp = fp.replace(/0+$/, ''); } else ip = str;
    return (neg && v !== 0n ? '-' : '') + ip + (fp ? '.' + fp : '');
  }
  function plain(s, N, k) { return fmtScaled(BigInt(s) * N, k, true); }
  function ordinal(e) { return e === 0 ? '10^0 (units)' : '10^' + (e < 0 ? MINUS + (-e) : e); }
  function pw(e) { return '10^' + (e < 0 ? MINUS + (-e) : e); }

  function parseSf(v) {
    if (v === undefined || v === null || String(v).trim() === '') return hint('Enter the number of significant figures, a whole number from 1 to ' + MAX_SF + ', for example 3.');
    var t = String(v).replace(/[\u2212\u2013\u2014\u2012]/g, '-').trim();
    if (!/^[+-]?\d+$/.test(t)) return fail('Significant figures must be a whole number from 1 to ' + MAX_SF + ', not \u201c' + t.slice(0, 20) + '\u201d.');
    var n = parseInt(t, 10);
    if (!(n >= 1 && n <= MAX_SF)) return fail('Significant figures must be between 1 and ' + MAX_SF + '.');
    return { ok: true, n: n };
  }

  /* ---- the typed number, digit by digit: which digits are significant ---- */
  function typed(text) {
    var s = String(text).replace(/[\u2212\u2013\u2014\u2012]/g, '-').replace(/\u00a0/g, ' ').trim();
    s = s.replace(/\s*[x\u00d7*]\s*10\s*([\u207a\u207b]?[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+)/, function (m, g) { return 'e' + g.split('').map(function (c) { return SUP[c]; }).join(''); });
    s = s.replace(/\s*[x\u00d7*]\s*10\s*\^\s*([+-]?\d+)\s*$/i, 'e$1');
    var ei = s.search(/[eE]/), mant = ei >= 0 ? s.slice(0, ei) : s, expTxt = ei >= 0 ? s.slice(ei).replace(/\s+/g, '') : '';
    mant = mant.replace(/^[+-]\s*/, '').replace(/,/g, '').replace(/\s+/g, '');
    var hasPoint = mant.indexOf('.') >= 0, digs = [], i, first = -1, last = -1;
    for (i = 0; i < mant.length; i++) if (mant.charAt(i) !== '.') digs.push(mant.charAt(i));
    for (i = 0; i < digs.length; i++) if (digs[i] !== '0') { if (first < 0) first = i; last = i; }
    var items = [], di = 0, count = 0, ambig = 0;
    for (i = 0; i < mant.length; i++) {
      var ch = mant.charAt(i);
      if (ch === '.') { items.push({ ch: '.', kind: 'pt' }); continue; }
      var kind;
      if (first < 0 || di < first) kind = 'lead';
      else if (di <= last) kind = 'sig';
      else kind = hasPoint ? 'sig' : 'amb';
      if (kind === 'sig') count++; else if (kind === 'amb') ambig++;
      items.push({ ch: ch, kind: kind }); di++;
    }
    if (expTxt) items.push({ ch: expTxt.replace(/^e/i, '\u00d710^').replace(/\^\+/, '^'), kind: 'exp' });
    return { items: items, count: count, ambig: ambig, hasPoint: hasPoint, zero: first < 0 };
  }

  function digitsPlain(neg, digs, e) {
    var n = digs.length, t;
    if (e >= n - 1) t = digs + new Array(e - n + 2).join('0');
    else if (e >= 0) t = digs.slice(0, e + 1) + '.' + digs.slice(e + 1);
    else t = '0.' + new Array(-e).join('0') + digs;
    return (neg ? '-' : '') + t;
  }
  function relPct(ad, Xabs) {
    if (ad === 0n) return '0';
    var cur = ad * 100n, t = 0, lim = Xabs * 100000n;
    while (cur < lim) { cur *= 10n; t++; }
    return fmtScaled(cur / Xabs, t, true);
  }

  /* one rounding at n significant figures: everything the result, the checks and the tables need */
  function evalAt(num, nn, rule, keepZeros, group) {
    var s = num.s, N = num.N, k = num.k, r = {};
    r.n = nn;
    if (N === 0n) {
      var pz = nn - 1, tz = R.fmtV(1, 0n, pz, keepZeros, false);
      return { zero: true, n: nn, e0: 0, e1: 0, p0: pz, pd: pz, V0: 0n, Vd: 0n, rs: 1, c: Math.max(pz, 0), Xs: 0n, Rs: 0n, diff: 0n, ad: 0n, D: new Array(nn + 1).join('0'), result: tz, resultShown: tz, resultKeep: R.fmtV(1, 0n, pz, true, false), sci: '0', sciE: '0', carry: false, o: { exact: true, tie: false, cmp: 'none', up: false, q: 0n, rem: 0n, half: 0n, d: 0, V: 0n } };
    }
    var e0 = N.toString().length - 1 - k, p0 = nn - 1 - e0, o = R.core(s, N, k, p0, rule), V0 = o.V;
    var carry = V0.toString().length > nn, Vd = V0, pd = p0, e1 = e0;
    if (carry) { Vd = V0 / 10n; pd = p0 - 1; e1 = e0 + 1; }
    var c = Math.max(k, p0, 0), Xs = BigInt(s) * N * P10(c - k), Rs = BigInt(s) * V0 * P10(c - p0), D = Vd.toString();
    var mant = keepZeros ? D : (D.replace(/0+$/, '') || '0'), mt = mant.charAt(0) + (mant.length > 1 ? '.' + mant.slice(1) : '');
    r = { zero: false, n: nn, e0: e0, e1: e1, p0: p0, pd: pd, V0: V0, Vd: Vd, rs: s, c: c, Xs: Xs, Rs: Rs, diff: Rs - Xs, ad: babs(Rs - Xs), D: D, carry: carry, o: o };
    r.result = R.fmtV(s, Vd, pd, keepZeros, false); r.resultShown = group ? R.fmtV(s, Vd, pd, keepZeros, true) : r.result; r.resultKeep = R.fmtV(s, Vd, pd, true, false);
    r.sci = (s < 0 ? MINUS : '') + mt + ' \u00d7 10^' + e1; r.sciE = (s < 0 ? '-' : '') + mt + 'e' + e1;
    return r;
  }

  function solve(opts) {
    opts = opts || {};
    var num = opts.parsed && opts.parsed.ok ? opts.parsed : R.parseNumber(opts.text);
    if (!num.ok) return num;
    var ps = parseSf(opts.sf); if (!ps.ok) return ps;
    var rule = opts.rule === undefined || opts.rule === null || opts.rule === '' ? 'away' : opts.rule;
    if (!R.RULE[rule]) return fail('Unknown rounding rule \u201c' + String(rule).slice(0, 30) + '\u201d.');
    var keepZeros = opts.keepZeros === undefined ? true : !!opts.keepZeros, group = !!opts.group;
    var n = ps.n, s = num.s, N = num.N, k = num.k, zero = N === 0n, neg = s < 0;
    var ty = typed(opts.text), ev = evalAt(num, n, rule, keepZeros, group);
    var xs = plain(s, N, k), xShown = cut(xs), RU = R.RULE[rule];
    var c = ev.c, Xs = ev.Xs, Rs = ev.Rs, diff = ev.diff, ad = ev.ad, p0 = ev.p0, pd = ev.pd, e1 = ev.e1, o = ev.o;
    var U = P10(c - p0 < 0 ? 0 : c - p0); if (zero) U = 1n;
    var diffText = fmtScaled(ad, c, true), signedText = fmtScaled(diff, c, true), unitText = zero ? '' : fmtScaled(P10(Math.max(c - p0, 0)), c, true);
    if (!zero && p0 > c) unitText = fmtScaled(1n, p0, true);
    var halfText = zero ? '' : fmtScaled(5n * P10(Math.max(c - p0, 0)), c + 1, true);
    var rel = zero ? '0' : relPct(ad, babs(Xs));
    var dir = diff > 0n ? 'up' : diff < 0n ? 'down' : 'none', mag = babs(Rs) > babs(Xs) ? 'away' : babs(Rs) < babs(Xs) ? 'toward' : 'none';
    var dirText = dir === 'none' ? 'No change: the number already has no more than ' + n + ' significant figures.' : 'Rounded ' + dir + ' (the result is ' + (dir === 'up' ? 'larger' : 'smaller') + ' than the original) and ' + (mag === 'away' ? 'away from zero' : 'towards zero') + '.';
    var Ug = zero ? 1n : P10(Math.max(c - p0, 0)), Fl = zero ? 0n : fdiv(Xs, Ug), F = Fl * Ug, Cc = zero || Xs % Ug === 0n ? F : F + Ug, between = !zero && Xs % Ug !== 0n, tieX = between && (Xs - F) * 2n === Ug;
    if (!zero && p0 > c) { between = false; tieX = false; }
    var lowerText = between ? fmtScaled(F, c, true) : null, upperText = between ? fmtScaled(Cc, c, true) : null;
    var warnings = [], notes = [], steps = [], verify = [];

    /* ---- notes ---- */
    if (zero) notes.push('The number is zero. Zero has no significant digits to count, so it is shown with ' + n + ' figures as ' + ev.resultKeep + (keepZeros ? '.' : ', or 0 with trailing zeros switched off.'));
    if (!zero && ty.count > 0 && n > ty.count) notes.push('You asked for ' + n + ' significant figures but the number as typed has only ' + ty.count + '. Nothing is dropped, so the value does not change, and ' + (n - ty.count) + ' zero' + (n - ty.count === 1 ? ' is' : 's are') + ' added as ' + (keepZeros ? 'placeholders' : 'placeholders (switched off, so none are shown)') + '. Those zeros claim a precision the measurement did not have. Report no more figures than were measured.');
    if (!zero && ty.ambig > 0) notes.push('The trailing zero' + (ty.ambig === 1 ? '' : 's') + ' of the number as typed are ambiguous without a decimal point: ' + ty.count + ' to ' + (ty.count + ty.ambig) + ' significant figures are possible. They are counted here as placeholders (' + ty.count + '). Write 1.50e3 style scientific notation, or a trailing decimal point as in 1500., to make them count.');
    if (!zero && ev.carry) notes.push('The rounding carried into a new digit, so the result moved to the next power of ten. It is written with exactly ' + n + ' significant figures: ' + ev.sci + '.');
    if (!zero && !ty.ambig && pd <= 0 && /0$/.test(ev.resultKeep) && !/\./.test(ev.resultKeep)) notes.push('The trailing zero' + (/00$/.test(ev.resultKeep) && pd < 0 ? 's' : '') + ' of ' + ev.resultKeep + ' may be placeholders, not measured digits. In scientific notation, ' + ev.sci + ', all ' + n + ' figures are unambiguous.');
    if (num.commas) notes.push('Commas in the number were read as thousands separators.');
    if (num.sci) notes.push('The number was typed in scientific notation and is read exactly as ' + cut(xs) + '.');
    if (tieX) notes.push('The number is exactly halfway between two candidates, so the rounding rule decides the result. The same number rounds differently under different rules, as the table below shows.');

    /* ---- the floating-point comparison (toExponential on the binary double) ---- */
    var floatNote = null;
    if (!zero && xs.length < 340) {
      var fl = Number(xs);
      if (isFinite(fl) && fl !== 0) {
        var ea = evalAt(num, n, 'away', true, false), fx = Math.abs(fl).toExponential(n - 1), fm = /^(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(fx);
        if (fm) {
          var fd = fm[1] + (fm[2] || ''), fe = parseInt(fm[3], 10);
          if (fd !== ea.D || fe !== ea.e1) {
            var ed = R.exactDouble(fl), ftxt = digitsPlain(neg, fd, fe);
            floatNote = { floatResult: ftxt, exactResult: ea.resultKeep, stored: ed, text: 'Many calculators work in binary floating point, where ' + xShown + ' is stored as ' + (ed ? (ed.length > 90 ? ed.slice(0, 88) + '\u2026' : ed) : 'a nearby binary value') + ', and so round it to ' + n + ' significant figures as ' + ftxt + '. Elecmetric reads the decimal text exactly and rounds it half away from zero to ' + ea.resultKeep + '.' };
          }
        }
      }
    }

    /* ---- step by step ---- */
    steps.push('Read the number exactly: ' + (neg ? MINUS : '') + cut(plain(1, N, k)) + (neg ? ' (negative)' : '') + '. It is held as an exact decimal, not as a binary floating-point value.' + (zero ? '' : ' As typed it has ' + ty.count + ' significant figure' + (ty.count === 1 ? '' : 's') + (ty.ambig ? ' (plus ' + ty.ambig + ' ambiguous trailing zero' + (ty.ambig === 1 ? '' : 's') + ')' : '') + ': leading zeros only place the decimal point, zeros between non-zero digits count, and trailing zeros after a decimal point count.'));
    if (zero) steps.push('The number is zero, so there is no first significant digit and nothing to round. With ' + n + ' significant figures it is written ' + ev.resultKeep + '.');
    else {
      var lead = (function () { var m = /[1-9]/.exec(plain(1, N, k)); return m ? m[0] : '?'; })(), m1 = plain(1, N, k).replace('.', '').replace(/^0+/, '');
      steps.push('Find the first significant digit: the first non-zero digit is ' + lead + ', in the ' + pw(ev.e0) + ' place. Written in scientific notation the number is ' + (m1.charAt(0) + (m1.length > 1 ? '.' + m1.slice(1).replace(/0+$/, '') : '')).replace(/\.$/, '') + ' \u00d7 10^' + ev.e0 + '.');
      steps.push('Keep ' + n + ' significant figure' + (n === 1 ? '' : 's') + ': the last kept digit is in the ' + pw(ev.e0 - n + 1) + ' place. That is the same as rounding to ' + R.placesText(p0) + ', so one unit in the last kept place is ' + unitText + '.');
      if (o.exact) steps.push(p0 >= k ? 'The number has no digits beyond the ' + R.placeName(p0) + ' place, so there is nothing to drop and the value is unchanged.' : 'The digits beyond the ' + R.placeName(p0) + ' place are all zero, so the number already has no more than ' + n + ' significant figures.');
      else {
        var keptT = R.fmtV(1, o.q, p0, true, false), dropT = fmtScaled(o.rem, k, true), halfT = fmtScaled(o.half, k, true);
        steps.push((neg ? 'Work with the size (absolute value); the sign is put back at the end. ' : '') + 'Kept part: ' + keptT + '. Dropped part: ' + dropT + '.');
        if (NEAREST[rule]) steps.push('Compare the dropped part with half a unit, ' + halfT + ': it is ' + (o.cmp === 'below' ? 'less than half, so the size stays at ' + keptT + '.' : o.cmp === 'above' ? 'more than half, so the size goes up by one unit.' : 'exactly half, a tie. The rule \u201c' + RU.name + '\u201d decides: ' + RU.tie + '. Here the ' + (neg ? 'negative' : 'positive') + ' size ' + (o.up ? 'goes up by one unit' : 'stays at ' + keptT) + (rule === 'even' || rule === 'odd' ? ' (the last kept digit of ' + keptT + ' is ' + (o.q % 2n === 0n ? 'even' : 'odd') + ')' : '') + '.'));
        else steps.push('The rule \u201c' + RU.name + '\u201d does not look at half a unit: ' + RU.tie + '. The dropped part is not zero, and the number is ' + (neg ? 'negative' : 'positive') + ', so the size ' + (o.up ? 'goes up by one unit' : 'stays at ' + keptT) + '.');
        if (o.up) steps.push('Add one unit: ' + keptT + ' + ' + R.fmtV(1, 1n, p0, true, false) + ' = ' + R.fmtV(1, ev.V0, p0, true, false) + '.' + (ev.carry ? ' The carry runs through the 9s and adds a digit; the result is still written with exactly ' + n + ' significant figures.' : ''));
      }
      steps.push('Write the result with exactly ' + n + ' significant figures: the digits ' + ev.D + (neg ? ' with a minus sign' : '') + ' in the ' + pw(e1) + ' place down to the ' + pw(e1 - n + 1) + ' place, which is ' + cut(ev.resultKeep.replace('-', neg ? MINUS : '')) + ' (' + ev.sci + ').');
    }
    steps.push('Absolute rounding difference: |' + cut(ev.resultKeep) + ' ' + MINUS + ' ' + (neg ? '(' + MINUS + cut(plain(1, N, k)) + ')' : cut(xs)) + '| = ' + diffText + (zero ? '' : '. Relative to the original that is about ' + rel + ' %') + '.');

    /* ---- alternatives and ladder ---- */
    var alts = R.RULES.map(function (r) {
      var q = evalAt(num, n, r[0], keepZeros, false), d2 = babs(q.diff);
      return { id: r[0], name: r[1], result: q.result, sci: q.sci, diff: fmtScaled(d2, q.c, true), changed: q.diff !== 0n, current: r[0] === rule, tie: !!(q.o && q.o.tie) };
    });
    var top = Math.min(12, Math.max(6, ty.count + 1)), ladder = [], nn;
    for (nn = 1; nn <= Math.max(top, n > top ? n : 0); nn++) {
      if (nn > top && nn !== n) continue;
      var q = evalAt(num, nn, rule, keepZeros, false);
      ladder.push({ n: nn, result: q.result, sci: q.sci, diff: fmtScaled(q.ad, q.c, true), rel: zero ? '0' : relPct(q.ad, babs(q.Xs)), current: nn === n });
    }

    /* ---- checks ---- */
    var v1 = zero ? true : (ev.D.length === n && ev.D.charAt(0) !== '0');
    verify.push(['The result is written with exactly ' + n + ' significant figure' + (n === 1 ? '' : 's') + ' (' + n + ' digits starting with a non-zero digit)', v1]);
    verify.push(['The result is one of the two neighbouring multiples of ' + (zero ? 'the unit' : unitText) + ' around the original', zero ? true : (!between ? Rs === Xs : (Rs === F || Rs === Cc))]);
    var bound = zero ? true : (NEAREST[rule] ? ad * 2n <= Ug : ad <= Ug);
    verify.push(['The rounding difference is within the largest error for this rule (' + (zero ? 'none' : NEAREST[rule] ? 'half a unit, ' + halfText : 'one unit, ' + unitText) + ')', bound]);
    var prop;
    if (zero) prop = true;
    else if (NEAREST[rule]) { var oth = Rs === F ? Cc : F; prop = (Rs - Xs) * (Rs - Xs) <= (Xs - oth) * (Xs - oth); }
    else if (rule === 'ceiling') prop = Rs >= Xs && Rs === Cc; else if (rule === 'floor') prop = Rs <= Xs && Rs === F; else prop = babs(Rs) <= babs(Xs) && babs(Xs - Rs) < Ug;
    verify.push([NEAREST[rule] ? 'The result is the nearer neighbour (or a tie, settled by the rule)' : rule === 'ceiling' ? 'The result is the smallest multiple that is not below the original' : rule === 'floor' ? 'The result is the largest multiple that is not above the original' : 'The result is not larger in size than the original and is less than one unit away', prop]);
    var again = zero ? true : R.core(Rs < 0n ? -1 : 1, babs(Rs), c, p0, rule).exact;
    verify.push(['Rounding the result again to ' + n + ' significant figures with the same rule gives the same result', again]);
    var mirrorOk = true;
    if (!zero) { var mo = R.core(-s, N, k, p0, R.MIRROR[rule]); mirrorOk = (BigInt(-s) * mo.V * P10(c - p0)) === -Rs; }
    verify.push(['Mirror check: rounding the negative of the number with the mirrored rule gives the negative of the result', mirrorOk]);
    var relOk = zero ? true : (NEAREST[rule] ? ad * 2n * P10(n - 1) <= babs(Xs) : ad * P10(n - 1) <= babs(Xs));
    verify.push(['The relative error is within the limit for ' + n + ' figures (' + (NEAREST[rule] ? '5 \u00d7 10^' + MINUS + n + ', that is 5 \u00d7 10^' + (2 - n < 0 ? MINUS + (n - 2) : (2 - n)) + ' %' : '10^' + MINUS + (n - 1) + ', that is 10^' + (3 - n < 0 ? MINUS + (n - 3) : (3 - n)) + ' %') + ')', relOk]);
    var verifyOk = verify.every(function (v) { return v[1] === true; });

    var lastPlace = zero ? '' : pw(e1 - n + 1);
    var rows = [
      ['Original number', xShown, 'exact decimal as typed'],
      ['Significant figures in the original', zero ? 'none (zero)' : ty.count + (ty.ambig ? ' (+' + ty.ambig + ' ambiguous)' : ''), zero ? 'zero has no significant digits to count' : 'leading zeros do not count; trailing zeros count only after a decimal point'],
      ['Significant figures asked', String(n), zero ? 'zero is written with ' + n + ' figures as ' + ev.resultKeep : 'the last kept digit is in the ' + lastPlace + ' place'],
      ['Rounding rule', RU.name, RU.tie],
      ['Rounded result', ev.resultShown, keepZeros ? 'trailing zeros kept: all ' + n + ' figures shown' : 'trailing zeros removed'],
      ['Scientific notation', ev.sci, ev.sciE],
      ['Equivalent decimal places', zero ? String(pd) : R.placesText(pd).replace(/ \(.*\)$/, ''), zero ? '' : 'rounding at the ' + R.placeName(pd) + ' place'],
      ['Absolute rounding difference', diffText, '|result \u2212 original|'],
      ['Relative rounding error', zero ? '0 %' : rel + ' %', zero ? '' : 'difference \u00f7 |original| \u00d7 100, first six digits'],
      ['Signed difference', (diff > 0n ? '+' : '') + signedText, 'result \u2212 original'],
      ['Direction', dir === 'none' ? 'unchanged' : dir + ', ' + (mag === 'away' ? 'away from zero' : 'towards zero'), dirText],
      ['Neighbouring multiples', between ? lowerText + ' and ' + upperText : 'none', between ? (tieX ? 'the number is exactly halfway between them' : 'the original lies between these two multiples of ' + unitText) : zero ? 'zero' : 'the original is itself a multiple of ' + unitText],
      ['Largest error for this rule', zero ? '0' : NEAREST[rule] ? halfText : unitText, NEAREST[rule] ? 'half a unit' : 'one unit']
    ];
    var sentence = cut(xs) + ' \u2192 ' + ev.resultKeep.replace('-', neg ? '-' : '') + '  (' + n + ' significant figure' + (n === 1 ? '' : 's') + ', ' + RU.name.toLowerCase() + ')';
    var summary = ['Rounding Calculator, Mode 02 (Significant Figures)', 'Number: ' + xShown, 'Significant figures: ' + n, 'Rule: ' + RU.name, 'Rounded result: ' + ev.result, 'Scientific notation: ' + ev.sci, 'Absolute rounding difference: ' + diffText, 'Relative rounding error: ' + (zero ? '0' : rel) + ' %', 'Direction: ' + dirText].join('\n');
    return {
      ok: true, x: xs, xShown: xShown, n: n, rule: rule, ruleName: RU.name, keepZeros: keepZeros, sign: s, zero: zero,
      result: ev.result, resultShown: ev.resultShown, resultKeep: ev.resultKeep, sci: ev.sci, sciE: ev.sciE, digits: ev.D, exp: zero ? 0 : e1, firstExp: zero ? 0 : ev.e0, decimalPlaces: pd,
      absDiff: diffText, signedDiff: signedText, relPercent: zero ? '0' : rel, direction: dir, magnitude: mag, directionText: dirText,
      unit: unitText, halfUnit: halfText, lower: lowerText, upper: upperText, tie: tieX, exact: !!o.exact, cmp: o.cmp, carry: !!ev.carry,
      typed: ty, typedCount: ty.count, typedAmbiguous: ty.ambig,
      alts: alts, ladder: ladder, floatNote: floatNote, steps: steps, verify: verify, verifyOk: verifyOk, rows: rows, notes: notes, warnings: warnings, sentence: sentence, summary: summary
    };
  }
  /* shared entry point for other Elecmetric calculators: round a decimal string to n significant figures once, exactly. Returns the text or null if the input is refused. */
  function roundSig(text, n, rule, keepZeros) { var r = solve({ text: text, sf: n, rule: rule, keepZeros: keepZeros === undefined ? true : keepZeros }); return r.ok ? r.result : null; }
  function countSig(text) { var r = R.parseNumber(text); return r.ok ? typed(text).count : null; }

  var api = { solve: solve, roundSig: roundSig, countSig: countSig, typed: typed, parseSf: parseSf, MAX_SF: MAX_SF };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RSF = api;
})(typeof window !== 'undefined' ? window : this);
