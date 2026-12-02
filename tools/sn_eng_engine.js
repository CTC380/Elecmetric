/* Elecmetric Scientific Notation Calculator, Mode 03: Engineering Notation Converter. Engine: one file, no DOM. Uses the Mode 01 engine (SciNotation) for reading numbers.

   What it does (CEO brief, Mode 03)
     Engineering notation has a coefficient of at least 1 and below 1000 and an exponent that is a multiple of three. This mode takes a quantity with its unit,
     for example 4.7 uF, 2.2 kohm, 0.0025 A or 5 MHz, and gives: the engineering form (4.7 x 10^-6 F), the SI-prefix form (4.7 uF), the scientific form,
     the plain value in the base unit, the same value re-expressed in any prefix you choose (4700 nF), and a ladder showing the value in every SI prefix with
     the engineering row marked. Everything is exact (digits and a power of ten, no floating point); significant figures are optional and rounding is half-up, once.
   Reading the quantity
     The number may carry a typed prefix and unit: 4.7uF, 4.7 uF, 2.2 kohm, 5 MHz, 25 mA, 3 cm. Prefix letters are the SI symbols (u or the micro sign for micro;
     c, d, da and h are read only in front of a unit, because they are not engineering prefixes). A bare prefix letter with no unit (4.7k, 100u, 10m) is read as the
     prefix, as in Mode 01. The unit may also be given in the unit box ("mA" with 25 in the number box). Known units are listed in UNITS; any other text in the unit box
     is kept as typed with no prefix reading (for example rpm or min), and in the number box it is refused with a message. If both boxes give a unit they must agree.
   Limits as Mode 01: 1000 digits, exponent within +-100000, plain values printed up to 400 characters, 24 SI prefixes (quecto to quetta). Errors are returned, never thrown. */
(function (root) {
  'use strict';
  var N = (typeof require !== 'undefined' && typeof module !== 'undefined' && module.exports) ? require('./sn_conv_engine.js') : root.SciNotation;
  var TIMES = '\u00d7', MU = '\u00b5';
  var PF = N.PFX; /* {name, sym, exp, eng} */
  var UNITS = ['V/m', 'VAR', 'VAh', 'Wh', 'Ah', 'VA', 'var', 'ohms', 'ohm', 'Hz', 'Wb', 'Pa', 'V', 'A', 'W', '\u03a9', '\u2126', 'F', 'H', 'J', 'C', 'S', 'N', 'm', 'g', 's', 'K', 'B'];
  var BARE_PREFIX = { k: 3, M: 6, G: 9, T: 12, P: 15, Z: 21, Y: 24, R: 27, Q: 30, m: -3, u: -6, '\u00b5': -6, '\u03bc': -6, n: -9, p: -12, f: -15, a: -18, z: -21, y: -24, r: -27, q: -30 };
  var UNIT_PREFIX = {}; for (var k in BARE_PREFIX) UNIT_PREFIX[k] = BARE_PREFIX[k]; UNIT_PREFIX.c = -2; UNIT_PREFIX.d = -1; UNIT_PREFIX.da = 1; UNIT_PREFIX.h = 2; UNIT_PREFIX.E = 18;
  var SYMBY = {}; PF.forEach(function (p) { SYMBY[p.exp] = p; });
  var SIGS = N.SIGS;
  var RANGES = { common: [-12, 12], all: [-30, 30] };

  function trimZ(x) { return x.replace(/0+$/, ''); }
  function dec(s, D, e) { return { s: s, D: D, e: e }; }
  function sameD(a, b) { return a.s === b.s && (a.s === 0 || (trimZ(a.D) === trimZ(b.D) && a.e === b.e)); }
  function mant(D, intLen) { var ip = D.slice(0, intLen); while (ip.length < intLen) ip += '0'; var fp = D.slice(intLen); return ip + (fp ? '.' + fp : ''); }
  function sg(d) { return d.s < 0 ? '-' : ''; }
  function engOf(d) { if (d.s === 0) return { coef: '0', exp: 0 }; var n3 = 3 * Math.floor(d.e / 3), sh = d.e - n3; return { coef: sg(d) + mant(d.D, sh + 1), exp: n3 }; }
  function sciOf(d) { return d.s === 0 ? { coef: '0', exp: 0 } : { coef: sg(d) + mant(d.D, 1), exp: d.e }; }
  function textOf(c, u) { return (c.coef === '0' ? '0' : c.coef + ' ' + TIMES + ' 10^' + c.exp) + u; }
  function shift(d, pe) { return d.s === 0 ? d : dec(d.s, d.D, d.e - pe); } /* the value written in a unit that is 10^pe larger */
  function fromText(t) { var q = N.parse(t); return q.d || null; }

  /* split a text like "kohm" or "uF" into a prefix and a unit. mode 'number': bare prefix letters win; mode 'unit': bare units win. Returns null when unknown. */
  function splitUnit(T, mode) {
    var i, j, u;
    var bare = Object.prototype.hasOwnProperty.call(BARE_PREFIX, T) ? BARE_PREFIX[T] : null;
    if (mode === 'number' && bare !== null) return { pe: bare, sym: T, unit: '' };
    if (UNITS.indexOf(T) >= 0) return { pe: 0, sym: '', unit: T };
    for (i = 2; i >= 1; i--) {
      var ps = T.slice(0, i), rest = T.slice(i);
      if (rest && Object.prototype.hasOwnProperty.call(UNIT_PREFIX, ps) && UNITS.indexOf(rest) >= 0) return { pe: UNIT_PREFIX[ps], sym: ps, unit: rest };
    }
    if (mode === 'unit' && bare !== null) return { pe: bare, sym: T, unit: '' };
    return null;
  }
  function normUnit(u) { return u === 'ohm' || u === 'ohms' || u === '\u2126' ? '\u03a9' : u; }
  function symOf(pe) { var p = SYMBY[pe]; return p ? p.sym : null; }

  function readQuantity(vtext, utext) {
    var s = String(vtext == null ? '' : vtext).trim(), T = '', numPart = s, m;
    if (!s) return { empty: true };
    m = /^(.*[0-9.])\s*([A-Za-z\u00b5\u03bc\u03a9\u2126][^\s]*)$/.exec(s);
    if (m && !/^[eE][+-]?\d*$/.test(m[2]) && !/^(x|X|\u00d7|\*)$/.test(m[2])) { numPart = m[1]; T = m[2]; }
    var P = N.parse(numPart);
    if (P.error) return { error: 'v', msg: 'Your entry ' + P.error + '.' };
    if (P.empty) return { empty: true };
    if (P.prefix) return { error: 'v', msg: 'Type the prefix with the unit (4.7 uF) or in the unit box, not twice.' };
    var pe = 0, sym = '', unit = '', from = [], free = false;
    if (T) {
      var sp = splitUnit(T, 'number');
      if (!sp) return { error: 'v', msg: '"' + T + '" is not a unit or prefix this converter knows. Use symbols such as uF, kohm, MHz, mA, or put the unit in the unit box.' };
      pe = sp.pe; sym = sp.sym; unit = sp.unit; if (sp.sym) from.push('number');
    }
    var U = String(utext == null ? '' : utext).trim();
    if (U) {
      if (/[\u0000-\u001f<>&"']/.test(U) || U.length > 12) return { error: 'unit', msg: U.length > 12 ? 'The unit is too long (12 characters at most).' : 'The unit has a character that is not allowed.' };
      var su = splitUnit(U, 'unit');
      if (su) {
        if (su.pe !== 0 && pe !== 0) return { error: 'unit', msg: 'A prefix is given in both the number and the unit box. Give it once.' };
        if (su.unit && unit && normUnit(su.unit) !== normUnit(unit)) return { error: 'unit', msg: 'The number says ' + unit + ' but the unit box says ' + su.unit + '. Give the unit once.' };
        if (su.pe !== 0) { pe = su.pe; sym = su.sym; }
        if (su.unit) unit = su.unit;
      } else { if (unit || sym) return { error: 'unit', msg: 'The unit is given in both boxes. Give it once.' }; unit = U; free = true; }
    }
    var d = P.d; if (d.s !== 0) d = dec(d.s, d.D, d.e + pe);
    if (d.s !== 0 && Math.abs(d.e) > 100000) return { error: 'v', msg: 'Your entry has an exponent beyond \u00b1100000.' };
    return { d: d, pe: pe, sym: sym, unit: normUnit(unit), typed: String(vtext).trim() + (U ? ' ' + U : ''), P: P, T: T, free: free };
  }

  function run(o) {
    o = o || {};
    var Q = readQuantity(o.v, o.unit);
    if (Q.empty) return { ok: false, empty: true, error: 'Enter a number.', errors: {} };
    if (Q.error) { var er = {}; er[Q.error] = Q.msg; return { ok: false, error: Q.msg, errors: er }; }
    var sigIn = o.sig === undefined || o.sig === null || o.sig === '' ? 'full' : String(o.sig), sigN = Infinity;
    if (sigIn !== 'full') { sigN = Number(sigIn); if (!isFinite(sigN) || sigN < 1 || sigN > 100 || Math.floor(sigN) !== sigN) return { ok: false, error: 'Significant figures must be a whole number from 1 to 100, or full precision.', errors: { sig: 'bad' } }; }
    var target = o.target === undefined || o.target === null || o.target === '' ? 'auto' : String(o.target), tpe = null;
    if (target !== 'auto') {
      var tk = target === 'base' ? '' : target, found = null;
      PF.forEach(function (p) { if (p.eng && p.sym === tk) found = p; });
      if (!found && target !== 'base') return { ok: false, error: 'Choose a target prefix from the list.', errors: { target: 'bad' } };
      tpe = target === 'base' ? 0 : found.exp;
    }
    var range = RANGES[o.range] ? o.range : 'common';
    var d0 = Q.d, d = d0, rounded = false, padded = false;
    if (sigN !== Infinity) { var rr = N.roundSig(d0, sigN); d = rr.d; rounded = rr.rounded; padded = !!rr.padded; }
    var unit = Q.unit, u = unit ? ' ' + unit : '', eng = engOf(d), sci = sciOf(d), zero = d.s === 0;
    var pfx = zero ? null : SYMBY[eng.exp] || null;
    var plain = zero ? '0' : N.plainOf(d);
    var rows = [];
    function add(key, label, text, extra) { var r = { key: key, label: label, text: text, copy: text === null ? null : N.uniCopy(text) }; for (var k in (extra || {})) r[k] = extra[k]; rows.push(r); }
    add('engineering', 'Engineering notation', textOf(eng, u), { coef: eng.coef, exp: eng.exp });
    var ptext = zero ? '0' + u : Q.free && unit ? null : pfx ? eng.coef + (pfx.sym || unit ? ' ' : '') + pfx.sym + unit : null;
    add('prefix', 'SI prefix', ptext, { name: pfx ? pfx.name : '', sym: pfx ? pfx.sym : '', note: zero ? 'zero has no prefix' : Q.free && unit ? 'the unit ' + unit + ' is not a known SI unit, so no prefix is attached' : pfx ? (pfx.name ? pfx.name + ' = 10^' + pfx.exp : 'the exponent is 0, so no prefix is needed') : 'no SI prefix reaches 10^' + eng.exp });
    add('scientific', 'Scientific notation', textOf(sci, u), { coef: sci.coef, exp: sci.exp });
    var grp = plain === null ? null : (function (p) { var m = /^(-?)(\d+)(\.\d+)?$/.exec(p); return m && m[2].length >= 4 ? m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (m[3] || '') : null; })(plain);
    add('decimal', 'Plain value' + (unit ? ' in ' + unit : ''), plain === null ? null : plain + u, { grouped: grp === null ? null : grp + u, note: plain === null ? 'too many digits to print as a plain decimal' : '' });
    var targetRow = null;
    function scaled(pe) { var t = shift(d, pe), p = t.s === 0 ? '0' : N.plainOf(t); return { d: t, plain: p, text: p === null ? textOf(sciOf(t), '') : p }; }
    if (tpe !== null) {
      var ts = scaled(tpe), tp = SYMBY[tpe], tl = 'In ' + (tp.name || 'base unit') + (tp.sym ? ' (' + tp.sym + (unit || '') + ')' : unit ? ' (' + unit + ')' : '');
      targetRow = { key: 'target', label: tl, text: ts.text + (tp.sym || unit ? ' ' : '') + tp.sym + unit, tpe: tpe };
      add('target', tl, targetRow.text, { note: ts.plain === null ? 'shown in scientific notation (too long to print)' : '' });
    }
    /* ladder */
    var lo = RANGES[range][0], hi = RANGES[range][1], ladder = [];
    PF.filter(function (p) { return p.eng && ((p.exp >= lo && p.exp <= hi) || (!zero && p.exp === eng.exp)); }).sort(function (a, b) { return b.exp - a.exp; }).forEach(function (p) {
      var sc = scaled(p.exp), e3 = zero ? null : d.e - p.exp, isEng = !zero && e3 >= 0 && e3 <= 2;
      ladder.push({ name: p.name || 'base unit', sym: p.sym, exp: p.exp, text: sc.text, unit: unit, eng: isEng, textFull: sc.text + (p.sym || unit ? ' ' : '') + p.sym + unit });
    });
    /* checks */
    var verify = [];
    function chk(text, label) { var q = fromText(text); verify.push({ text: label, ok: !!q && sameD(q, d) }); }
    chk(eng.coef + 'e' + eng.exp, 'The engineering form reads back to the same value');
    if (!zero) {
      var ec = Math.abs(Number(eng.coef.replace('-', '').split('.')[0]));
      verify.push({ text: 'The engineering coefficient is at least 1 and below 1000', ok: ec >= 1 && ec <= 999 });
      verify.push({ text: 'The engineering exponent is a multiple of three', ok: eng.exp % 3 === 0 });
      if (pfx) chk(eng.coef + 'e' + pfx.exp, 'The SI-prefix form (' + (pfx.name || 'no prefix') + ') reads back to the same value');
    }
    if (plain !== null) chk(plain, 'The plain value reads back to the same value');
    var allOk = ladder.every(function (r) { var q = fromText(r.text.indexOf('\u00d7') >= 0 ? r.text.replace(/ \u00d7 10\^/, 'e') : r.text.replace(/,/g, '')); return q && sameD(shiftBack(q, r.exp), d); });
    verify.push({ text: 'All ' + ladder.length + ' prefix rows convert back to the same value', ok: allOk });
    if (targetRow) { var tsx = scaled(tpe); var qq = fromText(tsx.text.replace(/ \u00d7 10\^/, 'e')); verify.push({ text: 'The ' + (SYMBY[tpe].name || 'base-unit') + ' value converts back to the same value', ok: !!qq && sameD(shiftBack(qq, tpe), d) }); }
    var verifyOk = verify.every(function (v) { return v.ok; });
    /* notes and working */
    var notes = [];
    if (Q.pe !== 0) notes.push('The prefix ' + Q.sym + ' means 10^' + Q.pe + ', so ' + Q.typed + ' is read as ' + textOf(sciOf(d0), u) + '.');
    if (rounded) notes.push('Rounded to ' + sigN + ' significant figures (half-up). Unrounded: ' + textOf(sciOf(d0), u) + '.');
    var steps = [];
    if (zero) steps.push('The value is zero. Zero is 0 in every form and has no exponent or prefix.');
    else {
      steps.push('Read the quantity: ' + Q.typed + (Q.pe !== 0 ? ', where ' + Q.sym + ' = 10^' + Q.pe + ' of the base unit' : '') + '. In scientific notation the value is ' + textOf(sciOf(d0), u) + '.');
      var sh = d0.e - eng.exp;
      steps.push('Engineering notation: round the exponent ' + d0.e + ' down to a multiple of three, ' + (sh === 0 ? 'which it already is, so nothing moves' : eng.exp + ', and move the decimal point ' + sh + ' place' + (sh === 1 ? '' : 's') + ' to the right') + '. The coefficient is ' + mant(d0.D, sh + 1) + ', between 1 and 1000: ' + textOf(engOf(d0), u) + '.');
      steps.push(Q.free && unit ? 'SI prefix: ' + unit + ' is not a known SI unit, so no prefix is attached to it.' : pfx ? 'SI prefix: 10^' + eng.exp + ' is ' + (pfx.name ? pfx.name + ' (' + pfx.sym + ')' : 'no prefix') + ', so the quantity reads ' + ptext + '.' : 'SI prefix: 10^' + eng.exp + ' is beyond the SI prefixes, so no prefix is shown.');
      if (targetRow) steps.push('Re-express in ' + (SYMBY[tpe].name || 'the base unit') + ': 1 ' + (SYMBY[tpe].sym + unit || 'unit') + ' = 10^' + tpe + ' of the base unit, so divide by 10^' + tpe + ' (move the point ' + Math.abs(tpe) + ' places ' + (tpe > 0 ? 'left' : 'right') + '): ' + targetRow.text + '.');
      steps.push('Check: coefficient times power of ten gives back the original value.');
    }
    var headline = textOf(eng, u), hcopy = N.uniCopy(headline);
    var summary = ['Engineering Notation Converter', 'Input: ' + Q.typed].concat(rows.filter(function (r) { return r.copy !== null; }).map(function (r) { return r.label + ': ' + r.copy; })).concat(rounded ? ['Rounded to ' + sigN + ' significant figures (half-up)'] : []).concat(['Calculated with Elecmetric Scientific Notation Calculator, Mode 03 (Engineering Notation Converter)']).join('\n');
    return { ok: true, headline: headline, headlineCopy: hcopy, prefixText: ptext, rows: rows, ladder: ladder, range: range, notes: notes, steps: steps, verify: verify, verifyOk: verifyOk, summary: summary, unit: unit, sig: sigIn, rounded: rounded, typedPrefix: Q.pe, value: { sign: d.s, digits: d.s === 0 ? '0' : d.D, exp10: d.e }, eng: eng, zero: zero, prefixName: pfx ? pfx.name : '' };
  }
  function shiftBack(q, pe) { return q.s === 0 ? q : dec(q.s, q.D, q.e + pe); }

  var API = { run: run, readQuantity: readQuantity, splitUnit: splitUnit, UNITS: UNITS, SIGS: SIGS, PFX: PF, mode: 'Mode 03', version: '1.0.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SciEng = API;
})(typeof window !== 'undefined' ? window : this);
