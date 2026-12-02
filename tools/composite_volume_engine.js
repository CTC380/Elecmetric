/* Elecmetric - Composite Solid Volume Engine (Volume & Capacity Calculator, Mode 05). UMD: window.CompositeVolume or require().
   V_total = V(union of added solids) - V(removed solids that actually cut material). Overlaps are NEVER double counted: the engine integrates the true
   net cross-sectional area along a common vertical axis (exact between breakpoints, 3-point Gauss-Legendre on piecewise quadratics).
   Scope: all components share one vertical axis and are centred on it. A composite is either ROUND (cylinder, cone, frustum, sphere, hemisphere:
   disc cross-sections) or RECTANGULAR (cuboid, pyramid, rectangular frustum: centred rectangles). Round and rectangular parts cannot be mixed. */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.CompositeVolume = f(); })(this, function () {
  'use strict'; var PI = Math.PI;
  var LEN = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254, ft: 0.3048 };
  var VOL = { 'L': 0.001, 'mL': 1e-6, 'm³': 1, 'cm³': 1e-6, 'US gal': 0.003785411784, 'Imp gal': 0.00454609, 'ft³': 0.028316846592, 'in³': 1.6387064e-5 };
  var TYPES = {
    cyl: { fam: 'round', name: 'Cylinder', d: [['D', 'Diameter D'], ['h', 'Height h']] },
    cone: { fam: 'round', name: 'Cone', d: [['D', 'Base diameter D'], ['h', 'Height h']], flip: 'Apex down' },
    frustum: { fam: 'round', name: 'Conical frustum', d: [['D', 'Bottom diameter D'], ['d', 'Top diameter d'], ['h', 'Height h']], flip: 'Swap ends (larger end on top)' },
    sphere: { fam: 'round', name: 'Sphere', d: [['D', 'Diameter D']] },
    hemi: { fam: 'round', name: 'Hemisphere', d: [['D', 'Diameter D']], flip: 'Dome down' },
    cub: { fam: 'rect', name: 'Rectangular block (cuboid)', d: [['w', 'Width w'], ['d', 'Depth d'], ['h', 'Height h']] },
    pyr: { fam: 'rect', name: 'Rectangular pyramid', d: [['w', 'Base width w'], ['d', 'Base depth d'], ['h', 'Height h']], flip: 'Apex down' },
    rfr: { fam: 'rect', name: 'Rectangular frustum', d: [['w', 'Bottom width w'], ['d', 'Bottom depth d'], ['w2', 'Top width'], ['d2', 'Top depth'], ['h', 'Height h']], flip: 'Swap ends' }
  };
  function conv(m3) { var o = {}; Object.keys(VOL).forEach(function (k) { o[k] = m3 / VOL[k]; }); return o; }
  function heightOf(type, p) { if (type === 'sphere') return p.D; if (type === 'hemi') return p.D / 2; return p.h; }
  // ---- profiles (SI metres) ----
  function lin(a, b, zs, h) { var q = (b - a) / h; return { p: a - q * zs, q: q }; }              // value = p + q z, a at zs, b at zs+h
  function sq(l) { return [l.p * l.p, 2 * l.p * l.q, l.q * l.q]; }
  function profile(pt, f) {
    var T = TYPES[pt.type], p = {}, i; T.d.forEach(function (x) { p[x[0]] = pt[x[0]] * f; }); var zs = pt.z0 * f, flip = !!pt.flip, h = heightOf(pt.type, p), ze = zs + h, o = { fam: T.fam, op: pt.op, zs: zs, ze: ze };
    if (pt.type === 'cyl') o.c = [p.D * p.D / 4, 0, 0];
    else if (pt.type === 'cone') o.c = sq(flip ? lin(0, p.D / 2, zs, h) : lin(p.D / 2, 0, zs, h));
    else if (pt.type === 'frustum') o.c = sq(flip ? lin(p.d / 2, p.D / 2, zs, h) : lin(p.D / 2, p.d / 2, zs, h));
    else if (pt.type === 'sphere') { var R = p.D / 2, zc = zs + R; o.c = [R * R - zc * zc, 2 * zc, -1]; }
    else if (pt.type === 'hemi') { var R2 = p.D / 2, zc2 = flip ? ze : zs; o.c = [R2 * R2 - zc2 * zc2, 2 * zc2, -1]; }
    else if (pt.type === 'cub') { o.w = { p: p.w / 2, q: 0 }; o.dd = { p: p.d / 2, q: 0 }; }
    else if (pt.type === 'pyr') { o.w = flip ? lin(0, p.w / 2, zs, h) : lin(p.w / 2, 0, zs, h); o.dd = flip ? lin(0, p.d / 2, zs, h) : lin(p.d / 2, 0, zs, h); }
    else if (pt.type === 'rfr') { o.w = flip ? lin(p.w2 / 2, p.w / 2, zs, h) : lin(p.w / 2, p.w2 / 2, zs, h); o.dd = flip ? lin(p.d2 / 2, p.d / 2, zs, h) : lin(p.d / 2, p.d2 / 2, zs, h); }
    return o;
  }
  function active(o, z) { return z > o.zs && z < o.ze; }
  function r2(o, z) { return Math.max(0, o.c[0] + o.c[1] * z + o.c[2] * z * z); }
  function area(P, z) {
    var fam = P[0].fam, i, a, s;
    if (fam === 'round') { a = 0; s = 0; for (i = 0; i < P.length; i++) { if (!active(P[i], z)) continue; var v = r2(P[i], z); if (P[i].op === 'sub') { if (v > s) s = v; } else if (v > a) a = v; } return PI * Math.max(0, a - s); }
    var ws = [], R = []; for (i = 0; i < P.length; i++) { if (!active(P[i], z)) continue; var w = Math.max(0, P[i].w.p + P[i].w.q * z), d = Math.max(0, P[i].dd.p + P[i].dd.q * z); R.push([w, d, P[i].op === 'sub']); ws.push(w); }
    ws.sort(function (x, y) { return x - y; }); var prev = 0, A = 0;
    for (i = 0; i < ws.length; i++) { var wk = ws[i]; if (wk <= prev) continue; var ha = 0, hs = 0; R.forEach(function (q) { if (q[0] >= wk - 1e-300) { if (q[2]) hs = Math.max(hs, q[1]); else ha = Math.max(ha, q[1]); } }); A += 4 * (wk - prev) * Math.max(0, ha - hs); prev = wk; }
    return A;
  }
  function roots(a, b, c, lo, hi, out) {
    var sc = Math.max(Math.abs(a), Math.abs(b), Math.abs(c)); if (sc === 0) return;
    function add(z) { if (isFinite(z) && z > lo && z < hi) out.push(z); }
    if (Math.abs(a) <= 1e-12 * sc) { if (Math.abs(b) > 1e-14 * sc) add(-c / b); return; }
    var D = b * b - 4 * a * c; if (D < 0) return; var s = Math.sqrt(D); add((-b + s) / (2 * a)); add((-b - s) / (2 * a));
  }
  function integrate(P) {
    if (!P.length) return 0; var lo = Infinity, hi = -Infinity, i, j, k, bp = []; P.forEach(function (o) { lo = Math.min(lo, o.zs); hi = Math.max(hi, o.ze); bp.push(o.zs, o.ze); });
    if (P[0].fam === 'round') { for (i = 0; i < P.length; i++) for (j = i + 1; j < P.length; j++) roots(P[i].c[2] - P[j].c[2], P[i].c[1] - P[j].c[1], P[i].c[0] - P[j].c[0], lo, hi, bp); }
    else { var F = []; P.forEach(function (o) { F.push(o.w, o.dd); }); for (i = 0; i < F.length; i++) for (j = i + 1; j < F.length; j++) roots(0, F[i].q - F[j].q, F[i].p - F[j].p, lo, hi, bp); }
    bp.sort(function (x, y) { return x - y; }); var V = 0, g = Math.sqrt(0.6), nodes = [-g, 0, g], wts = [5 / 9, 8 / 9, 5 / 9];
    for (k = 0; k < bp.length - 1; k++) { var a = bp[k], b = bp[k + 1]; if (b - a <= 1e-15 * Math.max(1, Math.abs(b))) continue; var m = (a + b) / 2, hf = (b - a) / 2, s = 0; for (i = 0; i < 3; i++) s += wts[i] * area(P, m + nodes[i] * hf); V += s * hf; }
    return V;
  }
  function validate(parts, unit) {
    if (!LEN[unit]) return 'Unknown length unit.'; if (!parts || !parts.length) return 'Add at least one component.'; if (parts.length > 12) return 'At most 12 components.';
    var fam = null, nAdd = 0;
    for (var i = 0; i < parts.length; i++) { var pt = parts[i], T = TYPES[pt.type], n = 'Component ' + (i + 1) + ' (' + (T ? T.name : '?') + ')'; if (!T) return n + ': unknown type.'; if (pt.op !== 'add' && pt.op !== 'sub') return n + ': operation must be add or subtract.';
      for (var j = 0; j < T.d.length; j++) { var v = pt[T.d[j][0]]; if (typeof v !== 'number' || !isFinite(v) || v <= 0) return n + ': ' + T.d[j][1] + ' must be a number greater than zero.'; }
      if (typeof pt.z0 !== 'number' || !isFinite(pt.z0)) return n + ': start height must be a number.'; if (pt.op === 'add') nAdd++; if (fam && fam !== T.fam) return 'Round solids (cylinder, cone, frustum, sphere, hemisphere) and rectangular solids (block, pyramid, rectangular frustum) cannot be mixed in one composite, because their overlap cannot be computed exactly. Build them as separate composites.'; fam = T.fam; }
    if (!nAdd) return 'Add at least one solid component (not only subtractions).'; return '';
  }
  function compute(parts, unit) {
    var e = validate(parts, unit); if (e) return { ok: false, error: e }; var f = LEN[unit], P = parts.map(function (p) { return profile(p, f); });
    var adds = P.filter(function (o) { return o.op === 'add'; }), unionAdd = integrate(adds), total = integrate(P), sumAdd = 0, sumSub = 0;
    var rows = P.map(function (o, i) { var alone = integrate([Object.assign({}, o, { op: 'add' })]); if (o.op === 'add') sumAdd += alone; else sumSub += alone; var before = i ? integrate(P.slice(0, i)) : 0, after = integrate(P.slice(0, i + 1)); return { index: i + 1, name: parts[i].name || (TYPES[parts[i].type].name + ' ' + (i + 1)), type: parts[i].type, op: parts[i].op, standalone: alone, effect: after - before, zStart: o.zs / f, zEnd: o.ze / f }; });
    var overlap = Math.max(0, sumAdd - unionAdd), cut = Math.max(0, unionAdd - total), ignored = Math.max(0, sumSub - cut), tol = 1e-9 * Math.max(sumAdd, 1e-30), warnings = [];
    if (overlap > tol) warnings.push('Added components overlap. Shared volume of ' + (overlap / VOL['L']).toPrecision(6) + ' L is counted once, not twice.');
    if (ignored > tol) warnings.push('Part of the subtracted volume (' + (ignored / VOL['L']).toPrecision(6) + ' L) lies outside the solid or overlaps another cut, so it removes no material.');
    if (total <= tol) warnings.push('The subtractions remove the whole solid.');
    var zmin = Math.min.apply(null, adds.map(function (o) { return o.zs; })), zmax = Math.max.apply(null, adds.map(function (o) { return o.ze; }));
    return { ok: true, family: P[0].fam, total: total, unionAdded: unionAdd, sumAdded: sumAdd, sumSubtracted: sumSub, overlap: overlap, effectiveCut: cut, ignoredCut: ignored, rows: rows, warnings: warnings, height: (zmax - zmin) / f, zMin: zmin / f, conv: conv(total), unit: unit };
  }
  var PRESETS = [
    { id: 'capsule', name: 'Cylinder with hemispherical ends', unit: 'mm', parts: [{ type: 'hemi', op: 'add', D: 100, z0: 0, flip: true, name: 'Bottom hemisphere' }, { type: 'cyl', op: 'add', D: 100, h: 300, z0: 50, name: 'Cylinder body' }, { type: 'hemi', op: 'add', D: 100, z0: 350, name: 'Top hemisphere' }] },
    { id: 'prismpyr', name: 'Rectangular prism with pyramid top', unit: 'mm', parts: [{ type: 'cub', op: 'add', w: 200, d: 150, h: 100, z0: 0, name: 'Prism' }, { type: 'pyr', op: 'add', w: 200, d: 150, h: 60, z0: 100, name: 'Pyramid top' }] },
    { id: 'cylcone', name: 'Cylinder with conical top', unit: 'mm', parts: [{ type: 'cyl', op: 'add', D: 100, h: 200, z0: 0, name: 'Cylinder' }, { type: 'cone', op: 'add', D: 100, h: 80, z0: 200, name: 'Conical top' }] },
    { id: 'tank', name: 'Tank with cylindrical body and conical bottom', unit: 'mm', parts: [{ type: 'cone', op: 'add', D: 1000, h: 400, z0: 0, flip: true, name: 'Conical bottom' }, { type: 'cyl', op: 'add', D: 1000, h: 1000, z0: 400, name: 'Cylindrical body' }] },
    { id: 'capped', name: 'Hollow cylinder with solid end caps', unit: 'mm', parts: [{ type: 'cyl', op: 'add', D: 100, h: 300, z0: 0, name: 'Solid cylinder' }, { type: 'cyl', op: 'sub', D: 80, h: 280, z0: 10, name: 'Internal cavity' }] },
    { id: 'steps', name: 'Multiple connected rectangular sections', unit: 'mm', parts: [{ type: 'cub', op: 'add', w: 300, d: 200, h: 100, z0: 0, name: 'Lower section' }, { type: 'cub', op: 'add', w: 200, d: 150, h: 100, z0: 100, name: 'Middle section' }, { type: 'cub', op: 'add', w: 100, d: 100, h: 100, z0: 200, name: 'Upper section' }] }
  ];
  return { TYPES: TYPES, LEN: LEN, VOL: VOL, PRESETS: PRESETS, heightOf: heightOf, validate: validate, compute: compute };
});
