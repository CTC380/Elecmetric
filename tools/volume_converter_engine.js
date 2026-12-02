/* Elecmetric - Universal Volume Unit Converter Engine (Volume & Capacity Calculator, Mode 07). UMD: window.VolumeConverter or require().
   Every unit is defined by an EXACT factor to cubic metres (international inch/foot/yard, US gallon = 231 in³, Imperial gallon = 4.54609 L).
   US and Imperial gallons (and their quarts, pints, fluid ounces) are separate units and are never merged. */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.VolumeConverter = f(); })(this, function () {
  'use strict';
  var IN3 = Math.pow(0.0254, 3), FT3 = Math.pow(0.3048, 3), YD3 = Math.pow(0.9144, 3), USG = 231 * IN3, IMPG = 0.00454609;
  var G = { cube: 'Cubic length (SI)', cap: 'Capacity (metric)', us: 'US customary liquid', imp: 'Imperial (UK) liquid', cubeus: 'Cubic length (inch / foot / yard)', other: 'Other' };
  // [id, name, symbol, group, factor to m³, note]
  var U = [
    ['km3', 'Cubic kilometre', 'km³', 'cube', 1e9, ''], ['m3', 'Cubic metre', 'm³', 'cube', 1, '1 m³ = 1,000 L'], ['dm3', 'Cubic decimetre', 'dm³', 'cube', 1e-3, 'Exactly 1 litre'], ['cm3', 'Cubic centimetre', 'cm³', 'cube', 1e-6, 'Exactly 1 mL (also written cc)'], ['mm3', 'Cubic millimetre', 'mm³', 'cube', 1e-9, '0.001 mL'],
    ['kL', 'Kilolitre', 'kL', 'cap', 1, 'Exactly 1 m³'], ['L', 'Litre', 'L', 'cap', 1e-3, 'Exactly 1 dm³'], ['mL', 'Millilitre', 'mL', 'cap', 1e-6, 'Exactly 1 cm³'], ['uL', 'Microlitre', 'µL', 'cap', 1e-9, 'Exactly 1 mm³'],
    ['usgal', 'US gallon (liquid)', 'US gal', 'us', USG, '231 in³ = 3.785411784 L'], ['usqt', 'US quart (liquid)', 'US qt', 'us', USG / 4, '¼ US gallon'], ['uspt', 'US pint (liquid)', 'US pt', 'us', USG / 8, '⅛ US gallon'], ['uscup', 'US cup', 'US cup', 'us', USG / 16, '1/16 US gallon (8 US fl oz)'], ['usfloz', 'US fluid ounce', 'US fl oz', 'us', USG / 128, '1/128 US gallon = 29.5735295625 mL'], ['ustbsp', 'US tablespoon', 'US tbsp', 'us', USG / 256, '½ US fl oz'], ['ustsp', 'US teaspoon', 'US tsp', 'us', USG / 768, '⅓ US tbsp'],
    ['impgal', 'Imperial gallon', 'Imp gal', 'imp', IMPG, 'Exactly 4.54609 L'], ['impqt', 'Imperial quart', 'Imp qt', 'imp', IMPG / 4, '¼ Imperial gallon'], ['imppt', 'Imperial pint', 'Imp pt', 'imp', IMPG / 8, '⅛ Imperial gallon'], ['impfloz', 'Imperial fluid ounce', 'Imp fl oz', 'imp', IMPG / 160, '1/160 Imperial gallon = 28.4130625 mL'],
    ['in3', 'Cubic inch', 'in³', 'cubeus', IN3, 'Exactly 0.016387064 L'], ['ft3', 'Cubic foot', 'ft³', 'cubeus', FT3, 'Exactly 28.316846592 L'], ['yd3', 'Cubic yard', 'yd³', 'cubeus', YD3, '27 ft³ = 764.554857984 L'],
    ['bbl', 'Oil barrel (42 US gal)', 'bbl', 'other', 42 * USG, '42 US gallons'], ['acft', 'Acre-foot', 'ac·ft', 'other', 43560 * FT3, '43,560 ft³ (international foot)']
  ].map(function (x) { return { id: x[0], name: x[1], sym: x[2], group: x[3], groupName: G[x[3]], si: x[4], note: x[5] }; });
  var BY = {}; U.forEach(function (u) { BY[u.id] = u; });
  function get(id) { return BY[id] || null; }
  function convert(v, from, to) { var a = BY[from], b = BY[to]; if (!a || !b) return NaN; return v * a.si / b.si; }
  function check(v) { if (typeof v !== 'number' || !isFinite(v)) return 'Enter a valid number.'; if (v < 0) return 'Volume cannot be negative.'; return ''; }
  /* convertAll(v, fromId, ids?) -> {ok, rows:[{id,name,sym,group,value}]} */
  function convertAll(v, from, ids) {
    if (!BY[from]) return { ok: false, error: 'Unknown unit.' }; var e = check(v); if (e) return { ok: false, error: e };
    var list = ids ? ids.map(get).filter(Boolean) : U; return { ok: true, rows: list.map(function (u) { return { id: u.id, name: u.name, sym: u.sym, group: u.groupName, value: convert(v, from, u.id) }; }), si: v * BY[from].si };
  }
  /* parse: "1,234.5", "1e-3", ".5", "1/2", "1 1/2" -> number or NaN */
  function parse(s) {
    if (typeof s === 'number') return s; if (typeof s !== 'string') return NaN; var t = s.trim().replace(/,/g, '').replace(/\s+/g, ' '); if (!t) return NaN; var m;
    if ((m = /^(\d+) (\d+)\/(\d+)$/.exec(t))) { var d = +m[3]; return d === 0 ? NaN : +m[1] + (+m[2]) / d; }
    if ((m = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(t))) { var q = +m[2]; return q === 0 ? NaN : (+m[1]) / q; }
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return NaN; var x = Number(t); return isFinite(x) ? x : NaN;
  }
  /* format(x,{mode:'auto'|'fixed'|'sci', digits}) : auto = significant digits, switching to exponent for very large / small values */
  function format(x, o) {
    o = o || {}; var d = Math.max(1, Math.min(15, o.digits == null ? 8 : o.digits)), mode = o.mode || 'auto'; if (!isFinite(x)) return '—'; if (x === 0) return '0';
    if (mode === 'sci') return x.toExponential(Math.max(0, d - 1));
    if (mode === 'fixed') { var s = x.toFixed(Math.max(0, Math.min(20, d))); return s.indexOf('.') > -1 ? s.replace(/\.?0+$/, '') || '0' : s; }
    var a = Math.abs(x); if (a >= 1e12 || a < 1e-6) return x.toExponential(Math.max(0, d - 1)); var p = +x.toPrecision(d); return p.toLocaleString('en-US', { maximumFractionDigits: 20 });
  }
  return { UNITS: U, GROUPS: G, get: get, convert: convert, convertAll: convertAll, parse: parse, format: format, check: check };
});
