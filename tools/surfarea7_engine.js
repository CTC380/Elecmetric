/* Elecmetric Surface Area Calculator, Mode 07: Surface Area Unit Converter. Standalone engine, no dependency on the other modes.
   Every area unit here is an exact decimal multiple of the square metre, so the whole conversion is done in exact integer arithmetic (BigInt fractions): no floating-point error, ever.
   1 in = 0.0254 m, 1 ft = 0.3048 m, 1 yd = 0.9144 m, 1 mile = 1609.344 m (international units), so the area factors are those lengths squared, and
   1 acre = 43,560 ft2 = 4046.8564224 m2 exactly (the international acre, not the US survey acre), 1 hectare = 10,000 m2.
   Rounding is round-half-up on the exact value, by decimal places or by significant figures. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SURF7 = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var B = BigInt, ONE = B(1), ZERO = B(0), TEN = B(10);
  function p10(n) { return TEN ** B(n); }
  /* factor to square metres as a fraction num/den (den a power of ten) */
  var UNITS = [
    { id: 'm2', sym: 'm\u00b2', name: 'Square metres', num: B(1), den: B(1), lenId: 'm' },
    { id: 'cm2', sym: 'cm\u00b2', name: 'Square centimetres', num: B(1), den: p10(4), lenId: 'cm' },
    { id: 'mm2', sym: 'mm\u00b2', name: 'Square millimetres', num: B(1), den: p10(6), lenId: 'mm' },
    { id: 'km2', sym: 'km\u00b2', name: 'Square kilometres', num: p10(6), den: B(1), lenId: 'km' },
    { id: 'in2', sym: 'in\u00b2', name: 'Square inches', num: B(64516), den: p10(8), lenId: 'in' },
    { id: 'ft2', sym: 'ft\u00b2', name: 'Square feet', num: B(9290304), den: p10(8), lenId: 'ft' },
    { id: 'yd2', sym: 'yd\u00b2', name: 'Square yards', num: B(83612736), den: p10(8), lenId: 'yd' },
    { id: 'mi2', sym: 'mi\u00b2', name: 'Square miles', num: B('2589988110336'), den: p10(6), lenId: 'mi' },
    { id: 'acre', sym: 'acres', name: 'Acres', num: B('40468564224'), den: p10(7) },
    { id: 'ha', sym: 'ha', name: 'Hectares', num: p10(4), den: B(1) }
  ];
  var UB = {}; UNITS.forEach(function (u) { UB[u.id] = u; });
  var LENGTHS = [['mm', 'Millimetre', B(1), p10(3)], ['cm', 'Centimetre', B(1), p10(2)], ['m', 'Metre', B(1), B(1)], ['km', 'Kilometre', p10(3), B(1)], ['in', 'Inch', B(254), p10(4)], ['ft', 'Foot', B(3048), p10(4)], ['yd', 'Yard', B(9144), p10(4)], ['mi', 'Mile', B(1609344), p10(3)]];
  var ALIAS = [
    ['m2', ['m2', 'm\u00b2', 'sqm', 'sq m', 'sq.m', 'sq. m', 'm^2', 'square metre', 'square metres', 'square meter', 'square meters']], ['cm2', ['cm2', 'cm\u00b2', 'sq cm', 'sqcm', 'cm^2', 'square centimetre', 'square centimetres', 'square centimeter', 'square centimeters']],
    ['mm2', ['mm2', 'mm\u00b2', 'sq mm', 'sqmm', 'mm^2', 'square millimetre', 'square millimetres', 'square millimeter', 'square millimeters']], ['km2', ['km2', 'km\u00b2', 'sq km', 'sqkm', 'km^2', 'square kilometre', 'square kilometres', 'square kilometer', 'square kilometers']],
    ['in2', ['in2', 'in\u00b2', 'sq in', 'sqin', 'in^2', 'square inch', 'square inches']], ['ft2', ['ft2', 'ft\u00b2', 'sq ft', 'sqft', 'ft^2', 'square foot', 'square feet']], ['yd2', ['yd2', 'yd\u00b2', 'sq yd', 'sqyd', 'yd^2', 'square yard', 'square yards']],
    ['mi2', ['mi2', 'mi\u00b2', 'sq mi', 'sqmi', 'mi^2', 'square mile', 'square miles']], ['acre', ['acres', 'acre', 'ac']], ['ha', ['hectares', 'hectare', 'ha']]];
  var AL = {}, ALK = []; ALIAS.forEach(function (a) { a[1].forEach(function (s) { AL[s] = a[0]; ALK.push(s); }); }); ALK.sort(function (x, y) { return y.length - x.length; });

  /* parse a decimal string into an exact fraction {n, d}; null on error. Accepts 12, 1,234.5, .5, 1e-3, 1.5E+4 */
  function parse(s) {
    if (typeof s === 'number') { if (!isFinite(s)) return null; s = String(s); }
    s = String(s === undefined || s === null ? '' : s).trim(); if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) s = s.replace(/,/g, '');
    var m = /^([+-])?(\d+\.?\d*|\.\d+)(?:[eE]([+-]?\d+))?$/.exec(s); if (!m) return null;
    var neg = m[1] === '-', body = m[2], ex = m[3] ? parseInt(m[3], 10) : 0, dot = body.indexOf('.'), frac = dot < 0 ? 0 : body.length - dot - 1, digits = body.replace('.', ''), n = B(digits), d = p10(frac);
    if (Math.abs(ex) > 300) return null; if (ex >= 0) n *= p10(ex); else d *= p10(-ex); return { n: neg ? -n : n, d: d, neg: neg };
  }
  /* exact conversion of the fraction x (in unit `from`) into unit `to` */
  function convert(x, from, to) { var f = UB[from], t = UB[to]; if (!f || !t) return null; return { n: x.n * f.num * t.den, d: x.d * f.den * t.num }; }
  function absB(v) { return v < ZERO ? -v : v; }
  function roundDiv(n, d) { /* round half up for non-negative n, positive d */ return (n * B(2) + d) / (d * B(2)); }
  function group(intStr, how) { if (how === 'none') return intStr; var sep = how === 'space' ? '\u202f' : ','; return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
  /* format a non-negative fraction: opts { mode:'dec'|'sig', digits, group:'comma'|'none'|'space' } */
  function format(x, o) {
    o = o || {}; var mode = o.mode === 'sig' ? 'sig' : 'dec', digits = o.digits === undefined ? (mode === 'sig' ? 10 : 4) : o.digits, gp = o.group || 'comma'; var neg = x.n < ZERO, n = absB(x.n), d = x.d, out;
    if (mode === 'dec') {
      digits = Math.max(0, Math.min(15, Math.floor(digits))); var q = roundDiv(n * p10(digits), d), s = q.toString(); if (digits > 0) { while (s.length <= digits) s = '0' + s; s = group(s.slice(0, s.length - digits), gp) + '.' + s.slice(s.length - digits); } else s = group(s, gp); out = s;
    } else {
      digits = Math.max(1, Math.min(20, Math.floor(digits))); if (n === ZERO) { out = group('0', gp) + (digits > 1 ? '.' + '0'.repeat(digits - 1) : ''); }
      else {
        var e = n.toString().length - d.toString().length; /* estimate of floor(log10(n/d)) */ while (p10Pow(e, n, d) < 0) e--; while (p10Pow(e + 1, n, d) >= 0) e++;
        var sc = digits - 1 - e, q2 = sc >= 0 ? roundDiv(n * p10(sc), d) : roundDiv(n, d * p10(-sc)); if (q2 === p10(digits)) { e++; sc = digits - 1 - e; q2 = p10(digits - 1); }
        var ds = q2.toString(); /* exactly `digits` digits */
        if (e >= 21 || e < -9) out = ds.charAt(0) + (digits > 1 ? '.' + ds.slice(1) : '') + 'e' + (e < 0 ? '-' : '+') + Math.abs(e);
        else if (e >= digits - 1) out = group(ds + '0'.repeat(e - (digits - 1)), gp);
        else if (e >= 0) out = group(ds.slice(0, e + 1), gp) + '.' + ds.slice(e + 1);
        else out = '0.' + '0'.repeat(-e - 1) + ds;
      }
    }
    return (neg ? '-' : '') + out;
  }
  function p10Pow(e, n, d) { /* sign of (n/d - 10^e): compare n against d*10^e */ if (e >= 0) { var r = d * p10(e); return n < r ? -1 : n === r ? 0 : 1; } var l = n * p10(-e); return l < d ? -1 : l === d ? 0 : 1; }
  /* the exact factor "1 from = k to" as a fraction */
  function factor(from, to) { return convert({ n: ONE, d: ONE }, from, to); }
  /* parse a line such as "Total surface area: 245.0442 cm2"; returns {value, unit} or null. The LAST number followed by a unit wins. */
  function parseLine(line) {
    var s = String(line).trim(); if (!s) return null; var re = new RegExp('([+-]?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?(?:[eE][+-]?\\d+)?|[+-]?\\.\\d+)\\s*(' + ALK.map(function (a) { return a.replace(/[.^*+?${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![A-Za-z0-9\u00b2])', 'gi'), m, last = null;
    while ((m = re.exec(s)) !== null) last = m; if (!last) return null; var unit = AL[last[2].toLowerCase()]; if (!unit) return null; return { text: last[1], unit: unit };
  }
  return { UNITS: UNITS, UB: UB, LENGTHS: LENGTHS, ALIAS: ALIAS, parse: parse, convert: convert, format: format, factor: factor, parseLine: parseLine };
});
