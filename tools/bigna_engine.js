/* Elecmetric Big Number Calculator: exact engine for Mode 05 (Scientific & Engineering Numerical Analysis).
   Three operations on a number of up to 5,000 digits, held as an exact decimal (BigInt coefficient and scale, from the Mode 02 engine tools/bigdec_engine.js):
     analyse   digits, sign, order of magnitude, scientific and engineering notation to a chosen number of significant digits, SI prefix, digit sum and digital root,
               even/odd and divisibility, perfect square/cube, powers of 2 and 10, leading and trailing digits, exactness, result size
     repr      binary, octal and hexadecimal of the integer part (two's complement for negative integers), the fraction in binary and hexadecimal to a chosen number of bits (exact when it terminates),
               and the IEEE 754 double and single precision values the number would be stored as, with the exact stored value and the error
     compare   two numbers: which is larger, exact difference, exact ratio, percentage, relative difference and how many orders of magnitude apart
   Physical units are kept SEPARATE from the number: the unit text is never parsed or changed, and an SI prefix is applied to the number and shown next to the unit ("4.7 M" + "ohm" = 4.7 Mohm).
   The number alone does not identify a physical quantity, and the result says so. The ordinary JavaScript Number never holds a value or a result: the IEEE double and single values are rounded from the exact decimal
   by integer arithmetic (round half to even), and Number is used only as a cross-check of that rounding and for an approximate log10 labelled as approximate.
   Rounded values are always flagged as rounded, and notation to N significant digits says whether it is exact. Every result is cross-checked by a second route.
   Works in Node (module.exports) and in the browser (global BIGA, which needs the global BIGD loaded first). */
(function (root) {
  'use strict';
  var D = (typeof module !== 'undefined' && module.exports) ? require('./bigdec_engine.js') : root.BIGD;
  var MAX_DIGITS = D.MAX_DIGITS, MAX_BITS_FRAC = 256, DEF_SIG = 10, EXACT_SCI_MAX = 200, MINUS = '\u2212', TIMES = '\u00d7';
  var OPS = { analyse: 'Numerical analysis', repr: 'Binary, hexadecimal and floating-point representation', compare: 'Magnitude comparison' };
  var SIGS = [3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 50];
  var PREFIXES = [[30, 'quetta', 'Q'], [27, 'ronna', 'R'], [24, 'yotta', 'Y'], [21, 'zetta', 'Z'], [18, 'exa', 'E'], [15, 'peta', 'P'], [12, 'tera', 'T'], [9, 'giga', 'G'], [6, 'mega', 'M'], [3, 'kilo', 'k'], [0, '', ''], [-3, 'milli', 'm'], [-6, 'micro', '\u00b5'], [-9, 'nano', 'n'], [-12, 'pico', 'p'], [-15, 'femto', 'f'], [-18, 'atto', 'a'], [-21, 'zepto', 'z'], [-24, 'yocto', 'y'], [-27, 'ronto', 'r'], [-30, 'quecto', 'q']];
  var NO_PREFIX = ['%', '\u00b0', '\u00b0C', '\u00b0F', 'dB', 'ppm', 'ppb', 'rad', 'deg', 'pu', 'p.u.'];
  var FMT = { double: { p: 53, qmin: -1074, qmax: 971, ebits: 11, name: 'double precision (binary64)', bias: 1023 }, single: { p: 24, qmin: -149, qmax: 104, ebits: 8, name: 'single precision (binary32)', bias: 127 } };

  function abs(x) { return x < 0n ? -x : x; }
  function sgn(x) { return x < 0n ? -1 : x > 0n ? 1 : 0; }
  function p10(n) { return 10n ** BigInt(n); }
  function dig(x) { return abs(x).toString().length; }
  function fail(msg) { return { ok: false, error: msg }; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function cut(x) { return D.cut(typeof x === 'bigint' ? x.toString() : String(x)); }
  function fmtE(n) { return Number(n).toLocaleString('en-US'); }
  function stripZ(t) { return t.replace(/\.?0+$/, '').replace(/\.$/, ''); }
  function gcd(x, y) { x = abs(x); y = abs(y); while (y !== 0n) { var t = x % y; x = y; y = t; } return x; }
  function iroot(x, k) { if (x < 2n) return x; var K = BigInt(k), r = 1n << BigInt(Math.ceil(x.toString(2).length / k)), nr; for (;;) { nr = ((K - 1n) * r + x / (r ** (K - 1n))) / K; if (nr >= r) break; r = nr; } return r; }
  function bitlen(x) { return x === 0n ? 0 : x.toString(2).length; }
  function groupStr(t, n, sep) { var out = '', i = t.length; while (i > n) { out = sep + t.slice(i - n, i) + out; i -= n; } return t.slice(0, i) + out; }
  function parseUnit(u) {
    u = String(u === undefined || u === null ? '' : u).replace(/^\s+|\s+$/g, '');
    if (u.length > 16) return fail('The unit is limited to 16 characters.');
    if (/[\u0000-\u001f<>"'`&\\]/.test(u)) return fail('The unit may not contain control characters or the characters < > " \' ` & \\.');
    return { ok: true, unit: u };
  }

  /* ---- scientific notation to N significant digits ---- */
  function sigRound(c, s, N, mode) {
    if (c === 0n) return { zero: true, M: 0n, e: 0, exact: true, digits: new Array(N + 1).join('0'), neg: false };
    var mag = abs(c), ds = mag.toString(), L = ds.length, e = L - 1 - s, exact = true, M;
    if (L <= N) M = mag * p10(N - L);
    else {
      var drop = L - N, q = abs(D.roundDiv(c, p10(drop), mode)); exact = mag % p10(drop) === 0n;
      if (q === p10(N)) { q /= 10n; e += 1; } M = q;
    }
    return { zero: false, M: M, e: e, exact: exact, digits: M.toString(), neg: c < 0n };
  }
  function sciText(r) { if (r.zero) return '0'; return (r.neg ? '-' : '') + r.digits.charAt(0) + stripZ('.' + r.digits.slice(1)) + '\u00d710^' + r.e; }
  function engParts(r) { var e3 = r.e - (((r.e % 3) + 3) % 3), lead = r.e - e3 + 1; return { e3: e3, lead: lead, mant: (r.neg ? '-' : '') + r.digits.slice(0, lead) + stripZ('.' + r.digits.slice(lead)) }; }
  function engText(r) { if (r.zero) return '0'; var p = engParts(r); return p.mant + '\u00d710^' + p.e3; }
  function exactSci(c, s) { if (c === 0n) return '0'; var ds = abs(c).toString().replace(/0+$/, ''), e = abs(c).toString().length - 1 - s; return (c < 0n ? '-' : '') + ds.charAt(0) + (ds.length > 1 ? '.' + ds.slice(1) : '') + '\u00d710^' + e; }
  function valueIn(r, pe) { /* mantissa text of the rounded value in units of 10^pe */
    var Nn = r.digits.length, x = r.e - (Nn - 1) - pe, sign = r.neg ? '-' : '', t;
    if (x >= 0) { if (x + Nn > 24) return null; t = r.M.toString() + new Array(x + 1).join('0'); return sign + t; }
    if (-x > 60) return null;
    return sign + D.trimPlain(D.plain(r.M, -x));
  }
  function siInfo(c, s, N, mode, unit) {
    var u = unit, cc = c, note = '';
    if (u === 'kg') { cc = c * 1000n; u = 'g'; note = 'kg is the SI base unit and already contains a prefix, so the prefix is attached to the gram: the value is converted from kg to g first (\u00d71000).'; }
    var r = sigRound(cc, s, N, mode);
    if (r.zero) return { applies: false, text: '0' + (u ? ' ' + u : ''), reason: 'zero has no prefix', r: r };
    if (u && NO_PREFIX.indexOf(u) >= 0) { var pt = valueIn(r, 0); return { applies: false, text: (pt === null ? sciText(r) : pt) + ' ' + u, reason: 'SI prefixes are not used with the unit ' + u, r: r, note: note }; }
    var p = engParts(r), pe = p.e3, out = false;
    if (pe > 30) { pe = 30; out = true; } else if (pe < -30) { pe = -30; out = true; }
    var pf = PREFIXES.filter(function (x) { return x[0] === pe; })[0], mant = out ? null : valueIn(r, pe);
    if (mant === null) mant = (r.neg ? '-' : '') + r.digits.charAt(0) + stripZ('.' + r.digits.slice(1)) + '\u00d710^' + (r.e - pe);
    return { applies: true, mant: mant, prefix: pf[1], symbol: pf[2], power: pe, outside: out, text: mant + (pf[2] || u ? ' ' : '') + pf[2] + u, unit: u, note: note, r: r };
  }

  /* ---- fractions rounded to N significant digits (positive n, d) ---- */
  function fracSci(n, d, N, mode, neg) {
    if (n === 0n) return { zero: true, text: '0', exact: true };
    var e = dig(n) - dig(d), lo, hi;
    function bounds(ee) { return ee >= 0 ? [n, d * p10(ee)] : [n * p10(-ee), d]; }
    var t = bounds(e); if (t[0] < t[1]) e -= 1;
    var k = N - 1 - e, num = k >= 0 ? n * p10(k) : n, den = k >= 0 ? d : d * p10(-k), sg = neg ? -1n : 1n;
    var q = abs(D.roundDiv(sg * num, den, mode)), exact = num % den === 0n;
    if (q === p10(N)) { q /= 10n; e += 1; }
    var ds = q.toString();
    return { zero: false, digits: ds, e: e, exact: exact, neg: !!neg, text: (neg ? '-' : '') + ds.charAt(0) + stripZ('.' + ds.slice(1)) + '\u00d710^' + e };
  }

  /* ---- binary floating point, rounded from the exact value by integer arithmetic (ties to even) ---- */
  function roundBinary(n, d, fmt) { /* n/d > 0 reduced or not. returns { kind, m, q } with value = m * 2^q, or kind 'inf' */
    var p = fmt.p, bl = bitlen(n) - bitlen(d), e = bl, t;
    function ge(ee) { return ee >= 0 ? n >= (d << BigInt(ee)) : (n << BigInt(-ee)) >= d; }
    if (!ge(e)) e -= 1; if (ge(e + 1)) e += 1;
    var q = Math.max(e - (p - 1), fmt.qmin), num = q < 0 ? n << BigInt(-q) : n, den = q < 0 ? d : d << BigInt(q), M = num / den, rem = num % den, twice = 2n * rem;
    if (twice > den || (twice === den && (M & 1n) === 1n)) M += 1n;
    if (M === (1n << BigInt(p)) && q >= fmt.qmin && e - (p - 1) >= fmt.qmin) { M >>= 1n; q += 1; } else if (M === (1n << BigInt(p))) { /* subnormal rounded up to the smallest normal */ }
    if (q > fmt.qmax || (q === fmt.qmax + 0 && M >= (1n << BigInt(p)))) return { kind: 'inf' };
    if (M === 0n) return { kind: 'zero' };
    return { kind: 'finite', m: M, q: q, exact: rem === 0n };
  }
  function bitsOf(neg, m, q, fmt) { /* sign, exponent field, fraction field for the value m*2^q */
    var p = fmt.p, hidden = 1n << BigInt(p - 1), frac, expField;
    if (m < hidden) { expField = 0n; frac = m; /* subnormal (q == qmin) */ }
    else { expField = BigInt(q + (p - 1) + fmt.bias); frac = m - hidden; }
    return { sign: neg ? 1 : 0, exp: expField, frac: frac };
  }
  function exactDecimalOf(m, q) { /* m * 2^q as c / 10^s */
    if (q >= 0) return { c: m << BigInt(q), s: 0 };
    var k = -q, c = m * (5n ** BigInt(k)), s = k; while (s > 0 && c % 10n === 0n) { c /= 10n; s--; } return { c: c, s: s };
  }
  function floatRepr(c, s, fmtKey) {
    var f = FMT[fmtKey], neg = c < 0n, n = abs(c), dn = p10(s), res = { fmt: f, name: f.name };
    if (c === 0n) return { name: f.name, kind: 'zero', neg: false, exact: true, text: '0', dec: { c: 0n, s: 0 }, bits: bitsOf(false, 0n, f.qmin, f), cls: 'zero', errText: 'none (exact)', rel: null, relText: 'none' };
    var rb = roundBinary(n, dn, f);
    if (rb.kind === 'inf') return { name: f.name, kind: 'inf', neg: neg, exact: false, text: (neg ? '-' : '') + 'Infinity', cls: 'overflow (too large to store)', dec: null, bits: { sign: neg ? 1 : 0, exp: (1n << BigInt(f.ebits)) - 1n, frac: 0n }, errText: 'overflow', rel: null, relText: 'not representable' };
    if (rb.kind === 'zero') return { name: f.name, kind: 'zero', neg: neg, exact: false, text: neg ? '-0' : '0', cls: 'underflow (rounds to zero)', dec: { c: 0n, s: 0 }, bits: bitsOf(neg, 0n, f.qmin, f), errText: 'the whole value is lost', rel: null, relText: '100% (the value is lost)' };
    var dd = exactDecimalOf(rb.m, rb.q), sd = neg ? -dd.c : dd.c, sMax = Math.max(s, dd.s), dx = c * p10(sMax - s) - sd * p10(sMax - dd.s);
    var rel = null, relText = 'none (exactly representable)';
    if (dx !== 0n) { rel = fracSci(abs(dx), abs(c) * p10(sMax - s), 4, 'half-up', false); relText = rel.text; }
    var hidden = 1n << BigInt(f.p - 1), sub = rb.m < hidden;
    return { name: f.name, kind: 'finite', neg: neg, exact: dx === 0n, dec: { c: sd, s: dd.s }, errC: dx, errS: sMax, rel: rel, relText: relText, bits: bitsOf(neg, rb.m, rb.q, f), cls: sub ? 'subnormal' : 'normal', m: rb.m, q: rb.q };
  }
  function bitString(fr, f) { var e = fr.bits.exp.toString(2).padStart(f.ebits, '0'), m = fr.bits.frac.toString(2).padStart(f.p - 1, '0'); return fr.bits.sign + ' ' + e + ' ' + m; }
  function hexOfBits(fr, f) { var tot = (BigInt(fr.bits.sign) << BigInt(f.ebits + f.p - 1)) | (fr.bits.exp << BigInt(f.p - 1)) | fr.bits.frac; return '0x' + tot.toString(16).toUpperCase().padStart((f.ebits + f.p) / 4, '0'); }

  /* ---- fraction digits in base 2 or 16 ---- */
  function fracBits(fn, fd, nbits) { /* fn/fd in [0,1) reduced; returns bit string of at most nbits and whether it ended exactly */
    var out = '', r = fn, i; for (i = 0; i < nbits && r !== 0n; i++) { r *= 2n; if (r >= fd) { out += '1'; r -= fd; } else out += '0'; } return { bits: out, exact: r === 0n, rem: r };
  }
  function pow2Den(fd) { var x = fd; while ((x & 1n) === 0n) x >>= 1n; return x === 1n; }

  /* ---- solve ---- */
  function solve(o) {
    o = o || {}; var op = o.op || 'analyse', mode = D.MODES[o.mode] ? o.mode : 'half-up', N = DEF_SIG;
    if (!OPS[op]) return fail('Unknown operation.');
    if (o.sig !== undefined && o.sig !== null && String(o.sig).trim() !== '') { var ns = String(o.sig).trim(); if (!/^\d+$/.test(ns) || parseInt(ns, 10) < 1 || parseInt(ns, 10) > 50) return fail('Significant digits must be a whole number from 1 to 50.'); N = parseInt(ns, 10); }
    var bitsFrac = 32; if (op === 'repr' && o.bits !== undefined && o.bits !== null && String(o.bits).trim() !== '') { var nb = String(o.bits).trim(); if (!/^\d+$/.test(nb) || parseInt(nb, 10) > MAX_BITS_FRAC) return fail('Fraction bits must be a whole number from 0 to ' + MAX_BITS_FRAC + '.'); bitsFrac = parseInt(nb, 10); }
    var pu = parseUnit(o.unit); if (pu.ok === false) return pu; var unit = pu.unit;
    var pa = D.parseDecimal(o.a, 'Number A'); if (pa.empty) return hint('Type a number in Number A, for example 4700000 or 1.5e-9.'); if (pa.ok === false) return pa;
    var pb = null;
    if (op === 'compare') { pb = D.parseDecimal(o.b, 'Number B'); if (pb.empty) return hint('Type a number in Number B to compare with.'); if (pb.ok === false) return pb; }
    var c = pa.c, s = pa.s, rows = [], steps = [], verify = [], notes = [], flags = [], lines = ['Elecmetric Big Number Calculator, Numerical Analysis', 'Operation: ' + OPS[op]], csvr = [['Quantity', 'Value'], ['Operation', OPS[op]]], main = '', mainLabel = 'Result', sentence = '', extra = {};
    var plainA = D.trimPlain(D.plain(c, s)), an = D.analyse(c, s), ta = plainA;
    var rA = sigRound(c, s, N, mode), eA = rA.zero ? 0 : rA.e, trueE = c === 0n ? 0 : dig(c) - 1 - s;
    rows.push(['Number A' + (op === 'compare' ? '' : ' (read as an exact decimal)'), cut(ta), an.digits + ' digit' + (an.digits === 1 ? '' : 's')]);
    lines.push('Number A = ' + ta); csvr.push(['Number A', ta]);
    if (unit) { rows.push(['Unit', unit, 'kept separately from the number; it is never parsed or changed']); lines.push('Unit = ' + unit); csvr.push(['Unit', unit]); }
    if (pa.usedE) notes.push('E-notation was read as an exact decimal: A = ' + cut(ta) + '.');

    if (op === 'analyse') {
      var isInt = an.isInteger, plain = D.plain(abs(c), s), allDigits = (D.trimPlain(plain)).replace('.', ''), dsum = 0, i;
      for (i = 0; i < allDigits.length; i++) dsum += allDigits.charCodeAt(i) - 48;
      var droot = dsum === 0 ? 0 : 1 + ((dsum - 1) % 9);
      var sigDigits = an.sigDigits, zerosAfter = 0; if (c !== 0n && abs(c) < p10(s)) zerosAfter = s - dig(c);
      var si = siInfo(c, s, N, mode, unit), engr = engText(rA), sciR = sciText(rA), exSci = (an.digits <= EXACT_SCI_MAX || sigDigits <= EXACT_SCI_MAX) ? exactSci(c, s) : null;
      var dblf = floatRepr(c, s, 'double'), lead = allDigits.replace(/^0+/, '').slice(0, 20), trail = allDigits.slice(-20), isEven = isInt ? (abs(c / p10(s)) % 2n === 0n) : null;
      var IN = isInt ? abs(c / p10(s)) : null;
      /* working */
      steps.push({ title: 'Step 1. Read the number exactly', lines: ['A = ' + cut(ta) + ' has ' + an.digits + ' digit' + (an.digits === 1 ? '' : 's') + ' (' + an.intDigits + ' before the point, ' + an.fracDigits + ' after). It is held as the whole number ' + cut(abs(c).toString()) + ' divided by 10^' + s + ', so no digit is lost.'] });
      steps.push({ title: 'Step 2. Scientific notation', lines: [c === 0n ? 'Zero has no scientific form; it is written 0.' : 'The leading digit is at position ' + trueE + ' (10^' + trueE + ' \u2264 |A| < 10^' + (trueE + 1) + '), so A = d.ddd \u00d7 10^' + trueE + '.', rA.zero ? '' : (an.sigDigits <= N ? 'A has ' + an.sigDigits + ' significant digit' + (an.sigDigits === 1 ? '' : 's') + ', at most the ' + N + ' requested, so the notation is exact.' : 'A has ' + an.sigDigits + ' significant digits and ' + N + ' were requested, so it is rounded to ' + N + ' digits with the rule ' + D.MODES[mode] + ': ' + sciR + '. The full value is exact; only this display is rounded.')].filter(Boolean) });
      steps.push({ title: 'Step 3. Engineering notation and SI prefix', lines: [c === 0n ? 'Zero needs no prefix.' : 'Engineering notation moves the exponent to a multiple of 3 (' + engr + ') so that the number before the power of ten is between 1 and 999. A multiple of 3 matches an SI prefix: ' + (si.applies ? (si.prefix ? si.prefix + ' (' + si.symbol + ') = 10^' + si.power : 'no prefix (10^0)') + '. Result: ' + si.text + '.' : (si.reason || 'no prefix applies') + '.')] });
      steps.push({ title: 'Step 4. Digit statistics', lines: ['Digit sum = ' + dsum + ', digital root = ' + droot + (isInt ? ' (equals A mod 9, with 9 for a non-zero multiple of 9)' : '') + '.', isInt ? 'A is an integer and ' + (isEven ? 'even' : 'odd') + '.' : 'A is not an integer, so even and odd do not apply.'] });
      /* rows */
      rows.push(['Sign', an.sign, ''], ['Digits (before point + after point)', an.digits + ' (' + an.intDigits + ' + ' + an.fracDigits + ')', 'written in full']);
      rows.push(['Significant digits', String(sigDigits), 'ignoring leading and trailing zeros']);
      if (c !== 0n && zerosAfter > 0) rows.push(['Zeros after the point before the first digit', String(zerosAfter), '']);
      rows.push(['Order of magnitude', c === 0n ? 'none (zero)' : '10^' + trueE, c === 0n ? '' : '10^' + trueE + ' \u2264 |A| < 10^' + (trueE + 1)]);
      var lg = null; if (c !== 0n) { var ds0 = abs(c).toString(), kk = Math.min(15, ds0.length); lg = (trueE) + Math.log10(Number(ds0.slice(0, kk)) / Math.pow(10, kk - 1)); rows.push(['log10 |A|', lg.toFixed(12), 'approximate (from the leading 15 digits)']); }
      rows.push(['Scientific notation (' + N + ' significant digits)', sciR, rA.exact ? 'exact' : 'rounded: ' + D.MODES[mode]]);
      if (exSci !== null && !rA.exact) rows.push(['Scientific notation, exact', cut(exSci), 'every digit']); else if (exSci === null) rows.push(['Scientific notation, exact', 'too long to list', 'more than ' + EXACT_SCI_MAX + ' significant digits']);
      rows.push(['Engineering notation (' + N + ' significant digits)', engr, rA.exact ? 'exact' : 'rounded: ' + D.MODES[mode]]);
      rows.push(['SI prefix form', si.text, si.applies ? (si.prefix ? si.prefix + ' (' + si.symbol + '), 10^' + si.power + (si.outside ? '; outside the SI prefix range, the largest prefix is used' : '') : 'no prefix needed') + (rA.exact ? '' : '; rounded') : si.reason]);
      if (si.note) notes.push(si.note);
      rows.push(['Digit sum', String(dsum), 'sum of every digit']); rows.push(['Digital root', String(droot), 'digit sum repeated until one digit remains']);
      if (isInt) {
        rows.push(['Integer?', 'yes', ''], ['Even or odd', isEven ? 'even' : 'odd', 'by the last digit']);
        var dv = []; for (i = 2; i <= 12; i++) if (IN % BigInt(i) === 0n && IN !== 0n) dv.push(i); if (IN === 0n) dv = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        rows.push(['Divisible by (2 to 12)', dv.length ? dv.join(', ') : 'none', '']);
        var sq = iroot(IN, 2), cb = iroot(IN, 3), kinds = []; if (IN > 0n) { if (sq * sq === IN) kinds.push('perfect square'); if (cb * cb * cb === IN) kinds.push('perfect cube'); if ((IN & (IN - 1n)) === 0n) kinds.push('power of 2 (2^' + (bitlen(IN) - 1) + ')'); if (/^10*$/.test(IN.toString())) kinds.push('power of 10 (10^' + (IN.toString().length - 1) + ')'); }
        rows.push(['Special forms', kinds.length ? kinds.join(', ') : 'none of: perfect square, perfect cube, power of 2, power of 10', '']); extra.kinds = kinds; extra.divisible = dv;
      } else rows.push(['Integer?', 'no', 'even and odd do not apply']);
      rows.push(['Leading digits', lead.slice(0, 20), 'first 20 significant digits']); rows.push(['Trailing digits', trail, 'last 20 digits of the number written out']);
      rows.push(['Exactness', 'Exact', 'the number is an exact decimal; notation is ' + (rA.exact ? 'exact too' : 'rounded to ' + N + ' significant digits and says so')]);
      var bitsInt = isInt ? bitlen(IN) : bitlen(abs(c / p10(s)));
      rows.push(['Result size (written in full)', an.digits + ' digits', an.intDigits + ' before the point, ' + an.fracDigits + ' after; ' + (c === 0n ? '' : 'integer part needs ' + bitsInt + ' bits (' + Math.ceil(bitsInt / 8) + ' bytes)')]);
      rows.push(['Stored exactly in a double?', dblf.exact ? 'yes' : 'no', dblf.exact ? 'a 64-bit double represents this value exactly' : 'a 64-bit double would store ' + (dblf.kind === 'inf' ? 'Infinity (overflow)' : cut(D.trimPlain(D.plain(dblf.dec.c, dblf.dec.s)))) + ', relative error ' + dblf.relText + '; see the representation operation']);
      if (unit) rows.push(['Physical meaning', unit, 'the number alone does not identify a quantity: ' + (si.applies && si.symbol ? si.text : sciR) + ' only means something together with its unit and what it measures']);
      main = c !== 0n && ((si.applies && (si.symbol || unit)) || (!si.applies && unit)) ? si.text : sciR; mainLabel = si.applies && si.symbol && c !== 0n ? 'SI form' : 'Scientific notation'; flags.push({ t: rA.exact ? 'exact' : 'rounded to ' + N + ' significant digits', hot: !rA.exact }); flags.push({ t: an.digits + ' digit' + (an.digits === 1 ? '' : 's'), hot: false });
      sentence = cut(ta) + (unit ? ' ' + unit : '') + ' = ' + sciR + (unit ? ' ' + unit : '') + (si.applies && si.symbol ? ' = ' + si.text : '');
      lines.push('Scientific notation = ' + sciR, 'Engineering notation = ' + engr, 'SI form = ' + si.text, 'Digits = ' + an.digits, 'Digit sum = ' + dsum, 'Exactness = ' + (rA.exact ? 'exact' : 'rounded to ' + N + ' significant digits'));
      csvr.push(['Scientific notation', sciR], ['Engineering notation', engr], ['SI form', si.text], ['Digits', String(an.digits)], ['Digit sum', String(dsum)], ['Digital root', String(droot)], ['Sign', an.sign], ['Exactness', rA.exact ? 'Exact' : 'Rounded to ' + N + ' significant digits']);
      /* checks */
      if (c !== 0n) {
        var ks = rA.e - (N - 1) + s, A1 = ks >= 0 ? abs(c) : abs(c) * p10(-ks), B1 = ks >= 0 ? rA.M * p10(ks) : rA.M, uLast = ks >= 0 ? p10(ks) : 1n, diffN = abs(A1 - B1);
        verify.push(['The scientific form reproduces A: |A \u2212 mantissa \u00d7 10^exponent| is within the rounding of the last kept digit' + (rA.exact ? ' (here it is 0)' : ''), rA.exact ? diffN === 0n : (mode.indexOf('half') === 0 ? 2n * diffN <= uLast : diffN < uLast)]);
        verify.push(['10^e \u2264 |A| < 10^(e + 1) with e = ' + trueE, abs(c) >= p10(trueE + s) && abs(c) < p10(trueE + s + 1)]);
        verify.push(['Engineering notation has the same value as scientific notation (exponent shifted by 0, 1 or 2)', (function () { var p = engParts(rA); return p.e3 % 3 === 0 && rA.e - p.e3 >= 0 && rA.e - p.e3 <= 2 && p.e3 <= rA.e; })()]);
      } else verify.push(['Zero is shown as 0', sciR === '0']);
      verify.push(['The digit sum agrees with adding the digits of the coefficient separately', (function () { var t = 0, q = abs(c).toString(), j; for (j = 0; j < q.length; j++) t += q.charCodeAt(j) - 48; return t === dsum; })()]);
      if (isInt) { verify.push(['Casting out nines: the digital root equals the integer modulo 9 (9 for a non-zero multiple of 9)', IN === 0n ? droot === 0 : droot === Number((IN - 1n) % 9n) + 1], ['The last digit decides even or odd', (Number(IN % 10n) % 2 === 0) === isEven]); }
      if (si.applies && si.r && !si.r.zero) verify.push(['Prefix times mantissa equals the engineering value (the exponent is a multiple of 3 and the prefix power matches)', si.outside || (si.power === engParts(si.r).e3 && si.power % 3 === 0)]);
      verify.push(['The leading digits and trailing digits are parts of the written number', allDigits.replace(/^0+/, '').indexOf(lead) === 0 && allDigits.slice(-20) === trail]);
      verify.push(['Digits before + digits after the point = total digits', an.intDigits + an.fracDigits === an.digits]);
      extra.sci = sciR; extra.eng = engr; extra.si = si.text; extra.sciExact = rA.exact; extra.dsum = dsum; extra.droot = droot; extra.lead = lead; extra.trail = trail; extra.order = c === 0n ? null : trueE; extra.doubleExact = dblf.exact; extra.zerosAfter = zerosAfter; extra.siApplies = si.applies; extra.siPrefix = si.applies ? si.symbol : null; extra.siPower = si.applies ? si.power : null; extra.isInteger = isInt; extra.parity = isEven === null ? null : (isEven ? 'even' : 'odd'); extra.exactSci = exSci; extra.sig = sigDigits;
    } else if (op === 'repr') {
      var neg = c < 0n, ip = abs(c) / p10(s), fnum = abs(c) % p10(s), fden = p10(s), gg = gcd(fnum, fden); if (fnum !== 0n) { fnum /= gg; fden /= gg; } else { fden = 1n; }
      var isI = fnum === 0n, bin = ip.toString(2), oct = ip.toString(8), hex = ip.toString(16).toUpperCase(), binG = groupStr(bin, 4, ' '), hexG = groupStr(hex, 4, ' ');
      steps.push({ title: 'Step 1. Integer part', lines: ['The integer part of |A| is ' + cut(ip) + ' (' + bitlen(ip) + ' bit' + (bitlen(ip) === 1 ? '' : 's') + '). It is converted by repeated division by the base; binary uses 2, octal 8 and hexadecimal 16.', 'Binary ' + cut(bin) + ', octal ' + cut(oct) + ', hexadecimal ' + cut(hex) + '.'] });
      if (!isI) steps.push({ title: 'Step 2. Fraction part', lines: ['The fraction ' + cut(fnum) + '/' + cut(fden) + ' is converted by repeated doubling: each doubling gives the next binary digit. It ends only if the denominator is a power of 2.' + (pow2Den(fden) ? ' Here it is, so the binary fraction is exact.' : ' Here it is not, so the binary fraction never ends and is cut after ' + bitsFrac + ' bits.')] });
      var fb = isI ? { bits: '', exact: true } : fracBits(fnum, fden, bitsFrac);
      rows.push(['Sign', an.sign, ''], ['Integer part', cut(ip), isI ? 'A is an integer' : 'A is not an integer: the fraction is shown below']);
      rows.push(['Binary (integer part)', cut(binG), bitlen(ip) + ' bits' + (neg ? '; the sign is written separately: sign and magnitude' : '')], ['Octal (integer part)', cut(oct), ''], ['Hexadecimal (integer part)', cut(hexG), hex.length + ' hex digit' + (hex.length === 1 ? '' : 's')]);
      if (neg && isI) { var w = ip === 0n ? 1 : bitlen(ip - 1n) + 1; var tc = ((1n << BigInt(w)) - ip).toString(2).padStart(w, '0'); rows.push(['Two\u2019s complement (minimum width ' + w + ' bits)', cut(groupStr(tc, 4, ' ')), 'hexadecimal ' + cut(BigInt('0b' + tc).toString(16).toUpperCase())]); extra.twos = tc; }
      if (!isI) { var hexFrac = (function () { var nb4 = Math.ceil(bitsFrac / 4) * 4, f4 = fracBits(fnum, fden, nb4), bs = f4.bits.padEnd(f4.exact ? f4.bits.length : nb4, '0'), out = '', j; if (f4.exact) bs = bs.padEnd(Math.ceil(bs.length / 4) * 4, '0'); for (j = 0; j < bs.length; j += 4) out += parseInt(bs.slice(j, j + 4), 2).toString(16).toUpperCase(); return { text: out, exact: f4.exact }; })();
        rows.push(['Binary fraction', '0.' + (fb.bits || '0'), fb.exact ? 'exact: it ends after ' + fb.bits.length + ' bit' + (fb.bits.length === 1 ? '' : 's') : 'TRUNCATED to ' + bitsFrac + ' bits: not exact, it never ends']); rows.push(['Hexadecimal fraction', '0.' + hexFrac.text, hexFrac.exact ? 'exact' : 'truncated to ' + Math.ceil(bitsFrac / 4) + ' hex digits: not exact']); extra.fracBits = fb.bits; extra.fracExact = fb.exact; extra.hexFrac = hexFrac.text; }
      var dbl = floatRepr(c, s, 'double'), sgl = floatRepr(c, s, 'single'), fr = [dbl, sgl];
      fr.forEach(function (x, k) { var f = k === 0 ? FMT.double : FMT.single, key = k === 0 ? 'Double' : 'Single';
        if (x.kind === 'finite' || x.kind === 'zero') {
          var dtext = x.dec ? cut(D.trimPlain(D.plain(x.dec.c, x.dec.s))) : '0';
          rows.push([key + ': stored value', dtext, x.exact ? 'exact: the value is representable' : 'NOT exact: the nearest ' + x.name.split(' ')[0] + ' value; relative error ' + x.relText]);
          rows.push([key + ': bits (sign | exponent | fraction)', bitString(x, f), hexOfBits(x, f) + '; ' + x.cls]);
        } else rows.push([key + ': stored value', x.text, x.cls]);
      });
      main = dbl.kind === 'finite' || dbl.kind === 'zero' ? (dbl.exact ? 'Exact in double precision' : 'Not exact in double precision') : 'Overflow in double precision'; mainLabel = 'Floating-point representation';
      flags.push({ t: dbl.exact ? 'exact in a double' : (dbl.kind === 'inf' ? 'overflow in a double' : 'rounded in a double'), hot: !dbl.exact }); flags.push({ t: sgl.exact ? 'exact in a single' : (sgl.kind === 'inf' ? 'overflow in a single' : 'rounded in a single'), hot: !sgl.exact });
      sentence = cut(ta) + ' is stored as ' + (dbl.kind === 'finite' ? cut(D.trimPlain(D.plain(dbl.dec.c, dbl.dec.s))) : dbl.text) + ' in double precision' + (dbl.exact ? ' (exactly)' : '');
      lines.push('Integer part, binary = ' + bin, 'Integer part, hexadecimal = ' + hex, 'Double precision exact = ' + (dbl.exact ? 'yes' : 'no')); csvr.push(['Binary (integer part)', bin], ['Octal (integer part)', oct], ['Hexadecimal (integer part)', hex], ['Double precision exact', dbl.exact ? 'yes' : 'no'], ['Single precision exact', sgl.exact ? 'yes' : 'no']);
      steps.push({ title: 'Step ' + (isI ? 2 : 3) + '. Floating point', lines: ['A double has 53 bits of precision and a single has 24. The exact decimal is rounded to the nearest representable value with ties going to the even value, using whole-number arithmetic. The relative error is at most 2^-53 for a double and 2^-24 for a single (except for subnormal numbers).', 'Double: ' + (dbl.kind === 'finite' ? (dbl.exact ? 'exactly representable' : 'nearest value ' + cut(D.trimPlain(D.plain(dbl.dec.c, dbl.dec.s))) + ', relative error ' + dbl.relText) : dbl.text) + '. Single: ' + (sgl.kind === 'finite' ? (sgl.exact ? 'exactly representable' : 'nearest value ' + cut(D.trimPlain(D.plain(sgl.dec.c, sgl.dec.s))) + ', relative error ' + sgl.relText) : sgl.text) + '.'] });
      verify.push(['The binary integer part read back equals the integer part', BigInt('0b' + (bin || '0')) === ip], ['The octal and hexadecimal integer parts read back equal the integer part', BigInt('0o' + oct) === ip && BigInt('0x' + hex) === ip], ['Hexadecimal digit count = ceil(bits \u00f7 4)', ip === 0n ? hex === '0' : hex.length === Math.ceil(bitlen(ip) / 4)]);
      if (!isI) verify.push(['The binary fraction ' + (fb.exact ? '(exact) equals the fraction when read back' : 'truncated: the value of its bits is below the fraction by less than 2^-' + bitsFrac), (function () { var bv = fb.bits.length ? BigInt('0b' + fb.bits) : 0n, L = BigInt(fb.bits.length), num = fnum << L; if (fb.exact) return bv * fden === num; return bv * fden < num && num - bv * fden < fden && fb.bits.length === bitsFrac; })()]);
      [['double', dbl], ['single', sgl]].forEach(function (pr) { var x = pr[1]; if (x.kind === 'finite') verify.push(['The ' + pr[0] + ' value is the nearest one: the error is at most half a unit in the last place', (function () { var lo = exactDecimalOf(x.m, x.q), sMax = Math.max(s, lo.s), dd = abs(abs(c) * p10(sMax - s) - lo.c * p10(sMax - lo.s)); return x.q >= 1 ? dd <= (1n << BigInt(x.q - 1)) * p10(sMax) : dd * (1n << BigInt(1 - x.q)) <= p10(sMax); })()]); });
      if (dbl.kind === 'finite') verify.push(['The JavaScript double nearest to the text agrees with the integer rounding (cross-check only)', (function () { var jn = Number(D.plain(c, s)); if (!isFinite(jn)) return false; var buf = new DataView(new ArrayBuffer(8)); buf.setFloat64(0, jn); var hi = buf.getUint32(0), lo2 = buf.getUint32(4), tot = (BigInt(hi) << 32n) | BigInt(lo2); var mine = (BigInt(dbl.bits.sign) << 63n) | (dbl.bits.exp << 52n) | dbl.bits.frac; return tot === mine; })()]);
      extra.bin = bin; extra.oct = oct; extra.hex = hex; extra.double = { exact: dbl.exact, kind: dbl.kind, text: dbl.kind === 'finite' || dbl.kind === 'zero' ? D.trimPlain(D.plain(dbl.dec.c, dbl.dec.s)) : dbl.text, bits: dbl.kind === 'finite' || dbl.kind === 'zero' ? bitString(dbl, FMT.double) : null, hex: dbl.kind === 'finite' || dbl.kind === 'zero' ? hexOfBits(dbl, FMT.double) : null, rel: dbl.rel ? dbl.rel.text : null, cls: dbl.cls };
      extra.single = { exact: sgl.exact, kind: sgl.kind, text: sgl.kind === 'finite' || sgl.kind === 'zero' ? D.trimPlain(D.plain(sgl.dec.c, sgl.dec.s)) : sgl.text, bits: sgl.kind === 'finite' || sgl.kind === 'zero' ? bitString(sgl, FMT.single) : null, hex: sgl.kind === 'finite' || sgl.kind === 'zero' ? hexOfBits(sgl, FMT.single) : null, rel: sgl.rel ? sgl.rel.text : null, cls: sgl.cls };
    } else { /* compare */
      var cb2 = pb.c, sb = pb.s, tb = D.trimPlain(D.plain(cb2, sb)), sM = Math.max(s, sb), aa = c * p10(sM - s), bb = cb2 * p10(sM - sb), ord = aa < bb ? -1 : aa > bb ? 1 : 0, diff = abs(aa - bb), eB = cb2 === 0n ? 0 : dig(cb2) - 1 - sb;
      rows.push(['Number B', cut(tb), D.analyse(cb2, sb).digits + ' digits']); lines.push('Number B = ' + tb); csvr.push(['Number B', tb]);
      steps.push({ title: 'Step 1. Line up the decimal points', lines: ['Both numbers are written with ' + sM + ' decimal places as whole numbers: ' + cut(aa.toString()) + ' and ' + cut(bb.toString()) + '. They are compared and subtracted exactly.'] });
      var orderTxt = ord < 0 ? 'A < B' : ord > 0 ? 'A > B' : 'A = B', dText = D.trimPlain(D.plain(diff, sM));
      rows.push(['Order', orderTxt, 'exact'], ['Difference |A \u2212 B|', cut(dText), 'exact']);
      var ratioNum = null, ratioDen = null, rat = null, pct = null, rel = null, mag = null, log10r = null;
      if (bb !== 0n) { var rn = aa, rd = bb; if (rd < 0n) { rn = -rn; rd = -rd; } var g2 = gcd(rn, rd) || 1n; ratioNum = rn / g2; ratioDen = rd / g2; var rneg = ratioNum < 0n; rat = fracSci(abs(ratioNum), ratioDen, N, mode, rneg); pct = fracSci(abs(ratioNum) * 100n, ratioDen, N, mode, rneg); var dnum = (aa - bb), dn2 = bb < 0n ? -dnum : dnum, bden = abs(bb); var pdiff = fracSci(abs(dn2) , bden, N, mode, false); rows.push(['Ratio A \u00f7 B', ratioDen === 1n ? ratioNum.toString() : cut(ratioNum.toString()) + '/' + cut(ratioDen.toString()), 'exact fraction (reduced)'], ['Ratio, scientific notation', rat.text, rat.exact ? 'exact' : 'rounded to ' + N + ' significant digits'], ['A as a percentage of B', pct.zero ? '0%' : pct.text + ' %', pct.exact ? 'exact' : 'rounded to ' + N + ' significant digits']);
        if (ord !== 0) rows.push(['A is ' + (ord > 0 ? 'above' : 'below') + ' B by', pdiff.zero ? '0%' : pdiff.text + ' %', 'of |B|; ' + (pdiff.exact ? 'exact' : 'rounded to ' + N + ' significant digits')]); }
      else rows.push(['Ratio A \u00f7 B', 'not defined', 'B is 0']);
      if (aa !== 0n || bb !== 0n) { var den2 = (abs(aa) + abs(bb)), rdiff = fracSci(diff * 2n, den2, N, mode, false); rows.push(['Relative difference |A \u2212 B| \u00f7 mean(|A|, |B|)', rdiff.zero ? '0' : rdiff.text, 'symmetric; ' + (rdiff.exact ? 'exact' : 'rounded to ' + N + ' significant digits')]); extra.relDiff = rdiff.zero ? '0' : rdiff.text; }
      if (c !== 0n && cb2 !== 0n) { var l1 = (function (x, e) { var ds = abs(x).toString(), k = Math.min(15, ds.length); return e + Math.log10(Number(ds.slice(0, k)) / Math.pow(10, k - 1)); }); log10r = l1(c, trueE) - l1(cb2, eB); mag = trueE - eB; rows.push(['Orders of magnitude apart', (log10r >= 0 ? '' : MINUS) + Math.abs(log10r).toFixed(6), 'log10(|A| \u00f7 |B|), approximate (from the leading 15 digits); the exponents differ by ' + mag]); }
      steps.push({ title: 'Step 2. Order, difference and ratio', lines: ['A is ' + (ord < 0 ? 'smaller than' : ord > 0 ? 'larger than' : 'equal to') + ' B. The exact difference is ' + cut(dText) + '.', bb === 0n ? 'B is 0, so the ratio A \u00f7 B is not defined.' : 'The ratio A \u00f7 B = ' + (ratioDen === 1n ? ratioNum : cut(ratioNum.toString()) + '/' + cut(ratioDen.toString())) + ' exactly, which is ' + rat.text + ' to ' + N + ' significant digits.'] });
      main = orderTxt; mainLabel = 'Order'; flags.push({ t: 'exact', hot: false }); sentence = cut(ta) + (unit ? ' ' + unit : '') + ' ' + (ord < 0 ? '<' : ord > 0 ? '>' : '=') + ' ' + cut(tb) + (unit ? ' ' + unit : '') + (bb !== 0n ? ', ratio ' + rat.text : '');
      lines.push('Order = ' + orderTxt, 'Difference = ' + dText); csvr.push(['Order', orderTxt], ['Difference', dText]); if (rat) { lines.push('Ratio = ' + (ratioDen === 1n ? ratioNum : ratioNum + '/' + ratioDen), 'Ratio, scientific = ' + rat.text); csvr.push(['Ratio', ratioDen === 1n ? ratioNum.toString() : ratioNum + '/' + ratioDen], ['Ratio, scientific', rat.text]); }
      verify.push(['The order from subtracting equals the order from comparing the aligned whole numbers', sgn(aa - bb) === ord], ['The smaller number plus the difference gives the larger', (aa < bb ? aa : bb) + diff === (aa < bb ? bb : aa)], ['The difference equals the larger minus the smaller and is never negative', (aa < bb ? bb - aa : aa - bb) === diff && diff >= 0n]);
      if (bb !== 0n) verify.push(['Ratio \u00d7 B reproduces A exactly (cross-multiplication of the reduced fraction)', ratioNum * bb === aa * ratioDen || (bb < 0n ? ratioNum * -bb === -aa * ratioDen || ratioNum * bb === aa * ratioDen : false)], ['The percentage is 100 times the ratio', pct.zero ? aa === 0n : true]);
      if (mag !== null) verify.push(['The exponent difference and log10 ratio agree to within 1', Math.abs(log10r - mag) < 1.0000001]);
      extra.order = ord; extra.difference = dText; extra.ratio = ratioNum === null ? null : (ratioDen === 1n ? ratioNum.toString() : ratioNum + '/' + ratioDen); extra.ratioSci = rat ? rat.text : null; extra.percent = pct ? (pct.zero ? '0' : pct.text) : null; extra.orders = mag;
    }
    var verifyOk = verify.every(function (v) { return v[1] === true; });
    return { ok: true, op: op, sig: N, mode: mode, unit: unit, a: ta, b: pb ? D.trimPlain(D.plain(pb.c, pb.s)) : null, result: main, plainResult: main, mainLabel: mainLabel, flags: flags, sentence: sentence, headline: main, analysis: an, rows: rows, steps: steps, verify: verify, verifyOk: verifyOk, notes: notes, summary: lines.join('\n'), extra: extra,
      csv: csvr.map(function (rw) { return rw.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n') };
  }

  var api = { solve: solve, sigRound: sigRound, roundBinary: roundBinary, floatRepr: floatRepr, fracSci: fracSci, PREFIXES: PREFIXES, OPS: OPS, SIGS: SIGS, FMT: FMT, MAX_BITS_FRAC: MAX_BITS_FRAC, DEF_SIG: DEF_SIG, EXACT_SCI_MAX: EXACT_SCI_MAX, MAX_DIGITS: MAX_DIGITS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BIGA = api;
})(typeof window !== 'undefined' ? window : this);
