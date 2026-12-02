/* Elecmetric 2D Geometry Engine (Area Calculator, Mode 01: Universal Shape Area Calculator).
   One shared engine for every area page. Lengths are converted to metres before any area is computed; areas are
   converted with squared length factors (never a linear factor applied to square units).
   API:  AREA.parseNumber(text)            -> number | NaN   (decimal, fraction "3/4", mixed "1 1/2")
         AREA.solve(shapeId, values, opts) -> { ok, error?, area, perimeter, exact, steps, formula, ... }
         AREA.SHAPES, AREA.LENGTH_UNITS, AREA.AREA_UNITS, AREA.convertArea(m2, unit)               */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AREA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PI = Math.PI, EPS = 1e-9, MAXV = 1e15;

  /* length unit -> metres (exact definitions) */
  var LENGTH_UNITS = {
    mm: { name: 'millimetres (mm)', m: 0.001, sq: 'mm²' }, cm: { name: 'centimetres (cm)', m: 0.01, sq: 'cm²' },
    m: { name: 'metres (m)', m: 1, sq: 'm²' }, km: { name: 'kilometres (km)', m: 1000, sq: 'km²' },
    in: { name: 'inches (in)', m: 0.0254, sq: 'in²' }, ft: { name: 'feet (ft)', m: 0.3048, sq: 'ft²' },
    yd: { name: 'yards (yd)', m: 0.9144, sq: 'yd²' }, mi: { name: 'miles (mi)', m: 1609.344, sq: 'mi²' }
  };
  /* area unit -> square metres. Length-based units are the squared length factor; acre and hectare are defined areas. */
  var AREA_UNITS = {
    mm2: { name: 'square millimetres', sym: 'mm²', m2: 1e-6 }, cm2: { name: 'square centimetres', sym: 'cm²', m2: 1e-4 },
    m2: { name: 'square metres', sym: 'm²', m2: 1 }, km2: { name: 'square kilometres', sym: 'km²', m2: 1e6 },
    in2: { name: 'square inches', sym: 'in²', m2: 0.0254 * 0.0254 }, ft2: { name: 'square feet', sym: 'ft²', m2: 0.3048 * 0.3048 },
    yd2: { name: 'square yards', sym: 'yd²', m2: 0.9144 * 0.9144 }, mi2: { name: 'square miles', sym: 'mi²', m2: 1609.344 * 1609.344 },
    acre: { name: 'acres', sym: 'acre', m2: 4046.8564224 }, ha: { name: 'hectares', sym: 'ha', m2: 10000 }
  };
  function convertArea(m2, unit) { return m2 / AREA_UNITS[unit].m2; }
  function convertLength(m, unit) { return m / LENGTH_UNITS[unit].m; }

  /* ---------- number parsing: 12.5, 1e3, 3/4, 1 1/2, -2 ---------- */
  function parseNumber(t) {
    if (typeof t === 'number') return isFinite(t) ? t : NaN;
    t = String(t == null ? '' : t).trim().replace(/,/g, '');
    if (!t) return NaN;
    var m;
    if ((m = /^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(t))) { if (+m[4] === 0) return NaN; return (m[1] ? -1 : 1) * (+m[2] + (+m[3]) / (+m[4])); }
    if ((m = /^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(t))) { if (+m[2] === 0) return NaN; return (+m[1]) / (+m[2]); }
    if (/^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return parseFloat(t);
    return NaN;
  }

  /* ---------- exact-form helpers ---------- */
  function trim(x, sig) { sig = sig || 12; var s = parseFloat(x.toPrecision(sig)); return String(s); }
  function isInt(x) { return Math.abs(x - Math.round(x)) < 1e-9 * Math.max(1, Math.abs(x)); }
  function radical(n) { /* sqrt(n) = k * sqrt(m), n a positive integer */
    var k = 1, m = n, f = 2;
    while (f * f <= m) { while (m % (f * f) === 0) { m /= f * f; k *= f; } f++; }
    return { k: k, m: m };
  }
  function coefStr(c, sym) { /* c * sym with tidy 1 and fractions */
    var s = trim(c);
    if (s === '1') return sym; if (s === '-1') return '-' + sym;
    return s + sym;
  }

  /* ---------- shape library ---------- */
  /* field: { id, label, kind: 'len' | 'ang' | 'int', opt?: true, hint? } ; angle fields use opts.angle ('deg' | 'rad') */
  var L = function (id, label, opt, hint) { return { id: id, label: label, kind: 'len', opt: !!opt, hint: hint || '' }; };
  var A = function (id, label, hint) { return { id: id, label: label, kind: 'ang', hint: hint || '' }; };

  var SHAPES = [
    { id: 'square', name: 'Square', cat: 'Quadrilaterals', formula: 'A = a²', perim: 'P = 4a', fields: [L('a', 'Side a')] },
    { id: 'rectangle', name: 'Rectangle', cat: 'Quadrilaterals', formula: 'A = l × w', perim: 'P = 2(l + w)', fields: [L('l', 'Length l'), L('w', 'Width w')] },
    { id: 'parallelogram', name: 'Parallelogram', cat: 'Quadrilaterals', formula: 'A = b × h', perim: 'P = 2(b + s)', fields: [L('b', 'Base b'), L('h', 'Perpendicular height h'), L('s', 'Slanted side s (optional, for perimeter)', true, 'Not the height: the length of the slanted side')] },
    { id: 'trapezoid', name: 'Trapezoid', cat: 'Quadrilaterals', formula: 'A = ½(a + b)h', perim: 'P = a + b + c + d', fields: [L('a', 'Base a'), L('b', 'Base b'), L('h', 'Perpendicular height h'), L('c', 'Leg c (optional, for perimeter)', true), L('d', 'Leg d (optional, for perimeter)', true)] },
    { id: 'rhombus', name: 'Rhombus', cat: 'Quadrilaterals', formula: 'A = ½ d₁ d₂', perim: 'P = 2√(d₁² + d₂²)', fields: [L('d1', 'Diagonal d₁'), L('d2', 'Diagonal d₂')] },
    { id: 'kite', name: 'Kite', cat: 'Quadrilaterals', formula: 'A = ½ d₁ d₂', perim: 'P = 2(a + b)', fields: [L('d1', 'Cross diagonal d₁'), L('d2', 'Axis diagonal d₂ (symmetry axis)'), L('a', 'Short side a (optional, for perimeter)', true), L('b', 'Long side b (optional, for perimeter)', true)] },
    { id: 'triangle', name: 'Triangle (base and height)', cat: 'Triangles', formula: 'A = ½ b h', perim: 'needs the three sides', fields: [L('b', 'Base b'), L('h', 'Perpendicular height h')] },
    { id: 'right-triangle', name: 'Right triangle', cat: 'Triangles', formula: 'A = ½ a b', perim: 'P = a + b + √(a² + b²)', fields: [L('a', 'Leg a'), L('b', 'Leg b')] },
    { id: 'equilateral', name: 'Equilateral triangle', cat: 'Triangles', formula: 'A = (√3 / 4) a²', perim: 'P = 3a', fields: [L('a', 'Side a')] },
    { id: 'heron', name: 'Triangle (three sides, Heron)', cat: 'Triangles', formula: 'A = √(s(s − a)(s − b)(s − c)), s = (a + b + c) / 2', perim: 'P = a + b + c', fields: [L('a', 'Side a'), L('b', 'Side b'), L('c', 'Side c')] },
    { id: 'sas', name: 'Triangle (two sides and included angle)', cat: 'Triangles', formula: 'A = ½ a b sin C', perim: 'P = a + b + √(a² + b² − 2ab cos C)', fields: [L('a', 'Side a'), L('b', 'Side b'), A('C', 'Included angle C', 'Between 0 and 180° (0 and π rad)')] },
    { id: 'circle', name: 'Circle', cat: 'Circle family', formula: 'A = π r²', perim: 'C = 2π r', fields: [L('r', 'Radius r')] },
    { id: 'semicircle', name: 'Semicircle', cat: 'Circle family', formula: 'A = ½ π r²', perim: 'P = π r + 2r', fields: [L('r', 'Radius r')] },
    { id: 'quarter', name: 'Quarter circle', cat: 'Circle family', formula: 'A = ¼ π r²', perim: 'P = ½ π r + 2r', fields: [L('r', 'Radius r')] },
    { id: 'sector', name: 'Sector', cat: 'Circle family', formula: 'A = (θ / 360°) π r² = ½ r² θ (θ in radians)', perim: 'P = r θ + 2r', fields: [L('r', 'Radius r'), A('t', 'Central angle θ', 'Greater than 0, up to 360° (2π rad)')] },
    { id: 'segment', name: 'Circular segment', cat: 'Circle family', formula: 'A = ½ r² (θ − sin θ), θ in radians', perim: 'P = r θ + 2r sin(θ / 2)', fields: [L('r', 'Radius r'), A('t', 'Central angle θ', 'Greater than 0 and less than 360° (2π rad)')] },
    { id: 'ellipse', name: 'Ellipse', cat: 'Circle family', formula: 'A = π a b', perim: 'P ≈ π[3(a + b) − √((3a + b)(a + 3b))] (Ramanujan, approximate)', fields: [L('a', 'Semi-major axis a'), L('b', 'Semi-minor axis b')] },
    { id: 'annulus', name: 'Annulus (ring)', cat: 'Circle family', formula: 'A = π (R² − r²)', perim: 'P = 2π (R + r)', fields: [L('R', 'Outer radius R'), L('r', 'Inner radius r')] },
    { id: 'polygon', name: 'Regular polygon', cat: 'Polygons', formula: 'A = ½ a p = n s² / (4 tan(π / n))', perim: 'P = n s', fields: [{ id: 'n', label: 'Number of sides n', kind: 'int', hint: 'A whole number from 3 to 1000' }, L('s', 'Side length s')] }
  ];
  var BY_ID = {}; SHAPES.forEach(function (s) { BY_ID[s.id] = s; });

  /* ---------- solver ---------- */
  function fail(msg) { return { ok: false, error: msg }; }

  /* values: { fieldId: number-in-its-unit } ; units: { fieldId: lengthUnitKey } ; angle unit in opts.angle */
  function solve(shapeId, values, opts) {
    opts = opts || {}; var units = opts.units || {}, ang = opts.angle === 'rad' ? 'rad' : 'deg', defU = opts.unit || 'm';
    var sh = BY_ID[shapeId]; if (!sh) return fail('Unknown shape.');
    var v = {}, vu = {}, i, f, raw;
    for (i = 0; i < sh.fields.length; i++) {
      f = sh.fields[i]; raw = values[f.id];
      if (raw === undefined || raw === null || raw === '' || (typeof raw === 'number' && isNaN(raw))) {
        if (f.opt) continue; return fail('Enter ' + f.label.replace(/ \(optional.*$/, '') + '.');
      }
      if (typeof raw === 'string') raw = parseNumber(raw);
      if (typeof raw !== 'number' || !isFinite(raw)) return fail(f.label.replace(/ \(optional.*$/, '') + ' is not a number. Use digits, a decimal, or a fraction such as 3/4.');
      if (raw <= 0) return fail(f.label.replace(/ \(optional.*$/, '') + ' must be greater than zero.');
      if (raw > MAXV) return fail(f.label.replace(/ \(optional.*$/, '') + ' is too large.');
      if (f.kind === 'int') {
        if (!isInt(raw) || raw < 3 || raw > 1000) return fail('The number of sides must be a whole number from 3 to 1000.');
        v[f.id] = Math.round(raw);
      } else if (f.kind === 'ang') {
        v[f.id] = raw; /* converted below */
      } else {
        vu[f.id] = units[f.id] || defU; if (!LENGTH_UNITS[vu[f.id]]) return fail('Unknown length unit.');
        v[f.id] = raw * LENGTH_UNITS[vu[f.id]].m; /* metres */
      }
    }
    /* angle to radians, with a range check in the unit entered */
    var th = null, thEntered = null;
    sh.fields.forEach(function (fl) { if (fl.kind === 'ang') { thEntered = v[fl.id]; th = ang === 'deg' ? thEntered * PI / 180 : thEntered; } });
    var r = { ok: true, shape: sh, id: shapeId, inputs: [], steps: [], approx: false, exactNote: '' };
    sh.fields.forEach(function (fl) { if (v[fl.id] !== undefined) r.inputs.push({ id: fl.id, label: fl.label.replace(/ \(optional.*$/, ''), kind: fl.kind, value: fl.kind === 'len' ? convertLength(v[fl.id], vu[fl.id]) : (fl.kind === 'ang' ? thEntered : v[fl.id]), unit: fl.kind === 'len' ? vu[fl.id] : (fl.kind === 'ang' ? ang : '') }); });
    function show(id) { var x = r.inputs.filter(function (q) { return q.id === id; })[0]; return x ? trim(x.value) + (x.unit && x.unit !== 'deg' && x.unit !== 'rad' ? ' ' + x.unit : '') : '?'; }
    /* area/perimeter in m² / m (base units) */
    var A_, P_ = null, exact = null, pexact = null, a, b, c, d, s, w;
    function rel(x, y) { return Math.abs(x - y) <= 1e-7 * Math.max(Math.abs(x), Math.abs(y), 1e-300); }
    var allSame = true, firstU = null; Object.keys(vu).forEach(function (k) { if (firstU === null) firstU = vu[k]; else if (vu[k] !== firstU) allSame = false; });
    var unitSq = allSame && firstU ? LENGTH_UNITS[firstU].sq : null; r.sameUnit = allSame ? firstU : null;
    function exactOK() { return allSame && !!firstU; } /* exact forms only when every length is in one unit, so the coefficient is in that unit */
    function raw1(id) { var x = r.inputs.filter(function (q) { return q.id === id; })[0]; return x ? x.value : NaN; }

    switch (shapeId) {
      case 'square': a = v.a; A_ = a * a; P_ = 4 * a;
        r.steps.push('A = a² = ' + show('a') + '²'); r.steps.push('P = 4a = 4 × ' + show('a'));
        if (exactOK()) exact = trim(raw1('a') * raw1('a')) + ' ' + unitSq; break;
      case 'rectangle': A_ = v.l * v.w; P_ = 2 * (v.l + v.w);
        r.steps.push('A = l × w = ' + show('l') + ' × ' + show('w')); r.steps.push('P = 2(l + w) = 2 × (' + show('l') + ' + ' + show('w') + ')');
        if (exactOK()) exact = trim(raw1('l') * raw1('w')) + ' ' + unitSq; break;
      case 'parallelogram':
        if (v.s !== undefined && v.s < v.h * (1 - 1e-12)) return fail('The slanted side cannot be shorter than the perpendicular height.');
        A_ = v.b * v.h; r.steps.push('A = b × h = ' + show('b') + ' × ' + show('h'));
        if (v.s !== undefined) { P_ = 2 * (v.b + v.s); r.steps.push('P = 2(b + s) = 2 × (' + show('b') + ' + ' + show('s') + ')'); } else r.perimNote = 'Enter the slanted side to get the perimeter. The height alone does not fix it.';
        if (exactOK()) exact = trim(raw1('b') * raw1('h')) + ' ' + unitSq; break;
      case 'trapezoid': {
        A_ = 0.5 * (v.a + v.b) * v.h; r.steps.push('A = ½(a + b)h = ½ × (' + show('a') + ' + ' + show('b') + ') × ' + show('h'));
        if (v.c !== undefined && v.d !== undefined) {
          if (v.c < v.h * (1 - 1e-12) || v.d < v.h * (1 - 1e-12)) return fail('A leg cannot be shorter than the perpendicular height.');
          var pl = Math.sqrt(Math.max(0, v.c * v.c - v.h * v.h)), pr = Math.sqrt(Math.max(0, v.d * v.d - v.h * v.h)), okc = false, sg = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
          for (i = 0; i < 4; i++) if (rel(v.a, v.b + sg[i][0] * pl + sg[i][1] * pr)) { okc = true; r.trapLegs = { s1: sg[i][0], pl: pl, pr: pr }; break; }
          if (!okc) return fail('These legs do not fit the bases and the height. The two bases differ by the horizontal offsets of the legs, so check c and d.');
          P_ = v.a + v.b + v.c + v.d; r.steps.push('P = a + b + c + d = ' + show('a') + ' + ' + show('b') + ' + ' + show('c') + ' + ' + show('d'));
        } else if (v.c !== undefined || v.d !== undefined) return fail('Enter both legs c and d for the perimeter, or leave both blank.');
        else r.perimNote = 'Enter both legs c and d to get the perimeter. The bases and height alone do not fix it.';
        if (exactOK()) exact = trim(0.5 * (raw1('a') + raw1('b')) * raw1('h')) + ' ' + unitSq; break;
      }
      case 'rhombus': {
        A_ = 0.5 * v.d1 * v.d2; var sd = 0.5 * Math.hypot(v.d1, v.d2); P_ = 4 * sd;
        r.steps.push('A = ½ d₁ d₂ = ½ × ' + show('d1') + ' × ' + show('d2')); r.steps.push('Side = ½√(d₁² + d₂²) = ' + trim(convertLength(sd, firstU || defU)) + ' ' + (firstU || defU)); r.steps.push('P = 4 × side');
        if (exactOK()) exact = trim(0.5 * raw1('d1') * raw1('d2')) + ' ' + unitSq; break;
      }
      case 'kite': {
        A_ = 0.5 * v.d1 * v.d2; r.steps.push('A = ½ d₁ d₂ = ½ × ' + show('d1') + ' × ' + show('d2'));
        if (v.a !== undefined && v.b !== undefined) {
          var hh = v.d1 / 2; if (v.a <= hh || v.b <= hh) return fail('Each side of a kite must be longer than half of the cross diagonal.');
          var u1 = Math.sqrt(v.a * v.a - hh * hh), u2 = Math.sqrt(v.b * v.b - hh * hh);
          if (!rel(u1 + u2, v.d2)) return fail('These sides do not fit the diagonals. For a kite whose axis is d₂, √(a² − (d₁/2)²) + √(b² − (d₁/2)²) must equal d₂.');
          r.kiteSplit = u1 / v.d2; P_ = 2 * (v.a + v.b); r.steps.push('P = 2(a + b) = 2 × (' + show('a') + ' + ' + show('b') + ')');
        } else if (v.a !== undefined || v.b !== undefined) return fail('Enter both sides a and b for the perimeter, or leave both blank.');
        else r.perimNote = 'Enter both sides a and b to get the perimeter. The diagonals alone do not fix it.';
        if (exactOK()) exact = trim(0.5 * raw1('d1') * raw1('d2')) + ' ' + unitSq; break;
      }
      case 'triangle': A_ = 0.5 * v.b * v.h; r.steps.push('A = ½ b h = ½ × ' + show('b') + ' × ' + show('h'));
        r.perimNote = 'A base and a height do not fix the perimeter. Use the three-sides or two-sides-and-angle triangle to get it.';
        if (exactOK()) exact = trim(0.5 * raw1('b') * raw1('h')) + ' ' + unitSq; break;
      case 'right-triangle': { A_ = 0.5 * v.a * v.b; var hy = Math.hypot(v.a, v.b); P_ = v.a + v.b + hy;
        r.steps.push('A = ½ a b = ½ × ' + show('a') + ' × ' + show('b')); r.steps.push('Hypotenuse = √(a² + b²) = ' + trim(convertLength(hy, firstU || defU)) + ' ' + (firstU || defU)); r.steps.push('P = a + b + hypotenuse');
        r.hyp = hy; if (exactOK()) exact = trim(0.5 * raw1('a') * raw1('b')) + ' ' + unitSq; break; }
      case 'equilateral': A_ = Math.sqrt(3) / 4 * v.a * v.a; P_ = 3 * v.a;
        r.steps.push('A = (√3 / 4) a² = (√3 / 4) × ' + show('a') + '²'); r.steps.push('P = 3a = 3 × ' + show('a'));
        if (exactOK()) exact = coefStr(raw1('a') * raw1('a') / 4, '√3') + ' ' + unitSq; break;
      case 'heron': {
        a = v.a; b = v.b; c = v.c;
        if (!(a + b > c * (1 + 1e-12) && a + c > b * (1 + 1e-12) && b + c > a * (1 + 1e-12))) return fail('These three sides cannot form a triangle. Each side must be shorter than the sum of the other two.');
        s = (a + b + c) / 2; var prod = (a + b + c) * (-a + b + c) * (a - b + c) * (a + b - c);
        /* stable form: Kahan's rearrangement with sides sorted */
        var q = [a, b, c].sort(function (x, y) { return y - x; }), K = 0.25 * Math.sqrt((q[0] + (q[1] + q[2])) * (q[2] - (q[0] - q[1])) * (q[2] + (q[0] - q[1])) * (q[0] + (q[1] - q[2])));
        A_ = K; P_ = a + b + c;
        r.steps.push('s = (a + b + c) / 2 = (' + show('a') + ' + ' + show('b') + ' + ' + show('c') + ') / 2 = ' + trim(convertLength(s, firstU || defU)) + (firstU ? ' ' + firstU : ''));
        r.steps.push('A = √(s(s − a)(s − b)(s − c))'); r.steps.push('P = a + b + c');
        if (exactOK() && isInt(raw1('a')) && isInt(raw1('b')) && isInt(raw1('c'))) {
          var ia = Math.round(raw1('a')), ib = Math.round(raw1('b')), ic = Math.round(raw1('c')), N = (ia + ib + ic) * (-ia + ib + ic) * (ia - ib + ic) * (ia + ib - ic);
          if (N > 0 && N < 9e15) { var rd = radical(N); /* A = sqrt(N)/4 = (k/4) sqrt(m) */
            if (rd.m === 1) exact = trim(rd.k / 4) + ' ' + unitSq; else exact = coefStr(rd.k / 4, '√' + rd.m) + ' ' + unitSq; }
        } else if (exactOK()) exact = null;
        r.heronS = s; void prod; break;
      }
      case 'sas': {
        if (!(thEntered > 0 && (ang === 'deg' ? thEntered < 180 : thEntered < PI))) return fail('The included angle must be greater than 0 and less than ' + (ang === 'deg' ? '180°' : 'π radians (about 3.14159)') + '.');
        A_ = 0.5 * v.a * v.b * Math.sin(th); var third = Math.sqrt(Math.max(0, v.a * v.a + v.b * v.b - 2 * v.a * v.b * Math.cos(th))); P_ = v.a + v.b + third;
        r.steps.push('A = ½ a b sin C = ½ × ' + show('a') + ' × ' + show('b') + ' × sin(' + trim(thEntered) + (ang === 'deg' ? '°' : ' rad') + ')');
        r.steps.push('Third side = √(a² + b² − 2ab cos C) = ' + trim(convertLength(third, firstU || defU)) + ' ' + (firstU || defU)); r.steps.push('P = a + b + third side'); r.third = third;
        if (exactOK() && ang === 'deg' && [30, 90, 150].indexOf(thEntered) >= 0) exact = trim(raw1('a') * raw1('b') * (thEntered === 90 ? 0.5 : 0.25)) + ' ' + unitSq; break;
      }
      case 'circle': A_ = PI * v.r * v.r; P_ = 2 * PI * v.r;
        r.steps.push('A = π r² = π × ' + show('r') + '²'); r.steps.push('C = 2π r = 2π × ' + show('r'));
        if (exactOK()) { exact = coefStr(raw1('r') * raw1('r'), 'π') + ' ' + unitSq; pexact = coefStr(2 * raw1('r'), 'π') + ' ' + firstU; } break;
      case 'semicircle': A_ = 0.5 * PI * v.r * v.r; P_ = PI * v.r + 2 * v.r;
        r.steps.push('A = ½ π r² = ½ × π × ' + show('r') + '²'); r.steps.push('P = π r + 2r (curved edge plus the diameter)');
        if (exactOK()) exact = coefStr(raw1('r') * raw1('r') / 2, 'π') + ' ' + unitSq; break;
      case 'quarter': A_ = 0.25 * PI * v.r * v.r; P_ = 0.5 * PI * v.r + 2 * v.r;
        r.steps.push('A = ¼ π r² = ¼ × π × ' + show('r') + '²'); r.steps.push('P = ½ π r + 2r (curved edge plus two radii)');
        if (exactOK()) exact = coefStr(raw1('r') * raw1('r') / 4, 'π') + ' ' + unitSq; break;
      case 'sector': {
        if (!(thEntered > 0 && (ang === 'deg' ? thEntered <= 360 : thEntered <= 2 * PI + 1e-12))) return fail('The central angle must be greater than 0 and at most ' + (ang === 'deg' ? '360°' : '2π radians (about 6.28319)') + '.');
        A_ = 0.5 * v.r * v.r * th; P_ = v.r * th + 2 * v.r;
        r.steps.push(ang === 'deg' ? 'A = (θ / 360°) π r² = (' + trim(thEntered) + ' / 360) × π × ' + show('r') + '²' : 'A = ½ r² θ = ½ × ' + show('r') + '² × ' + trim(thEntered));
        r.steps.push('Arc length = r θ = ' + trim(convertLength(v.r * th, vu.r)) + ' ' + vu.r); r.steps.push('P = arc + 2r');
        if (exactOK() && ang === 'deg') exact = coefStr(raw1('r') * raw1('r') * thEntered / 360, 'π') + ' ' + unitSq; break;
      }
      case 'segment': {
        if (!(thEntered > 0 && (ang === 'deg' ? thEntered < 360 : thEntered < 2 * PI - 1e-12))) return fail('The central angle must be greater than 0 and less than ' + (ang === 'deg' ? '360°' : '2π radians (about 6.28319)') + '.');
        A_ = 0.5 * v.r * v.r * (th - Math.sin(th)); var chord = 2 * v.r * Math.sin(th / 2); P_ = v.r * th + chord;
        r.steps.push('A = ½ r² (θ − sin θ), with θ = ' + trim(th) + ' rad'); r.steps.push('Chord = 2r sin(θ / 2) = ' + trim(convertLength(chord, vu.r)) + ' ' + vu.r); r.steps.push('P = arc + chord = r θ + chord');
        r.chord = chord; break;
      }
      case 'ellipse': { a = v.a; b = v.b; A_ = PI * a * b; var h3 = Math.pow((a - b) / (a + b), 2); P_ = PI * (a + b) * (1 + 3 * h3 / (10 + Math.sqrt(4 - 3 * h3)));
        r.steps.push('A = π a b = π × ' + show('a') + ' × ' + show('b')); r.steps.push('P ≈ π(a + b)(1 + 3h / (10 + √(4 − 3h))), h = ((a − b)/(a + b))² (Ramanujan, approximate)');
        r.approx = true; r.perimNote = 'The ellipse perimeter has no exact closed form. This is Ramanujan’s second approximation, accurate to better than 1 part in 10⁹ for any practical ellipse.';
        if (exactOK()) exact = coefStr(raw1('a') * raw1('b'), 'π') + ' ' + unitSq; break; }
      case 'annulus': {
        if (!(v.R > v.r * (1 + 1e-12))) return fail('The outer radius R must be greater than the inner radius r.');
        A_ = PI * (v.R * v.R - v.r * v.r); P_ = 2 * PI * (v.R + v.r);
        r.steps.push('A = π (R² − r²) = π × (' + show('R') + '² − ' + show('r') + '²)'); r.steps.push('P = 2π R + 2π r (outer plus inner circumference)');
        if (exactOK()) exact = coefStr(raw1('R') * raw1('R') - raw1('r') * raw1('r'), 'π') + ' ' + unitSq; break;
      }
      case 'polygon': { var n = v.n; s = v.s; A_ = n * s * s / (4 * Math.tan(PI / n)); P_ = n * s;
        var ap = s / (2 * Math.tan(PI / n)), R = s / (2 * Math.sin(PI / n)); r.apothem = ap; r.circumradius = R;
        r.steps.push('Apothem a = s / (2 tan(π / n)) = ' + trim(convertLength(ap, vu.s)) + ' ' + vu.s); r.steps.push('P = n s = ' + n + ' × ' + show('s')); r.steps.push('A = ½ a p = ½ × apothem × perimeter');
        if (exactOK()) { if (n === 3) exact = coefStr(raw1('s') * raw1('s') / 4, '√3') + ' ' + unitSq; else if (n === 4) exact = trim(raw1('s') * raw1('s')) + ' ' + unitSq; else if (n === 6) exact = coefStr(1.5 * raw1('s') * raw1('s'), '√3') + ' ' + unitSq; }
        break; }
    }
    r.areaM2 = A_; r.perimM = P_; r.exact = exact; r.perimExact = pexact; r.formula = sh.formula; r.perimFormula = sh.perim;
    if (!isFinite(A_) || A_ <= 0) return fail('The result is not a valid area. Check the dimensions.');
    return r;
  }

  /* Format for display: fixed decimals, thousands separators, never rounds a non-zero value to "0.0000". */
  function fmt(x, dec) {
    if (!isFinite(x)) return '—'; if (dec === undefined || dec === null || dec === 'auto') { dec = 'auto'; }
    var ax = Math.abs(x), s;
    if (dec === 'auto') { s = ax >= 1e15 || (ax > 0 && ax < 1e-6) ? x.toExponential(6) : parseFloat(x.toPrecision(10)).toLocaleString('en-US', { maximumFractionDigits: 10 }); return s; }
    if (ax >= 1e15) return x.toExponential(dec > 6 ? 6 : dec);
    if (ax > 0 && ax < Math.pow(10, -dec)) return x.toPrecision(Math.max(2, dec));
    return x.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }

  return { SHAPES: SHAPES, BY_ID: BY_ID, LENGTH_UNITS: LENGTH_UNITS, AREA_UNITS: AREA_UNITS, parseNumber: parseNumber, solve: solve, convertArea: convertArea, convertLength: convertLength, fmt: fmt, radical: radical, EPS: EPS };
});
