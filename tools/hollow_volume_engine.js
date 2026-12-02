/* Elecmetric - Hollow Objects & Pipe Volume Engine (Volume & Capacity Calculator, Mode 04). UMD: window.HollowVolume or require().
   Keeps INTERNAL volume (space inside) and MATERIAL volume (solid wall) strictly separate:  internal + material = outer envelope.
   Dimensions are converted to metres; volumes are returned in m³ with conversion tables. */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.HollowVolume = f(); })(this, function () {
  'use strict'; var PI = Math.PI;
  var LEN = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254, ft: 0.3048 };
  var VOL = { 'L': 0.001, 'mL': 1e-6, 'm³': 1, 'cm³': 1e-6, 'US gal': 0.003785411784, 'Imp gal': 0.00454609, 'ft³': 0.028316846592, 'in³': 1.6387064e-5 };
  function n(x) { return String(+x.toPrecision(8)); }
  function conv(m3) { var o = {}; Object.keys(VOL).forEach(function (k) { o[k] = m3 / VOL[k]; }); return o; }
  var TYPES = [
    { id: 'pipe', name: 'Pipe / hollow cylinder', labels: ['Internal fluid capacity', 'Pipe material volume', 'Outer envelope volume'], dims: [['D', 'Outer diameter OD'], ['W', 'SPEC'], ['L', 'Length L']], spec: true },
    { id: 'sphere', name: 'Hollow sphere', labels: ['Internal volume (cavity)', 'Shell material volume', 'Outer envelope volume'], dims: [['D', 'Outer diameter OD'], ['W', 'SPEC']], spec: true },
    { id: 'ring', name: 'Annular ring / washer', labels: ['Hole (bore) volume', 'Ring material volume', 'Outer envelope volume'], dims: [['D', 'Outer diameter OD'], ['W', 'SPEC'], ['L', 'Thickness T']], spec: true },
    { id: 'rbox', name: 'Hollow rectangular box (closed)', labels: ['Internal volume (cavity)', 'Wall material volume', 'Outer envelope volume'], dims: [['l', 'Outer length l'], ['w', 'Outer width w'], ['h', 'Outer height h'], ['t', 'Wall thickness t']] },
    { id: 'rtube', name: 'Hollow rectangular tube (open ends)', labels: ['Internal volume (bore)', 'Tube material volume', 'Outer envelope volume'], dims: [['b', 'Outer width b'], ['h', 'Outer height h'], ['t', 'Wall thickness t'], ['L', 'Length L']], note: 'Sharp inside corners; corner radii of real RHS sections are ignored.' },
    { id: 'nested', name: 'Concentric tubes / nested cylinders', labels: ['Innermost bore volume', 'Total tube material volume', 'Outer envelope volume'], dims: [['L', 'Common length L']], layers: true }
  ];
  function find(id) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i]; return null; }
  function pos(x, lbl) { return (typeof x === 'number' && isFinite(x) && x > 0) ? '' : lbl + ' must be a number greater than zero.'; }
  /* p: dims by key (in lenUnit). For spec types p.spec = 'id' (W = inner diameter) or 'wall' (W = wall thickness). nested: p.layers = [{D,d}] innermost first. */
  function compute(id, p, unit) {
    var t = find(id), f = LEN[unit]; if (!t) return { ok: false, error: 'Unknown type.' }; if (!f) return { ok: false, error: 'Unknown length unit.' };
    var e = '', I, M, E, extras = [], steps = [], formula = '', wall = null, rows = null, m = {};
    if (id === 'nested') {
      e = pos(p.L, 'Length L'); var ly = p.layers; if (!e && (!ly || !ly.length)) e = 'Add at least one tube.'; if (!e && ly.length > 8) e = 'At most 8 tubes.';
      if (!e) for (var i = 0; i < ly.length && !e; i++) { e = pos(ly[i].D, 'Tube ' + (i + 1) + ' outer diameter') || pos(ly[i].d, 'Tube ' + (i + 1) + ' inner diameter'); if (!e && ly[i].d >= ly[i].D) e = 'Tube ' + (i + 1) + ': inner diameter must be smaller than outer diameter.'; if (!e && i > 0 && ly[i - 1].D > ly[i].d) e = 'Tube ' + i + ' outer diameter exceeds tube ' + (i + 1) + ' inner diameter (tubes overlap).'; }
      if (e) return { ok: false, error: e };
      var L = p.L * f, a = PI * L / 4; I = a * Math.pow(ly[0].d * f, 2); M = 0; var gaps = 0; rows = [];
      ly.forEach(function (q, i) { var w = a * (Math.pow(q.D * f, 2) - Math.pow(q.d * f, 2)); M += w; rows.push({ label: 'Tube ' + (i + 1) + ' wall', m3: w }); if (i < ly.length - 1) { var g = a * (Math.pow(ly[i + 1].d * f, 2) - Math.pow(q.D * f, 2)); gaps += g; rows.push({ label: 'Annular gap ' + (i + 1) + '–' + (i + 2), m3: g }); } });
      E = a * Math.pow(ly[ly.length - 1].D * f, 2); extras.push(['Gaps between tubes (total)', gaps]); formula = 'bore = πd₁²L/4;  wall i = πL(Dᵢ² − dᵢ²)/4;  gap = πL(dᵢ₊₁² − Dᵢ²)/4;  envelope = πD_outer²L/4';
      steps = ['Innermost bore = π d₁² L / 4 = ' + n(I) + ' m³', 'Walls total = ' + n(M) + ' m³', 'Gaps total = ' + n(gaps) + ' m³', 'Envelope = ' + n(E) + ' m³ (bore + walls + gaps)'];
      return { ok: true, id: id, type: t.name, labels: t.labels, internal: I, material: M, envelope: E, matPct: M / E * 100, extras: extras, rows: rows, formula: formula, steps: steps, conv: { internal: conv(I), material: conv(M), envelope: conv(E) }, extraConv: extras.map(function (x) { return [x[0], conv(x[1])]; }), wall: null, note: t.note || '' };
    }
    for (var j = 0; j < t.dims.length && !e; j++) if (t.dims[j][1] !== 'SPEC') e = pos(p[t.dims[j][0]], t.dims[j][1]);
    if (!e && t.spec) { e = pos(p.W, p.spec === 'wall' ? 'Wall thickness' : 'Inner diameter'); }
    if (e) return { ok: false, error: e };
    Object.keys(p).forEach(function (k) { if (typeof p[k] === 'number') m[k] = p[k] * f; });
    if (t.spec) { var Do = m.D, di = p.spec === 'wall' ? Do - 2 * m.W : m.W; if (!(di > 0) || !(di < Do)) return { ok: false, error: p.spec === 'wall' ? 'Wall thickness must be less than half the outer diameter.' : 'Inner diameter must be smaller than outer diameter.' }; m.d = di; wall = (Do - di) / 2 / f; }
    if (id === 'pipe') { I = PI * m.d * m.d * m.L / 4; E = PI * m.D * m.D * m.L / 4; M = E - I; extras.push(['Internal volume per metre length (L/m)', PI * m.d * m.d / 4 * 1000, 'L/m'], ['Material volume per metre length (L/m)', PI * (m.D * m.D - m.d * m.d) / 4 * 1000, 'L/m'], ['Outer curved surface area (m²)', PI * m.D * m.L, 'm²'], ['Inner (bore) surface area (m²)', PI * m.d * m.L, 'm²']);
      formula = 'Vᵢ = πd²L/4;  Vₘ = πL(D² − d²)/4;  V_env = πD²L/4'; steps = ['Vᵢ = π d² L / 4 = ' + n(I) + ' m³', 'Vₘ = π L (D² − d²) / 4 = ' + n(M) + ' m³', 'Envelope = π D² L / 4 = ' + n(E) + ' m³ = Vᵢ + Vₘ']; }
    else if (id === 'sphere') { I = PI * Math.pow(m.d, 3) / 6; E = PI * Math.pow(m.D, 3) / 6; M = E - I; extras.push(['Outer surface area (m²)', PI * m.D * m.D, 'm²'], ['Inner surface area (m²)', PI * m.d * m.d, 'm²']); formula = 'Vᵢ = πd³/6;  Vₘ = π(D³ − d³)/6;  V_env = πD³/6'; steps = ['Vᵢ = π d³ / 6 = ' + n(I) + ' m³', 'Vₘ = π (D³ − d³) / 6 = ' + n(M) + ' m³', 'Envelope = π D³ / 6 = ' + n(E) + ' m³']; }
    else if (id === 'ring') { I = PI * m.d * m.d * m.L / 4; E = PI * m.D * m.D * m.L / 4; M = E - I; extras.push(['Annulus face area (m²)', PI * (m.D * m.D - m.d * m.d) / 4, 'm²'], ['Total surface area of ring (m²)', PI * (m.D * m.D - m.d * m.d) / 2 + PI * (m.D + m.d) * m.L, 'm²']); formula = 'A = π(D² − d²)/4;  Vₘ = A·T;  hole = πd²T/4'; steps = ['Annulus area = π (D² − d²) / 4 = ' + n(PI * (m.D * m.D - m.d * m.d) / 4) + ' m²', 'Vₘ = A × T = ' + n(M) + ' m³']; }
    else if (id === 'rbox') { var li = m.l - 2 * m.t, wi = m.w - 2 * m.t, hi = m.h - 2 * m.t; if (!(li > 0 && wi > 0 && hi > 0)) return { ok: false, error: 'Wall thickness is too large: it must be less than half of every outer dimension.' }; E = m.l * m.w * m.h; I = li * wi * hi; M = E - I; wall = m.t / f; extras.push(['Inner dimensions (' + unit + ')', null, unit, [li / f, wi / f, hi / f]]); formula = 'Vᵢ = (l − 2t)(w − 2t)(h − 2t);  Vₘ = lwh − Vᵢ'; steps = ['Inner = ' + n(li / f) + ' × ' + n(wi / f) + ' × ' + n(hi / f) + ' ' + unit, 'Vᵢ = ' + n(I) + ' m³', 'Vₘ = lwh − Vᵢ = ' + n(M) + ' m³']; }
    else if (id === 'rtube') { var bi = m.b - 2 * m.t, hi2 = m.h - 2 * m.t; if (!(bi > 0 && hi2 > 0)) return { ok: false, error: 'Wall thickness is too large: it must be less than half of both outer dimensions.' }; E = m.b * m.h * m.L; I = bi * hi2 * m.L; M = E - I; wall = m.t / f; extras.push(['Internal volume per metre length (L/m)', bi * hi2 * 1000, 'L/m'], ['Material volume per metre length (L/m)', (m.b * m.h - bi * hi2) * 1000, 'L/m']); formula = 'Vᵢ = (b − 2t)(h − 2t)L;  Vₘ = bhL − Vᵢ'; steps = ['Inner section = ' + n(bi / f) + ' × ' + n(hi2 / f) + ' ' + unit, 'Vᵢ = ' + n(I) + ' m³', 'Vₘ = ' + n(M) + ' m³']; }
    return { ok: true, id: id, type: t.name, labels: t.labels, internal: I, material: M, envelope: E, matPct: M / E * 100, extras: extras, rows: null, formula: formula, steps: steps, conv: { internal: conv(I), material: conv(M), envelope: conv(E) }, extraConv: [], wall: wall, note: t.note || '' };
  }
  return { TYPES: TYPES, LEN: LEN, VOL: VOL, find: find, compute: compute };
});
