/* Elecmetric - Surface Area Engine (Volume & Capacity Calculator, Mode 02). UMD: window.SurfaceArea or require().
   Dimensions -> metres, areas computed, then converted with the SQUARED length factor. Face lists give per-face breakdown. */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.SurfaceArea = f(); })(this, function () {
  'use strict'; var PI = Math.PI, S3 = Math.sqrt(3);
  var LEN = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254, ft: 0.3048 };
  var AREA = { 'm²': 1, 'cm²': 1e-4, 'mm²': 1e-6, 'in²': 0.0254 * 0.0254, 'ft²': 0.3048 * 0.3048, 'yd²': 0.9144 * 0.9144 };
  function n(x) { return String(+x.toPrecision(10)); }
  function F(name, c, a, kind) { return { name: name, count: c, each: a, kind: kind }; } // kind: side | end
  function heron(a, b, c) { var s = (a + b + c) / 2; return Math.sqrt(s * (s - a) * (s - b) * (s - c)); }
  var SH = [
    { id: 'cube', name: 'Cube', d: [['a', 'Edge length a']], formula: 'S = 6a²', f: function (v) { return [F('Square faces', 6, v.a * v.a, 'side')]; } },
    { id: 'cuboid', name: 'Rectangular prism / cuboid', d: [['l', 'Length l'], ['w', 'Width w'], ['h', 'Height h']], formula: 'S = 2(lw + lh + wh)', f: function (v) { return [F('Top and bottom (l × w)', 2, v.l * v.w, 'end'), F('Long sides (l × h)', 2, v.l * v.h, 'side'), F('Short sides (w × h)', 2, v.w * v.h, 'side')]; } },
    { id: 'sphere', name: 'Sphere', d: [['r', 'Radius r']], formula: 'S = 4πr²', f: function (v) { return [F('Spherical surface', 1, 4 * PI * v.r * v.r, 'side')]; } },
    { id: 'hemisphere', name: 'Hemisphere (solid)', d: [['r', 'Radius r']], formula: 'S = 2πr² + πr² = 3πr²', f: function (v) { return [F('Curved dome', 1, 2 * PI * v.r * v.r, 'side'), F('Flat circular base', 1, PI * v.r * v.r, 'end')]; } },
    { id: 'cylinder', name: 'Cylinder (closed)', d: [['r', 'Radius r'], ['h', 'Height h']], formula: 'S = 2πrh + 2πr² = 2πr(r + h)', f: function (v) { return [F('Curved side', 1, 2 * PI * v.r * v.h, 'side'), F('Circular ends', 2, PI * v.r * v.r, 'end')]; } },
    { id: 'cone', name: 'Cone', d: [['r', 'Base radius r'], ['h', 'Height h']], formula: 'S = πr·l + πr²,  l = √(r² + h²)', f: function (v) { var l = Math.hypot(v.r, v.h); return [F('Curved side (slant l = ' + n(l) + ')', 1, PI * v.r * l, 'side'), F('Circular base', 1, PI * v.r * v.r, 'end')]; } },
    { id: 'frustum', name: 'Conical frustum', d: [['R', 'Bottom radius R'], ['r', 'Top radius r'], ['h', 'Height h']], formula: 'S = π(R + r)l + π(R² + r²),  l = √((R−r)² + h²)', f: function (v) { var l = Math.hypot(v.R - v.r, v.h); return [F('Curved side (slant l = ' + n(l) + ')', 1, PI * (v.R + v.r) * l, 'side'), F('Bottom disc', 1, PI * v.R * v.R, 'end'), F('Top disc', 1, PI * v.r * v.r, 'end')]; } },
    { id: 'sqpyramid', name: 'Square pyramid', d: [['a', 'Base edge a'], ['h', 'Height h']], formula: 'S = a² + 2a·s,  s = √(h² + a²/4)', f: function (v) { var s = Math.sqrt(v.h * v.h + v.a * v.a / 4); return [F('Triangular faces (slant s = ' + n(s) + ')', 4, v.a * s / 2, 'side'), F('Square base', 1, v.a * v.a, 'end')]; } },
    { id: 'triprism', name: 'Triangular prism', d: [['a', 'Triangle side a'], ['b', 'Triangle side b'], ['c', 'Triangle side c'], ['L', 'Length L']], formula: 'S = 2A + (a + b + c)L,  A by Heron', chk: function (v) { var s = [v.a, v.b, v.c].sort(function (x, y) { return x - y; }); return s[0] + s[1] > s[2] ? '' : 'The three sides do not form a triangle.'; }, f: function (v) { return [F('Triangular ends', 2, heron(v.a, v.b, v.c), 'end'), F('Rectangle (a × L)', 1, v.a * v.L, 'side'), F('Rectangle (b × L)', 1, v.b * v.L, 'side'), F('Rectangle (c × L)', 1, v.c * v.L, 'side')]; } },
    { id: 'ellipsoid', name: 'Ellipsoid (approximate)', d: [['a', 'Semi-axis a'], ['b', 'Semi-axis b'], ['c', 'Semi-axis c']], approx: true, formula: 'S ≈ 4π[(aᵖbᵖ + aᵖcᵖ + bᵖcᵖ)/3]^(1/p), p = 1.6075 (Thomsen, error < about 1.1%)', f: function (v) { var p = 1.6075; return [F('Ellipsoid surface (approximation)', 1, 4 * PI * Math.pow((Math.pow(v.a * v.b, p) + Math.pow(v.a * v.c, p) + Math.pow(v.b * v.c, p)) / 3, 1 / p), 'side')]; } },
    { id: 'capsule', name: 'Capsule', d: [['r', 'Radius r'], ['h', 'Cylindrical height h']], formula: 'S = 2πrh + 4πr²', f: function (v) { return [F('Cylindrical band', 1, 2 * PI * v.r * v.h, 'side'), F('Two hemispherical caps', 1, 4 * PI * v.r * v.r, 'side')]; } },
    { id: 'cap', name: 'Spherical cap', d: [['R', 'Sphere radius R'], ['h', 'Cap height h']], formula: 'S = 2πRh + πh(2R − h)', chk: function (v) { return v.h <= 2 * v.R ? '' : 'Cap height h cannot exceed 2R.'; }, f: function (v) { return [F('Curved cap', 1, 2 * PI * v.R * v.h, 'side'), F('Flat base disc', 1, PI * v.h * (2 * v.R - v.h), 'end')]; } },
    { id: 'tube', name: 'Hollow cylinder / pipe', d: [['D', 'Outer diameter OD'], ['d', 'Inner diameter ID'], ['L', 'Length L']], formula: 'S = π(D + d)L + 2·π(D² − d²)/4', chk: function (v) { return v.d < v.D ? '' : 'Inner diameter must be smaller than outer diameter.'; }, f: function (v) { return [F('Outer curved surface', 1, PI * v.D * v.L, 'side'), F('Inner (bore) curved surface', 1, PI * v.d * v.L, 'side'), F('Annular end faces', 2, PI * (v.D * v.D - v.d * v.d) / 4, 'end')]; } },
    { id: 'torus', name: 'Torus', d: [['R', 'Major radius R'], ['r', 'Tube radius r']], formula: 'S = 4π²Rr', chk: function (v) { return v.R > v.r ? '' : 'R must be greater than r.'; }, f: function (v) { return [F('Toroidal surface', 1, 4 * PI * PI * v.R * v.r, 'side')]; } },
    { id: 'tetra', name: 'Regular tetrahedron', d: [['a', 'Edge length a']], formula: 'S = √3·a²', f: function (v) { return [F('Equilateral triangles', 4, S3 / 4 * v.a * v.a, 'side')]; } },
    { id: 'octa', name: 'Regular octahedron', d: [['a', 'Edge length a']], formula: 'S = 2√3·a²', f: function (v) { return [F('Equilateral triangles', 8, S3 / 4 * v.a * v.a, 'side')]; } }
  ];
  function find(id) { for (var i = 0; i < SH.length; i++) if (SH[i].id === id) return SH[i]; return null; }
  function compute(id, dims, lenUnit, outUnit) {
    var sh = find(id); if (!sh) return { ok: false, error: 'Unknown shape.' };
    var fi = LEN[lenUnit], fo = LEN[outUnit || lenUnit]; if (!fi || !fo) return { ok: false, error: 'Unknown length unit.' };
    for (var i = 0; i < sh.d.length; i++) { var x = dims[sh.d[i][0]]; if (typeof x !== 'number' || !isFinite(x)) return { ok: false, error: sh.d[i][1] + ' must be a number.' }; if (!(x > 0)) return { ok: false, error: sh.d[i][1] + ' must be greater than zero.' }; }
    var e = sh.chk && sh.chk(dims); if (e) return { ok: false, error: e };
    var m = {}; sh.d.forEach(function (q) { m[q[0]] = dims[q[0]] * fi; });
    var faces = sh.f(m), shown = sh.f(dims), k = fo * fo, tot = 0, side = 0, end = 0;
    var rows = faces.map(function (q, j) { var a = q.each * q.count; tot += a; if (q.kind === 'side') side += a; else end += a; return { name: shown[j].name, count: q.count, each: q.each / k, total: a / k, kind: q.kind, pct: 0 }; });
    rows.forEach(function (q) { q.pct = q.total / (tot / k) * 100; });
    var conv = {}; Object.keys(AREA).forEach(function (u) { conv[u] = tot / AREA[u]; });
    return { ok: true, id: id, shape: sh.name, unit: outUnit || lenUnit, total: tot / k, lateral: side / k, ends: end / k, faces: rows, formula: sh.formula, approx: !!sh.approx, conv: conv, steps: shown.map(function (q) { return q.name + ': ' + (q.count > 1 ? q.count + ' × ' + n(q.each) + ' = ' : '') + n(q.each * q.count); }) };
  }
  return { SHAPES: SH, LEN: LEN, AREA: AREA, find: find, compute: compute, fmt: n };
});
