/* Elecmetric - 3D Geometry & Volume Engine (Volume & Capacity Calculator, Mode 01 + Mode 02 surface area).
   UMD: window.VolumeGeo or require(). Dimensions are converted to metres, computed, then volume is
   converted with the CUBIC factor and areas with the SQUARED factor (never the linear one). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.VolumeGeo = factory(); })(this, function () {
  'use strict';
  var PI = Math.PI, S2 = Math.sqrt(2), S3 = Math.sqrt(3);
  var LEN = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254, ft: 0.3048 };
  var CAP = { L: 0.001, mL: 1e-6, 'US gal': 0.003785411784, 'Imp gal': 0.00454609, 'ft³': 0.028316846592, 'in³': 1.6387064e-5, 'yd³': 0.764554857984, 'US fl oz': 2.95735295625e-5 };
  function n(x) { if (!isFinite(x)) return String(x); var s = (+x.toPrecision(10)).toString(); return s; }
  function heron(a, b, c) { var s = (a + b + c) / 2; return Math.sqrt(s * (s - a) * (s - b) * (s - c)); }
  function triOK(a, b, c) { return a + b > c && a + c > b && b + c > a; }
  // Each shape: d = dimension list, f(v) -> {V,S,L,B,steps,pi,piS,formula,extra}; pi/piS = power of pi if result is k*pi^p
  var SH = [
    { id: 'cube', name: 'Cube', d: [['a', 'Edge length a']], note: 'All edges equal.',
      f: function (v) { var a = v.a, V = a * a * a, S = 6 * a * a; return { V: V, S: S, L: 4 * a * a, B: a * a, formula: 'V = a³,  S = 6a²', steps: ['V = a³ = ' + n(a) + '³ = ' + n(V), 'S = 6a² = 6 × ' + n(a) + '² = ' + n(S)] }; } },
    { id: 'cuboid', name: 'Rectangular prism / cuboid', d: [['l', 'Length l'], ['w', 'Width w'], ['h', 'Height h']], note: 'Right rectangular box. Lateral area = four vertical faces.',
      f: function (v) { var V = v.l * v.w * v.h, S = 2 * (v.l * v.w + v.l * v.h + v.w * v.h); return { V: V, S: S, L: 2 * v.h * (v.l + v.w), B: v.l * v.w, formula: 'V = lwh,  S = 2(lw + lh + wh)', steps: ['V = l × w × h = ' + n(v.l) + ' × ' + n(v.w) + ' × ' + n(v.h) + ' = ' + n(V), 'S = 2(lw + lh + wh) = ' + n(S)] }; } },
    { id: 'sphere', name: 'Sphere', d: [['r', 'Radius r']], note: 'Curved area is the whole surface.',
      f: function (v) { var r = v.r, V = 4 / 3 * PI * r * r * r, S = 4 * PI * r * r; return { V: V, S: S, L: S, pi: 1, piS: 1, formula: 'V = (4/3)πr³,  S = 4πr²', steps: ['V = (4/3)π r³ = (4/3)π × ' + n(r) + '³ = ' + n(V), 'S = 4π r² = ' + n(S)] }; } },
    { id: 'hemisphere', name: 'Hemisphere', d: [['r', 'Radius r']], note: 'Solid half sphere. Total area includes the flat circular base.',
      f: function (v) { var r = v.r, V = 2 / 3 * PI * r * r * r, L = 2 * PI * r * r, B = PI * r * r; return { V: V, S: L + B, L: L, B: B, pi: 1, piS: 1, formula: 'V = (2/3)πr³,  S = 3πr² (incl. base)', steps: ['V = (2/3)π r³ = ' + n(V), 'Curved = 2π r² = ' + n(L), 'Base = π r² = ' + n(B), 'S = curved + base = 3π r² = ' + n(L + B)] }; } },
    { id: 'cylinder', name: 'Cylinder', d: [['r', 'Radius r'], ['h', 'Height h']], note: 'Right circular cylinder, closed at both ends.',
      f: function (v) { var V = PI * v.r * v.r * v.h, L = 2 * PI * v.r * v.h, B = PI * v.r * v.r; return { V: V, S: L + 2 * B, L: L, B: B, pi: 1, piS: 1, formula: 'V = πr²h,  S = 2πr(r + h)', steps: ['V = π r² h = π × ' + n(v.r) + '² × ' + n(v.h) + ' = ' + n(V), 'Curved = 2π r h = ' + n(L), 'Each end = π r² = ' + n(B), 'S = 2π r (r + h) = ' + n(L + 2 * B)] }; } },
    { id: 'cone', name: 'Cone', d: [['r', 'Base radius r'], ['h', 'Height h']], note: 'Right circular cone; slant height l = √(r² + h²).',
      f: function (v) { var l = Math.hypot(v.r, v.h), V = PI * v.r * v.r * v.h / 3, L = PI * v.r * l, B = PI * v.r * v.r; return { V: V, S: L + B, L: L, B: B, pi: 1, formula: 'V = (1/3)πr²h,  S = πr(r + l)', steps: ['V = (1/3)π r² h = ' + n(V), 'Slant l = √(r² + h²) = ' + n(l), 'Curved = π r l = ' + n(L), 'S = π r (r + l) = ' + n(L + B)] }; } },
    { id: 'frustum', name: 'Conical frustum', d: [['R', 'Bottom radius R'], ['r', 'Top radius r'], ['h', 'Height h']], note: 'Right circular frustum with parallel circular ends.',
      f: function (v) { var l = Math.hypot(v.R - v.r, v.h), V = PI * v.h / 3 * (v.R * v.R + v.R * v.r + v.r * v.r), L = PI * (v.R + v.r) * l, B = PI * v.R * v.R + PI * v.r * v.r; return { V: V, S: L + B, L: L, B: B, pi: 1, formula: 'V = (π h/3)(R² + Rr + r²),  S = π(R + r)l + π(R² + r²)', steps: ['V = (π h/3)(R² + R r + r²) = ' + n(V), 'Slant l = √((R−r)² + h²) = ' + n(l), 'Curved = π (R + r) l = ' + n(L), 'Ends = π R² + π r² = ' + n(B), 'S = ' + n(L + B)] }; } },
    { id: 'sqpyramid', name: 'Square pyramid', d: [['a', 'Base edge a'], ['h', 'Height h']], note: 'Right pyramid, apex above the centre of the square base.',
      f: function (v) { var s = Math.sqrt(v.h * v.h + v.a * v.a / 4), V = v.a * v.a * v.h / 3, L = 2 * v.a * s; return { V: V, S: L + v.a * v.a, L: L, B: v.a * v.a, formula: 'V = (1/3)a²h,  S = a² + 2a·s', steps: ['V = (1/3) a² h = ' + n(V), 'Face slant s = √(h² + a²/4) = ' + n(s), 'Lateral = 4 × (a s / 2) = ' + n(L), 'S = a² + lateral = ' + n(L + v.a * v.a)] }; } },
    { id: 'genpyramid', name: 'General pyramid (base area B)', d: [['B', 'Base area B (length²)'], ['h', 'Height h']], note: 'Any base shape. Base area is entered directly, so surface area is not defined.', nosa: true,
      f: function (v) { var V = v.B * v.h / 3; return { V: V, B: v.B, formula: 'V = (1/3)Bh', steps: ['V = (1/3) B h = ' + n(V)] }; } },
    { id: 'tripyramid', name: 'Triangular pyramid (any base triangle)', d: [['a', 'Base side a'], ['b', 'Base side b'], ['c', 'Base side c'], ['h', 'Height h']], note: 'Base area from Heron. Height is perpendicular to the base; surface area needs the apex position, so it is not given.', nosa: true,
      chk: function (v) { return triOK(v.a, v.b, v.c) ? '' : 'The three base sides do not form a triangle.'; },
      f: function (v) { var A = heron(v.a, v.b, v.c), V = A * v.h / 3; return { V: V, B: A, formula: 'V = (1/3)·A△·h', steps: ['Base area (Heron) = ' + n(A), 'V = (1/3) A h = ' + n(V)] }; } },
    { id: 'triprism', name: 'Triangular prism (three sides + length)', d: [['a', 'Triangle side a'], ['b', 'Triangle side b'], ['c', 'Triangle side c'], ['L', 'Prism length L']], note: 'Right prism. Lateral area = perimeter × length.',
      chk: function (v) { return triOK(v.a, v.b, v.c) ? '' : 'The three triangle sides do not form a triangle.'; },
      f: function (v) { var A = heron(v.a, v.b, v.c), P = v.a + v.b + v.c, V = A * v.L, L = P * v.L; return { V: V, S: 2 * A + L, L: L, B: A, formula: 'V = A△·L,  S = 2A△ + (a + b + c)L', steps: ['Triangle area (Heron) = ' + n(A), 'V = A × L = ' + n(V), 'Lateral = perimeter × L = ' + n(L), 'S = 2A + lateral = ' + n(2 * A + L)] }; } },
    { id: 'genprism', name: 'General prism (base area + perimeter)', d: [['B', 'Base area B (length²)'], ['P', 'Base perimeter P'], ['h', 'Height h']], note: 'Right prism of any base. Enter base area and perimeter.',
      f: function (v) { var V = v.B * v.h, L = v.P * v.h; return { V: V, S: 2 * v.B + L, L: L, B: v.B, formula: 'V = Bh,  S = 2B + Ph', steps: ['V = B h = ' + n(V), 'Lateral = P h = ' + n(L), 'S = 2B + P h = ' + n(2 * v.B + L)] }; } },
    { id: 'ellipsoid', name: 'Ellipsoid', d: [['a', 'Semi-axis a'], ['b', 'Semi-axis b'], ['c', 'Semi-axis c']], note: 'Surface area is APPROXIMATE (Knud Thomsen, p = 1.6075, error below about 1.1%); no elementary exact formula exists.', approxS: true,
      f: function (v) { var p = 1.6075, V = 4 / 3 * PI * v.a * v.b * v.c, S = 4 * PI * Math.pow((Math.pow(v.a * v.b, p) + Math.pow(v.a * v.c, p) + Math.pow(v.b * v.c, p)) / 3, 1 / p); return { V: V, S: S, L: S, pi: 1, formula: 'V = (4/3)πabc,  S ≈ 4π[(aᵖbᵖ + aᵖcᵖ + bᵖcᵖ)/3]^(1/p), p = 1.6075', steps: ['V = (4/3)π a b c = ' + n(V), 'S ≈ Thomsen approximation = ' + n(S)] }; } },
    { id: 'capsule', name: 'Capsule', d: [['r', 'Radius r'], ['h', 'Cylindrical height h']], note: 'Cylinder of height h with a hemisphere on each end (h excludes the end caps).',
      f: function (v) { var V = PI * v.r * v.r * v.h + 4 / 3 * PI * v.r * v.r * v.r, S = 2 * PI * v.r * v.h + 4 * PI * v.r * v.r; return { V: V, S: S, L: S, pi: 1, piS: 1, formula: 'V = πr²h + (4/3)πr³,  S = 2πrh + 4πr²', steps: ['Cylinder part = π r² h = ' + n(PI * v.r * v.r * v.h), 'Sphere part = (4/3)π r³ = ' + n(4 / 3 * PI * v.r * v.r * v.r), 'V = ' + n(V), 'S = 2π r h + 4π r² = ' + n(S)] }; } },
    { id: 'cap', name: 'Spherical cap', d: [['R', 'Sphere radius R'], ['h', 'Cap height h']], note: 'Needs h ≤ 2R. Total area = curved cap + flat base disc.',
      chk: function (v) { return v.h <= 2 * v.R ? '' : 'Cap height h cannot exceed the sphere diameter 2R.'; },
      f: function (v) { var a2 = v.h * (2 * v.R - v.h), V = PI * v.h * v.h * (3 * v.R - v.h) / 3, L = 2 * PI * v.R * v.h, B = PI * a2; return { V: V, S: L + B, L: L, B: B, pi: 1, formula: 'V = (1/3)πh²(3R − h),  curved = 2πRh,  base radius² = h(2R − h)', steps: ['V = (1/3)π h² (3R − h) = ' + n(V), 'Curved = 2π R h = ' + n(L), 'Base radius² = h(2R − h) = ' + n(a2) + ', base = ' + n(B), 'S = ' + n(L + B)] }; } },
    { id: 'tube', name: 'Hollow cylinder / tube', d: [['D', 'Outer diameter OD'], ['d', 'Inner diameter ID'], ['L', 'Length L']], note: 'V is the WALL MATERIAL. The bore (internal capacity) and the outer envelope are listed separately. Total area = outer + inner curved + two annular ends.',
      chk: function (v) { return v.d < v.D ? '' : 'Inner diameter must be smaller than outer diameter.'; },
      f: function (v) { var R = v.D / 2, r = v.d / 2, V = PI * v.L * (R * R - r * r), Lo = PI * v.D * v.L, Li = PI * v.d * v.L, Br = PI * (R * R - r * r); return { V: V, S: Lo + Li + 2 * Br, L: Lo + Li, B: Br, pi: 1, piS: 1, formula: 'V = πL(R² − r²),  S = π(D + d)L + 2π(R² − r²)', extra: [['Internal capacity (bore)', PI * r * r * v.L], ['Outer envelope volume', PI * R * R * v.L]], steps: ['R = OD/2 = ' + n(R) + ', r = ID/2 = ' + n(r), 'Wall material V = π L (R² − r²) = ' + n(V), 'Bore = π r² L = ' + n(PI * r * r * v.L), 'Outer curved + inner curved = ' + n(Lo + Li), 'Two annular ends = ' + n(2 * Br), 'S = ' + n(Lo + Li + 2 * Br)] }; } },
    { id: 'torus', name: 'Torus', d: [['R', 'Major radius R (centre to tube centre)'], ['r', 'Tube radius r']], note: 'Ring torus; needs R > r.',
      chk: function (v) { return v.R > v.r ? '' : 'Major radius R must be greater than tube radius r.'; },
      f: function (v) { var V = 2 * PI * PI * v.R * v.r * v.r, S = 4 * PI * PI * v.R * v.r; return { V: V, S: S, L: S, pi: 2, piS: 2, formula: 'V = 2π²Rr²,  S = 4π²Rr', steps: ['V = 2π² R r² = ' + n(V), 'S = 4π² R r = ' + n(S)] }; } },
    { id: 'tetra', name: 'Regular tetrahedron', d: [['a', 'Edge length a']], note: 'Four equilateral triangle faces.',
      f: function (v) { var V = Math.pow(v.a, 3) / (6 * S2), S = S3 * v.a * v.a; return { V: V, S: S, L: S, formula: 'V = a³/(6√2),  S = √3·a²', steps: ['V = a³ / (6√2) = ' + n(V), 'S = √3 a² = ' + n(S)] }; } },
    { id: 'octa', name: 'Regular octahedron', d: [['a', 'Edge length a']], note: 'Eight equilateral triangle faces.',
      f: function (v) { var V = S2 / 3 * Math.pow(v.a, 3), S = 2 * S3 * v.a * v.a; return { V: V, S: S, L: S, formula: 'V = (√2/3)a³,  S = 2√3·a²', steps: ['V = (√2/3) a³ = ' + n(V), 'S = 2√3 a² = ' + n(S)] }; } },
    { id: 'sqfrustum', name: 'Square pyramid frustum', d: [['A', 'Bottom edge A'], ['b', 'Top edge b'], ['h', 'Height h']], note: 'Right frustum with square ends. Volume formula equals (h/3)(B₁ + B₂ + √(B₁B₂)).',
      f: function (v) { var B1 = v.A * v.A, B2 = v.b * v.b, V = v.h / 3 * (B1 + B2 + v.A * v.b), s = Math.hypot(v.h, (v.A - v.b) / 2), L = 2 * (v.A + v.b) * s; return { V: V, S: L + B1 + B2, L: L, B: B1 + B2, formula: 'V = (h/3)(B₁ + B₂ + √(B₁B₂)),  S = 2(A + b)s + A² + b²', steps: ['B₁ = A² = ' + n(B1) + ', B₂ = b² = ' + n(B2), 'V = (h/3)(B₁ + B₂ + √(B₁B₂)) = ' + n(V), 'Face slant s = √(h² + ((A−b)/2)²) = ' + n(s), 'Lateral = 2(A + b) s = ' + n(L), 'S = ' + n(L + B1 + B2)] }; } }
  ];
  function find(id) { for (var i = 0; i < SH.length; i++) if (SH[i].id === id) return SH[i]; return null; }
  function validate(sh, v) {
    for (var i = 0; i < sh.d.length; i++) { var k = sh.d[i][0], x = v[k];
      if (typeof x !== 'number' || !isFinite(x)) return sh.d[i][1] + ' must be a number.';
      if (!(x > 0)) return sh.d[i][1] + ' must be greater than zero.'; }
    return sh.chk ? sh.chk(v) : '';
  }
  function piText(x, p) { if (!p) return ''; return n(x / Math.pow(PI, p)) + (p === 1 ? 'π' : 'π²'); }
  /* compute(id, dims, lenUnit, outUnit): dims in lenUnit; results in outUnit³ / outUnit². */
  function compute(id, dims, lenUnit, outUnit) {
    var sh = find(id); if (!sh) return { ok: false, error: 'Unknown shape.' };
    var fi = LEN[lenUnit], fo = LEN[outUnit || lenUnit]; if (!fi || !fo) return { ok: false, error: 'Unknown length unit.' };
    var err = validate(sh, dims); if (err) return { ok: false, error: err };
    var m = {}; sh.d.forEach(function (q) { m[q[0]] = dims[q[0]] * fi; });
    var isArea = /^(B|P)$/; // B (area) and P (length) entered by the user: scale with their own power
    sh.d.forEach(function (q) { if (q[0] === 'B') m.B = dims.B * fi * fi; });
    var r = sh.f(m), shown = sh.f(dims);
    var v3 = Math.pow(fo, 3), v2 = fo * fo;
    var out = { ok: true, shape: sh.name, id: id, unit: outUnit || lenUnit, V_m3: r.V, V: r.V / v3, hasSA: !!r.S, S: r.S == null ? null : r.S / v2, lateral: r.L == null ? null : r.L / v2, base: r.B == null ? null : r.B / v2, formula: r.formula, steps: shown.steps, note: sh.note, approxS: !!sh.approxS, exactV: piText(shown.V, shown.pi), exactS: shown.S != null ? piText(shown.S, shown.piS) : '', extra: (r.extra || []).map(function (e) { return [e[0], e[1] / v3]; }), capacity: {} };
    Object.keys(CAP).forEach(function (k) { out.capacity[k] = r.V / CAP[k]; });
    return out;
  }
  return { SHAPES: SH, LEN: LEN, CAP: CAP, find: find, compute: compute, validate: validate, fmt: n };
});
