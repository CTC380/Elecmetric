/* Elecmetric - Tank Volume & Partial Fill Engine (Volume & Capacity Calculator, Mode 03). UMD: window.TankVolume or require().
   All geometry is computed in metres / m³. Level is always measured from the lowest internal point of the tank.
   Horizontal tanks use circular-segment (or elliptical-segment) area, not a linear height ratio. Level-from-volume uses bisection on the monotone V(h). */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.TankVolume = f(); })(this, function () {
  'use strict'; var PI = Math.PI;
  var LEN = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254, ft: 0.3048 };
  var VOL = { 'L': 0.001, 'kL': 1, 'm³': 1, 'US gal': 0.003785411784, 'Imp gal': 0.00454609, 'ft³': 0.028316846592 };
  VOL.kL = 1; VOL['L'] = 0.001;
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function seg(R, h) { h = clamp(h, 0, 2 * R); if (h <= 0) return 0; if (h >= 2 * R) return PI * R * R; return R * R * Math.acos((R - h) / R) - (R - h) * Math.sqrt(2 * R * h - h * h); } // circular segment area
  function cap(R, h) { h = clamp(h, 0, 2 * R); return PI * h * h * (3 * R - h) / 3; } // sphere partial volume, depth h
  var T = [
    { id: 'vcyl', name: 'Vertical cylindrical tank', adv: false, d: [['D', 'Internal diameter D'], ['H', 'Internal height H']], note: 'Flat bottom. V = πr²h.',
      m: function (v) { var R = v.D / 2; return { H: v.H, V: function (h) { return PI * R * R * clamp(h, 0, v.H); } }; }, formula: 'V = π r² h' },
    { id: 'hcyl', name: 'Horizontal cylindrical tank', adv: false, d: [['D', 'Internal diameter D'], ['L', 'Internal length L']], note: 'Flat ends. Uses circular-segment area.',
      m: function (v) { var R = v.D / 2; return { H: v.D, V: function (h) { return v.L * seg(R, h); } }; }, formula: 'V = L [ R² cos⁻¹((R − h)/R) − (R − h)√(2Rh − h²) ]' },
    { id: 'rect', name: 'Rectangular tank', adv: false, d: [['L', 'Internal length L'], ['W', 'Internal width W'], ['H', 'Internal height H']], note: 'V = L W h.',
      m: function (v) { return { H: v.H, V: function (h) { return v.L * v.W * clamp(h, 0, v.H); } }; }, formula: 'V = L W h' },
    { id: 'conebot', name: 'Vertical tank with conical bottom', adv: true, d: [['D', 'Internal diameter D'], ['Hc', 'Cylindrical height Hc'], ['Hk', 'Cone height Hk']], note: 'Cone apex at the bottom. Level is measured from the apex. Total height = Hc + Hk.',
      m: function (v) { var R = v.D / 2, H = v.Hc + v.Hk, kone = PI * R * R * v.Hk / 3; return { H: H, V: function (h) { h = clamp(h, 0, H); return h <= v.Hk ? PI / 3 * Math.pow(R / v.Hk, 2) * h * h * h : kone + PI * R * R * (h - v.Hk); } }; }, formula: 'h ≤ Hk: V = (π/3)(R/Hk)² h³;  h > Hk: V = (π/3)R²Hk + πR²(h − Hk)' },
    { id: 'hemiH', name: 'Horizontal cylinder with hemispherical ends', adv: true, d: [['D', 'Internal diameter D'], ['L', 'Cylindrical length L (between ends)']], note: 'L excludes the two hemispherical ends. Overall length = L + D.',
      m: function (v) { var R = v.D / 2; return { H: v.D, V: function (h) { return v.L * seg(R, h) + cap(R, h); } }; }, formula: 'V = L·A(h) + π h²(3R − h)/3  (ends together = one sphere)' },
    { id: 'capsuleV', name: 'Vertical capsule tank', adv: true, d: [['D', 'Internal diameter D'], ['Lc', 'Straight cylindrical section Lc']], note: 'Hemispherical top and bottom. Total height = Lc + D.',
      m: function (v) { var R = v.D / 2, H = v.Lc + v.D, tot = PI * R * R * v.Lc + 4 / 3 * PI * R * R * R; return { H: H, V: function (h) { h = clamp(h, 0, H); if (h <= R) return cap(R, h); if (h <= R + v.Lc) return 2 / 3 * PI * R * R * R + PI * R * R * (h - R); return tot - cap(R, H - h); } }; }, formula: 'bottom: π h²(3R − h)/3;  straight: (2/3)πR³ + πR²(h − R);  top: V_total − cap(H − h)' },
    { id: 'sphere', name: 'Spherical tank', adv: true, d: [['D', 'Internal diameter D']], note: 'V = π h²(3R − h)/3.',
      m: function (v) { var R = v.D / 2; return { H: v.D, V: function (h) { return cap(R, h); } }; }, formula: 'V = π h² (3R − h) / 3' },
    { id: 'ellH', name: 'Horizontal elliptical tank', adv: true, d: [['A', 'Internal width A (horizontal axis)'], ['B', 'Internal height B (vertical axis)'], ['L', 'Internal length L']], note: 'Elliptical cross-section, flat ends. Level up to B.',
      m: function (v) { var a = v.A / 2, b = v.B / 2; return { H: v.B, V: function (h) { return v.L * (a / b) * seg(b, h); } }; }, formula: 'V = L (a/b) [ b² cos⁻¹((b − h)/b) − (b − h)√(2bh − h²) ]' },
    { id: 'ell21', name: 'Horizontal cylinder with 2:1 ellipsoidal heads', adv: true, d: [['D', 'Internal diameter D'], ['L', 'Straight shell length L (tangent to tangent)']], note: 'Head depth = D/4 each. L excludes the heads.',
      m: function (v) { var R = v.D / 2; return { H: v.D, V: function (h) { return v.L * seg(R, h) + 0.5 * cap(R, h); } }; }, formula: 'V = L·A(h) + (1/2)·π h²(3R − h)/3  (both heads together = ellipsoid of semi-axes R/2, R, R)' }
  ];
  function find(id) { for (var i = 0; i < T.length; i++) if (T[i].id === id) return T[i]; return null; }
  function build(id, dims, lenUnit) {
    var t = find(id); if (!t) return { error: 'Unknown tank type.' }; var f = LEN[lenUnit]; if (!f) return { error: 'Unknown length unit.' };
    for (var i = 0; i < t.d.length; i++) { var x = dims[t.d[i][0]]; if (typeof x !== 'number' || !isFinite(x)) return { error: t.d[i][1] + ' must be a number.' }; if (!(x > 0)) return { error: t.d[i][1] + ' must be greater than zero.' }; }
    var m = {}; t.d.forEach(function (q) { m[q[0]] = dims[q[0]] * f; }); var g = t.m(m); g.t = t; g.f = f; g.total = g.V(g.H); return g;
  }
  function levelFor(g, vol) { var lo = 0, hi = g.H; if (vol <= 0) return 0; if (vol >= g.total) return g.H; for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (g.V(mid) < vol) lo = mid; else hi = mid; if (hi - lo < g.H * 1e-15) break; } return (lo + hi) / 2; }
  function conv(m3) { var o = {}; Object.keys(VOL).forEach(function (k) { o[k] = m3 / VOL[k]; }); return o; }
  /* compute(id, dims, lenUnit, {mode:'level'|'volume'|'percent', value, volUnit}) */
  function compute(id, dims, lenUnit, inp) {
    var g = build(id, dims, lenUnit); if (g.error) return { ok: false, error: g.error };
    var v = inp.value; if (typeof v !== 'number' || !isFinite(v) || v < 0) return { ok: false, error: 'Fill value must be zero or a positive number.' };
    var level, vol, EPS = 1e-9;
    if (inp.mode === 'level') { level = v * g.f; if (level > g.H * (1 + EPS)) return { ok: false, error: 'Liquid level exceeds the tank height (' + +(g.H / g.f).toPrecision(8) + ' ' + lenUnit + ').' }; level = Math.min(level, g.H); vol = g.V(level); }
    else if (inp.mode === 'volume') { var vf = VOL[inp.volUnit || 'L']; if (!vf) return { ok: false, error: 'Unknown volume unit.' }; vol = v * vf; if (vol > g.total * (1 + EPS)) return { ok: false, error: 'Volume exceeds the tank capacity (' + +(g.total / vf).toPrecision(8) + ' ' + (inp.volUnit || 'L') + ').' }; vol = Math.min(vol, g.total); level = levelFor(g, vol); }
    else if (inp.mode === 'percent') { if (v > 100) return { ok: false, error: 'Percentage cannot exceed 100.' }; vol = g.total * v / 100; level = levelFor(g, vol); }
    else return { ok: false, error: 'Unknown fill mode.' };
    return { ok: true, id: id, tank: g.t.name, capacity: g.total, volume: vol, ullage: g.total - vol, percent: g.total > 0 ? vol / g.total * 100 : 0, level: level / g.f, levelPct: level / g.H * 100, height: g.H / g.f, unit: lenUnit, formula: g.t.formula, note: g.t.note, capConv: conv(g.total), volConv: conv(vol), ullConv: conv(g.total - vol) };
  }
  /* dip chart: n+1 rows from empty to full */
  function dip(id, dims, lenUnit, n) {
    var g = build(id, dims, lenUnit); if (g.error) return { ok: false, error: g.error }; n = Math.max(1, Math.min(200, Math.round(n || 20))); var rows = [];
    for (var i = 0; i <= n; i++) { var h = g.H * i / n, V = g.V(h); rows.push({ level: h / g.f, m3: V, L: V / VOL.L, usgal: V / VOL['US gal'], impgal: V / VOL['Imp gal'], pct: V / g.total * 100 }); }
    return { ok: true, rows: rows, unit: lenUnit };
  }
  return { TANKS: T, LEN: LEN, VOL: VOL, find: find, compute: compute, dip: dip };
});
