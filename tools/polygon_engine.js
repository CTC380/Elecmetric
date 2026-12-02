/* Elecmetric Polygon & Irregular Area Engine (Area Calculator, Mode 03).
   Coordinates: shoelace area (computed about the first vertex, so large survey coordinates do not lose precision), perimeter, centroid, orientation,
   self-intersection detection, ear-clipping triangulation as an independent cross-check.
   Survey: distance and bearing legs -> traverse coordinates, misclosure, precision ratio, Bowditch (compass rule) adjustment.
   Geographic: latitude and longitude -> spherical-excess area on the WGS84 authalic sphere (approximate, labelled) and haversine perimeter.
   API: POLY.parsePoints(text) · POLY.analyse(points, unit) · POLY.traverse(text, opts) · POLY.geo(text) · POLY.parseBearing(text)           */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./area_engine.js')); else root.POLY = factory(root.AREA);
})(typeof self !== 'undefined' ? self : this, function (AREA) {
  'use strict';
  var LU = AREA.LENGTH_UNITS, MAXV = 1e15, MAXN = 5000, RAD = Math.PI / 180, R_AUTH = 6371007.1809; /* WGS84 authalic radius, metres */
  var fail = function (m) { return { ok: false, error: m }; }, trim = function (x) { return String(parseFloat(x.toPrecision(12))); };

  function parsePoints(text) {
    var lines = String(text || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return s && s[0] !== '#'; }), pts = [], i, t, x, y;
    if (lines.length > MAXN) return fail('At most ' + MAXN + ' points are supported.');
    for (i = 0; i < lines.length; i++) {
      t = lines[i].split(/[,;\t ]+/).filter(Boolean); if (t.length === 3 && /^[A-Za-z]\w*$/.test(t[0])) t.shift();
      if (t.length !== 2) return fail('Line ' + (i + 1) + ' needs two numbers.'); x = AREA.parseNumber(t[0]); y = AREA.parseNumber(t[1]);
      if (!isFinite(x) || !isFinite(y)) return fail('Line ' + (i + 1) + ' has a value that is not a number.'); if (Math.abs(x) > MAXV || Math.abs(y) > MAXV) return fail('Line ' + (i + 1) + ' is too large.'); pts.push([x, y]);
    }
    return { ok: true, points: pts };
  }
  function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
  function properCross(p, q, r, s) { var d1 = cross(p, q, r), d2 = cross(p, q, s), d3 = cross(r, s, p), d4 = cross(r, s, q); return d1 * d2 < 0 && d3 * d4 < 0; }
  function selfIntersects(pts) { var n = pts.length, i, j; for (i = 0; i < n; i++) for (j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (properCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true; } return false; }
  function shoelace(pts) { /* signed area (counter-clockwise positive), about the first vertex */
    var n = pts.length, o = pts[0], s = 0, i, a, b, terms = [];
    for (i = 0; i < n; i++) { a = pts[i]; b = pts[(i + 1) % n]; var t = (a[0] - o[0]) * (b[1] - o[1]) - (b[0] - o[0]) * (a[1] - o[1]); s += t; terms.push(t); }
    return { signed: s / 2, terms: terms };
  }
  function earClip(pts) { /* simple polygon -> list of triangles (index triples); null if it cannot finish */
    var n = pts.length, idx = [], i; if (n > 600) return null; var ccw = shoelace(pts).signed > 0;
    for (i = 0; i < n; i++) idx.push(ccw ? i : n - 1 - i);
    var tris = [], guard = 0, o = pts[0], sc = 0; pts.forEach(function (p) { sc = Math.max(sc, Math.abs(p[0] - o[0]), Math.abs(p[1] - o[1])); }); var eps = 1e-12 * sc * sc;
    while (idx.length > 3 && guard++ < n * n) {
      var m = idx.length, found = false, k;
      for (k = 0; k < m; k++) {
        var ia = idx[(k + m - 1) % m], ib = idx[k], ic = idx[(k + 1) % m], A = pts[ia], B = pts[ib], C = pts[ic];
        if (cross(A, B, C) <= eps) continue; var inside = false, q;
        for (q = 0; q < m; q++) { var ip = idx[q]; if (ip === ia || ip === ib || ip === ic) continue; var P = pts[ip]; if (cross(A, B, P) >= -eps && cross(B, C, P) >= -eps && cross(C, A, P) >= -eps) { inside = true; break; } }
        if (inside) continue; tris.push([ia, ib, ic]); idx.splice(k, 1); found = true; break;
      }
      if (!found) return null;
    }
    if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]); return tris;
  }
  function analyse(pts, unit) {
    unit = unit || 'm'; if (!LU[unit]) return fail('Unknown length unit.'); var k = LU[unit].m, i, j;
    pts = pts.slice(); var notes = [];
    if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) { pts.pop(); notes.push('The last point repeats the first, so it was treated as the closing point.'); }
    var n = pts.length; if (n < 3) return fail('A polygon needs at least 3 different points.');
    for (i = 0; i < n; i++) { j = (i + 1) % n; if (pts[i][0] === pts[j][0] && pts[i][1] === pts[j][1]) return fail('Points ' + (i + 1) + ' and ' + (j + 1) + ' are the same.'); }
    var sh = shoelace(pts), r = { ok: true, mode: 'coords', n: n, points: pts, unit: unit, notes: notes, warnings: [], terms: sh.terms, simple: true };
    var P = 0; for (i = 0; i < n; i++) { j = (i + 1) % n; P += Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]); } r.perimM = P * k;
    r.netAreaM2 = Math.abs(sh.signed) * k * k; r.orientation = sh.signed > 0 ? 'counter-clockwise' : (sh.signed < 0 ? 'clockwise' : 'none');
    var crossing = selfIntersects(pts);
    if (!crossing && (sh.signed === 0 || Math.abs(sh.signed) < 1e-14 * P * P)) return fail('These points lie on one line, so they enclose no area.');
    if (crossing) { r.simple = false; r.areaM2 = null; r.warnings.push('The boundary crosses itself, so it does not enclose one region. The shoelace result is a net (signed) figure, not a land area. Reorder the points so the outline does not cross itself.'); return r; }
    r.areaM2 = r.netAreaM2;
    /* centroid (about the first vertex for precision) */
    var o = pts[0], cx = 0, cy = 0, a2 = 0; for (i = 0; i < n; i++) { j = (i + 1) % n; var ax = pts[i][0] - o[0], ay = pts[i][1] - o[1], bx = pts[j][0] - o[0], by = pts[j][1] - o[1], c = ax * by - bx * ay; a2 += c; cx += (ax + bx) * c; cy += (ay + by) * c; }
    r.centroid = [o[0] + cx / (3 * a2), o[1] + cy / (3 * a2)];
    var tr = earClip(pts); if (tr) { r.triangles = tr.map(function (t) { return { v: t, area: Math.abs(cross(pts[t[0]], pts[t[1]], pts[t[2]])) / 2 * k * k }; }); r.triSum = r.triangles.reduce(function (s, t) { return s + t.area; }, 0); r.triAgree = Math.abs(r.triSum - r.areaM2) <= 1e-9 * Math.max(1, r.areaM2); }
    else r.triangles = null;
    return r;
  }

  /* ---- survey ---- */
  function parseBearing(t) {
    t = String(t == null ? '' : t).trim().toUpperCase().replace(/[\u00b0\u00ba]/g, ' ').replace(/['\u2019\u2032]/g, ' ').replace(/["\u201d\u2033]/g, ' ').replace(/,/g, ' ').replace(/\s+/g, ' '); if (!t) return NaN;
    var m = /^([NS]) ?([\d. ]+?) ?([EW])$/.exec(t);
    if (m) { var q = dms(m[2]); if (!isFinite(q) || q < 0 || q > 90) return NaN; var az = m[1] === 'N' ? (m[3] === 'E' ? q : 360 - q) : (m[3] === 'E' ? 180 - q : 180 + q); return az; }
    if (/^[\d. ]+$/.test(t)) { var d = dms(t); return isFinite(d) && d >= 0 && d < 360 ? d : NaN; } return NaN;
  }
  function dms(s) { var p = s.trim().split(/ +/); if (p.length > 3 || p.some(function (x) { return !/^\d+(\.\d+)?$/.test(x); })) return NaN; var d = +p[0], m = p.length > 1 ? +p[1] : 0, sc = p.length > 2 ? +p[2] : 0; if (m >= 60 || sc >= 60) return NaN; return d + m / 60 + sc / 3600; }
  function traverse(text, opts) {
    opts = opts || {}; var unit = opts.unit || 'm', lines = String(text || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return s && s[0] !== '#'; }), legs = [], i;
    if (lines.length > MAXN) return fail('At most ' + MAXN + ' legs are supported.');
    for (i = 0; i < lines.length; i++) {
      var ix = lines[i].indexOf(','), ds, bs; if (ix < 0) { var mm = /^(\S+)\s+(.+)$/.exec(lines[i]); if (!mm) return fail('Line ' + (i + 1) + ' needs a distance and a bearing.'); ds = mm[1]; bs = mm[2]; } else { ds = lines[i].slice(0, ix); bs = lines[i].slice(ix + 1); }
      var d = AREA.parseNumber(ds); if (!isFinite(d) || d <= 0) return fail('Line ' + (i + 1) + ': the distance must be a number greater than zero.'); if (d > MAXV) return fail('Line ' + (i + 1) + ' is too large.');
      var az = parseBearing(bs); if (!isFinite(az)) return fail('Line ' + (i + 1) + ': the bearing is not valid. Use degrees from north (0 to 360, such as 45.5 or 45 30) or a quadrant bearing such as N 45 30 E.'); legs.push({ d: d, az: az });
    }
    if (legs.length < 3) return fail('A traverse needs at least 3 legs.');
    var pts = [[0, 0]], x = 0, y = 0, L = 0; legs.forEach(function (g) { x += g.d * Math.sin(g.az * RAD); y += g.d * Math.cos(g.az * RAD); L += g.d; pts.push([x, y]); });
    var ex = x, ey = y, lin = Math.hypot(ex, ey), r = { ok: true, mode: 'traverse', legs: legs, unit: unit, totalLegs: L, misclosure: { dx: ex, dy: ey, linear: lin, ratio: lin > 0 ? L / lin : Infinity }, notes: [], warnings: [] };
    var raw = pts.slice(0, pts.length - 1), adj = [[0, 0]], cum = 0, j; for (j = 0; j < legs.length - 1; j++) { cum += legs[j].d; adj.push([pts[j + 1][0] - ex * cum / L, pts[j + 1][1] - ey * cum / L]); }
    r.rawPoints = raw; r.adjPoints = adj; r.rawPolygon = analyse(raw, unit); r.adjPolygon = analyse(adj, unit);
    if (!r.rawPolygon.ok) return r.rawPolygon.error ? fail(r.rawPolygon.error) : r;
    if (lin / L > 0.01) r.warnings.push('The misclosure is large (about 1 in ' + Math.round(r.misclosure.ratio) + '). Check the distances and bearings for a mistake before relying on the area.');
    r.closed = lin <= 1e-9 * Math.max(1, L); return r;
  }

  /* ---- geographic ---- */
  function geo(text) {
    var p = parsePoints(text); if (!p.ok) return p; var pts = p.points, i, j, notes = [];
    if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) { pts.pop(); notes.push('The last point repeats the first, so it was treated as the closing point.'); }
    if (pts.length < 3) return fail('A polygon needs at least 3 different points.');
    for (i = 0; i < pts.length; i++) { if (Math.abs(pts[i][0]) > 90) return fail('Point ' + (i + 1) + ': latitude must be between −90 and 90. Enter latitude first, then longitude.'); if (Math.abs(pts[i][1]) > 180) return fail('Point ' + (i + 1) + ': longitude must be between −180 and 180.'); }
    var n = pts.length, s = 0, P = 0, wrap = function (d) { while (d > 180) d -= 360; while (d <= -180) d += 360; return d; };
    for (i = 0; i < n; i++) {
      j = (i + 1) % n; var f1 = pts[i][0] * RAD, f2 = pts[j][0] * RAD, dl = wrap(pts[j][1] - pts[i][1]) * RAD; s += dl * (2 + Math.sin(f1) + Math.sin(f2));
      var a = Math.sin((f2 - f1) / 2) * Math.sin((f2 - f1) / 2) + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) * Math.sin(dl / 2); P += 2 * 6371008.7714 * Math.asin(Math.min(1, Math.sqrt(a)));
    }
    var area = Math.abs(s) * R_AUTH * R_AUTH / 2, planar = pts.map(function (q) { return [q[1], q[0]]; }), simple = !selfIntersects(planar);
    if (simple && !(area > 0)) return fail('These points enclose no area.');
    var r = { ok: true, mode: 'geo', n: n, areaM2: area, perimM: P, notes: notes, warnings: [], simple: simple };
    if (!r.simple) { r.areaM2 = null; r.warnings.push('The boundary crosses itself, so it does not enclose one region. Reorder the points.'); }
    r.warnings.push('Approximate: the area uses a sphere of the same surface area as the WGS84 ellipsoid, which is typically within about 0.3% for plots of any size. Edges are great-circle arcs. Use a projected survey coordinate system for legal or cadastral figures.');
    return r;
  }
  return { parsePoints: parsePoints, analyse: analyse, traverse: traverse, geo: geo, parseBearing: parseBearing, shoelace: shoelace, earClip: earClip, selfIntersects: selfIntersects };
});
