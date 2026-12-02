/* Elecmetric Scientific Notation Calculator, Mode 01: Scientific Notation Converter. Engine: one file, no DOM, no other engine needed.
   Required by tests/sn_conv_test.js and inlined into calculators/scientific-notation-calculator/index.html by tools/sn_conv_page.js.

   What it does (CEO brief, Mode 01)
     One number in, five representations out: plain decimal, scientific notation (1 <= |a| < 10), E-notation, engineering notation
     (1 <= |a| < 1000, exponent a multiple of three) and the SI prefix. An optional unit (F, ohm, Hz, ...) is carried through every
     representation, so 4.7 x 10^-6 F reads 4.7 uF. Positive and negative numbers, zero, very large and very small numbers, custom
     significant figures, the working, and a check that every printed form reads back to the same number.

   Numerical policy
     A number is held EXACTLY as a sign, a digit string and a power of ten. No floating point is used anywhere, so 0.1 + 0.2 style
     errors cannot occur and a 1000-digit input keeps its 1000 digits. Rounding to N significant figures is half-up on the digits (away
     from zero on a tie), done once at the output stage, and a carry (9.995 to 3 figures is 1.00 x 10^1) is renormalised. When N is more
     than the digits typed, the result is padded with zeros to N figures, so the stated significant-figure count is visible (1.5 to 4
     figures is 1.500). Full precision rounds nothing.
   Typed inputs accept 4700, 1,500,000, 4.7e3, 4.7E3, 4.7e+3, 4.7 x 10^3, 4.7 * 10^3, 4.7 x 10^-3, 10^3, superscript exponents
   (10 with a superscript minus and digit) and a trailing SI prefix letter (4.7k, 100u or 100micro sign, 2.2M, 10m is milli, 10M is mega).
   Exa is not a typed letter because E is the exponent letter. Limits: 1000 digits, exponent within +-100000. Plain decimal is printed
   up to 400 characters, longer is shown as not printed. SI prefixes: the 24 of the 2022 revision (quecto to quetta); engineering
   notation uses the 20 whose exponent is a multiple of three. Errors are returned, never thrown, with the field that caused them. */
(function (root) {
  'use strict';
  var TIMES = '\u00d7', MINUS = '\u2212', MU = '\u00b5';

  var PFX = [['quecto', 'q', -30], ['ronto', 'r', -27], ['yocto', 'y', -24], ['zepto', 'z', -21], ['atto', 'a', -18], ['femto', 'f', -15], ['pico', 'p', -12], ['nano', 'n', -9], ['micro', MU, -6], ['milli', 'm', -3], ['centi', 'c', -2], ['deci', 'd', -1], ['', '', 0], ['deca', 'da', 1], ['hecto', 'h', 2], ['kilo', 'k', 3], ['mega', 'M', 6], ['giga', 'G', 9], ['tera', 'T', 12], ['peta', 'P', 15], ['exa', 'E', 18], ['zetta', 'Z', 21], ['yotta', 'Y', 24], ['ronna', 'R', 27], ['quetta', 'Q', 30]]
    .map(function (p) { return { name: p[0], sym: p[1], exp: p[2], eng: p[2] % 3 === 0 }; });
  var PENG = {}; PFX.forEach(function (p) { if (p.eng) PENG[p.exp] = p; });
  var SUFFIX = { k: 3, M: 6, G: 9, T: 12, P: 15, Z: 21, Y: 24, R: 27, Q: 30, m: -3, u: -6, '\u00b5': -6, '\u03bc': -6, n: -9, p: -12, f: -15, a: -18, z: -21, y: -24, r: -27, q: -30 };
  var SUFFIX_PFX = {}; PFX.forEach(function (p) { if (p.sym && p.sym !== 'E') SUFFIX_PFX[p.exp] = p; });
  var SIGS = ['full', '1', '2', '3', '4', '5', '6', '8', '10', '12', '15', '20'];

  /* ---------- exact decimals: value = s x D[0].D[1..] x 10^e ; D has no leading zero; trailing zeros kept only as padding ---------- */
  function trimZ(x) { return x.replace(/0+$/, ''); }
  function dec(s, D, e) { return { s: s, D: D, e: e }; }
  function zero() { return dec(0, '0', 0); }
  function mk(sign, all, pointPos, exp10) {
    var i = 0; while (i < all.length && all.charAt(i) === '0') i++;
    if (i === all.length) return zero();
    return dec(sign, trimZ(all.slice(i)), pointPos - 1 - i + exp10);
  }
  function sameD(a, b) { return a.s === b.s && (a.s === 0 || (trimZ(a.D) === trimZ(b.D) && a.e === b.e)); }
  function mant(D, intLen) { var ip = D.slice(0, intLen); while (ip.length < intLen) ip += '0'; var fp = D.slice(intLen); return ip + (fp ? '.' + fp : ''); }
  function sg(d) { return d.s < 0 ? '-' : ''; }
  function sup(n) {
    var M = { '-': '\u207b', '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
    return String(n).split('').map(function (c) { return M[c]; }).join('');
  }

  var BAD = 'is not a number. Use forms such as 4700, 4.7e3, 4.7 x 10^3 or 4.7k';
  function parse(text) {
    var raw = String(text == null ? '' : text), s = raw.replace(/\s+/g, '');
    if (!s) return { empty: true };
    s = s.replace(/[\u2212\u2013\u2012]/g, '-').replace(/[\u00d7\u00b7\u22c5*]/g, 'x').replace(/X/g, 'x');
    var SUP = { '\u207a': '+', '\u207b': '-', '\u2070': '0', '\u00b9': '1', '\u00b2': '2', '\u00b3': '3', '\u2074': '4', '\u2075': '5', '\u2076': '6', '\u2077': '7', '\u2078': '8', '\u2079': '9' };
    s = s.replace(/10([\u207a\u207b]?[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+)/g, function (m, p) { return '10^' + p.split('').map(function (c) { return SUP[c]; }).join(''); });
    var gm = /^([+-]?)(\d{1,3}(?:,\d{3})+)(\.\d*)?(.*)$/.exec(s);
    if (gm) s = gm[1] + gm[2].replace(/,/g, '') + (gm[3] || '') + gm[4];
    else if (s.indexOf(',') >= 0) return { error: 'use a decimal point and no commas, or groups of exactly three digits such as 1,000' };
    var pre = 0, preSym = null;
    if (s.length > 1) {
      var last = s.charAt(s.length - 1);
      if (Object.prototype.hasOwnProperty.call(SUFFIX, last) && /^[+-]?[\d.]/.test(s)) { pre = SUFFIX[last]; preSym = last; s = s.slice(0, -1); }
    }
    var sm = /^([+-]?)(.*)$/.exec(s), sign = sm[1] === '-' ? -1 : 1, body = sm[2], m, ip, fp, ex, kind;
    if ((m = /^10\^\(?([+-]?\d{1,6})\)?$/.exec(body))) { ip = '1'; fp = ''; ex = Number(m[1]); kind = 'times'; }
    else if ((m = /^(\d*)(?:\.(\d*))?x10\^\(?([+-]?\d{1,6})\)?$/.exec(body))) { ip = m[1]; fp = m[2] || ''; ex = Number(m[3]); kind = 'times'; }
    else if ((m = /^(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d{1,6}))?$/.exec(body))) { ip = m[1]; fp = m[2] || ''; ex = m[3] === undefined ? 0 : Number(m[3]); kind = m[3] === undefined ? 'decimal' : 'e'; }
    else return { error: BAD };
    if (ip.length + fp.length === 0) return { error: BAD };
    if (ip.length + fp.length > 1000) return { error: 'has too many digits (the limit is 1000)' };
    var d = mk(sign, ip + fp, ip.length, ex + pre);
    if (d.s !== 0 && Math.abs(d.e) > 100000) return { error: 'has an exponent beyond \u00b1100000' };
    if (preSym) kind = 'prefix';
    /* significant figures as typed: trailing zeros count after a decimal point, and are ambiguous in a whole number without one */
    var all = (ip + fp).replace(/^0+/, ''), typedSig = 0, ambiguous = false;
    if (d.s !== 0) {
      if (fp.length > 0 || /[.]/.test(body.split('x')[0].split(/[eE]/)[0])) typedSig = all.length;
      else { typedSig = trimZ(all).length; ambiguous = all.length > typedSig; }
    }
    var normalised = null, ipz = ip.replace(/^0+/, '');
    if (kind === 'times' || kind === 'e') normalised = d.s === 0 ? true : /^[1-9]$/.test(ipz);
    return { d: d, kind: kind, prefix: preSym ? SUFFIX_PFX[pre] : null, prefixExp: pre, typedSig: typedSig, ambiguous: ambiguous, normalised: normalised, ip: ip, fp: fp, ex: ex };
  }

  /* half-up on the digits; n a whole number >= 1; pads with zeros up to n figures */
  function roundSig(d, n) {
    if (d.s === 0) return { d: d, rounded: false };
    var D = d.D, e = d.e;
    if (D.length <= n) { while (D.length < n) D += '0'; return { d: dec(d.s, D, e), rounded: false, padded: D.length > d.D.length }; }
    var head = D.slice(0, n);
    if (D.charAt(n) >= '5') {
      var a = head.split(''), i = a.length - 1;
      while (i >= 0) { if (a[i] === '9') { a[i] = '0'; i--; } else { a[i] = String(Number(a[i]) + 1); break; } }
      if (i < 0) { a.unshift('1'); a.pop(); e++; }
      head = a.join('');
    }
    return { d: dec(d.s, head, e), rounded: true };
  }

  function sciOf(d) { return d.s === 0 ? { coef: '0', exp: 0 } : { coef: sg(d) + mant(d.D, 1), exp: d.e }; }
  function engOf(d) {
    if (d.s === 0) return { coef: '0', exp: 0 };
    var n3 = 3 * Math.floor(d.e / 3), sh = d.e - n3;
    return { coef: sg(d) + mant(d.D, sh + 1), exp: n3 };
  }
  var PLAIN_MAX = 400;
  function plainOf(d) {
    if (d.s === 0) return '0';
    var L = d.D.length, e = d.e;
    if (e >= 0 ? Math.max(L, e + 1) > PLAIN_MAX : -e + L + 1 > PLAIN_MAX) return null;
    var body;
    if (e >= 0) body = L - 1 <= e ? d.D + new Array(e - (L - 1) + 1).join('0') : d.D.slice(0, e + 1) + '.' + d.D.slice(e + 1);
    else body = '0.' + new Array(-e).join('0') + d.D;
    return sg(d) + body;
  }
  function group(p) {
    var m = /^(-?)(\d+)(\.\d+)?$/.exec(p);
    if (!m || m[2].length < 4) return null;
    return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (m[3] || '');
  }
  function ascii(t) { return t.replace(/\u00d7/g, 'x').replace(/\u2212/g, '-'); }

  function cleanUnit(u) {
    u = String(u == null ? '' : u).trim();
    if (!u) return { unit: '' };
    if (u.length > 12) return { error: 'is too long (12 characters at most)' };
    if (/[\u0000-\u001f<>&"']/.test(u)) return { error: 'has a character that is not allowed' };
    return { unit: u };
  }

  /* text of each form. u = unit text with a leading space, or '' */
  function sciText(d, u) { var s = sciOf(d); return (d.s === 0 ? '0' : s.coef + ' ' + TIMES + ' 10^' + s.exp) + u; }
  function engText(d, u) { var s = engOf(d); return (d.s === 0 ? '0' : s.coef + ' ' + TIMES + ' 10^' + s.exp) + u; }
  function eText(d, u) { var s = sciOf(d); return (d.s === 0 ? '0' : s.coef + 'E' + s.exp) + u; }
  function uniCopy(t) { return t.replace(/10\^(-?\d+)/g, function (m, n) { return '10' + sup(n); }).replace(/(^|[\s(])-(?=\d)/g, '$1' + MINUS); }

  function prefixForm(d, unit) {
    if (d.s === 0) return { text: '0' + (unit ? ' ' + unit : ''), note: 'zero has no prefix' };
    var s = engOf(d), p = PENG[s.exp];
    if (!p) return { text: null, note: 'no SI prefix reaches 10^' + s.exp + ' (the prefixes run from quecto 10^-30 to quetta 10^30)' };
    var name = p.name ? p.name : 'no prefix (10^0)';
    return { text: s.coef + (p.sym || unit ? ' ' : '') + p.sym + unit, name: p.name, sym: p.sym, exp: p.exp, coef: s.coef, note: p.name ? p.name + ' = 10^' + p.exp : 'the exponent is 0, so no prefix is needed' };
  }

  function steps(P, d0, d, o) {
    var st = [], s0 = sciOf(d0), shown = P.kind;
    var inText = String(o.v).trim();
    if (d0.s === 0) { st.push('The number is zero. Zero is 0 in every form and needs no exponent or prefix.'); return st; }
    st.push('Read "' + inText + '" as ' + (d0.s < 0 ? 'a negative number: ' : '') + 'the digits ' + d0.D + ', whose first digit sits in the 10^' + d0.e + ' place.');
    if (P.kind === 'prefix') st.push('The prefix letter ' + P.prefix.sym + ' (' + P.prefix.name + ') means 10^' + P.prefixExp + ', so the value is the number times 10^' + P.prefixExp + '.');
    if ((P.kind === 'times' || P.kind === 'e') && P.normalised === false) st.push('The coefficient you typed is not between 1 and 10, so the form is not normalised. Moving the decimal point to just after the first non-zero digit fixes it.');
    var moved = d0.e;
    if (P.kind === 'decimal' || P.kind === 'prefix') {
      if (moved > 0) st.push('Scientific notation: move the decimal point ' + moved + ' place' + (moved === 1 ? '' : 's') + ' to the left to get a coefficient between 1 and 10 (' + mant(d0.D, 1) + '). Moving left makes the exponent positive: 10^' + moved + '.');
      else if (moved < 0) st.push('Scientific notation: move the decimal point ' + (-moved) + ' place' + (moved === -1 ? '' : 's') + ' to the right to get a coefficient between 1 and 10 (' + mant(d0.D, 1) + '). Moving right makes the exponent negative: 10^' + moved + '.');
      else st.push('Scientific notation: the first digit is already in the units place, so the exponent is 0.');
    } else st.push('Scientific notation: coefficient ' + mant(d0.D, 1) + ' and exponent ' + d0.e + '.');
    var e3 = engOf(d0), sh = d0.e - e3.exp;
    st.push('Engineering notation: ' + (sh === 0 ? 'the exponent ' + d0.e + ' is already a multiple of three, so nothing moves and the coefficient stays ' : 'round the exponent down to a multiple of three (' + d0.e + ' becomes ' + e3.exp + '), which moves the decimal point ' + sh + ' place' + (sh === 1 ? '' : 's') + ' back to the right, so the coefficient is ') + mant(d0.D, sh + 1) + ' (between 1 and 1000).');
    var pf = PENG[e3.exp];
    if (pf) st.push('SI prefix: 10^' + e3.exp + ' is ' + (pf.name ? pf.name + ' (' + pf.sym + ')' : 'no prefix') + ', so the value is ' + mant(d0.D, sh + 1) + (pf.sym ? ' ' + pf.sym : '') + (o.unit || '') + '.');
    else st.push('SI prefix: 10^' + e3.exp + ' is beyond the SI prefixes, so no prefix is shown.');
    st.push('E-notation writes the same coefficient and exponent as ' + s0.coef + 'E' + s0.exp + ' (E means times ten to the power).');
    if (o.rounded) st.push('Rounding to ' + o.sig + ' significant figures (half-up on the digits) gives ' + sciText(d, '') + '. The unrounded value is ' + sciText(d0, '') + '.');
    else if (o.padded) st.push('Showing ' + o.sig + ' significant figures: zeros are added to the end of the coefficient so the count is visible (' + sciText(d, '') + '). The value does not change.');
    return st;
  }

  function run(o) {
    o = o || {};
    var P = parse(o.v);
    if (P.empty) return { ok: false, empty: true, error: 'Enter a number.', errors: {} };
    if (P.error) return { ok: false, error: 'Your entry ' + P.error + '.', errors: { v: P.error } };
    var U = cleanUnit(o.unit);
    if (U.error) return { ok: false, error: 'The unit ' + U.error + '.', errors: { unit: U.error } };
    var unit = U.unit, u = unit ? ' ' + unit : '';
    var sigIn = o.sig === undefined || o.sig === null || o.sig === '' ? 'full' : o.sig, sigN = Infinity;
    if (sigIn !== 'full') {
      sigN = Number(sigIn);
      if (!isFinite(sigN) || sigN < 1 || sigN > 100 || Math.floor(sigN) !== sigN) return { ok: false, error: 'Significant figures must be a whole number from 1 to 100, or full precision.', errors: { sig: 'bad' } };
    }
    var d0 = P.d, d = d0, rounded = false, padded = false;
    if (sigN !== Infinity) { var rr = roundSig(d0, sigN); d = rr.d; rounded = rr.rounded; padded = !!rr.padded; }
    var plain = plainOf(d), grouped = plain === null ? null : group(plain), pf = prefixForm(d, unit);
    var sci = sciOf(d), eng = engOf(d);
    var rows = [];
    function add(key, label, text, extra) { var r = { key: key, label: label, text: text, copy: text === null ? null : uniCopy(text) }; if (extra) for (var k in extra) r[k] = extra[k]; rows.push(r); }
    add('decimal', 'Decimal', plain === null ? null : plain + u, { grouped: grouped === null ? null : grouped + u, note: plain === null ? 'too many digits to print as a plain decimal (more than ' + PLAIN_MAX + ' characters)' : '' });
    add('scientific', 'Scientific notation', sciText(d, u), { coef: sci.coef, exp: sci.exp });
    add('e', 'E-notation', eText(d, u), { coef: sci.coef, exp: sci.exp });
    add('engineering', 'Engineering notation', engText(d, u), { coef: eng.coef, exp: eng.exp });
    add('prefix', 'SI prefix', pf.text, { name: pf.name || '', sym: pf.sym || '', note: pf.note });
    /* checks: every printed form reads back to the same value */
    var verify = [];
    function chk(label, text) {
      if (text === null) return;
      var q = parse(ascii(text));
      verify.push({ text: label + ' reads back to the same number', ok: !!q.d && sameD(q.d, d) });
    }
    if (plain !== null) chk('The decimal', plain);
    chk('The scientific form', sciText(d, ''));
    chk('The E-notation', eText(d, ''));
    chk('The engineering form', engText(d, ''));
    if (d.s !== 0) {
      verify.push({ text: 'The scientific coefficient is at least 1 and below 10', ok: Math.abs(Number(sci.coef.replace('-', '').split('.')[0])) >= 1 && Math.abs(Number(sci.coef.replace('-', '').split('.')[0])) <= 9 });
      var ec = Math.abs(Number(eng.coef.replace('-', '').split('.')[0]));
      verify.push({ text: 'The engineering coefficient is at least 1 and below 1000, with an exponent that is a multiple of three', ok: ec >= 1 && ec <= 999 && eng.exp % 3 === 0 });
      if (pf.text !== null && pf.exp !== undefined) verify.push({ text: 'The prefix value times its power of ten equals the engineering form', ok: pf.exp === eng.exp && pf.coef === eng.coef });
    }
    var verifyOk = verify.every(function (v) { return v.ok; });
    var notes = [];
    if (P.kind !== 'decimal' && P.normalised === false && d0.s !== 0) notes.push('You typed ' + P.ip + (P.fp ? '.' + P.fp : '') + ' with an exponent, which is not normalised. It is shown normalised below.');
    if (P.ambiguous) notes.push('Trailing zeros in a whole number are not counted as significant (1500 is read as 2 significant figures). Type 1.500e3 to show 4.');
    if (rounded) notes.push('Rounded to ' + sigN + ' significant figures. Unrounded value: ' + sciText(d0, u) + '.');
    var inputSig = d0.s === 0 ? 0 : P.typedSig;
    var facts = { kind: P.kind, sigTyped: inputSig, ambiguousSig: P.ambiguous, negative: d0.s < 0, zero: d0.s === 0, exponent: sci.exp, engExponent: eng.exp, orderOfMagnitude: d0.s === 0 ? null : d0.e };
    var kindText = { decimal: 'decimal number', e: 'E-notation', times: 'scientific notation (coefficient x power of ten)', prefix: 'number with an SI prefix letter (' + (P.prefix ? P.prefix.name : '') + ')' }[P.kind];
    var headline = sciText(d, u);
    var summary = ['Scientific Notation Converter', 'Input: ' + String(o.v).trim() + (unit ? ' ' + unit : '') + ' (read as a ' + kindText + ')']
      .concat(rows.filter(function (r) { return r.copy !== null; }).map(function (r) { return r.label + ': ' + r.copy; }))
      .concat(rounded ? ['Rounded to ' + sigN + ' significant figures (half-up)'] : [])
      .concat(['Calculated with Elecmetric Scientific Notation Calculator, Mode 01 (Scientific Notation Converter)']).join('\n');
    return {
      ok: true, headline: headline, headlineCopy: uniCopy(headline), kind: P.kind, kindText: kindText, rows: rows, facts: facts, notes: notes,
      steps: steps(P, d0, d, { v: o.v, unit: u, sig: sigN, rounded: rounded, padded: padded }), verify: verify, verifyOk: verifyOk, summary: summary,
      sig: sigIn, unit: unit, rounded: rounded,
      value: { sign: d.s, digits: d.D, exp10: d.e }, exact: { sign: d0.s, digits: trimZ(d0.D) || '0', exp10: d0.e }
    };
  }

  var MODES_NOTE = 'Mode 01';
  var API = { run: run, parse: parse, roundSig: roundSig, PFX: PFX, SIGS: SIGS, sup: sup, uniCopy: uniCopy, plainOf: plainOf, mode: MODES_NOTE, version: '1.0.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SciNotation = API;
})(typeof window !== 'undefined' ? window : this);
