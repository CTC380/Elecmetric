/* Elecmetric Scientific Notation Calculator, Mode 04: Significant Figures & Numerical Precision. Engine: one file, no DOM. Uses the Mode 01 engine (SciNotation).

   What it does (CEO brief, Mode 04)
     Rounds one number to a chosen count of SIGNIFICANT FIGURES or DECIMAL PLACES (a negative count rounds to tens, hundreds, ...) by a chosen ROUNDING METHOD and shows the result as
     a decimal, in scientific notation, E-notation and engineering notation with the specified digit count PRESERVED (1.5 to 4 figures is 1.500; 999.5 to 3 figures is 1.00 x 10^3,
     engineering 1.00 x 10^3). It analyses the number as typed (which digits are significant, trailing-zero handling, decimal places, the resolution of the last digit), compares the
     same number across precisions with the absolute and relative error of each, shows all eight rounding methods side by side, and states the DISPLAY versus INTERNAL precision:
     the exact value is kept internally and only the output is rounded, with the rounding error computed exactly.
   Numerical policy
     Numbers are exact (sign, digit string, power of ten; BigInt for the error arithmetic), no floating point. Rounding is done once, from the exact digits.
     Methods: half-away (ties away from zero; the rule Modes 01 to 03 use), half-up (ties toward +infinity), half-down (ties toward zero), half-even (ties to the even digit, "banker's"),
     trunc (toward zero), ceil (toward +infinity), floor (toward -infinity), away (away from zero). A negative number follows the same rule on its magnitude except where the method
     is directional (half-up, ceil, floor), where it follows the sign.
   Trailing zeros (as typed)
     Leading zeros are never significant. Zeros between non-zero digits are. Trailing zeros after a decimal point (1.500, 0.00450, 1500.) are significant. Trailing zeros of a whole number
     typed without a point (1500) are ambiguous: the setting decides (not significant by default; significant if chosen). The unit of the last significant digit (the resolution) follows.
   Limits: 1000 digits as Mode 01; significant figures 1 to 100; decimal places -100 to 100. Errors are returned, never thrown, with the field that caused them. */
(function (root) {
  'use strict';
  var N = (typeof require !== 'undefined' && typeof module !== 'undefined' && module.exports) ? require('./sn_conv_engine.js') : root.SciNotation;
  var TIMES = '\u00d7', B0 = BigInt(0), B1 = BigInt(1), B10 = BigInt(10);
  var METHODS = [['half-away', 'Half away from zero', 'Ties go away from zero (2.5 gives 3, -2.5 gives -3). The usual school rule, and the one Modes 01 to 03 use.'], ['half-up', 'Half up (toward +\u221e)', 'Ties go toward positive infinity (2.5 gives 3, -2.5 gives -2).'], ['half-down', 'Half down (toward zero)', 'Ties go toward zero (2.5 gives 2, -2.5 gives -2).'], ['half-even', 'Half to even (banker\u2019s)', 'Ties go to the even last digit (2.5 gives 2, 3.5 gives 4). Used to avoid bias when many values are rounded.'], ['trunc', 'Truncate (toward zero)', 'Digits beyond the cut are dropped.'], ['ceil', 'Ceiling (toward +\u221e)', 'Always up in value (2.1 gives 3, -2.9 gives -2).'], ['floor', 'Floor (toward \u2212\u221e)', 'Always down in value (2.9 gives 2, -2.1 gives -3).'], ['away', 'Away from zero', 'Any dropped digit rounds the magnitude up.']];
  var MBY = {}; METHODS.forEach(function (m) { MBY[m[0]] = { key: m[0], name: m[1], note: m[2] }; });
  var SIGLIST = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20];
  var PLACE = { '-6': 'millionths', '-5': 'hundred-thousandths', '-4': 'ten-thousandths', '-3': 'thousandths', '-2': 'hundredths', '-1': 'tenths', '0': 'ones', '1': 'tens', '2': 'hundreds', '3': 'thousands', '4': 'ten-thousands', '5': 'hundred-thousands', '6': 'millions' };

  function trimZ(x) { return x.replace(/0+$/, ''); }
  function dec(s, D, e) { return { s: s, D: D, e: e }; }
  function zero() { return dec(0, '0', 0); }
  function sameD(a, b) { return a.s === b.s && (a.s === 0 || (trimZ(a.D) === trimZ(b.D) && a.e === b.e)); }
  /* BigInt value: s x m x 10^x */
  function fromD(d) { return d.s === 0 ? { s: 0, m: B0, x: 0 } : { s: d.s, m: BigInt(d.D), x: d.e - (d.D.length - 1) }; }
  function p10(k) { return B10 ** BigInt(k); }
  function digs(m) { return m === B0 ? 0 : m.toString().length; }
  function addV(a, b) { if (a.s === 0) return b; if (b.s === 0) return a; var x = Math.min(a.x, b.x), p = BigInt(a.s) * a.m * p10(a.x - x) + BigInt(b.s) * b.m * p10(b.x - x); return p === B0 ? { s: 0, m: B0, x: 0 } : { s: p < B0 ? -1 : 1, m: p < B0 ? -p : p, x: x }; }
  function negV(v) { return { s: -v.s, m: v.m, x: v.x }; }
  function cmpAbs(a, b) { if (a.s === 0 && b.s === 0) return 0; if (a.s === 0) return -1; if (b.s === 0) return 1; var x = Math.min(a.x, b.x), p = a.m * p10(a.x - x), q = b.m * p10(b.x - x); return p < q ? -1 : p > q ? 1 : 0; }
  function toDec(v) { if (v.s === 0) return zero(); var s = v.m.toString(), t = trimZ(s); return dec(v.s, t, v.x + s.length - 1 + 0); }
  function fixDec(v) { if (v.s === 0) return zero(); var s = v.m.toString(); return dec(v.s, trimZ(s), v.x + s.length - 1); }
  /* a / b to 12 significant digits (truncated) */
  function divApprox(a, b) { if (a.s === 0) return { s: 0, m: B0, x: 0 }; var k = Math.max(0, 14 + digs(b.m) - digs(a.m)), q = (a.m * p10(k)) / b.m; return { s: a.s * b.s, m: q, x: a.x - b.x - k }; }
  function sciT(d) { if (d.s === 0) return '0'; return (d.s < 0 ? '-' : '') + d.D.charAt(0) + (d.D.length > 1 ? '.' + d.D.slice(1) : '') + ' ' + TIMES + ' 10^' + d.e; }
  function errT(v, sig) { /* a value rounded to 4 significant figures for display, or exact zero */
    if (v.s === 0) return '0'; var d = fixDec(v); if (d.D.length > sig) d = N.roundSig(d, sig).d; return sciT(dec(d.s, trimZ(d.D), d.e));
  }

  /* round the exact decimal d (not zero) at the digit whose unit is 10^cut, by method. returns { d (D without padding), up, loss } */
  function roundAt(d, cut, method) {
    var D = d.D, n = d.e - cut + 1, s = d.s;
    if (n >= D.length) return { d: d, up: false, loss: false };
    var head = n > 0 ? D.slice(0, n) : '', rest = n > 0 ? D.slice(n) : new Array(-n + 1).join('0') + D, c = rest.charAt(0), tie = false, above = false, below = false;
    if (c > '5') above = true; else if (c < '5') below = true; else if (/[1-9]/.test(rest.slice(1))) above = true; else tie = true;
    var lastOdd = n > 0 && (Number(head.charAt(head.length - 1)) % 2 === 1), up;
    switch (method) {
      case 'half-away': up = above || tie; break;
      case 'half-up': up = above || (tie && s > 0); break;
      case 'half-down': up = above; break;
      case 'half-even': up = above || (tie && lastOdd); break;
      case 'trunc': up = false; break;
      case 'ceil': up = s > 0; break;
      case 'floor': up = s < 0; break;
      case 'away': up = true; break;
    }
    if (!up) return n > 0 ? { d: dec(s, head, d.e), up: false, loss: true } : { d: zero(), up: false, loss: true };
    if (n <= 0) return { d: dec(s, '1', cut), up: true, loss: true };
    var h = (BigInt(head) + B1).toString(), e = d.e + (h.length > head.length ? 1 : 0);
    return { d: dec(s, h, e), up: true, loss: true };
  }

  /* classify the digits typed: returns { digits: [{c, cls, place}], sigCount (trail 'no'), sigCountYes, decimals, lastPlace, ambiguous, firstPlace } */
  function analyse(P, raw, trail) {
    var ip = P.ip, fp = P.fp, ds = ip + fp, i, first = -1, last = -1, pointShown = fp.length > 0 || /\d\.(?!\d)/.test(String(raw).replace(/\s+/g, ''));
    for (i = 0; i < ds.length; i++) if (ds.charAt(i) !== '0') { if (first < 0) first = i; last = i; }
    var shift = P.ex + P.prefixExp, out = [], k;
    var kind = P.kind;
    var mantPoint = ip.length;
    for (i = 0; i < ds.length; i++) {
      var place = (mantPoint - 1 - i) + shift, cls;
      if (first < 0) cls = 'zero'; else if (i < first) cls = 'lead'; else if (i <= last) cls = 'sig'; else cls = (pointShown || kind !== 'decimal' && fp.length > 0) ? 'trail' : 'amb';
      out.push({ c: ds.charAt(i), cls: cls, place: place });
    }
    var res = { digits: out, pointShown: pointShown };
    if (first < 0) { res.zero = true; res.sigCount = 0; res.sigCountYes = 0; res.decimals = Math.max(0, -(out.length ? out[out.length - 1].place : 0)); res.ambiguous = false; res.lastPlace = out.length ? out[out.length - 1].place : 0; return res; }
    var ambCount = out.filter(function (x) { return x.cls === 'amb'; }).length, trailSig = out.filter(function (x) { return x.cls === 'trail'; }).length;
    res.sigCount = (last - first + 1) + trailSig; res.sigCountYes = res.sigCount + ambCount; res.ambiguous = ambCount > 0;
    var lastIdx = trail === 'yes' ? ds.length - 1 : (trailSig > 0 ? ds.length - 1 : last);
    res.lastPlace = out[lastIdx].place; res.decimals = Math.max(0, -res.lastPlace); res.firstPlace = out[first].place;
    return res;
  }

  function fixedForms(dr, L, sign) { /* the forms of a rounded decimal with its digit count preserved */
    if (dr.s === 0) return N.run({ v: '0', sig: 'full' });
    var D = dr.D; while (D.length < L) D += '0';
    return N.run({ v: (dr.s < 0 ? '-' : '') + D + 'e' + (dr.e - (D.length - 1)), sig: D.length <= 100 ? String(D.length) : 'full' });
  }
  function plainFixed(dr, L, places) {
    if (dr.s === 0) return '0' + (places > 0 ? '.' + new Array(places + 1).join('0') : '');
    var D = dr.D; while (D.length < L) D += '0';
    return N.plainOf(dec(dr.s, D, dr.e));
  }

  function run(o) {
    o = o || {};
    var P = N.parse(o.v);
    if (P.empty) return { ok: false, empty: true, error: 'Enter a number.', errors: {} };
    if (P.error) return { ok: false, error: 'Your entry ' + P.error + '.', errors: { v: P.error } };
    var mode = o.mode === 'dp' ? 'dp' : 'sig', method = MBY[o.method] ? o.method : (o.method === undefined || o.method === '' || o.method === null ? 'half-away' : null);
    if (!method) return { ok: false, error: 'Choose a rounding method from the list.', errors: { method: 'bad' } };
    var nIn = o.n === undefined || o.n === null || o.n === '' ? (mode === 'sig' ? 3 : 2) : Number(o.n);
    if (!isFinite(nIn) || Math.floor(nIn) !== nIn) return { ok: false, error: (mode === 'sig' ? 'Significant figures' : 'Decimal places') + ' must be a whole number.', errors: { n: 'bad' } };
    if (mode === 'sig' && (nIn < 1 || nIn > 100)) return { ok: false, error: 'Significant figures must be from 1 to 100.', errors: { n: 'bad' } };
    if (mode === 'dp' && (nIn < -100 || nIn > 100)) return { ok: false, error: 'Decimal places must be from -100 to 100 (a negative number rounds to tens, hundreds, ...).', errors: { n: 'bad' } };
    var trail = o.trail === 'yes' ? 'yes' : 'no';
    var d0 = P.d, A = analyse(P, o.v, trail), zeroIn = d0.s === 0;
    var cut = zeroIn ? (mode === 'dp' ? -nIn : 0) : (mode === 'sig' ? d0.e - nIn + 1 : -nIn);
    var rr = zeroIn ? { d: zero(), up: false, loss: false } : roundAt(d0, cut, method), dr = rr.d, loss = rr.loss;
    /* digits kept */
    var L, places;
    if (mode === 'sig') { L = nIn; if (dr.s !== 0 && dr.e > d0.e) { /* a carry moved up one digit: renormalise to n digits (the extra digit is a zero) */ dr = dec(dr.s, dr.D.slice(0, nIn), dr.e); cut = dr.e - nIn + 1; } places = Math.max(0, -cut); }
    else { L = dr.s === 0 ? 0 : dr.e - cut + 1; places = nIn > 0 ? nIn : 0; }
    var conv = fixedForms(dr, dr.s === 0 ? 1 : L, 1);
    var decimalText = plainFixed(dr, L, places);
    var unitExp = cut, X = fromD(d0), Rv = fromD(dr), diff = addV(Rv, negV(X));
    /* rows */
    var rows = [];
    function add(key, label, text, extra) { var r = { key: key, label: label, text: text, copy: text === null ? null : N.uniCopy(text) }; for (var k in (extra || {})) r[k] = extra[k]; rows.push(r); }
    var cr = function (k) { return conv.rows.filter(function (x) { return x.key === k; })[0]; };
    add('decimal', 'Rounded value', decimalText, { grouped: null });
    add('scientific', 'Scientific notation', cr('scientific').text, {});
    add('e', 'E-notation', cr('e').text, {});
    add('engineering', 'Engineering notation', cr('engineering').text, {});
    add('prefix', 'SI prefix', cr('prefix').text, { name: cr('prefix').name || '', note: cr('prefix').note });
    add('exact', 'Exact value (internal)', zeroIn ? '0' : N.plainOf(d0) === null ? sciT(d0) : N.plainOf(d0), {});
    /* result facts */
    var sigOut = dr.s === 0 ? 0 : L, resolution = '10^' + unitExp, resName = PLACE[String(unitExp)] || '';
    var facts = { sigFigsInResult: sigOut, decimalPlacesInResult: places, unitOfLastDigit: unitExp, unitName: resName, roundedUp: rr.up, digitsDropped: loss };
    /* error */
    var errAbs = errT(diff, 4), errRel = '0', errPct = '0';
    if (diff.s !== 0 && X.s !== 0) { var q = divApprox(diff, X); errRel = errT(q, 4); var pc = { s: q.s, m: q.m, x: q.x + 2 }; errPct = errT(pc, 4); }
    /* methods table */
    var methods = METHODS.map(function (m) {
      var r2 = zeroIn ? { d: zero() } : roundAt(d0, cut, m[0]), d2 = r2.d, L2 = mode === 'sig' ? nIn : (d2.s === 0 ? 0 : d2.e - cut + 1), cutm = cut;
      if (mode === 'sig' && d2.s !== 0 && d2.e > d0.e) cutm = d2.e - nIn + 1;
      var pl2 = mode === 'sig' ? Math.max(0, -cutm) : places;
      return { key: m[0], name: m[1], note: m[2], text: plainFixed(d2, L2, pl2), same: sameD(d2, dr), selected: m[0] === method, d: d2 };
    });
    /* precision comparison */
    var counts = [], len = zeroIn ? 1 : d0.D.length;
    SIGLIST.forEach(function (c) { if (c < len) counts.push(c); }); counts.push(Math.max(len, 1)); if (counts.length === 1 && counts[0] < 3 && !zeroIn) counts = [counts[0]];
    var compare = counts.map(function (c) {
      var rc = zeroIn ? { d: zero() } : roundAt(d0, d0.e - c + 1, method), dc = rc.d, Lc = c, cutc = d0.e - c + 1;
      if (dc.s !== 0 && dc.e > d0.e) cutc = dc.e - c + 1;
      var Dg = addV(fromD(dc), negV(X)), ab = errT(Dg, 4), rl = '0', pt = '0';
      if (Dg.s !== 0 && X.s !== 0) { var qq = divApprox(Dg, X); rl = errT(qq, 4); pt = errT({ s: qq.s, m: qq.m, x: qq.x + 2 }, 4); }
      var f = fixedForms(dc, Lc, 1);
      return { sig: c, sci: f.rows.filter(function (x) { return x.key === 'scientific'; })[0].text, decimal: plainFixed(dc, Lc, Math.max(0, -cutc)), abs: ab, rel: rl, pct: pt, exact: c >= len, selected: mode === 'sig' && c === nIn };
    });
    /* checks */
    var verify = [];
    if (!zeroIn) {
      if (mode === 'sig') verify.push({ text: 'The result has exactly ' + nIn + ' significant figure' + (nIn === 1 ? '' : 's'), ok: dr.s !== 0 && L === nIn && (function () { var f = conv.rows[1].text.replace(/ .*$/, '').replace('-', ''); return f.replace('.', '').length === nIn; })() });
      else verify.push({ text: 'The result has exactly ' + places + ' decimal place' + (places === 1 ? '' : 's') + (nIn < 0 ? ' (rounded to ' + (PLACE[String(-nIn)] || '10^' + (-nIn)) + ')' : ''), ok: dr.s === 0 ? (places === 0 || /^0\.0+$/.test(decimalText)) : (places === 0 ? decimalText.indexOf('.') < 0 : (decimalText.split('.')[1] || '').length === places) });
      var half = { s: 1, m: B1, x: unitExp }, within;
      if (['half-away', 'half-up', 'half-down', 'half-even'].indexOf(method) >= 0) { var two = { s: 1, m: BigInt(2) * diff.m, x: diff.x }; within = diff.s === 0 || cmpAbs(two, half) <= 0; verify.push({ text: 'The rounding error is at most half a unit of the last kept digit', ok: within }); }
      else verify.push({ text: 'The rounding error is less than one unit of the last kept digit', ok: diff.s === 0 || cmpAbs(diff, half) < 0 });
      var dir = { trunc: Rv.s === 0 || cmpAbs(Rv, X) <= 0, away: cmpAbs(Rv, X) >= 0, ceil: addV(Rv, negV(X)).s >= 0, floor: addV(Rv, negV(X)).s <= 0 };
      if (method in dir) verify.push({ text: 'The result lies on the ' + (method === 'trunc' ? 'zero' : method === 'away' ? 'outer' : method === 'ceil' ? 'upper' : 'lower') + ' side of the exact value, as the method requires', ok: !!dir[method] });
      var tr = fixDec(Rv);
      verify.push({ text: 'The result is a whole multiple of the last kept digit (nothing is left beyond the cut)', ok: Rv.s === 0 || trimV(Rv).x >= unitExp });
      var again = Rv.s === 0 ? true : sameD(roundAt(tr, unitExp, method).d, tr);
      verify.push({ text: 'Rounding the result again changes nothing', ok: again });
    }
    [['Scientific', 'scientific'], ['E-notation', 'e'], ['Engineering', 'engineering']].forEach(function (p) { var t = rows.filter(function (x) { return x.key === p[1]; })[0].text.replace(/ \u00d7 10\^/, 'e').replace(/E/, 'e'); var q = N.parse(t); verify.push({ text: 'The ' + p[0].toLowerCase() + ' form reads back to the rounded value', ok: !!q.d && sameD(q.d, dr) }); });
    var qd = N.parse(decimalText); verify.push({ text: 'The decimal form reads back to the rounded value', ok: !!qd.d && sameD(qd.d, dr) });
    var verifyOk = verify.every(function (v) { return v.ok; });
    function trimV(v) { if (v.m === B0) return { s: 0, m: B0, x: 0 }; var m = v.m, x = v.x; while (m % B10 === B0) { m /= B10; x++; } return { s: v.s, m: m, x: x }; }
    /* notes and working */
    var notes = [];
    if (A.ambiguous && mode === 'sig') notes.push('Trailing zeros of a whole number are ' + (trail === 'yes' ? 'counted as significant here (you chose that setting)' : 'not counted as significant here (the default). Type 1.500e3 or 1500. to state them') + '.');
    if (!loss && !zeroIn && (mode === 'sig' ? nIn >= d0.D.length : cut <= d0.e - d0.D.length + 1)) notes.push('Nothing is dropped: the number has ' + (mode === 'sig' ? 'only ' + d0.D.length + ' digits' : 'fewer decimals') + ', so zeros are added to show the chosen precision. The value does not change.');
    if (rr.up && dr.s !== 0 && mode === 'sig' && dr.e > d0.e) notes.push('Rounding carried into a new digit (' + sciT(d0) + ' became ' + conv.rows[1].text + '), so the exponent went up by one.');
    var st = [], ex = zeroIn ? null : d0.e;
    if (zeroIn) st.push('The number is zero, which is 0 at any precision.');
    else {
      st.push('The exact value is ' + sciT(d0) + ' (' + d0.D.length + ' digit' + (d0.D.length === 1 ? '' : 's') + ' held). It is kept exactly inside the calculator; only the displayed result is rounded.');
      st.push(mode === 'sig' ? 'To ' + nIn + ' significant figure' + (nIn === 1 ? '' : 's') + ': keep the first ' + nIn + ' digit' + (nIn === 1 ? '' : 's') + '. The last kept digit is in the 10^' + unitExp + ' place' + (resName ? ' (' + resName + ')' : '') + '.' : 'To ' + nIn + ' decimal place' + (Math.abs(nIn) === 1 ? '' : 's') + ': keep digits down to the 10^' + unitExp + ' place' + (resName ? ' (' + resName + ')' : '') + '.');
      st.push(loss ? 'Look at what is dropped (' + (d0.D.length > (d0.e - cut + 1) && d0.e - cut + 1 > 0 ? d0.D.slice(d0.e - cut + 1) : d0.D) + '...) and apply the method "' + MBY[method].name + '": ' + (rr.up ? 'the last kept digit goes up by one' : 'the last kept digit stays') + '.' : 'There is nothing to drop, so no rounding is needed.');
      st.push('Result: ' + decimalText + ' = ' + conv.rows[1].text + (sigOut ? ' (' + sigOut + ' significant figure' + (sigOut === 1 ? '' : 's') + ')' : '') + '.');
      st.push('Rounding error = rounded value \u2212 exact value = ' + errAbs + ' (relative ' + errRel + ', ' + errPct.replace(/ \u00d7 10\^/, ' \u00d7 10^') + ' %).');
    }
    var summary = ['Significant Figures & Numerical Precision', 'Input: ' + String(o.v).trim(), (mode === 'sig' ? nIn + ' significant figures' : nIn + ' decimal places') + ', method: ' + MBY[method].name].concat(rows.filter(function (r) { return r.copy !== null; }).map(function (r) { return r.label + ': ' + r.copy; })).concat(['Rounding error: ' + N.uniCopy(errAbs) + ' (relative ' + N.uniCopy(errRel) + ')', 'Calculated with Elecmetric Scientific Notation Calculator, Mode 04 (Significant Figures)']).join('\n');
    return { ok: true, headline: zeroIn ? '0' : conv.rows[1].text, headlineCopy: zeroIn ? '0' : N.uniCopy(conv.rows[1].text), decimalText: decimalText, mode: mode, n: nIn, method: method, methodName: MBY[method].name, rows: rows, analysis: A, facts: facts, error: undefined, rounding: { abs: errAbs, rel: errRel, pct: errPct, up: rr.up, dropped: loss }, methods: methods, compare: compare, verify: verify, verifyOk: verifyOk, notes: notes, steps: st, summary: summary, trail: trail, zero: zeroIn, value: { sign: dr.s, digits: dr.s === 0 ? '0' : dr.D, exp10: dr.e }, exact: { sign: d0.s, digits: zeroIn ? '0' : d0.D, exp10: d0.e } };
  }

  var API = { run: run, analyse: analyse, roundAt: roundAt, METHODS: METHODS, SIGLIST: SIGLIST, mode: 'Mode 04', version: '1.0.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SciSig = API;
})(typeof window !== 'undefined' ? window : this);
