/* Elecmetric Surface Area Calculator, Mode 03: Open & Closed Container Surface Calculator. Engine on top of tools/surfarea_engine.js (SURF), which does the unit handling and input checks.
   A container is a solid with some faces present and some left open. Four different quantities are kept apart, because they are different engineering numbers:
     outside  = the outer face of every face that is present (the external shell),
     inside   = the inner face of every face that is present (everything a coating or liquid can reach when the container is full),
     wetted   = the inside surface up to a liquid level,
     sheet    = the outside faces cut from sheet or plate, plus an allowance for seams and waste,
   and, for a wall with thickness, boundary = outside + inside + rim, the whole surface of the wall material, where the rim is the edge face left round each opening.
   Wall thickness is supported for the cylinder and the rectangular tank only (the offset of a cone or a dome wall is not a simple subtraction). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./surfarea_engine.js')); else root.SURF3 = factory(root.SURF); })(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';
  var PI = Math.PI;
  var CONT = [
    { id: 'cylinder', name: 'Cylindrical tank or drum', eng: 'cylinder', thick: true, inputs: [{ k: 'r', label: 'Radius r', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }],
      note: 'A cylinder standing upright, or lying on its side. The radius and the height (or length) are measured to the same side of the wall: inside or outside, as you choose.' },
    { id: 'rectangular', name: 'Rectangular tank or box', eng: 'rectangular-prism', thick: true, inputs: [{ k: 'l', label: 'Length l', kind: 'len' }, { k: 'w', label: 'Width w', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }],
      note: 'A box with six faces, each of which can be present or left open. A cube is a rectangular tank with equal sides.' },
    { id: 'cone', name: 'Conical hopper or funnel (apex down)', eng: 'cone', thick: false, inputs: [{ k: 'r', label: 'Top radius r', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }],
      note: 'A cone with its point at the bottom. The flat circular face at the top is the lid; leave it out for an open hopper. Thin wall only.' },
    { id: 'frustum', name: 'Bucket or tapered tank (conical frustum)', eng: 'conical-frustum', thick: false, inputs: [{ k: 'R', label: 'Bottom radius R', kind: 'len' }, { k: 'r', label: 'Top radius r', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }],
      note: 'A frustum standing on its bottom radius R, with the top radius r. Thin wall only.' },
    { id: 'hemisphere', name: 'Hemispherical bowl or dome tank', eng: 'hemisphere', thick: false, inputs: [{ k: 'r', label: 'Radius r', kind: 'len' }],
      note: 'A bowl with its curve at the bottom. The flat circular face at the top is the lid; leave it out for an open bowl. Thin wall only.' }
  ];
  var BY = {}; CONT.forEach(function (c) { BY[c.id] = c; });
  function faces(id, orient) {
    if (id === 'cylinder') return orient === 'horizontal' ? [['e1', 'Left end', 'end'], ['e2', 'Right end', 'end'], ['shell', 'Curved shell', 'wall']] : [['e1', 'Bottom', 'end'], ['e2', 'Top', 'end'], ['shell', 'Curved wall', 'wall']];
    if (id === 'rectangular') return [['bottom', 'Bottom', 'end'], ['top', 'Top', 'end'], ['front', 'Front wall', 'wall'], ['back', 'Back wall', 'wall'], ['left', 'Left wall', 'wall'], ['right', 'Right wall', 'wall']];
    if (id === 'cone') return [['shell', 'Conical wall', 'wall'], ['top', 'Top lid', 'end']];
    if (id === 'frustum') return [['shell', 'Sloping wall', 'wall'], ['bottom', 'Bottom', 'end'], ['top', 'Top', 'end']];
    return [['shell', 'Curved bowl', 'wall'], ['top', 'Top lid', 'end']];
  }
  function F(list, on) { var o = {}; list.forEach(function (f) { o[f] = on.indexOf(f) >= 0; }); return o; }
  function presets(id, orient) {
    var fs = faces(id, orient).map(function (f) { return f[0]; });
    if (id === 'cylinder') return orient === 'horizontal' ? [['closed', 'Both ends closed', F(fs, ['e1', 'e2', 'shell'])], ['one', 'One end open', F(fs, ['e1', 'shell'])], ['pipe', 'Both ends open (shell only)', F(fs, ['shell'])]] :
      [['open-top', 'Open top, closed bottom', F(fs, ['e1', 'shell'])], ['closed', 'Both ends closed', F(fs, ['e1', 'e2', 'shell'])], ['open-bottom', 'Open bottom, closed top', F(fs, ['e2', 'shell'])], ['pipe', 'Both ends open (shell only)', F(fs, ['shell'])]];
    if (id === 'rectangular') return [['open-top', 'Open top, closed bottom', F(fs, ['bottom', 'front', 'back', 'left', 'right'])], ['closed', 'Fully closed', F(fs, fs)], ['sleeve', 'Open top and bottom (four walls)', F(fs, ['front', 'back', 'left', 'right'])]];
    if (id === 'cone') return [['open', 'Open top (conical wall only)', F(fs, ['shell'])], ['closed', 'Closed with a lid', F(fs, fs)]];
    if (id === 'frustum') return [['bucket', 'Open top, closed bottom (bucket)', F(fs, ['shell', 'bottom'])], ['closed', 'Fully closed', F(fs, fs)], ['sleeve', 'Open both ends (wall only)', F(fs, ['shell'])], ['inverted', 'Open bottom, closed top', F(fs, ['shell', 'top'])]];
    return [['bowl', 'Open bowl (curved wall only)', F(fs, ['shell'])], ['closed', 'Closed with a lid', F(fs, fs)]];
  }
  /* area of each face of a container of given working-unit dimensions */
  function areas(id, d) {
    if (id === 'cylinder') { var e = PI * d.r * d.r, w = 2 * PI * d.r * d.h; return { e1: e, e2: e, shell: w }; }
    if (id === 'rectangular') return { bottom: d.l * d.w, top: d.l * d.w, front: d.l * d.h, back: d.l * d.h, left: d.w * d.h, right: d.w * d.h };
    if (id === 'cone') { var s = Math.sqrt(d.r * d.r + d.h * d.h); return { shell: PI * d.r * s, top: PI * d.r * d.r }; }
    if (id === 'frustum') { var s2 = Math.sqrt((d.R - d.r) * (d.R - d.r) + d.h * d.h); return { shell: PI * (d.R + d.r) * s2, bottom: PI * d.R * d.R, top: PI * d.r * d.r }; }
    return { shell: 2 * PI * d.r * d.r, top: PI * d.r * d.r };
  }
  /* inside surface wetted up to fraction f (0 to 1) of the inside height, working-unit dimensions d, faces on */
  function wetted(id, orient, d, on, f) {
    var A = areas(id, d), t = 0, level;
    if (id === 'cylinder' && orient === 'horizontal') {
      level = f * 2 * d.r; var th = 2 * Math.acos(Math.max(-1, Math.min(1, (d.r - level) / d.r))), seg = d.r * d.r / 2 * (th - Math.sin(th));
      if (on.e1) t += seg; if (on.e2) t += seg; if (on.shell) t += d.r * th * d.h; return t;
    }
    if (id === 'cylinder') { if (on.e1) t += A.e1; if (on.shell) t += 2 * PI * d.r * f * d.h; if (on.e2 && f >= 1) t += A.e2; return t; }
    if (id === 'rectangular') { if (on.bottom) t += A.bottom; level = f * d.h; if (on.front) t += d.l * level; if (on.back) t += d.l * level; if (on.left) t += d.w * level; if (on.right) t += d.w * level; if (on.top && f >= 1) t += A.top; return t; }
    if (id === 'cone') { if (on.shell) t += A.shell * f * f; if (on.top && f >= 1) t += A.top; return t; }
    if (id === 'frustum') { var s = Math.sqrt((d.R - d.r) * (d.R - d.r) + d.h * d.h), rho = d.R + (d.r - d.R) * f; if (on.bottom) t += A.bottom; if (on.shell) t += PI * (d.R + rho) * s * f; if (on.top && f >= 1) t += A.top; return t; }
    if (on.shell) t += 2 * PI * d.r * (f * d.r); if (on.top && f >= 1) t += A.top; return t;
  }
  function num(x) { return S.parse(x); }

  /* compute(id, values, opts): opts { unit, units, outUnit, orient, dimsAre:'inside'|'outside', t, tUnit, fill (percent), waste (percent), faces {faceId: bool} } */
  function compute(id, values, opts) {
    opts = opts || {}; var c = BY[id]; if (!c) return { ok: false, error: 'Unknown container.' };
    var orient = id === 'cylinder' && opts.orient === 'horizontal' ? 'horizontal' : 'vertical', fl = faces(id, orient), on = {}, any = false, i;
    var pre = presets(id, orient)[0][2]; fl.forEach(function (f) { on[f[0]] = opts.faces && opts.faces[f[0]] !== undefined ? !!opts.faces[f[0]] : pre[f[0]]; if (on[f[0]]) any = true; });
    var r0 = S.compute(c.eng, values, { unit: opts.unit, units: opts.units, outUnit: opts.outUnit });
    if (!r0.ok) return r0;
    if (!any) return { ok: false, error: 'Select at least one face to include.' };
    var tIn = opts.t === undefined || String(opts.t).trim() === '' ? 0 : num(opts.t), tu = opts.tUnit || r0.work;
    if (!isFinite(tIn) || tIn < 0) return { ok: false, error: 'Wall thickness must be a number, 0 or greater.' };
    var fillP = opts.fill === undefined || String(opts.fill).trim() === '' ? 100 : num(opts.fill), wasteP = opts.waste === undefined || String(opts.waste).trim() === '' ? 0 : num(opts.waste);
    if (!isFinite(fillP) || fillP < 0 || fillP > 100) return { ok: false, error: 'The fill level must be a number from 0 to 100 percent.' };
    if (!isFinite(wasteP) || wasteP < 0 || wasteP > 1000) return { ok: false, error: 'The allowance must be a number from 0 to 1000 percent.' };
    var wf = r0.workFactor, t = tIn * S.LEN[tu] / wf, toOut = r0.total / r0.totalWork, d0 = r0.dims, inner, outer, notes = [], steps = [];
    if (t > 0 && !c.thick) return { ok: false, error: 'Wall thickness can be used with the cylinder and the rectangular tank only. Leave it at 0 for this container.' };
    if (t > 0) fl.forEach(function (f) { if (f[2] === 'wall' && !on[f[0]]) { any = 'x'; } });
    if (t > 0 && any === 'x') return { ok: false, error: 'With a wall thickness the side walls must stay included. Only the top and bottom (or the ends) can be left open.' };
    var givenInside = opts.dimsAre !== 'outside';
    function grow(d, sgn) { /* sgn +1: inside to outside, -1: outside to inside */
      var o = {};
      if (id === 'cylinder') { o.r = d.r + sgn * t; o.h = d.h + sgn * t * ((on.e1 ? 1 : 0) + (on.e2 ? 1 : 0)); }
      else { o.l = d.l + sgn * 2 * t; o.w = d.w + sgn * 2 * t; o.h = d.h + sgn * t * ((on.bottom ? 1 : 0) + (on.top ? 1 : 0)); }
      return o;
    }
    if (t > 0) { if (givenInside) { inner = d0; outer = grow(d0, 1); } else { outer = d0; inner = grow(d0, -1); } if (Object.keys(inner).some(function (k) { return !(inner[k] > 0); })) return { ok: false, error: 'The wall is too thick for these dimensions: the inside would have no size.' }; }
    else { inner = d0; outer = d0; }
    var Ao = areas(id, outer), Ai = areas(id, inner), out = 0, ins = 0, rim = 0, fa = fl.map(function (f) { return { id: f[0], label: f[1], role: f[2], included: on[f[0]], out: Ao[f[0]] * toOut, inn: Ai[f[0]] * toOut }; });
    fl.forEach(function (f) { if (on[f[0]]) { out += Ao[f[0]]; ins += Ai[f[0]]; } else if (t > 0 && f[2] === 'end') rim += Ao[f[0]] - Ai[f[0]]; });
    var wet = wetted(id, orient, inner, on, fillP / 100);
    var res = { ok: true, container: c.name, orient: orient, work: r0.work, outUnit: r0.outUnit, faces: fa, on: on, thick: t > 0, fill: fillP, waste: wasteP, dimsAre: givenInside ? 'inside' : 'outside', inner: inner, outer: outer, tWork: t, workFactor: wf, notes: notes, steps: steps };
    var V = { outside: out * toOut, inside: ins * toOut, wetted: wet * toOut, sheet: out * toOut * (1 + wasteP / 100) };
    if (t > 0) { V.rim = rim * toOut; V.boundary = V.outside + V.inside + V.rim; }
    res.values = V; res.toOut = toOut;
    var sym = function (x) { return S.fixed(x * toOut, 4); };
    var inc = fl.filter(function (f) { return on[f[0]]; }).map(function (f) { return f[1].toLowerCase(); }).join(', ');
    steps.push('Faces present: ' + inc + (fl.some(function (f) { return !on[f[0]]; }) ? '. Left open: ' + fl.filter(function (f) { return !on[f[0]]; }).map(function (f) { return f[1].toLowerCase(); }).join(', ') : '. None left open') + '.');
    if (t > 0) steps.push('Wall thickness ' + S.fmt(t) + ' ' + S.LEN_SYM[r0.work] + '. Dimensions given are ' + res.dimsAre + ' dimensions, so the ' + (givenInside ? 'outside' : 'inside') + ' dimensions are ' + (givenInside ? 'larger' : 'smaller') + ' by the wall thickness on every side that has a wall.');
    steps.push('Outside surface = outer faces present: ' + S.fixed(V.outside, 4));
    steps.push('Inside surface = inner faces present: ' + S.fixed(V.inside, 4));
    steps.push('Wetted surface at ' + S.fmt(fillP) + '% of the inside height: ' + S.fixed(V.wetted, 4));
    steps.push('Sheet material = outside surface \u00d7 (1 + ' + S.fmt(wasteP) + '%) = ' + S.fixed(V.sheet, 4));
    if (t > 0) steps.push('Rim (edge of the wall round each opening) = ' + S.fixed(V.rim, 4) + '. Wall boundary = outside + inside + rim = ' + S.fixed(V.boundary, 4));
    if (t === 0) notes.push('Thin wall: the inside and outside areas are the same. Enter a wall thickness to separate them.');
    return res;
  }
  return { CONT: CONT, BY: BY, faces: faces, presets: presets, areas: areas, wetted: wetted, compute: compute };
});
