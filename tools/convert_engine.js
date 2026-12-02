/* Elecmetric Area Unit Conversion Engine (Area Calculator, Mode 06).
   Every area factor is a squared length factor (never a linear factor applied to a square unit) or a defined area (acre, hectare, are, regional units from tools/land_engine.js).
   All conversions go through square metres, so any unit converts to any other unit and a round trip returns the starting value.
   API: CONV.UNITS · CONV.GROUPS · CONV.convert(value, fromId, toId, custom) · CONV.table(value, fromId, ids, custom) · CONV.linearInfo(fromId, toId) · CONV.round(x, mode, n)  */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./area_engine.js'), require('./land_engine.js')); else root.CONV = factory(root.AREA, root.LAND);
})(typeof self !== 'undefined' ? self : this, function (AREA, LAND) {
  'use strict';
  var FT = 0.3048, USFT = 1200 / 3937, MAXV = 1e300;
  /* length-based units carry their linear definition (metres per length unit), so the squared factor can be shown and checked */
  var L = function (id, name, sym, group, lin, m2, def) { return { id: id, name: name, sym: sym, group: group, lin: lin, m2: m2, def: def }; };
  var D = function (id, name, sym, group, m2, def) { return { id: id, name: name, sym: sym, group: group, lin: null, m2: m2, def: def }; };
  var UNITS = [
    L('mm2', 'Square millimetre', 'mm²', 'SI', 0.001, 0.000001, '1 mm = 0.001 m, so 1 mm² = 10⁻⁶ m²'), L('cm2', 'Square centimetre', 'cm²', 'SI', 0.01, 0.0001, '1 cm = 0.01 m, so 1 cm² = 10⁻⁴ m²'), L('m2', 'Square metre', 'm²', 'SI', 1, 1, 'SI unit of area'),
    D('are', 'Are', 'a', 'SI', 100, '100 m² (10 m × 10 m)'), D('ha', 'Hectare', 'ha', 'SI', 10000, '10,000 m² (100 m × 100 m)'), L('km2', 'Square kilometre', 'km²', 'SI', 1000, 1000000, '1 km = 1,000 m, so 1 km² = 1,000,000 m²'),
    L('in2', 'Square inch', 'in²', 'Imperial / US', 0.0254, 0.00064516, '1 in = 0.0254 m exactly, so 1 in² = 0.00064516 m²'), L('ft2', 'Square foot', 'ft²', 'Imperial / US', FT, 0.09290304, '1 ft = 0.3048 m exactly, so 1 ft² = 0.09290304 m²'), L('yd2', 'Square yard (gaj)', 'yd²', 'Imperial / US', 0.9144, 0.83612736, '1 yd = 0.9144 m exactly, so 1 yd² = 0.83612736 m² = 9 ft². A gaj is a square yard'),
    L('rod2', 'Square rod / perch / pole', 'rd²', 'Imperial / US', 5.0292, 25.29285264, '1 rod = 16.5 ft, so 1 rd² = 272.25 ft² = 30.25 yd²'), L('chain2', 'Square chain', 'ch²', 'Imperial / US', 20.1168, 404.68564224, '1 chain = 66 ft, so 1 ch² = 4,356 ft² (1/10 acre)'),
    D('rood', 'Rood', 'rood', 'Imperial / US', 1011.7141056, '1/4 acre = 10,890 ft²'), D('acre', 'Acre (international)', 'ac', 'Imperial / US', 4046.8564224, '43,560 ft² = 4,046.8564224 m² exactly'), L('mi2', 'Square mile', 'mi²', 'Imperial / US', 1609.344, 2589988.110336, '1 mi = 1,609.344 m exactly, so 1 mi² = 640 acres'),
    D('acre-us', 'Acre (US survey)', 'ac (US survey)', 'Imperial / US', 43560 * USFT * USFT, '43,560 US survey ft², where 1 US survey ft = 1200/3937 m. About 4 parts per million larger than the international acre (the survey foot is about 2 ppm longer, and area squares that)')
  ];
  LAND.REGIONAL.forEach(function (u) { UNITS.push(D('r-' + u.id, u.name, u.name.toLowerCase().split(' ')[0].slice(0, 6), 'Indian regional', u.ft2 * 0.09290304, u.def + '. Used in: ' + u.region + '. Definitions vary by place, so confirm locally')); });
  /* short display label for sentences ("2,400 ft² equals 266.67 yd² (gaj)") */
  var LBL = { mm2: 'mm²', cm2: 'cm²', m2: 'm²', km2: 'km²', in2: 'in²', ft2: 'ft²', yd2: 'yd² (gaj)', rod2: 'square rods (perches)', chain2: 'square chains', mi2: 'mi²', are: 'ares', ha: 'hectares', rood: 'roods', acre: 'acres', 'acre-us': 'acres (US survey)' };
  var SING = { rod2: 'square rod (perch)', chain2: 'square chain', are: 'are', ha: 'hectare', rood: 'rood', acre: 'acre', 'acre-us': 'acre (US survey)' };
  UNITS.forEach(function (u) { u.lbl = LBL[u.id] || u.name.toLowerCase(); u.sing = SING[u.id] || u.lbl; });
  var BY = {}; UNITS.forEach(function (u) { BY[u.id] = u; });
  var GROUPS = ['SI', 'Imperial / US', 'Indian regional'];

  function factor(id, custom) { /* square metres per unit */
    if (id === 'custom') { if (!custom) return null; var v = typeof custom.value === 'number' ? custom.value : AREA.parseNumber(custom.value), b = BY[custom.base]; if (!isFinite(v) || v <= 0 || v > MAXV || !b) return null; return v * b.m2; }
    return BY[id] ? BY[id].m2 : null;
  }
  function convert(value, fromId, toId, custom) {
    var v = typeof value === 'number' ? value : AREA.parseNumber(value); if (!isFinite(v)) return { ok: false, error: 'Enter a number. Digits, a decimal, a fraction such as 3/4, or an exponent such as 2.5e6 are accepted.' };
    if (v < 0) return { ok: false, error: 'An area cannot be negative.' }; if (v > MAXV) return { ok: false, error: 'That number is too large.' };
    var f = factor(fromId, custom), t = factor(toId, custom); if (f === null) return { ok: false, error: fromId === 'custom' ? 'Define the custom unit: a name, a positive amount, and the unit it is measured in.' : 'Unknown unit.' }; if (t === null) return { ok: false, error: 'Unknown unit.' };
    return { ok: true, value: v * f / t, m2: v * f, factor: f / t };
  }
  function table(value, fromId, ids, custom) {
    var base = convert(value, fromId, 'm2', custom); if (!base.ok) return base; var rows = [], i;
    for (i = 0; i < ids.length; i++) { var id = ids[i], t = factor(id, custom); if (t === null) continue; var u = id === 'custom' ? { id: 'custom', name: (custom && custom.name) || 'Custom unit', sym: '', group: 'Custom', def: '1 ' + ((custom && custom.name) || 'custom unit') + ' = ' + (typeof custom.value === 'number' ? custom.value : AREA.parseNumber(custom.value)) + ' ' + BY[custom.base].sym } : BY[id]; rows.push({ id: id, name: u.name, sym: u.sym, group: u.group, def: u.def, perUnitM2: t, value: base.m2 / t, factorFromInput: f(fromId, custom) / t }); }
    return { ok: true, m2: base.m2, rows: rows }; function f(a, c) { return factor(a, c); }
  }
  /* linear information for a pair of length-based units: the linear factor and the squared factor that must be used */
  function linearInfo(fromId, toId) { var a = BY[fromId], b = BY[toId]; if (!a || !b || a.lin === null || b.lin === null) return null; var lin = a.lin / b.lin; return { linear: lin, squared: lin * lin, fromLen: a.lin, toLen: b.lin }; }
  /* rounding: mode 'dp' (decimal places), 'sf' (significant figures), 'sci' (scientific with n significant figures) */
  function round(x, mode, n) {
    if (!isFinite(x)) return '—'; n = Math.max(0, Math.min(15, n | 0));
    if (x === 0) return mode === 'dp' ? (0).toFixed(n) : '0';
    if (mode === 'sci') return x.toExponential(Math.max(0, Math.min(14, n - 1)));
    if (mode === 'sf') { var s = parseFloat(x.toPrecision(Math.max(1, Math.min(15, n)))); var out = Math.abs(s) >= 1e21 || Math.abs(s) < 1e-6 ? s.toExponential(Math.max(0, n - 1)) : s.toLocaleString('en-US', { maximumFractionDigits: 20 }); return out; }
    var ax = Math.abs(x); if (ax >= 1e21) return x.toExponential(Math.min(n, 10)); if (ax < Math.pow(10, -n)) return x.toPrecision(Math.max(2, Math.min(n + 1, 6)));
    return x.toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
  }
  return { UNITS: UNITS, BY_ID: BY, GROUPS: GROUPS, convert: convert, table: table, linearInfo: linearInfo, round: round, factor: factor };
});
