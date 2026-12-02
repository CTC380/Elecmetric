/* Elecmetric Perimeter & Boundary Engine (Area Calculator, Mode 02). Shares units and number parsing with tools/area_engine.js.
   API: PERIM.solve(shapeId, values, opts) -> { ok, error?, perimM, parts:[{label,m}], steps, approx, warnings, formula }
        PERIM.solvePolygon(text, unit)      -> same, from "x, y" lines (closed boundary, last point joins the first)       */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./area_engine.js')); else root.PERIM = factory(root.AREA);
})(typeof self !== 'undefined' ? self : this, function (AREA) {
  'use strict';
  var PI = Math.PI, LU = AREA.LENGTH_UNITS, MAXV = 1e15;
  var L = function (id, label) { return { id: id, label: label, kind: 'len' }; }, G = function (id, label, hint) { return { id: id, label: label, kind: 'ang', hint: hint }; };
  var SHAPES = [
    { id: 'square', name: 'Square', formula: 'P = 4a', fields: [L('a', 'Side a')] },
    { id: 'rectangle', name: 'Rectangle', formula: 'P = 2(l + w)', fields: [L('l', 'Length l'), L('w', 'Width w')] },
    { id: 'triangle', name: 'Triangle (three sides)', formula: 'P = a + b + c', fields: [L('a', 'Side a'), L('b', 'Side b'), L('c', 'Side c')] },
    { id: 'right-triangle', name: 'Right triangle (two legs)', formula: 'P = a + b + √(a² + b²)', fields: [L('a', 'Leg a'), L('b', 'Leg b')] },
    { id: 'equilateral', name: 'Equilateral triangle', formula: 'P = 3a', fields: [L('a', 'Side a')] },
    { id: 'parallelogram', name: 'Parallelogram', formula: 'P = 2(b + s)', fields: [L('b', 'Base b'), L('s', 'Slanted side s')] },
    { id: 'trapezoid', name: 'Trapezoid', formula: 'P = a + b + c + d', fields: [L('a', 'Base a'), L('b', 'Base b'), L('c', 'Leg c'), L('d', 'Leg d')] },
    { id: 'rhombus', name: 'Rhombus (side or diagonals)', formula: 'P = 4s = 2√(d₁² + d₂²)', fields: [L('s', 'Side s (or leave blank and enter both diagonals)'), L('d1', 'Diagonal d₁'), L('d2', 'Diagonal d₂')], optional: ['s', 'd1', 'd2'] },
    { id: 'kite', name: 'Kite', formula: 'P = 2(a + b)', fields: [L('a', 'Short side a'), L('b', 'Long side b')] },
    { id: 'polygon', name: 'Regular polygon', formula: 'P = n s', fields: [{ id: 'n', label: 'Number of sides n', kind: 'int' }, L('s', 'Side length s')] },
    { id: 'circle', name: 'Circle (circumference)', formula: 'C = 2π r', fields: [L('r', 'Radius r')] },
    { id: 'semicircle', name: 'Semicircle', formula: 'P = π r + 2r', fields: [L('r', 'Radius r')] },
    { id: 'quarter', name: 'Quarter circle', formula: 'P = ½ π r + 2r', fields: [L('r', 'Radius r')] },
    { id: 'sector', name: 'Sector', formula: 'P = r θ + 2r', fields: [L('r', 'Radius r'), G('t', 'Central angle θ', 'Greater than 0, up to 360° (2π rad)')] },
    { id: 'segment', name: 'Circular segment', formula: 'P = r θ + 2r sin(θ/2)', fields: [L('r', 'Radius r'), G('t', 'Central angle θ', 'Greater than 0 and less than 360° (2π rad)')] },
    { id: 'annulus', name: 'Annulus (ring)', formula: 'P = 2π (R + r)', fields: [L('R', 'Outer radius R'), L('r', 'Inner radius r')] },
    { id: 'ellipse', name: 'Ellipse (approximate)', formula: 'P ≈ π(a + b)(1 + 3h / (10 + √(4 − 3h))), h = ((a − b)/(a + b))²', fields: [L('a', 'Semi-major axis a'), L('b', 'Semi-minor axis b')] }
  ];
  var BY = {}; SHAPES.forEach(function (s) { BY[s.id] = s; });
  var fail = function (m) { return { ok: false, error: m }; }, trim = function (x) { return String(parseFloat(x.toPrecision(12))); };

  function ellipseP(a, b) { var h = Math.pow((a - b) / (a + b), 2); return { r1: PI * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))), r0: PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) }; }

  function solve(id, values, opts) {
    opts = opts || {}; var sh = BY[id], units = opts.units || {}, du = opts.unit || 'm', ang = opts.angle === 'rad' ? 'rad' : 'deg';
    if (!sh) return fail('Unknown shape.');
    var v = {}, shown = {}, i, f, raw, th = null, thE = null;
    for (i = 0; i < sh.fields.length; i++) {
      f = sh.fields[i]; raw = values[f.id];
      var optional = sh.optional && sh.optional.indexOf(f.id) >= 0, name = f.label.replace(/ \(.*$/, '');
      if (raw === undefined || raw === null || raw === '') { if (optional) continue; return fail('Enter ' + name + '.'); }
      if (typeof raw === 'string') raw = AREA.parseNumber(raw);
      if (typeof raw !== 'number' || !isFinite(raw)) return fail(name + ' is not a number. Use digits, a decimal, or a fraction such as 3/4.');
      if (raw <= 0) return fail(name + ' must be greater than zero.'); if (raw > MAXV) return fail(name + ' is too large.');
      if (f.kind === 'int') { if (Math.abs(raw - Math.round(raw)) > 1e-9 || raw < 3 || raw > 1000) return fail('The number of sides must be a whole number from 3 to 1000.'); v[f.id] = Math.round(raw); shown[f.id] = String(v[f.id]); }
      else if (f.kind === 'ang') { thE = raw; th = ang === 'deg' ? raw * PI / 180 : raw; }
      else { var u = units[f.id] || du; if (!LU[u]) return fail('Unknown length unit.'); v[f.id] = raw * LU[u].m; shown[f.id] = trim(raw) + ' ' + u; }
    }
    var r = { ok: true, shape: sh, id: id, parts: [], steps: [], approx: false, warnings: [], formula: sh.formula }, P, a, b, c, ok;
    var S = function (k) { return shown[k]; }, part = function (label, m) { r.parts.push({ label: label, m: m }); };
    switch (id) {
      case 'square': P = 4 * v.a; part('4 sides', P); r.steps.push('P = 4a = 4 × ' + S('a')); break;
      case 'rectangle': P = 2 * (v.l + v.w); part('2 × length', 2 * v.l); part('2 × width', 2 * v.w); r.steps.push('P = 2(l + w) = 2 × (' + S('l') + ' + ' + S('w') + ')'); break;
      case 'triangle': a = v.a; b = v.b; c = v.c;
        if (!(a + b > c * (1 + 1e-12) && a + c > b * (1 + 1e-12) && b + c > a * (1 + 1e-12))) return fail('These three sides cannot form a triangle. Each side must be shorter than the sum of the other two.');
        P = a + b + c; part('side a', a); part('side b', b); part('side c', c); r.steps.push('P = a + b + c = ' + S('a') + ' + ' + S('b') + ' + ' + S('c')); break;
      case 'right-triangle': { var hy = Math.hypot(v.a, v.b); P = v.a + v.b + hy; part('leg a', v.a); part('leg b', v.b); part('hypotenuse', hy); r.steps.push('Hypotenuse = √(a² + b²)'); r.steps.push('P = a + b + hypotenuse'); break; }
      case 'equilateral': P = 3 * v.a; part('3 sides', P); r.steps.push('P = 3a = 3 × ' + S('a')); break;
      case 'parallelogram': P = 2 * (v.b + v.s); part('2 × base', 2 * v.b); part('2 × slanted side', 2 * v.s); r.steps.push('P = 2(b + s) = 2 × (' + S('b') + ' + ' + S('s') + ')'); break;
      case 'trapezoid': a = v.a; b = v.b; c = v.c; var d = v.d, df = Math.abs(a - b);
        if (df > 0 && !(df < c + d && Math.abs(c - d) < df)) return fail('These sides cannot close a trapezoid. The difference of the bases must be shorter than c + d and longer than the difference of the legs.');
        if (df === 0 && Math.abs(c - d) > 0) r.warnings.push('Equal bases make a parallelogram, so the two legs are normally equal.');
        P = a + b + c + d; part('base a', a); part('base b', b); part('leg c', c); part('leg d', d); r.steps.push('P = a + b + c + d = ' + S('a') + ' + ' + S('b') + ' + ' + S('c') + ' + ' + S('d')); break;
      case 'rhombus': {
        var s = v.s; if (s === undefined) { if (v.d1 === undefined || v.d2 === undefined) return fail('Enter the side s, or both diagonals d₁ and d₂.'); s = 0.5 * Math.hypot(v.d1, v.d2); r.steps.push('Side = ½√(d₁² + d₂²)'); }
        else if (v.d1 !== undefined && v.d2 !== undefined && Math.abs(0.5 * Math.hypot(v.d1, v.d2) - s) > 1e-7 * s) return fail('The side and the diagonals do not agree. Enter the side alone, or the two diagonals alone.');
        else if (v.d1 !== undefined || v.d2 !== undefined) { if (v.d1 === undefined || v.d2 === undefined) { var one = v.d1 !== undefined ? v.d1 : v.d2; if (one >= 2 * s * (1 + 1e-12)) return fail('A diagonal of a rhombus is shorter than twice its side.'); } }
        P = 4 * s; part('4 equal sides', P); r.steps.push('P = 4s'); break; }
      case 'kite': P = 2 * (v.a + v.b); part('2 × short side', 2 * v.a); part('2 × long side', 2 * v.b); r.steps.push('P = 2(a + b) = 2 × (' + S('a') + ' + ' + S('b') + ')'); break;
      case 'polygon': P = v.n * v.s; part(v.n + ' sides', P); r.steps.push('P = n s = ' + v.n + ' × ' + S('s')); break;
      case 'circle': P = 2 * PI * v.r; part('circumference', P); r.steps.push('C = 2π r = 2π × ' + S('r')); r.exact = trim(2 * (v.r / LU[(units.r || du)].m)) + 'π ' + (units.r || du); break;
      case 'semicircle': P = PI * v.r + 2 * v.r; part('arc π r', PI * v.r); part('diameter 2r', 2 * v.r); r.steps.push('Arc = π r'); r.steps.push('Diameter = 2r'); r.steps.push('P = arc + diameter'); break;
      case 'quarter': P = 0.5 * PI * v.r + 2 * v.r; part('arc ½ π r', 0.5 * PI * v.r); part('2 radii', 2 * v.r); r.steps.push('Arc = ½ π r'); r.steps.push('P = arc + 2r'); break;
      case 'sector': if (!(thE > 0 && (ang === 'deg' ? thE <= 360 : thE <= 2 * PI + 1e-12))) return fail('The central angle must be greater than 0 and at most ' + (ang === 'deg' ? '360°' : '2π radians (about 6.28319)') + '.');
        P = v.r * th + 2 * v.r; part('arc r θ', v.r * th); part('2 radii', 2 * v.r); r.steps.push('Arc = r θ, with θ = ' + trim(th) + ' rad'); r.steps.push('P = arc + 2r'); break;
      case 'segment': if (!(thE > 0 && (ang === 'deg' ? thE < 360 : thE < 2 * PI - 1e-12))) return fail('The central angle must be greater than 0 and less than ' + (ang === 'deg' ? '360°' : '2π radians (about 6.28319)') + '.');
        var ch = 2 * v.r * Math.sin(th / 2); P = v.r * th + ch; part('arc r θ', v.r * th); part('chord 2r sin(θ/2)', ch); r.steps.push('Arc = r θ, with θ = ' + trim(th) + ' rad'); r.steps.push('Chord = 2r sin(θ / 2)'); r.steps.push('P = arc + chord'); break;
      case 'annulus': if (!(v.R > v.r * (1 + 1e-12))) return fail('The outer radius R must be greater than the inner radius r.');
        P = 2 * PI * (v.R + v.r); part('outer circumference', 2 * PI * v.R); part('inner circumference', 2 * PI * v.r); r.steps.push('Outer = 2π R'); r.steps.push('Inner = 2π r'); r.steps.push('P = outer + inner'); break;
      case 'ellipse': { var e = ellipseP(v.a, v.b); P = e.r1; r.approx = true; part('Ramanujan II (used)', e.r1); r.compare = { ramanujan1: e.r0, ramanujan2: e.r1 };
        r.steps.push('h = ((a − b)/(a + b))² = ' + trim(Math.pow((v.a - v.b) / (v.a + v.b), 2))); r.steps.push('P ≈ π(a + b)(1 + 3h / (10 + √(4 − 3h)))'); r.steps.push('Ramanujan’s first approximation, for comparison: ' + trim(e.r0 / LU[du].m) + ' ' + du); break; }
    }
    r.perimM = P; if (!isFinite(P) || P <= 0) return fail('The result is not a valid perimeter. Check the dimensions.'); return r;
  }

  /* closed boundary from coordinates; one "x, y" pair per line (comma, space, tab or semicolon) */
  function segInt(p, q, r, s) { function o(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); } var d1 = o(p, q, r), d2 = o(p, q, s), d3 = o(r, s, p), d4 = o(r, s, q); return ((d1 > 0) !== (d2 > 0)) && d1 !== 0 && d2 !== 0 && ((d3 > 0) !== (d4 > 0)) && d3 !== 0 && d4 !== 0; }
  function solvePolygon(text, unit) {
    unit = unit || 'm'; if (!LU[unit]) return fail('Unknown length unit.');
    var lines = String(text || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return s && s[0] !== '#'; }), pts = [], i;
    if (lines.length > 5000) return fail('At most 5,000 points are supported.');
    for (i = 0; i < lines.length; i++) {
      var t = lines[i].split(/[,;\t ]+/).filter(Boolean); if (t.length === 3 && /^[A-Za-z]\w*$/.test(t[0])) t.shift();
      if (t.length !== 2) return fail('Line ' + (i + 1) + ' needs two numbers, x and y.');
      var x = AREA.parseNumber(t[0]), y = AREA.parseNumber(t[1]); if (!isFinite(x) || !isFinite(y)) return fail('Line ' + (i + 1) + ' has a value that is not a number.');
      if (Math.abs(x) > MAXV || Math.abs(y) > MAXV) return fail('Line ' + (i + 1) + ' is too large.'); pts.push([x, y]);
    }
    var r = { ok: true, id: 'coords', shape: { name: 'Boundary from coordinates' }, parts: [], steps: [], approx: false, warnings: [], formula: 'P = Σ √((xᵢ₊₁ − xᵢ)² + (yᵢ₊₁ − yᵢ)²), last point joined to the first' };
    if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) { pts.pop(); r.warnings.push('The last point repeats the first, so it was treated as the closing point.'); }
    if (pts.length < 3) return fail('A closed boundary needs at least 3 different points.');
    var k = LU[unit].m, n = pts.length, P = 0, j;
    for (i = 0; i < n; i++) { j = (i + 1) % n; var dl = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) * k; if (dl === 0) return fail('Points ' + (i + 1) + ' and ' + (j + 1) + ' are the same, so one edge has no length.'); P += dl; if (n <= 12) r.parts.push({ label: 'edge ' + (i + 1) + ' → ' + (j + 1), m: dl }); }
    if (n > 12) r.parts.push({ label: n + ' edges', m: P });
    var crossing = false; for (i = 0; i < n && !crossing; i++) for (j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segInt(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) { crossing = true; break; } }
    if (crossing) r.warnings.push('The boundary crosses itself. The perimeter is the total length of all edges, but check the point order if you meant a simple outline.');
    r.points = n; r.perimM = P; r.steps.push(n + ' points, ' + n + ' edges, the last point joined to the first'); r.steps.push('Each edge length = √(Δx² + Δy²), added up'); return r;
  }
  return { SHAPES: SHAPES, BY_ID: BY, solve: solve, solvePolygon: solvePolygon };
});
