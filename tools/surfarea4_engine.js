/* Elecmetric Surface Area Calculator, Mode 04: Hollow Object & Internal Surface Calculator. Engine on top of tools/surfarea_engine.js (SURF) for units and number parsing.
   A hollow object has a wall. Its surface is the boundary of the wall material, and that boundary has an outside, an inside and, where the wall is cut open, edge faces:
     external = every surface facing outwards,  internal = every surface facing the cavity or bore,  ends = the flat edge faces where the wall is cut (rings, rims),
     total material boundary = external + internal + ends.
   Objects: pipe or tube (open or capped ends), ring / washer / flange (with optional holes), spherical shell (full or hemispherical), concentric tubes, hollow rectangular enclosure or section.
   Every length goes to one working unit (the unit of the first length field) before any area is taken. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./surfarea_engine.js')); else root.SURF4 = factory(root.SURF); })(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';
  var PI = Math.PI, f = S.fmt;
  var WALL = { k: 'wall', label: 'Wall given as', choices: [['t', 'Wall thickness t'], ['r', 'Inner radius r']], def: 't' };
  var OBJ = [
    { id: 'pipe', name: 'Pipe or tube (hollow cylinder)', options: [WALL, { k: 'endA', label: 'End A', choices: [['open', 'Open'], ['capped', 'Capped (closed by an end wall)']], def: 'open' }, { k: 'endB', label: 'End B', choices: [['open', 'Open'], ['capped', 'Capped (closed by an end wall)']], def: 'open' }],
      inputs: [{ k: 'R', label: 'Outer radius R', kind: 'len' }, { k: 't', label: 'Wall thickness t', kind: 'len', show: { wall: ['t'] } }, { k: 'r', label: 'Inner radius r', kind: 'len', show: { wall: ['r'] } }, { k: 'L', label: 'Overall length L', kind: 'len' }],
      note: 'Open ends expose a ring-shaped edge face. A capped end is closed by an end wall of the same thickness as the pipe wall, so the bore is shorter by that thickness. L is the overall outside length.',
      formulas: [['External curved', '2\u03c0RL'], ['Internal curved (bore)', '2\u03c0r \u00d7 (bore length)'], ['Open end (ring)', '\u03c0(R\u00b2 \u2212 r\u00b2) each'], ['Capped end', 'outside disc \u03c0R\u00b2 and inside disc \u03c0r\u00b2'], ['Both ends open', '2\u03c0RL + 2\u03c0rL + 2\u03c0(R\u00b2 \u2212 r\u00b2)']] },
    { id: 'annular', name: 'Ring, washer or flange (annular disc)', options: [WALL],
      inputs: [{ k: 'R', label: 'Outer radius R', kind: 'len' }, { k: 't', label: 'Ring width t (R \u2212 r)', kind: 'len', show: { wall: ['t'] } }, { k: 'r', label: 'Inner (bore) radius r', kind: 'len', show: { wall: ['r'] } }, { k: 'T', label: 'Thickness T (axial)', kind: 'len' }, { k: 'n', label: 'Number of holes n (0 for none)', kind: 'int0' }, { k: 'd', label: 'Hole diameter d', kind: 'len', show: { holes: ['yes'] } }],
      note: 'A flat ring with two flat faces, an outer edge and a bore. Optional round through-holes (bolt holes) take area off the two faces and add their own walls.',
      formulas: [['External (outer edge)', '2\u03c0RT'], ['Internal (bore)', '2\u03c0rT'], ['Two flat faces', '2\u03c0(R\u00b2 \u2212 r\u00b2)'], ['Each hole', 'removes 2 \u00d7 \u03c0d\u00b2/4 from the faces, adds \u03c0dT'], ['Total', '2\u03c0RT + 2\u03c0rT + 2\u03c0(R\u00b2 \u2212 r\u00b2) \u2212 n\u03c0d\u00b2/2 + n\u03c0dT']] },
    { id: 'sphere', name: 'Hollow sphere (spherical shell)', options: [WALL, { k: 'form', label: 'Form', choices: [['full', 'Complete shell (sealed cavity)'], ['half', 'Hemispherical shell (open, like a bowl)']], def: 'full' }],
      inputs: [{ k: 'R', label: 'Outer radius R', kind: 'len' }, { k: 't', label: 'Wall thickness t', kind: 'len', show: { wall: ['t'] } }, { k: 'r', label: 'Inner radius r', kind: 'len', show: { wall: ['r'] } }],
      note: 'A complete shell has an outer and an inner surface and no edge. A hemispherical shell is cut open at the rim, which adds a ring-shaped edge face.',
      formulas: [['Complete shell', '4\u03c0R\u00b2 + 4\u03c0r\u00b2'], ['Hemispherical shell: outer', '2\u03c0R\u00b2'], ['Hemispherical shell: inner', '2\u03c0r\u00b2'], ['Hemispherical shell: rim', '\u03c0(R\u00b2 \u2212 r\u00b2)']] },
    { id: 'concentric', name: 'Concentric tubes (tube in tube)', options: [],
      inputs: [{ k: 'a', label: 'Inner tube, outer radius a', kind: 'len' }, { k: 't1', label: 'Inner tube wall t\u2081', kind: 'len' }, { k: 'b', label: 'Outer tube, inner radius b', kind: 'len' }, { k: 't2', label: 'Outer tube wall t\u2082', kind: 'len' }, { k: 'L', label: 'Length L (both tubes)', kind: 'len' }],
      note: 'Two open-ended tubes on one axis with a gap between them (b > a), as in a double-pipe heat exchanger. The gap is the annulus. Its two walls, the outside of the inner tube and the inside of the outer tube, are the annulus-side surfaces.',
      formulas: [['Tube side (inner tube bore)', '2\u03c0(a \u2212 t\u2081)L'], ['Annulus side', '2\u03c0aL + 2\u03c0bL'], ['External (outer tube outside)', '2\u03c0(b + t\u2082)L'], ['Four ring ends', '2\u03c0(a\u00b2 \u2212 (a\u2212t\u2081)\u00b2) + 2\u03c0((b+t\u2082)\u00b2 \u2212 b\u00b2)']] },
    { id: 'box', name: 'Hollow rectangular enclosure or section', options: [{ k: 'cfg', label: 'Openings', choices: [['sealed', 'Sealed box (closed cavity)'], ['top', 'Open top'], ['tube-l', 'Open at both ends along the length (box section)'], ['tube-w', 'Open at both ends along the width'], ['tube-h', 'Open at both ends along the height']], def: 'sealed' }],
      inputs: [{ k: 'l', label: 'Outer length l', kind: 'len' }, { k: 'w', label: 'Outer width w', kind: 'len' }, { k: 'h', label: 'Outer height h', kind: 'len' }, { k: 't', label: 'Wall thickness t', kind: 'len' }],
      note: 'The dimensions are outside dimensions. Every wall that is present has thickness t. An opening has a rectangular ring as its edge face.',
      formulas: [['External', 'sum of the outer faces present'], ['Internal', 'sum of the inner faces present'], ['Edge faces', 'outer opening minus inner opening, for each open face'], ['Sealed box', '2(lw + lh + wh) + 2(l\u2032w\u2032 + l\u2032h\u2032 + w\u2032h\u2032), primed = l \u2212 2t, ...']] }
  ];
  var BY = {}; OBJ.forEach(function (o) { BY[o.id] = o; });
  function visible(item, o) { if (!item.show) return true; return Object.keys(item.show).every(function (k) { return item.show[k].indexOf(o[k]) >= 0; }); }
  function defaults(id) { var o = {}; BY[id].options.forEach(function (p) { o[p.k] = p.def; }); return o; }
  function P(key, label, each, count, expr) { return { key: key, label: label, each: each, count: count, area: each * count, expr: expr }; }

  /* compute(id, values, opts): opts { unit, units, outUnit, options } ; values may hold holes via n */
  function compute(id, values, opts) {
    opts = opts || {}; var ob = BY[id], units = opts.units || {}, o, v = {}, raw = {}, errs = [], k;
    if (!ob) return { ok: false, error: 'Unknown object.' };
    o = defaults(id);
    Object.keys(opts.options || {}).forEach(function (key) { var op = ob.options.filter(function (p) { return p.k === key; })[0]; if (op && op.choices.some(function (c) { return c[0] === opts.options[key]; })) o[key] = opts.options[key]; });
    var nHoles = id === 'annular' ? S.parse(values && values.n !== undefined && String(values.n).trim() !== '' ? values.n : 0) : 0; o.holes = nHoles > 0 ? 'yes' : 'no';
    var shown = ob.inputs.filter(function (p) { return visible(p, o); }), lens = [];
    shown.forEach(function (p) {
      k = p.k; var name = p.label.replace(/ \(.*\)$/, ''), x = S.parse(values ? values[k] : '');
      if (p.kind === 'int0') { if (values == null || values[k] === undefined || String(values[k]).trim() === '') { raw[k] = 0; return; } if (!isFinite(x) || x < 0 || x !== Math.floor(x) || x > 1000) { errs.push(name + ' must be a whole number from 0 to 1000.'); return; } raw[k] = x; return; }
      if (values == null || values[k] === undefined || String(values[k]).trim() === '') { errs.push(name + ' is required.'); return; }
      if (!isFinite(x)) { errs.push(name + ' must be a number.'); return; }
      if (x <= 0) { errs.push(name + ' must be greater than 0.'); return; }
      raw[k] = x; if (!S.LEN[units[k] || opts.unit || 'cm']) errs.push('Unknown unit for ' + name + '.'); lens.push(p);
    });
    if (errs.length) return { ok: false, error: errs[0], errors: errs };
    var work = lens.length ? (units[lens[0].k] || opts.unit || 'cm') : (opts.unit || 'cm'), wf = S.LEN[work];
    lens.forEach(function (p) { v[p.k] = raw[p.k] * S.LEN[units[p.k] || opts.unit || 'cm'] / wf; if (!(v[p.k] >= 1e-12 && v[p.k] <= 1e12)) errs.push(p.label.replace(/ \(.*\)$/, '') + ' is outside the supported range (1e-12 to 1e12 in the working unit).'); });
    if (errs.length) return { ok: false, error: errs[0] };
    var r = build(id, v, raw, o, work); if (r.error) return { ok: false, error: r.error };
    var total = 0; r.parts.forEach(function (p) { total += p.area; });
    if (!isFinite(total) || !(total > 0)) return { ok: false, error: 'The result is outside the range this calculator can represent. Check the dimensions.' };
    var outKey = opts.outUnit && opts.outUnit !== 'auto' && S.AREA[opts.outUnit] ? opts.outUnit : S.SQ[work], to = wf * wf / S.AREA[outKey], V = {}, rows = [];
    Object.keys(r.vals).forEach(function (key) { V[key] = r.vals[key] * to; });
    V.total = total * to; rows = r.rows.map(function (x) { return [x[0], x[1], V[x[0]]]; });
    return { ok: true, id: id, name: ob.name, options: o, work: work, outUnit: outKey, values: V, rows: rows, parts: r.parts.map(function (p) { return { key: p.key, label: p.label, each: p.each * to, count: p.count, area: p.area * to, expr: p.expr }; }),
      steps: r.steps, notes: r.notes || [], derived: r.derived || [], dims: r.dims, workFactor: wf, toOut: to };
  }
  function build(id, v, raw, o, work) {
    var u = S.LEN_SYM[work], st = [], dv = [], notes = [], parts = [], R, r, t, L;
    function wall() { R = v.R; if (o.wall === 'r') { r = v.r; if (!(r < R)) return 'The inner radius must be smaller than the outer radius R.'; t = R - r; } else { t = v.t; if (!(t < R)) return 'The wall thickness must be less than the outer radius R.'; r = R - t; } return ''; }
    if (id === 'pipe') {
      var e = wall(); if (e) return { error: e }; L = v.L; var cA = o.endA === 'capped', cB = o.endB === 'capped', nc = (cA ? 1 : 0) + (cB ? 1 : 0), no = 2 - nc, bore = L - nc * t;
      if (!(bore > 0)) return { error: 'The pipe is too short for its capped ends: the overall length must be greater than the wall thickness times the number of capped ends.' };
      var ext = 2 * PI * R * L, inn = 2 * PI * r * bore, ring = PI * (R * R - r * r), capO = PI * R * R, capI = PI * r * r;
      parts.push(P('external', 'External curved surface', ext, 1, '2\u03c0RL'), P('internal', 'Internal curved surface (bore)', inn, 1, '2\u03c0r \u00d7 bore length'));
      if (no) parts.push(P('ends', 'Ring-shaped open end faces', ring, no, '\u03c0(R\u00b2 \u2212 r\u00b2)'));
      if (nc) parts.push(P('external', 'Capped ends, outside disc', capO, nc, '\u03c0R\u00b2'), P('internal', 'Capped ends, inside disc', capI, nc, '\u03c0r\u00b2'));
      var vals = { external: ext + nc * capO, internal: inn + nc * capI }; if (no) vals.ends = no * ring;
      st.push('Wall: R = ' + f(R) + ', r = ' + f(r) + ', t = ' + f(t) + ' ' + u + '. Bore length = ' + f(L) + (nc ? ' \u2212 ' + nc + ' \u00d7 ' + f(t) : '') + ' = ' + f(bore) + ' ' + u + '.', 'External curved: 2\u03c0RL = ' + S.fixed(ext, 4), 'Internal curved: 2\u03c0r \u00d7 ' + f(bore) + ' = ' + S.fixed(inn, 4));
      if (no) st.push('Open end faces: ' + no + ' \u00d7 \u03c0(R\u00b2 \u2212 r\u00b2) = ' + no + ' \u00d7 ' + S.fixed(ring, 4)); if (nc) st.push('Capped ends: ' + nc + ' outside discs ' + S.fixed(capO, 4) + ' and ' + nc + ' inside discs ' + S.fixed(capI, 4));
      dv = [['Wall thickness t', t, 'len'], ['Inner radius r', r, 'len'], ['Outer radius R', R, 'len'], ['Bore length', bore, 'len']];
      return { parts: parts, vals: vals, rows: [['external', 'External surface'], ['internal', 'Internal surface'], ['ends', 'End faces (open ends)'], ['total', 'Total material boundary']].filter(function (x) { return x[0] !== 'ends' || no; }), steps: st, derived: dv, dims: { R: R, r: r, t: t, L: L } };
    }
    if (id === 'annular') {
      var e2 = wall(); if (e2) return { error: e2 }; var T = v.T, n = raw.n || 0, d = n > 0 ? v.d : 0, hole = n > 0 ? PI * d * d / 4 : 0, faceOne = PI * (R * R - r * r) - n * hole;
      if (!(faceOne > 0)) return { error: 'The holes are too large for the ring: their total area must be less than the area of one face.' };
      if (n > 0 && !(d < t)) return { error: 'The hole diameter must be less than the ring width (R \u2212 r) so that the holes fit in the ring.' };
      var ext2 = 2 * PI * R * T, inn2 = 2 * PI * r * T, holeW = n * PI * d * T;
      parts.push(P('external', 'Outer edge (curved)', ext2, 1, '2\u03c0RT'), P('internal', 'Bore (curved)', inn2, 1, '2\u03c0rT')); if (n > 0) parts.push(P('internal', 'Hole walls (' + n + ' holes)', PI * d * T, n, '\u03c0dT'));
      parts.push(P('ends', 'Flat faces (2), holes taken out', faceOne, 2, '\u03c0(R\u00b2 \u2212 r\u00b2) \u2212 n\u03c0d\u00b2/4'));
      st.push('Ring: R = ' + f(R) + ', r = ' + f(r) + ', width t = ' + f(t) + ', thickness T = ' + f(T) + ' ' + u + '.', 'Outer edge: 2\u03c0RT = ' + S.fixed(ext2, 4), 'Bore: 2\u03c0rT = ' + S.fixed(inn2, 4), 'One flat face: \u03c0(R\u00b2 \u2212 r\u00b2)' + (n ? ' \u2212 ' + n + ' \u00d7 \u03c0d\u00b2/4' : '') + ' = ' + S.fixed(faceOne, 4)); if (n) st.push('Hole walls: ' + n + ' \u00d7 \u03c0dT = ' + S.fixed(holeW, 4));
      return { parts: parts, vals: { external: ext2, internal: inn2 + holeW, ends: 2 * faceOne }, rows: [['external', 'External surface (outer edge)'], ['internal', 'Internal surface (bore' + (n ? ' and holes' : '') + ')'], ['ends', 'Flat face area (both faces)'], ['total', 'Total material boundary']], steps: st, derived: [['Ring width t', t, 'len'], ['Inner radius r', r, 'len']], dims: { R: R, r: r, t: t, T: T, n: n, d: d } };
    }
    if (id === 'sphere') {
      var e3 = wall(); if (e3) return { error: e3 }; var half = o.form === 'half', k2 = half ? 2 : 4, ex = k2 * PI * R * R, in2 = k2 * PI * r * r, rim = half ? PI * (R * R - r * r) : 0;
      parts.push(P('external', half ? 'Outer hemisphere' : 'Outer sphere', ex, 1, k2 + '\u03c0R\u00b2'), P('internal', half ? 'Inner hemisphere' : 'Inner sphere', in2, 1, k2 + '\u03c0r\u00b2')); if (half) parts.push(P('ends', 'Ring-shaped rim', rim, 1, '\u03c0(R\u00b2 \u2212 r\u00b2)'));
      st.push('Shell: R = ' + f(R) + ', r = ' + f(r) + ', t = ' + f(t) + ' ' + u + '.', 'External: ' + k2 + '\u03c0R\u00b2 = ' + S.fixed(ex, 4), 'Internal: ' + k2 + '\u03c0r\u00b2 = ' + S.fixed(in2, 4)); if (half) st.push('Rim: \u03c0(R\u00b2 \u2212 r\u00b2) = ' + S.fixed(rim, 4));
      return { parts: parts, vals: half ? { external: ex, internal: in2, ends: rim } : { external: ex, internal: in2 }, rows: [['external', 'External surface'], ['internal', 'Internal surface']].concat(half ? [['ends', 'Rim (edge face)']] : []).concat([['total', 'Total material boundary']]), steps: st, derived: [['Wall thickness t', t, 'len'], ['Inner radius r', r, 'len']], dims: { R: R, r: r, t: t } };
    }
    if (id === 'concentric') {
      var a = v.a, t1 = v.t1, b = v.b, t2 = v.t2; L = v.L; if (!(t1 < a)) return { error: 'The inner tube wall t\u2081 must be less than its outer radius a.' }; if (!(b > a)) return { error: 'The outer tube must be larger than the inner tube: its inner radius b must be greater than the inner tube outer radius a.' };
      var r1 = a - t1, R2 = b + t2, tube = 2 * PI * r1 * L, anIn = 2 * PI * a * L, anOut = 2 * PI * b * L, extC = 2 * PI * R2 * L, ringI = PI * (a * a - r1 * r1), ringO = PI * (R2 * R2 - b * b);
      parts.push(P('internal', 'Tube side: inner tube bore', tube, 1, '2\u03c0r\u2081L'), P('annulus', 'Annulus side: outside of inner tube', anIn, 1, '2\u03c0aL'), P('annulus', 'Annulus side: inside of outer tube', anOut, 1, '2\u03c0bL'), P('external', 'External: outside of outer tube', extC, 1, '2\u03c0R\u2082L'), P('ends', 'Inner tube end rings', ringI, 2, '\u03c0(a\u00b2 \u2212 r\u2081\u00b2)'), P('ends', 'Outer tube end rings', ringO, 2, '\u03c0(R\u2082\u00b2 \u2212 b\u00b2)'));
      st.push('Inner tube: outer radius a = ' + f(a) + ', bore radius r\u2081 = a \u2212 t\u2081 = ' + f(r1) + ' ' + u + '. Outer tube: inner radius b = ' + f(b) + ', outer radius R\u2082 = b + t\u2082 = ' + f(R2) + ' ' + u + '. Gap b \u2212 a = ' + f(b - a) + ' ' + u + '.', 'Tube side (bore): 2\u03c0r\u2081L = ' + S.fixed(tube, 4), 'Annulus side: 2\u03c0aL + 2\u03c0bL = ' + S.fixed(anIn, 4) + ' + ' + S.fixed(anOut, 4) + ' = ' + S.fixed(anIn + anOut, 4), 'External: 2\u03c0R\u2082L = ' + S.fixed(extC, 4), 'Four end rings: ' + S.fixed(2 * ringI + 2 * ringO, 4));
      return { parts: parts, vals: { external: extC, internal: tube, annulus: anIn + anOut, ends: 2 * ringI + 2 * ringO }, rows: [['external', 'External surface (outer tube outside)'], ['internal', 'Tube side (inner tube bore)'], ['annulus', 'Annulus side (both walls of the gap)'], ['ends', 'End faces (four rings)'], ['total', 'Total material boundary']], steps: st,
        derived: [['Inner tube bore radius r\u2081', r1, 'len'], ['Outer tube outer radius R\u2082', R2, 'len'], ['Annulus gap b \u2212 a', b - a, 'len'], ['Annulus flow area \u03c0(b\u00b2 \u2212 a\u00b2)', PI * (b * b - a * a), 'area']], dims: { a: a, b: b, r1: r1, R2: R2, L: L } };
    }
    /* box */
    var l = v.l, w = v.w, h = v.h; t = v.t; var cfg = o.cfg, present = { xl: 1, xr: 1, yf: 1, yb: 1, zb: 1, zt: 1 }; if (cfg === 'top') present.zt = 0; if (cfg === 'tube-l') { present.xl = 0; present.xr = 0; } if (cfg === 'tube-w') { present.yf = 0; present.yb = 0; } if (cfg === 'tube-h') { present.zb = 0; present.zt = 0; }
    var li = l - t * (present.xl + present.xr), wi = w - t * (present.yf + present.yb), hi = h - t * (present.zb + present.zt);
    if (!(li > 0 && wi > 0 && hi > 0)) return { error: 'The wall is too thick for these dimensions: the inside would have no size.' };
    var A = { xl: [w * h, wi * hi], xr: [w * h, wi * hi], yf: [l * h, li * hi], yb: [l * h, li * hi], zb: [l * w, li * wi], zt: [l * w, li * wi] }, names = { xl: 'left end', xr: 'right end', yf: 'front', yb: 'back', zb: 'bottom', zt: 'top' }, ex2 = 0, in3 = 0, rim2 = 0, rimList = [];
    Object.keys(A).forEach(function (q) { if (present[q]) { ex2 += A[q][0]; in3 += A[q][1]; } else { rim2 += A[q][0] - A[q][1]; rimList.push(names[q]); } });
    parts.push(P('external', 'Outer faces present', ex2, 1, 'sum'), P('internal', 'Inner faces present', in3, 1, 'sum')); if (rim2 > 0) parts.push(P('ends', 'Edge faces round the opening' + (rimList.length > 1 ? 's' : ''), rim2, 1, 'outer \u2212 inner opening'));
    st.push('Outside l \u00d7 w \u00d7 h = ' + f(l) + ' \u00d7 ' + f(w) + ' \u00d7 ' + f(h) + ' ' + u + ', wall t = ' + f(t) + '. Inside ' + f(li) + ' \u00d7 ' + f(wi) + ' \u00d7 ' + f(hi) + ' ' + u + '.', 'External: ' + S.fixed(ex2, 4), 'Internal: ' + S.fixed(in3, 4)); if (rim2 > 0) st.push('Edge faces (' + rimList.join(' and ') + ' open): ' + S.fixed(rim2, 4));
    return { parts: parts, vals: rim2 > 0 ? { external: ex2, internal: in3, ends: rim2 } : { external: ex2, internal: in3 }, rows: [['external', 'External surface'], ['internal', 'Internal surface']].concat(rim2 > 0 ? [['ends', 'Edge faces at the openings']] : []).concat([['total', 'Total material boundary']]), steps: st, derived: [['Inside length', li, 'len'], ['Inside width', wi, 'len'], ['Inside height', hi, 'len']], dims: { l: l, w: w, h: h, t: t, li: li, wi: wi, hi: hi } };
  }
  return { OBJ: OBJ, BY: BY, defaults: defaults, visible: visible, compute: compute };
});
