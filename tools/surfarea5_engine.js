/* Elecmetric Surface Area Calculator, Mode 05: Composite Solid Surface Calculator. Engine on top of tools/surfarea_engine.js (SURF) for units and number parsing.
   Joined solids do not add: the face where two solids meet is inside the result and must be removed from both. Nothing here adds up "the total of each solid".
   Every result is built from an explicit list of exposed faces:
   - AXIAL STACK: solids on one axis (cylinders, cones, frustums, hemispherical domes). At each joint the contact disc, radius = the smaller of the two meeting radii, is removed from both solids;
     if the radii differ, the ring left over on the larger solid is a step face and stays exposed. The list of faces is: every side surface, every step ring, and the two end faces.
   - BLOCK WITH BOSSES: a cylinder standing on a face of a block. The block loses the disc under each boss; the boss keeps its side and its top.
   - BLOCK WITH CUT-OUTS: round or rectangular holes, through or blind. The block loses the opening, and gains the hole walls and, for a blind hole, the hole floor.
   Each exposed face can be switched off (an open end, an unpainted face) and the total follows. The "naive sum" of the separate solids is shown beside the real answer so that the difference is visible.
   One length unit applies to every dimension of a composite. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./surfarea_engine.js')); else root.SURF5 = factory(root.SURF); })(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';
  var PI = Math.PI, f = S.fmt;
  var TYPES = [
    { id: 'cyl', name: 'Cylinder', fields: ['R1', 'H'], labels: { R1: 'Radius', H: 'Height' } },
    { id: 'cone-up', name: 'Cone, point up', fields: ['R1', 'H'], labels: { R1: 'Base radius', H: 'Height' } },
    { id: 'cone-down', name: 'Cone, point down', fields: ['R1', 'H'], labels: { R1: 'Top radius', H: 'Height' } },
    { id: 'frustum', name: 'Frustum', fields: ['R1', 'R2', 'H'], labels: { R1: 'Bottom radius', R2: 'Top radius', H: 'Height' } },
    { id: 'dome-up', name: 'Hemisphere, dome up', fields: ['R1'], labels: { R1: 'Radius' } },
    { id: 'dome-down', name: 'Hemisphere, bowl down', fields: ['R1'], labels: { R1: 'Radius' } }
  ];
  var TB = {}; TYPES.forEach(function (t) { TB[t.id] = t; });
  var MAXSEC = 8;
  var PRESETS = [
    ['dome', 'Cylinder with a hemispherical end', [['cyl', { R1: '3', H: '10' }], ['dome-up', { R1: '3' }]]],
    ['capsule', 'Capsule (cylinder with two hemispherical ends)', [['dome-down', { R1: '3' }], ['cyl', { R1: '3', H: '10' }], ['dome-up', { R1: '3' }]]],
    ['cone', 'Cone mounted on a cylinder', [['cyl', { R1: '3', H: '8' }], ['cone-up', { R1: '3', H: '4' }]]],
    ['conebottom', 'Tank with a conical bottom', [['cone-down', { R1: '3', H: '3' }], ['cyl', { R1: '3', H: '8' }]]],
    ['silo', 'Silo: hopper, cylinder and dome', [['frustum', { R1: '1', R2: '3', H: '3' }], ['cyl', { R1: '3', H: '8' }], ['dome-up', { R1: '3' }]]],
    ['shaft', 'Stepped shaft (three cylinders)', [['cyl', { R1: '3', H: '4' }], ['cyl', { R1: '2', H: '6' }], ['cyl', { R1: '1', H: '3' }]]]
  ];
  function num(x) { return S.parse(x); }
  function geom(type, d) { /* bottom radius, top radius, height, side area, own closed-solid total */
    var Rb, Rt, H, side, s;
    if (type === 'cyl') { Rb = Rt = d.R1; H = d.H; side = 2 * PI * d.R1 * H; }
    else if (type === 'cone-up') { Rb = d.R1; Rt = 0; H = d.H; s = Math.sqrt(Rb * Rb + H * H); side = PI * Rb * s; }
    else if (type === 'cone-down') { Rb = 0; Rt = d.R1; H = d.H; s = Math.sqrt(Rt * Rt + H * H); side = PI * Rt * s; }
    else if (type === 'frustum') { Rb = d.R1; Rt = d.R2; H = d.H; s = Math.sqrt((Rb - Rt) * (Rb - Rt) + H * H); side = PI * (Rb + Rt) * s; }
    else if (type === 'dome-up') { Rb = d.R1; Rt = 0; H = d.R1; side = 2 * PI * d.R1 * d.R1; }
    else { Rb = 0; Rt = d.R1; H = d.R1; side = 2 * PI * d.R1 * d.R1; }
    return { Rb: Rb, Rt: Rt, H: H, side: side, closed: side + PI * Rb * Rb + PI * Rt * Rt };
  }
  function lenField(raw, name, errs) { var x = num(raw); if (raw === undefined || String(raw).trim() === '') { errs.push(name + ' is required.'); return NaN; } if (!isFinite(x)) { errs.push(name + ' must be a number.'); return NaN; } if (x <= 0) { errs.push(name + ' must be greater than 0.'); return NaN; } return x; }
  function unitInfo(opts, errs) { var u = opts.unit || 'cm'; if (!S.LEN[u]) { errs.push('Unknown unit.'); u = 'cm'; } var wf = S.LEN[u], key = opts.outUnit && opts.outUnit !== 'auto' && S.AREA[opts.outUnit] ? opts.outUnit : S.SQ[u]; return { u: u, wf: wf, key: key, to: wf * wf / S.AREA[key] }; }
  function range(x, name) { return x >= 1e-12 && x <= 1e12 ? '' : name + ' is outside the supported range (1e-12 to 1e12).'; }
  function exclude(opts) { var m = {}; (opts.exclude || []).forEach(function (id) { m[id] = true; }); return m; }

  /* ---------- axial stack ---------- */
  function stack(secs, opts) {
    opts = opts || {}; var errs = [], U = unitInfo(opts, errs), i, k, G = [], D = [], ex = exclude(opts);
    if (!secs || !secs.length) return { ok: false, error: 'Add at least one section.' };
    if (secs.length > MAXSEC) return { ok: false, error: 'Up to ' + MAXSEC + ' sections are supported.' };
    for (i = 0; i < secs.length; i++) {
      var t = TB[secs[i].type]; if (!t) return { ok: false, error: 'Section ' + (i + 1) + ': unknown solid type.' }; var d = {};
      t.fields.forEach(function (fk) { var x = lenField((secs[i].dims || {})[fk], 'Section ' + (i + 1) + ' ' + t.labels[fk].toLowerCase(), errs); d[fk] = x; });
      if (!errs.length) { var rr = range(Math.min.apply(null, t.fields.map(function (q) { return d[q]; })) , 'Section ' + (i + 1)) || range(Math.max.apply(null, t.fields.map(function (q) { return d[q]; })), 'Section ' + (i + 1)); if (rr) errs.push(rr); }
      D.push(d); if (errs.length) break;
    }
    if (errs.length) return { ok: false, error: errs[0] };
    for (i = 0; i < secs.length; i++) G.push(geom(secs[i].type, D[i]));
    var surf = [], joints = [], comp = [], naive = 0, shared = 0, H = 0;
    for (i = 0; i < G.length; i++) { naive += G[i].closed; H += G[i].H; }
    for (i = 0; i < G.length - 1; i++) {
      var a = G[i].Rt, b = G[i + 1].Rb, c = Math.min(a, b);
      if (!(c > 0)) return { ok: false, error: 'Sections ' + (i + 1) + ' and ' + (i + 2) + ' do not share a face: a section cannot rest on a point or a curved dome. Use a flat top (cylinder, frustum or a bowl) under the next section.' };
      joints.push({ i: i, a: a, b: b, contact: PI * c * c, step: PI * Math.abs(a * a - b * b), stepOn: a > b ? i : i + 1 }); shared += 2 * PI * c * c;
    }
    var sectionLabel = function (i) { return 'Section ' + (i + 1) + ' (' + TB[secs[i].type].name.toLowerCase() + ')'; };
    if (G[0].Rb > 0) surf.push({ id: 'B', label: 'Bottom end face', area: PI * G[0].Rb * G[0].Rb, kind: 'end', section: 0 });
    for (i = 0; i < G.length; i++) { surf.push({ id: 'L' + (i + 1), label: sectionLabel(i) + ': side surface', area: G[i].side, kind: 'side', section: i }); if (i < joints.length && joints[i].step > 0) surf.push({ id: 'S' + (i + 1), label: 'Step ring at joint ' + (i + 1) + ' (exposed face of the larger section)', area: joints[i].step, kind: 'step', section: joints[i].stepOn }); }
    var last = G[G.length - 1]; if (last.Rt > 0) surf.push({ id: 'T', label: 'Top end face', area: PI * last.Rt * last.Rt, kind: 'end', section: G.length - 1 });
    var total = 0, all = 0; surf.forEach(function (q) { q.included = !ex[q.id]; all += q.area; if (q.included) total += q.area; });
    /* component breakdown: each section owns its side, its exposed share of its two end faces, and the step rings that sit on it */
    for (i = 0; i < G.length; i++) {
      var own = surf.filter(function (q) { return q.section === i; }), sum = 0, allOwn = 0; own.forEach(function (q) { allOwn += q.area; if (q.included) sum += q.area; });
      comp.push({ i: i, label: sectionLabel(i), closed: G[i].closed, exposed: allOwn, selected: sum });
    }
    var res = { ok: true, kind: 'stack', unit: U.u, outUnit: U.key, to: U.to, sections: secs.map(function (s2, q) { return { type: s2.type, dims: D[q], g: G[q] }; }), height: H, joints: joints, steps: [], notes: [] };
    var conv = function (x) { return x * U.to; };
    res.surfaces = surf.map(function (q) { return { id: q.id, label: q.label, kind: q.kind, section: q.section, area: conv(q.area), included: q.included }; });
    res.components = comp.map(function (q) { return { label: q.label, closed: conv(q.closed), exposed: conv(q.exposed), selected: conv(q.selected), share: q.exposed / all }; });
    res.joints = joints.map(function (j) { return { i: j.i, contact: conv(j.contact), step: conv(j.step), stepOn: j.stepOn }; });
    res.values = { total: conv(total), allFaces: conv(all), naive: conv(naive), shared: conv(shared) };
    res.steps.push('Sections, bottom to top: ' + secs.map(function (s2, q) { return TB[s2.type].name.toLowerCase() + ' (' + TB[s2.type].fields.map(function (fk) { return fk + ' = ' + f(D[q][fk]); }).join(', ') + ')'; }).join('; ') + ', in ' + S.LEN_SYM[U.u] + '.');
    res.steps.push('Separate closed solids added up (the naive sum): ' + S.fixed(naive, 4) + ' ' + S.LEN_SYM[U.u] + '\u00b2. This is NOT the answer: the faces where solids meet are inside the composite.');
    joints.forEach(function (j, q) { res.steps.push('Joint ' + (q + 1) + ': contact disc radius ' + f(Math.min(j.a, j.b)) + ', area ' + S.fixed(j.contact, 4) + ' removed from both solids (' + S.fixed(2 * j.contact, 4) + ' in all).' + (j.step > 0 ? ' The radii differ (' + f(j.a) + ' and ' + f(j.b) + '), so a step ring of ' + S.fixed(j.step, 4) + ' stays exposed.' : '')); });
    res.steps.push('Exposed faces added: ' + surf.filter(function (q) { return q.included; }).map(function (q) { return S.fixed(q.area, 4); }).join(' + ') + ' = ' + S.fixed(total, 4));
    res.steps.push('Check: naive sum \u2212 shared faces = ' + S.fixed(naive, 4) + ' \u2212 ' + S.fixed(shared, 4) + ' = ' + S.fixed(naive - shared, 4) + (ex && (opts.exclude || []).length ? '  (all faces; the total above leaves out the faces you switched off)' : ''));
    if (!isFinite(total) || !(total > 0)) return { ok: false, error: 'No exposed face is selected, or the result is out of range. Switch at least one face on.' };
    return res;
  }

  /* ---------- block with bosses ---------- */
  var FACES = { top: ['length l', 'width w', 'height h'], front: ['length l', 'height h', 'width w'], side: ['width w', 'height h', 'length l'] };
  function blockDims(v, face) { var A, B, T; if (face === 'front') { A = v.l; B = v.h; T = v.w; } else if (face === 'side') { A = v.w; B = v.h; T = v.l; } else { A = v.l; B = v.w; T = v.h; } return { A: A, B: B, T: T }; }
  function readBlock(vals, opts, errs, extra) {
    var v = {}; [['l', 'Length l'], ['w', 'Width w'], ['h', 'Height h']].concat(extra).forEach(function (p) { v[p[0]] = lenField(vals ? vals[p[0]] : undefined, p[1], errs); }); return v;
  }
  function boss(vals, opts) {
    opts = opts || {}; var errs = [], U = unitInfo(opts, errs), v = readBlock(vals, opts, errs, [['r', 'Boss radius r'], ['hc', 'Boss height']]), face = ['top', 'front', 'side'].indexOf(opts.face) >= 0 ? opts.face : 'top';
    var nraw = vals && vals.n !== undefined && String(vals.n).trim() !== '' ? num(vals.n) : 1; if (!(isFinite(nraw) && nraw >= 1 && nraw === Math.floor(nraw) && nraw <= 100)) errs.push('Number of bosses must be a whole number from 1 to 100.');
    if (errs.length) return { ok: false, error: errs[0] }; var n = nraw, bd = blockDims(v, face), A = bd.A, B = bd.B, T = bd.T, r = v.r, hc = v.hc;
    var ranged = ['l', 'w', 'h', 'r', 'hc'].map(function (k) { return range(v[k], k); }).filter(Boolean)[0]; if (ranged) return { ok: false, error: ranged };
    if (!(2 * r <= Math.min(A, B))) return { ok: false, error: 'The boss does not fit on the face: its diameter must not be larger than the shorter side of the face (' + f(Math.min(A, B)) + ').' };
    if (!(n * PI * r * r < A * B)) return { ok: false, error: 'The bosses are too large for the face: their contact area must be less than the face area.' };
    var ex = exclude(opts), cover = n * PI * r * r, surf = [{ id: 'F', label: 'Carrying face, minus the ' + (n > 1 ? n + ' boss footprints' : 'boss footprint'), area: A * B - cover, kind: 'block' }, { id: 'O', label: 'Opposite face', area: A * B, kind: 'block' }, { id: 'K', label: 'Four side faces of the block', area: 2 * A * T + 2 * B * T, kind: 'block' }, { id: 'BL', label: (n > 1 ? n + ' boss side surfaces' : 'Boss side surface'), area: n * 2 * PI * r * hc, kind: 'boss' }, { id: 'BT', label: (n > 1 ? n + ' boss top faces' : 'Boss top face'), area: n * PI * r * r, kind: 'boss' }];
    var total = 0, all = 0, naive = 2 * (A * B + A * T + B * T) + n * (2 * PI * r * hc + 2 * PI * r * r), conv = function (x) { return x * U.to; };
    surf.forEach(function (q) { q.included = !ex[q.id]; all += q.area; if (q.included) total += q.area; });
    var blockOnly = surf.filter(function (q) { return q.kind === 'block'; }).reduce(function (a, q) { return a + q.area; }, 0), bossOnly = surf.filter(function (q) { return q.kind === 'boss'; }).reduce(function (a, q) { return a + q.area; }, 0);
    if (!isFinite(total) || !(total > 0)) return { ok: false, error: 'No exposed face is selected. Switch at least one face on.' };
    return { ok: true, kind: 'boss', unit: U.u, outUnit: U.key, to: U.to, face: face, n: n, dims: { A: A, B: B, T: T, r: r, hc: hc, l: v.l, w: v.w, h: v.h }, surfaces: surf.map(function (q) { return { id: q.id, label: q.label, kind: q.kind, area: conv(q.area), included: q.included }; }),
      components: [{ label: 'Block', closed: conv(2 * (A * B + A * T + B * T)), exposed: conv(blockOnly), selected: 0 }, { label: n > 1 ? n + ' bosses' : 'Boss', closed: conv(n * (2 * PI * r * hc + 2 * PI * r * r)), exposed: conv(bossOnly), selected: 0 }],
      joints: [{ i: 0, contact: conv(cover), step: 0 }], values: { total: conv(total), allFaces: conv(all), naive: conv(naive), shared: conv(2 * cover) }, notes: [],
      steps: ['Block ' + f(A) + ' \u00d7 ' + f(B) + ' \u00d7 ' + f(T) + ' (the boss stands on the ' + f(A) + ' \u00d7 ' + f(B) + ' face). Boss radius ' + f(r) + ', height ' + f(hc) + ', number ' + n + ', in ' + S.LEN_SYM[U.u] + '.', 'Separate closed solids added up (naive sum): ' + S.fixed(naive, 4) + ' ' + S.LEN_SYM[U.u] + '\u00b2. Not the answer: each boss hides a disc of the block and its own bottom disc.',
        'Hidden joining faces: ' + n + ' \u00d7 \u03c0r\u00b2 on the block and ' + n + ' \u00d7 \u03c0r\u00b2 on the boss = ' + S.fixed(2 * cover, 4), 'Exposed: block ' + S.fixed(blockOnly, 4) + ' + boss ' + S.fixed(bossOnly, 4) + ' = ' + S.fixed(all, 4), 'Shortcut: block total + n \u00d7 2\u03c0r \u00d7 boss height = ' + S.fixed(2 * (A * B + A * T + B * T) + n * 2 * PI * r * hc, 4)] };
  }

  /* ---------- block with cut-outs ---------- */
  function cutout(vals, opts) {
    opts = opts || {}; var errs = [], U = unitInfo(opts, errs), face = ['top', 'front', 'side'].indexOf(opts.face) >= 0 ? opts.face : 'top', shape = opts.shape === 'rect' ? 'rect' : 'round', through = opts.depthMode !== 'blind';
    var extra = shape === 'round' ? [['d', 'Hole diameter d']] : [['a', 'Hole width a'], ['b', 'Hole length b']]; if (!through) extra.push(['dp', 'Hole depth']); var v = readBlock(vals, opts, errs, extra);
    var nraw = vals && vals.n !== undefined && String(vals.n).trim() !== '' ? num(vals.n) : 1; if (!(isFinite(nraw) && nraw >= 1 && nraw === Math.floor(nraw) && nraw <= 100)) errs.push('Number of holes must be a whole number from 1 to 100.');
    if (errs.length) return { ok: false, error: errs[0] }; var n = nraw, bd = blockDims(v, face), A = bd.A, B = bd.B, T = bd.T, Ah, Ph, depth = through ? T : v.dp;
    var ranged = Object.keys(v).map(function (k) { return range(v[k], k); }).filter(Boolean)[0]; if (ranged) return { ok: false, error: ranged };
    if (shape === 'round') { if (!(v.d <= Math.min(A, B))) return { ok: false, error: 'The hole does not fit on the face: its diameter must not be larger than the shorter side of the face (' + f(Math.min(A, B)) + ').' }; Ah = PI * v.d * v.d / 4; Ph = PI * v.d; }
    else { if (!(v.a <= A && v.b <= B)) return { ok: false, error: 'The hole does not fit on the face: it must be no larger than the face (' + f(A) + ' \u00d7 ' + f(B) + ').' }; Ah = v.a * v.b; Ph = 2 * (v.a + v.b); }
    if (!through && !(depth < T)) return { ok: false, error: 'A blind hole must be shallower than the block is thick (' + f(T) + '). Use a through hole for a hole that goes right through.' };
    if (!(n * Ah < A * B)) return { ok: false, error: 'The holes are too large for the face: their total opening area must be less than the face area.' };
    var ex = exclude(opts), blockTotal = 2 * (A * B + A * T + B * T), conv = function (x) { return x * U.to; }, plural = n > 1 ? n + ' holes' : 'hole';
    var surf = [{ id: 'F', label: 'Face with the ' + plural + ', openings taken out', area: A * B - n * Ah, kind: 'block' }, { id: 'O', label: through ? 'Opposite face, openings taken out' : 'Opposite face', area: through ? A * B - n * Ah : A * B, kind: 'block' }, { id: 'K', label: 'Four side faces of the block', area: 2 * A * T + 2 * B * T, kind: 'block' }, { id: 'W', label: (n > 1 ? n + ' hole walls' : 'Hole wall'), area: n * Ph * depth, kind: 'hole' }];
    if (!through) surf.push({ id: 'FL', label: (n > 1 ? n + ' hole floors' : 'Hole floor'), area: n * Ah, kind: 'hole' });
    var total = 0, all = 0; surf.forEach(function (q) { q.included = !ex[q.id]; all += q.area; if (q.included) total += q.area; });
    if (!isFinite(total) || !(total > 0)) return { ok: false, error: 'No exposed face is selected. Switch at least one face on.' };
    var removed = n * Ah * (through ? 2 : 1), gained = n * Ph * depth + (through ? 0 : n * Ah);
    return { ok: true, kind: 'cutout', unit: U.u, outUnit: U.key, to: U.to, face: face, shape: shape, through: through, n: n, dims: { A: A, B: B, T: T, Ah: Ah, Ph: Ph, depth: depth, d: v.d, a: v.a, b: v.b, l: v.l, w: v.w, h: v.h }, surfaces: surf.map(function (q) { return { id: q.id, label: q.label, kind: q.kind, area: conv(q.area), included: q.included }; }),
      components: [{ label: 'Block faces', closed: conv(blockTotal), exposed: conv(surf.filter(function (q) { return q.kind === 'block'; }).reduce(function (a, q) { return a + q.area; }, 0)), selected: 0 }, { label: 'Hole surfaces', closed: 0, exposed: conv(surf.filter(function (q) { return q.kind === 'hole'; }).reduce(function (a, q) { return a + q.area; }, 0)), selected: 0 }],
      joints: [], values: { total: conv(total), allFaces: conv(all), naive: conv(blockTotal), shared: conv(removed), gained: conv(gained) }, notes: [],
      steps: ['Block ' + f(A) + ' \u00d7 ' + f(B) + ' \u00d7 ' + f(T) + ' (the ' + plural + ' ' + (through ? 'go right through the ' + f(T) + ' thickness' : 'are ' + f(depth) + ' deep, blind') + '), in ' + S.LEN_SYM[U.u] + '.', 'Uncut block: ' + S.fixed(blockTotal, 4) + ' ' + S.LEN_SYM[U.u] + '\u00b2.', 'Each opening removes ' + S.fixed(Ah, 4) + (through ? ' from both faces (' + S.fixed(2 * Ah, 4) + ')' : ' from the face') + '. Each hole adds its wall, perimeter \u00d7 depth = ' + S.fixed(Ph, 4) + ' \u00d7 ' + f(depth) + ' = ' + S.fixed(Ph * depth, 4) + (through ? '.' : ', and its floor ' + S.fixed(Ah, 4) + '.'),
        'Exposed: ' + surf.map(function (q) { return S.fixed(q.area, 4); }).join(' + ') + ' = ' + S.fixed(all, 4), 'Shortcut: uncut block ' + (through ? '\u2212 ' + n + ' \u00d7 2 \u00d7 opening + ' : '+ ') + n + ' \u00d7 perimeter \u00d7 depth' + (through ? '' : ' (the blind hole floor replaces the opening)') + ' = ' + S.fixed(blockTotal - removed + gained, 4)] };
  }

  /* ---------- wireframes (true proportions) ---------- */
  function arc(M, cx, cy, r, a0, a1, N) { var i, p = []; for (i = 0; i <= N; i++) { var a = a0 + (a1 - a0) * i / N; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }
  function mesh(res) {
    var M = { v: [], e: [] }, add = function (p) { M.v.push(p); return M.v.length - 1; }, edge = function (a, b) { M.e.push([a, b]); }, loop = function (ix) { for (var i = 0; i < ix.length; i++) edge(ix[i], ix[(i + 1) % ix.length]); }, i, j, N = 32;
    var ringAt = function (rad, y) { var ix = []; for (var q = 0; q < N; q++) ix.push(add([rad * Math.cos(2 * PI * q / N), y, rad * Math.sin(2 * PI * q / N)])); return ix; };
    if (res.kind === 'stack') { /* profile (radius, y) of the outline, domes as arcs */
      var prof = [], y = 0, prevR = null;
      res.sections.forEach(function (s, q) { var g = s.g, y1 = y + g.H;
        if (s.type === 'dome-up') { arc(M, 0, y, g.Rb, 0, PI / 2, 8).forEach(function (p) { prof.push([p[0], p[1]]); }); }
        else if (s.type === 'dome-down') { arc(M, 0, y + g.H, g.Rt, -PI / 2, 0, 8).forEach(function (p) { prof.push([p[0], p[1]]); }); }
        else { prof.push([g.Rb, y]); prof.push([g.Rt, y1]); } y = y1; });
      var uniq = []; prof.forEach(function (p) { var l = uniq[uniq.length - 1]; if (!l || Math.abs(l[0] - p[0]) > 1e-12 || Math.abs(l[1] - p[1]) > 1e-12) uniq.push(p); });
      var rings = []; uniq.forEach(function (p) { if (p[0] > 1e-12) rings.push(ringAt(p[0], p[1])); }); rings.forEach(function (r) { loop(r); });
      for (j = 0; j < N; j += 4) { var prev = null; uniq.forEach(function (p) { var k = p[0] > 1e-12 ? add([p[0] * Math.cos(2 * PI * j / N), p[1], p[0] * Math.sin(2 * PI * j / N)]) : add([0, p[1], 0]); if (prev !== null) edge(prev, k); prev = k; }); }
      if (res.sections[0].g.Rb > 0) { /* flat bottom: nothing extra, the bottom ring is already drawn */ }
    } else {
      var d = res.dims, A = d.A, B = d.B, T = d.T, cs = []; [-1, 1].forEach(function (zz) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (xy) { cs.push(add([xy[0] * A / 2, zz * T / 2, xy[1] * B / 2])); }); }); loop(cs.slice(0, 4)); loop(cs.slice(4)); for (i = 0; i < 4; i++) edge(cs[i], cs[i + 4]);
      var spots = [], nn = res.n, cols = Math.ceil(Math.sqrt(nn)), rows = Math.ceil(nn / cols); for (i = 0; i < nn; i++) { var cx = (((i % cols) + 0.5) / cols - 0.5) * A * 0.7, cz = ((Math.floor(i / cols) + 0.5) / rows - 0.5) * B * 0.7; spots.push([cx, cz]); }
      if (res.kind === 'boss') spots.forEach(function (s) { var lo = [], hi = [], q; for (q = 0; q < 16; q++) { var a = 2 * PI * q / 16; lo.push(add([s[0] + d.r * Math.cos(a), T / 2, s[1] + d.r * Math.sin(a)])); hi.push(add([s[0] + d.r * Math.cos(a), T / 2 + d.hc, s[1] + d.r * Math.sin(a)])); } loop(lo); loop(hi); for (q = 0; q < 16; q += 4) edge(lo[q], hi[q]); });
      else spots.forEach(function (s) { var lo = [], hi = [], q, top = T / 2, bot = T / 2 - d.depth; if (res.shape === 'round') { for (q = 0; q < 16; q++) { var a = 2 * PI * q / 16; lo.push(add([s[0] + d.d / 2 * Math.cos(a), bot, s[1] + d.d / 2 * Math.sin(a)])); hi.push(add([s[0] + d.d / 2 * Math.cos(a), top, s[1] + d.d / 2 * Math.sin(a)])); } loop(lo); loop(hi); for (q = 0; q < 16; q += 4) edge(lo[q], hi[q]); }
        else { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (xy) { lo.push(add([s[0] + xy[0] * d.a / 2, bot, s[1] + xy[1] * d.b / 2])); hi.push(add([s[0] + xy[0] * d.a / 2, top, s[1] + xy[1] * d.b / 2])); }); loop(lo); loop(hi); for (q = 0; q < 4; q++) edge(lo[q], hi[q]); } });
    }
    var mn = [1e300, 1e300, 1e300], mx = [-1e300, -1e300, -1e300]; M.v.forEach(function (p) { for (var k = 0; k < 3; k++) { if (p[k] < mn[k]) mn[k] = p[k]; if (p[k] > mx[k]) mx[k] = p[k]; } });
    var c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2]; M.v = M.v.map(function (p) { return [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; }); M.size = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]]; return M;
  }
  return { TYPES: TYPES, TB: TB, PRESETS: PRESETS, MAXSEC: MAXSEC, stack: stack, boss: boss, cutout: cutout, mesh: mesh, geom: geom };
});
