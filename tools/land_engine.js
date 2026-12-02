/* Elecmetric Land Area & Plot Measurement Engine (Area Calculator, Mode 05).
   Plot types: rectangle, square, triangle (three sides), trapezoid, irregular four-sided plot (four sides and one diagonal), coordinate plot (any number of corners),
   with additions and exclusions (net area). Regional land units are NOT universal: every regional unit carries its own stated definition in square feet,
   and a custom unit can be defined by the user. Lengths and areas are converted with squared length factors via tools/area_engine.js.
   API: LAND.REGIONAL · LAND.PRESETS · LAND.plot(type, values, opts) · LAND.net(plotResult, rows, opts) · LAND.unitToM2(spec) · LAND.convertAll(m2, selection)   */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./area_engine.js'), require('./polygon_engine.js')); else root.LAND = factory(root.AREA, root.POLY);
})(typeof self !== 'undefined' ? self : this, function (AREA, POLY) {
  'use strict';
  var LU = AREA.LENGTH_UNITS, FT2 = 0.3048 * 0.3048, MAXV = 1e15;
  var fail = function (m) { return { ok: false, error: m }; }, trim = function (x) { return String(parseFloat(x.toPrecision(12))); };
  /* Each definition is stated in square feet. These are the commonly cited definitions; local revenue records govern in practice. */
  var REGIONAL = [
    { id: 'guntha', name: 'Guntha', region: 'Maharashtra, Gujarat, Karnataka', ft2: 1089, def: '33 ft × 33 ft = 1,089 ft²; 40 guntha = 1 acre' },
    { id: 'cent', name: 'Cent', region: 'Kerala, Tamil Nadu, Andhra Pradesh, Telangana, Karnataka', ft2: 435.6, def: '1/100 acre = 435.6 ft²' },
    { id: 'decimal', name: 'Decimal (Dismil)', region: 'Bihar, Jharkhand, West Bengal, Odisha', ft2: 435.6, def: '1/100 acre = 435.6 ft² (same as a cent)' },
    { id: 'ground', name: 'Ground', region: 'Tamil Nadu (Chennai)', ft2: 2400, def: '2,400 ft²' },
    { id: 'kanal', name: 'Kanal', region: 'Punjab, Haryana', ft2: 5445, def: '20 marla = 5,445 ft²; 8 kanal = 1 acre' },
    { id: 'marla', name: 'Marla', region: 'Punjab, Haryana', ft2: 272.25, def: '272.25 ft² (9 ft × 30.25 ft); some places use a smaller marla, so confirm locally' },
    { id: 'bigha-pucca', name: 'Bigha (pucca)', region: 'Parts of Rajasthan and Uttar Pradesh', ft2: 27225, def: '3,025 yd² = 27,225 ft²; other bighas in these states differ' },
    { id: 'biswa-pucca', name: 'Biswa (pucca)', region: 'Parts of Rajasthan and Uttar Pradesh', ft2: 1361.25, def: '1/20 of the pucca bigha = 1,361.25 ft²' },
    { id: 'bigha-wb', name: 'Bigha (West Bengal)', region: 'West Bengal', ft2: 14400, def: '20 katha × 720 ft² = 14,400 ft²' },
    { id: 'katha-wb', name: 'Katha (West Bengal)', region: 'West Bengal', ft2: 720, def: '720 ft²' },
    { id: 'bigha-assam', name: 'Bigha (Assam)', region: 'Assam', ft2: 14400, def: '5 katha × 2,880 ft² = 14,400 ft²' },
    { id: 'katha-assam', name: 'Katha (Assam)', region: 'Assam', ft2: 2880, def: '2,880 ft²' }
  ];
  var PRESETS = [
    { id: 'mh', name: 'Maharashtra, Gujarat, Karnataka', units: ['guntha'] }, { id: 'south', name: 'Kerala, Tamil Nadu, Andhra Pradesh, Telangana', units: ['cent', 'ground'] },
    { id: 'north-w', name: 'Punjab, Haryana', units: ['kanal', 'marla'] }, { id: 'raj-up', name: 'Rajasthan, Uttar Pradesh (pucca bigha)', units: ['bigha-pucca', 'biswa-pucca'] },
    { id: 'east', name: 'West Bengal, Bihar, Jharkhand, Odisha', units: ['bigha-wb', 'katha-wb', 'decimal'] }, { id: 'assam', name: 'Assam', units: ['bigha-assam', 'katha-assam'] }
  ];
  var RBY = {}; REGIONAL.forEach(function (u) { RBY[u.id] = u; });
  var STD = { m2: 1, ft2: FT2, yd2: 0.9144 * 0.9144, acre: 4046.8564224, ha: 10000, km2: 1e6, cm2: 1e-4, mm2: 1e-6, are: 100 };
  var STD_NAMES = { m2: 'Square metre (m²)', ft2: 'Square foot (ft²)', yd2: 'Square yard / gaj (yd²)', acre: 'Acre', ha: 'Hectare', km2: 'Square kilometre (km²)', cm2: 'Square centimetre (cm²)', mm2: 'Square millimetre (mm²)', are: 'Are (100 m²)' };

  /* a unit spec is { kind:'std'|'regional'|'custom', id, custom:{name, value, per:'ft2'|'m2'|'yd2'} } -> square metres per unit */
  function unitM2(spec) {
    if (!spec) return null;
    if (spec.kind === 'std') return STD[spec.id] || null; if (spec.kind === 'regional') return RBY[spec.id] ? RBY[spec.id].ft2 * FT2 : null;
    if (spec.kind === 'custom') { var c = spec.custom || {}, v = typeof c.value === 'number' ? c.value : AREA.parseNumber(c.value); if (!isFinite(v) || v <= 0 || v > MAXV) return null; var per = { m2: 1, ft2: FT2, yd2: STD.yd2 }[c.per || 'ft2']; return v * per; }
    return null;
  }
  function convertAll(m2, sel) {
    sel = sel || {}; var out = [], std = sel.std || ['m2', 'ft2', 'yd2', 'acre', 'ha'], i;
    std.forEach(function (k) { if (STD[k]) out.push({ kind: 'std', id: k, name: STD_NAMES[k], value: m2 / STD[k], def: k === 'yd2' ? '1 gaj = 1 square yard = 9 ft²' : null }); });
    (sel.regional || []).forEach(function (id) { var u = RBY[id]; if (u) out.push({ kind: 'regional', id: id, name: u.name, region: u.region, value: m2 / (u.ft2 * FT2), def: u.def }); });
    if (sel.custom) { var f = unitM2({ kind: 'custom', custom: sel.custom }); if (f) out.push({ kind: 'custom', id: 'custom', name: sel.custom.name || 'Custom unit', value: m2 / f, def: '1 ' + (sel.custom.name || 'custom unit') + ' = ' + trim(+AREA.parseNumber(sel.custom.value)) + ' ' + ({ m2: 'm²', ft2: 'ft²', yd2: 'yd²' }[sel.custom.per || 'ft2']) }); }
    void i; return out;
  }

  /* ---------- plots ---------- */
  var PLOTS = [
    { id: 'rectangle', name: 'Rectangular plot', fields: [['l', 'Length'], ['w', 'Width']] }, { id: 'square', name: 'Square plot', fields: [['a', 'Side']] },
    { id: 'triangle', name: 'Triangular plot (three sides)', fields: [['a', 'Side a'], ['b', 'Side b'], ['c', 'Side c']] },
    { id: 'trapezoid', name: 'Trapezoidal plot', fields: [['a', 'Parallel side a'], ['b', 'Parallel side b'], ['h', 'Perpendicular distance between them'], ['c', 'Slanting side c (optional, for the perimeter)', 1], ['d', 'Slanting side d (optional, for the perimeter)', 1]] },
    { id: 'quad', name: 'Irregular four-sided plot (four sides and a diagonal)', fields: [['ab', 'Side AB'], ['bc', 'Side BC'], ['cd', 'Side CD'], ['da', 'Side DA'], ['ac', 'Diagonal AC']] },
    { id: 'coords', name: 'Coordinate plot (any number of corners)', fields: [] }
  ];
  var PBY = {}; PLOTS.forEach(function (p) { PBY[p.id] = p; });
  function heron(a, b, c) { var q = [a, b, c].sort(function (x, y) { return y - x; }); return 0.25 * Math.sqrt((q[0] + (q[1] + q[2])) * (q[2] - (q[0] - q[1])) * (q[2] + (q[0] - q[1])) * (q[0] + (q[1] - q[2]))); }
  function tri(a, b, c) { return a + b > c * (1 + 1e-12) && a + c > b * (1 + 1e-12) && b + c > a * (1 + 1e-12); }
  function plot(type, values, opts) {
    opts = opts || {}; var pt = PBY[type], units = opts.units || {}, du = opts.unit || 'm'; if (!pt) return fail('Unknown plot type.');
    if (type === 'coords') { var pp = POLY.parsePoints(values.text); if (!pp.ok) return pp; var an = POLY.analyse(pp.points, du); if (!an.ok) return an; if (!an.simple) return fail('The boundary crosses itself, so it does not enclose one plot. Reorder the points so the outline does not cross itself.'); var k0 = LU[du].m; return { ok: true, type: type, name: pt.name, areaM2: an.areaM2, perimM: an.perimM, points: an.points.map(function (q) { return [q[0] * k0, q[1] * k0]; }), sides: an.points.map(function (q, i) { var n = an.points[(i + 1) % an.n]; return Math.hypot(n[0] - q[0], n[1] - q[1]) * k0; }), inputs: [{ label: 'Corner points', text: an.n + ' points (' + du + ')' }], steps: ['Shoelace formula on ' + an.n + ' corner points', 'Perimeter = sum of the ' + an.n + ' edge lengths'], warnings: an.notes.slice() }; }
    var v = {}, shown = [], i, f, raw, nm;
    for (i = 0; i < pt.fields.length; i++) {
      f = pt.fields[i]; raw = values[f[0]]; nm = f[1].replace(/ \(.*$/, '');
      if (raw === undefined || raw === null || raw === '') { if (f[2]) continue; return fail('Enter ' + nm + '.'); }
      if (typeof raw === 'string') raw = AREA.parseNumber(raw); if (typeof raw !== 'number' || !isFinite(raw)) return fail(nm + ' is not a number. Use digits, a decimal, or a fraction such as 3/4.');
      if (raw <= 0) return fail(nm + ' must be greater than zero.'); if (raw > MAXV) return fail(nm + ' is too large.');
      var u = units[f[0]] || du; if (!LU[u]) return fail('Unknown length unit.'); v[f[0]] = raw * LU[u].m; shown.push({ label: nm, text: trim(raw) + ' ' + u });
    }
    var r = { ok: true, type: type, name: pt.name, inputs: shown, steps: [], warnings: [] }, A, P = null, pts, sides;
    switch (type) {
      case 'rectangle': A = v.l * v.w; P = 2 * (v.l + v.w); pts = [[0, 0], [v.l, 0], [v.l, v.w], [0, v.w]]; sides = [v.l, v.w, v.l, v.w]; r.steps.push('Area = length × width'); r.steps.push('Perimeter = 2 × (length + width)'); break;
      case 'square': A = v.a * v.a; P = 4 * v.a; pts = [[0, 0], [v.a, 0], [v.a, v.a], [0, v.a]]; sides = [v.a, v.a, v.a, v.a]; r.steps.push('Area = side²'); r.steps.push('Perimeter = 4 × side'); break;
      case 'triangle': if (!tri(v.a, v.b, v.c)) return fail('These three sides cannot form a triangle. Each side must be shorter than the sum of the other two.'); A = heron(v.a, v.b, v.c); P = v.a + v.b + v.c; var x = (v.b * v.b + v.c * v.c - v.a * v.a) / (2 * v.c); pts = [[0, 0], [v.c, 0], [x, Math.sqrt(Math.max(0, v.b * v.b - x * x))]]; sides = [v.c, v.a, v.b]; r.steps.push('Heron’s formula: s = (a + b + c) / 2, Area = √(s(s − a)(s − b)(s − c))'); r.steps.push('Perimeter = a + b + c'); break;
      case 'trapezoid': { A = 0.5 * (v.a + v.b) * v.h; var tl = (v.a - v.b) / 2; r.steps.push('Area = ½ × (a + b) × distance between them');
        if (v.c !== undefined || v.d !== undefined) { if (v.c === undefined || v.d === undefined) return fail('Enter both slanting sides for the perimeter, or leave both blank.'); if (v.c < v.h * (1 - 1e-12) || v.d < v.h * (1 - 1e-12)) return fail('A slanting side cannot be shorter than the perpendicular distance.'); var pl = Math.sqrt(Math.max(0, v.c * v.c - v.h * v.h)), pr = Math.sqrt(Math.max(0, v.d * v.d - v.h * v.h)), sg = [[1, 1], [1, -1], [-1, 1], [-1, -1]], hit = false; for (i = 0; i < 4; i++) if (Math.abs(v.a - (v.b + sg[i][0] * pl + sg[i][1] * pr)) <= 1e-7 * Math.max(v.a, 1e-300)) { tl = sg[i][0] * pl; hit = true; break; } if (!hit) return fail('These slanting sides do not fit the parallel sides and the distance between them. Check c and d.'); P = v.a + v.b + v.c + v.d; sides = [v.a, v.d, v.b, v.c]; r.steps.push('Perimeter = a + b + c + d'); }
        else { r.perimNote = 'Enter both slanting sides to get the perimeter. The parallel sides and the distance alone do not fix it.'; sides = null; }
        pts = [[0, 0], [v.a, 0], [tl + v.b, v.h], [tl, v.h]]; break; }
      case 'quad': { if (!tri(v.ab, v.bc, v.ac)) return fail('Triangle ABC cannot be formed from AB, BC and the diagonal AC. Check those three lengths.'); if (!tri(v.cd, v.da, v.ac)) return fail('Triangle ACD cannot be formed from CD, DA and the diagonal AC. Check those three lengths.');
        var t1 = heron(v.ab, v.bc, v.ac), t2 = heron(v.cd, v.da, v.ac); A = t1 + t2; P = v.ab + v.bc + v.cd + v.da; var e = v.ac, bx = (v.ab * v.ab + e * e - v.bc * v.bc) / (2 * e), dx = (v.da * v.da + e * e - v.cd * v.cd) / (2 * e);
        pts = [[0, 0], [bx, Math.sqrt(Math.max(0, v.ab * v.ab - bx * bx))], [e, 0], [dx, -Math.sqrt(Math.max(0, v.da * v.da - dx * dx))]]; sides = [v.ab, v.bc, v.cd, v.da]; r.labels = ['A', 'B', 'C', 'D'];
        r.parts = [{ label: 'Triangle ABC', m2: t1 }, { label: 'Triangle ACD', m2: t2 }]; r.steps.push('The diagonal AC splits the plot into triangles ABC and ACD'); r.steps.push('Each triangle by Heron’s formula, then added'); r.steps.push('Perimeter = AB + BC + CD + DA'); r.warnings.push('Four sides and one diagonal fix the shape, with B and D on opposite sides of AC. A different diagonal would give the same shape.'); break; }
    }
    r.areaM2 = A; r.perimM = P; r.points = pts; r.sides = sides; if (!isFinite(A) || A <= 0) return fail('The result is not a valid area. Check the dimensions.'); return r;
  }

  /* additions and exclusions: rows { op:'add'|'sub', name, kind:'rect'|'circle'|'tri'|'direct', l,w | r | b,h | value, unitSpec } in opts.unit unless row.unit */
  function net(base, rows, opts) {
    opts = opts || {}; var du = opts.unit || 'm', out = [], add = 0, sub = 0, i; rows = rows || [];
    for (i = 0; i < rows.length; i++) {
      var w = rows[i], nm = w.name || ((w.op === 'sub' ? 'Exclusion ' : 'Addition ') + (i + 1)), pre = nm + ': ', a, u = w.unit || du, k;
      var num = function (val, lab) { var x = typeof val === 'number' ? val : AREA.parseNumber(val); if (!isFinite(x)) return { e: pre + lab + ' is missing or not a number.' }; if (x <= 0) return { e: pre + lab + ' must be greater than zero.' }; if (x > MAXV) return { e: pre + lab + ' is too large.' }; return { v: x }; };
      if (w.kind === 'direct') { var q = num(w.value, 'area'); if (q.e) return fail(q.e); var f = unitM2(w.unitSpec || { kind: 'std', id: 'm2' }); if (!f) return fail(pre + 'the unit is not valid. For a custom unit, enter a positive area for one unit.'); a = q.v * f; }
      else { if (!LU[u]) return fail(pre + 'unknown length unit.'); k = LU[u].m; var xs;
        if (w.kind === 'rect') { xs = [num(w.l, 'length'), num(w.w, 'width')]; } else if (w.kind === 'circle') xs = [num(w.r, 'radius')]; else if (w.kind === 'tri') xs = [num(w.b, 'base'), num(w.h, 'height')]; else return fail(pre + 'unknown kind.');
        var bad = xs.filter(function (z) { return z.e; })[0]; if (bad) return fail(bad.e); a = (w.kind === 'rect' ? xs[0].v * xs[1].v : w.kind === 'circle' ? Math.PI * xs[0].v * xs[0].v : 0.5 * xs[0].v * xs[1].v) * k * k; }
      out.push({ name: nm, op: w.op === 'sub' ? 'sub' : 'add', kind: w.kind, areaM2: a }); if (w.op === 'sub') sub += a; else add += a;
    }
    var total = base.areaM2 + add - sub; if (!(total > 1e-12 * (base.areaM2 + add))) return fail('The exclusions (' + AREA.fmt(sub, 4) + ' m²) are not smaller than the plot with additions (' + AREA.fmt(base.areaM2 + add, 4) + ' m²), so nothing is left.');
    var warn = []; if (rows.length) warn.push('Additions and exclusions are subtracted and added by area only. Their positions are not checked, so an exclusion that overlaps another exclusion, or lies outside the plot, is not detected.');
    if (sub > base.areaM2 + add) warn.push('The exclusions are larger than the plot area.');
    return { ok: true, baseM2: base.areaM2, addM2: add, subM2: sub, netM2: total, rows: out, warnings: warn };
  }
  return { REGIONAL: REGIONAL, PRESETS: PRESETS, STD: STD, STD_NAMES: STD_NAMES, PLOTS: PLOTS, plot: plot, net: net, unitToM2: unitM2, convertAll: convertAll, heron: heron };
});
