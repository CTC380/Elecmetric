/* Elecmetric Composite Area Engine (Area Calculator, Mode 04).
   Two methods.
   1) quickSum(rows): net = sum of added areas - sum of removed areas, each row any Mode 01 shape (tools/area_engine.js). No positions, so overlaps cannot be detected; the caller must say so.
   2) layout(components): positioned rectangles, triangles, circles and polygons. Net region = union(added) minus union(removed), so a region covered by two added shapes is counted once.
      Area: exact slab integration (the region is linear between consecutive crossing abscissas). Boundary: every polygon edge is split where other shapes cross or touch it,
      a piece is on the boundary when the inside/outside state differs across it, pieces are chained into loops, and the loop orientation separates the outer boundary from openings.
      Circles are 720-sided polygons with the radius set so the polygon has exactly the circle's area; curved results are accurate to a few parts per million and are labelled approximate.
   API: COMP.quickSum(rows, opts) · COMP.layout(components, unit) · COMP.TYPES                                                                                        */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./area_engine.js'), require('./polygon_engine.js')); else root.COMP = factory(root.AREA, root.POLY);
})(typeof self !== 'undefined' ? self : this, function (AREA, POLY) {
  'use strict';
  var PI = Math.PI, LU = AREA.LENGTH_UNITS, NC = 720, MAXC = 30, MAXV = 1e15;
  var fail = function (m) { return { ok: false, error: m }; };
  var TYPES = [
    { id: 'rect', name: 'Rectangle', fields: [['x', 'x of lower-left corner'], ['y', 'y of lower-left corner'], ['w', 'Width'], ['h', 'Height']], pos: ['w', 'h'] },
    { id: 'tri', name: 'Triangle (three corners)', fields: [['x1', 'x of corner 1'], ['y1', 'y of corner 1'], ['x2', 'x of corner 2'], ['y2', 'y of corner 2'], ['x3', 'x of corner 3'], ['y3', 'y of corner 3']], pos: [] },
    { id: 'circle', name: 'Circle', fields: [['cx', 'x of centre'], ['cy', 'y of centre'], ['r', 'Radius']], pos: ['r'] },
    { id: 'poly', name: 'Polygon (corner list)', fields: [], pos: [] }
  ];

  /* ---------- geometry helpers ---------- */
  function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
  function polyArea(p) { var s = 0, i, o = p[0]; for (i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += (a[0] - o[0]) * (b[1] - o[1]) - (b[0] - o[0]) * (a[1] - o[1]); } return s / 2; }
  function circlePoly(cx, cy, r) { var rr = r * Math.sqrt((2 * PI / NC) / Math.sin(2 * PI / NC)), p = [], i; for (i = 0; i < NC; i++) p.push([cx + rr * Math.cos(2 * PI * i / NC), cy + rr * Math.sin(2 * PI * i / NC)]); return p; }
  function inPoly(p, pt) { var c = false, i, j, n = p.length; for (i = 0, j = n - 1; i < n; j = i++) { if ((p[i][1] > pt[1]) !== (p[j][1] > pt[1]) && pt[0] < (p[j][0] - p[i][0]) * (pt[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; } return c; }
  /* parameters t on segment a->b where segment c->d touches or crosses it (includes collinear overlap end points) */
  function touchParams(a, b, c, d, tol) {
    var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx, qx = c[0] - a[0], qy = c[1] - a[1], out = [], len2 = rx * rx + ry * ry;
    if (Math.abs(den) > 1e-14 * Math.sqrt(len2 * (sx * sx + sy * sy))) { var t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den, e = 1e-12; if (t >= -e && t <= 1 + e && u >= -e && u <= 1 + e) out.push(Math.min(1, Math.max(0, t))); return out; }
    var cr = qx * ry - qy * rx; if (Math.abs(cr) > tol * Math.sqrt(len2)) return out; /* parallel, not collinear */
    [c, d].forEach(function (q) { var t2 = ((q[0] - a[0]) * rx + (q[1] - a[1]) * ry) / len2; if (t2 > 0 && t2 < 1) out.push(t2); }); return out;
  }
  function segIntX(a, b, c, d) { /* x of crossing or touching between two segments (single point) */ var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx; if (den === 0) return null; var qx = c[0] - a[0], qy = c[1] - a[1], t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den; if (t < 0 || t > 1 || u < 0 || u > 1) return null; return a[0] + t * rx; }

  /* interval arithmetic on sorted disjoint [lo, hi] pairs */
  function ivUnion(lists) { var all = []; lists.forEach(function (l) { l.forEach(function (v) { all.push(v); }); }); all.sort(function (p, q) { return p[0] - q[0]; }); var out = []; all.forEach(function (v) { var l = out[out.length - 1]; if (l && v[0] <= l[1]) { if (v[1] > l[1]) l[1] = v[1]; } else out.push([v[0], v[1]]); }); return out; }
  function ivSub(A, B) { var out = [], j = 0; A.forEach(function (a) { var lo = a[0]; B.forEach(function (b) { if (b[1] <= lo || b[0] >= a[1]) return; if (b[0] > lo) out.push([lo, b[0]]); lo = Math.max(lo, b[1]); }); if (lo < a[1]) out.push([lo, a[1]]); }); void j; return out; }
  function ivLen(A) { var s = 0; A.forEach(function (a) { s += a[1] - a[0]; }); return s; }

  /* slabs over a set of polygons */
  function buildSlabs(polys) {
    var xs = [], scale = 0, i, j, a, b;
    polys.forEach(function (p) { p.forEach(function (q) { xs.push(q[0]); scale = Math.max(scale, Math.abs(q[0]), Math.abs(q[1])); }); });
    var bb = polys.map(function (p) { var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; p.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); return [x0, y0, x1, y1]; });
    for (i = 0; i < polys.length; i++) for (j = i + 1; j < polys.length; j++) {
      if (bb[i][2] < bb[j][0] || bb[j][2] < bb[i][0] || bb[i][3] < bb[j][1] || bb[j][3] < bb[i][1]) continue;
      var P = polys[i], Q = polys[j], m = P.length, n = Q.length, e, f;
      for (e = 0; e < m; e++) { a = P[e]; b = P[(e + 1) % m]; var ex0 = Math.min(a[0], b[0]), ex1 = Math.max(a[0], b[0]), ey0 = Math.min(a[1], b[1]), ey1 = Math.max(a[1], b[1]); if (ex1 < bb[j][0] || ex0 > bb[j][2] || ey1 < bb[j][1] || ey0 > bb[j][3]) continue;
        for (f = 0; f < n; f++) { var c = Q[f], d = Q[(f + 1) % n]; if (Math.max(c[0], d[0]) < ex0 || Math.min(c[0], d[0]) > ex1 || Math.max(c[1], d[1]) < ey0 || Math.min(c[1], d[1]) > ey1) continue; var x = segIntX(a, b, c, d); if (x !== null) xs.push(x); } }
    }
    xs.sort(function (p, q) { return p - q; }); var tol = 1e-12 * Math.max(scale, 1), ux = []; xs.forEach(function (x) { if (!ux.length || x - ux[ux.length - 1] > tol) ux.push(x); });
    var slabs = []; for (i = 0; i + 1 < ux.length; i++) {
      var xm = (ux[i] + ux[i + 1]) / 2, ivs = polys.map(function (p, k) {
        if (xm < bb[k][0] || xm > bb[k][2]) return []; var ys = [], n2 = p.length, t; for (t = 0; t < n2; t++) { var u = p[t], v = p[(t + 1) % n2]; if ((u[0] < xm) !== (v[0] < xm) && u[0] !== v[0]) ys.push(u[1] + (v[1] - u[1]) * (xm - u[0]) / (v[0] - u[0])); }
        ys.sort(function (p1, q1) { return p1 - q1; }); var out = []; for (t = 0; t + 1 < ys.length; t += 2) out.push([ys[t], ys[t + 1]]); return out; });
      slabs.push({ w: ux[i + 1] - ux[i], ivs: ivs });
    }
    return slabs;
  }
  function areaOf(slabs, add, rem) { var s = 0; slabs.forEach(function (sl) { var A = ivUnion(add.map(function (k) { return sl.ivs[k]; })); if (rem.length) A = ivSub(A, ivUnion(rem.map(function (k) { return sl.ivs[k]; }))); s += sl.w * ivLen(A); }); return s; }

  /* ---------- quick sum ---------- */
  function quickSum(rows, opts) {
    opts = opts || {}; if (!rows || !rows.length) return fail('Add at least one component.'); if (rows.length > MAXC) return fail('At most ' + MAXC + ' components are supported.');
    var out = [], add = 0, sub = 0, i, hasAdd = false;
    for (i = 0; i < rows.length; i++) {
      var rw = rows[i], r = AREA.solve(rw.shape, rw.vals, { units: rw.units || {}, angle: rw.angle, unit: rw.unit || opts.unit || 'm' }); if (!r.ok) return fail('Component ' + (i + 1) + ' (' + (AREA.BY_ID[rw.shape] ? AREA.BY_ID[rw.shape].name : rw.shape) + '): ' + r.error);
      if (rw.op === 'sub') sub += r.areaM2; else { add += r.areaM2; hasAdd = true; } out.push({ name: rw.name || ('Component ' + (i + 1)), shape: r.shape.name, op: rw.op === 'sub' ? 'sub' : 'add', areaM2: r.areaM2, exact: r.exact || null });
    }
    if (!hasAdd) return fail('Add at least one shape to add. A composite needs something to remove from.');
    var net = add - sub; if (!(net > 1e-12 * add)) return fail('The removed area (' + AREA.fmt(sub, 4) + ' m²) is not smaller than the added area (' + AREA.fmt(add, 4) + ' m²), so nothing is left.');
    return { ok: true, mode: 'quick', comps: out, addM2: add, subM2: sub, areaM2: net, warnings: ['Quick sum adds and subtracts the areas as entered. It cannot tell whether shapes overlap, so overlapping added shapes would be counted twice. Use the positioned layout for that.'] };
  }

  /* ---------- positioned layout ---------- */
  function num(v, label, allowZero, neg) { var x = typeof v === 'number' ? v : AREA.parseNumber(v); if (!isFinite(x)) return { e: label + ' is missing or not a number.' }; if (Math.abs(x) > MAXV) return { e: label + ' is too large.' }; if (!neg && (allowZero ? x < 0 : x <= 0)) return { e: label + ' must be greater than zero.' }; return { v: x }; }
  function layout(comps, unit) {
    unit = unit || 'm'; if (!LU[unit]) return fail('Unknown length unit.'); var k = LU[unit].m;
    if (!comps || !comps.length) return fail('Add at least one component.'); if (comps.length > MAXC) return fail('At most ' + MAXC + ' components are supported.');
    var polys = [], meta = [], i, c, g, name, warnings = [], approx = false;
    for (i = 0; i < comps.length; i++) {
      c = comps[i]; name = c.name || ('Component ' + (i + 1)); var pre = name + ': ', pts, own = undefined;
      if (c.type === 'rect') { var X = num(c.x, pre + 'x', 0, true), Y = num(c.y, pre + 'y', 0, true), W = num(c.w, pre + 'width'), H = num(c.h, pre + 'height'), bad = [X, Y, W, H].filter(function (q) { return q.e; })[0]; if (bad) return fail(bad.e); pts = [[X.v, Y.v], [X.v + W.v, Y.v], [X.v + W.v, Y.v + H.v], [X.v, Y.v + H.v]]; }
      else if (c.type === 'tri') { var ids = ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'], vv = [], q; for (g = 0; g < 6; g++) { q = num(c[ids[g]], pre + ids[g], 0, true); if (q.e) return fail(q.e); vv.push(q.v); } pts = [[vv[0], vv[1]], [vv[2], vv[3]], [vv[4], vv[5]]]; if (Math.abs(cross(pts[0], pts[1], pts[2])) < 1e-12 * Math.max(1, Math.abs(vv[0]) + Math.abs(vv[2]) + Math.abs(vv[4])) * Math.max(1, Math.abs(vv[1]) + Math.abs(vv[3]) + Math.abs(vv[5]))) return fail(pre + 'the three corners lie on one line, so there is no triangle.'); }
      else if (c.type === 'circle') { var CX = num(c.cx, pre + 'x of centre', 0, true), CY = num(c.cy, pre + 'y of centre', 0, true), R = num(c.r, pre + 'radius'), bd = [CX, CY, R].filter(function (q2) { return q2.e; })[0]; if (bd) return fail(bd.e); pts = circlePoly(CX.v, CY.v, R.v); approx = true; own = PI * R.v * R.v; }
      else if (c.type === 'poly') { var pp = POLY.parsePoints(c.text); if (!pp.ok) return fail(pre + pp.error); pts = pp.points; if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop(); if (pts.length < 3) return fail(pre + 'a polygon needs at least 3 points.'); if (pts.length > 500) return fail(pre + 'a polygon can have at most 500 points.'); if (POLY.selfIntersects(pts)) return fail(pre + 'the polygon crosses itself. Reorder its points.'); if (Math.abs(polyArea(pts)) < 1e-14) return fail(pre + 'the points lie on one line.'); }
      else return fail(pre + 'unknown shape type.');
      pts = pts.map(function (q3) { return [q3[0] * k, q3[1] * k]; }); if (own === undefined) own = Math.abs(polyArea(pts)); else own = own * k * k;
      polys.push(pts); meta.push({ name: name, type: c.type, op: c.op === 'sub' ? 'sub' : 'add', areaM2: own });
    }
    var addIdx = [], remIdx = []; meta.forEach(function (m, ix) { (m.op === 'sub' ? remIdx : addIdx).push(ix); });
    if (!addIdx.length) return fail('Add at least one shape to add. A composite needs something to remove from.');
    var slabs = buildSlabs(polys), uAdd = areaOf(slabs, addIdx, []), net = areaOf(slabs, addIdx, remIdx), sumAdd = 0, sumRem = 0;
    meta.forEach(function (m) { if (m.op === 'sub') sumRem += m.areaM2; else sumAdd += m.areaM2; });
    if (!(net > 1e-9 * uAdd)) return fail('The removed shapes cover all of the added area, so nothing is left.');
    /* per-component contribution, overlap aware and in listed order; contributions add up to the net area exactly */
    var seenAdd = [], seenRem = [], prevAdd = 0, prevRemArea = uAdd;
    meta.forEach(function (m, ix) {
      if (m.op === 'add') { seenAdd.push(ix); var ua = areaOf(slabs, seenAdd, []); m.contribM2 = ua - prevAdd; prevAdd = ua; m.overlapM2 = m.areaM2 - m.contribM2; }
      else { seenRem.push(ix); var an = areaOf(slabs, addIdx, seenRem); m.contribM2 = -(prevRemArea - an); prevRemArea = an; m.outsideM2 = m.areaM2 + m.contribM2; }
    });
    var tolA = 1e-7 * Math.max(uAdd, 1e-300);
    meta.forEach(function (m) {
      if (m.op === 'add' && m.overlapM2 > tolA) warnings.push(m.name + ' overlaps shapes listed before it: ' + AREA.fmt(m.overlapM2, 4) + ' m² is shared and is counted once.');
      if (m.op === 'sub') { if (m.outsideM2 > 1e-7 * Math.max(m.areaM2, 1e-300) && m.contribM2 > -1e-9 * m.areaM2) warnings.push(m.name + ' lies outside the added shapes (or inside an earlier opening), so it removes nothing.'); else if (m.outsideM2 > 1e-7 * Math.max(m.areaM2, 1e-300)) warnings.push(m.name + ' extends beyond the added shapes (or overlaps an earlier opening), so only ' + AREA.fmt(-m.contribM2, 4) + ' m² of it is removed.'); }
    });
    var res = { ok: true, mode: 'layout', unit: unit, comps: meta, polys: polys, addSumM2: sumAdd, remSumM2: sumRem, unionAddM2: uAdd, areaM2: net, overlapAddM2: sumAdd - uAdd, removedEffM2: uAdd - net, warnings: warnings, approx: approx, count: meta.length };
    boundary(res, polys, addIdx, remIdx); return res;
  }

  function boundary(res, polys, addIdx, remIdx) {
    var scale = 0, i, j; polys.forEach(function (p) { p.forEach(function (q) { scale = Math.max(scale, Math.abs(q[0]), Math.abs(q[1])); }); }); var span = scale || 1, tol = 1e-12 * span, eps = 1e-8 * span;
    var inside = function (pt) { var a = false, r = false; for (var t = 0; t < addIdx.length; t++) if (inPoly(polys[addIdx[t]], pt)) { a = true; break; } if (!a) return false; for (t = 0; t < remIdx.length; t++) if (inPoly(polys[remIdx[t]], pt)) { r = true; break; } return !r; };
    var kq = function (p) { return Math.round(p[0] / (1e-9 * span)) + ',' + Math.round(p[1] / (1e-9 * span)); }, segs = [], seen = {};
    var bbs = polys.map(function (p) { var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; p.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); return [x0, y0, x1, y1]; });
    for (i = 0; i < polys.length; i++) {
      var P = polys[i], m = P.length, e;
      for (e = 0; e < m; e++) {
        var a = P[e], b = P[(e + 1) % m], ts = [0, 1], ex0 = Math.min(a[0], b[0]) - tol, ex1 = Math.max(a[0], b[0]) + tol, ey0 = Math.min(a[1], b[1]) - tol, ey1 = Math.max(a[1], b[1]) + tol;
        for (j = 0; j < polys.length; j++) { if (j === i) continue; if (bbs[j][2] < ex0 || bbs[j][0] > ex1 || bbs[j][3] < ey0 || bbs[j][1] > ey1) continue; var Q = polys[j], n = Q.length, f;
          for (f = 0; f < n; f++) { var c = Q[f], d = Q[(f + 1) % n]; if (Math.max(c[0], d[0]) < ex0 || Math.min(c[0], d[0]) > ex1 || Math.max(c[1], d[1]) < ey0 || Math.min(c[1], d[1]) > ey1) continue; touchParams(a, b, c, d, tol).forEach(function (t) { ts.push(t); }); } }
        ts.sort(function (p1, q1) { return p1 - q1; });
        for (var s = 0; s + 1 < ts.length; s++) {
          if (ts[s + 1] - ts[s] < 1e-12) continue; var p0 = [a[0] + (b[0] - a[0]) * ts[s], a[1] + (b[1] - a[1]) * ts[s]], p1 = [a[0] + (b[0] - a[0]) * ts[s + 1], a[1] + (b[1] - a[1]) * ts[s + 1]], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (len < tol) continue;
          var mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], nx = -(p1[1] - p0[1]) / len, ny = (p1[0] - p0[0]) / len, L = inside([mid[0] + nx * eps, mid[1] + ny * eps]), R = inside([mid[0] - nx * eps, mid[1] - ny * eps]);
          if (L === R) continue; var from = L ? p0 : p1, to = L ? p1 : p0, key = kq(from) + '>' + kq(to); if (seen[key]) continue; seen[key] = true; segs.push({ a: from, b: to, len: len });
        }
      }
    }
    var total = 0; segs.forEach(function (s2) { total += s2.len; }); res.boundaryM = total; res.segments = segs.map(function (s3) { return [s3.a, s3.b]; });
    /* chain into loops; outer loops are counter-clockwise (interior on the left), openings clockwise */
    var out = {}, idx = 0; segs.forEach(function (s4, ix) { var key = kq(s4.a); (out[key] = out[key] || []).push(ix); }); var amb = Object.keys(out).some(function (kk) { return out[kk].length > 1; }), used = {}, outer = 0, holes = 0, loopArea = 0, ok = !amb;
    if (ok) { for (idx = 0; idx < segs.length && ok; idx++) { if (used[idx]) continue; var cur = idx, ar = 0, len2 = 0, startKey = kq(segs[idx].a), guard = 0; for (;;) { used[cur] = true; var sg = segs[cur]; ar += sg.a[0] * sg.b[1] - sg.b[0] * sg.a[1]; len2 += sg.len; var nk = kq(sg.b); if (nk === startKey) break; var nxt = out[nk]; if (!nxt || used[nxt[0]] || guard++ > segs.length) { ok = false; break; } cur = nxt[0]; } if (!ok) break; ar /= 2; loopArea += ar; if (ar > 0) outer += len2; else holes += len2; } }
    if (ok) { res.outerM = outer; res.openingsM = holes; res.loopAreaM2 = loopArea; } else { res.outerM = null; res.openingsM = null; res.loopAreaM2 = null; }
  }
  return { TYPES: TYPES, quickSum: quickSum, layout: layout };
});
