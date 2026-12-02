/* Elecmetric Surface Coverage & Material Engine (Area Calculator, Mode 07).
   Paint (area x coats / coverage), tiles and flooring (pitch, grout, wastage, boxes), roofing (plan area / cos(slope), sheets or tiles), concrete and plaster volume (area x thickness),
   and a wall-area helper (walls, optional ceiling, minus openings). Counts are rounded UP, with a small tolerance so that a result that is mathematically a whole number
   (for example 40 / 0.25 x 1.10 = 176) is not pushed to the next integer by floating-point noise. Areas and lengths convert through tools/area_engine.js and tools/convert_engine.js.
   API: MAT.paint · MAT.tiles · MAT.roof · MAT.volume · MAT.walls · MAT.areaFrom · MAT.ceilTol                                                                                      */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./area_engine.js'), require('./convert_engine.js')); else root.MAT = factory(root.AREA, root.CONV);
})(typeof self !== 'undefined' ? self : this, function (AREA, CONV) {
  'use strict';
  var LU = AREA.LENGTH_UNITS, MAXV = 1e12, PI = Math.PI, USGAL = 3.785411784, UKGAL = 4.54609;
  var fail = function (m) { return { ok: false, error: m }; }, trim = function (x) { return String(parseFloat(x.toPrecision(12))); };
  /* round up, ignoring relative noise below 1e-9 */
  function ceilTol(x) { return Math.ceil(x - 1e-9 * Math.max(1, Math.abs(x))); }
  function num(v, label, o) {
    o = o || {}; var x = typeof v === 'number' ? v : AREA.parseNumber(v);
    if (!isFinite(x)) return { e: label + ' is missing or not a number. Use digits, a decimal, or a fraction such as 3/4.' };
    if (x < 0 || (x === 0 && !o.zero)) return { e: label + (o.zero ? ' cannot be negative.' : ' must be greater than zero.') }; if (x > MAXV) return { e: label + ' is too large.' };
    if (o.max !== undefined && x > o.max) return { e: label + ' must be at most ' + o.max + (o.unit || '') + '.' }; if (o.int && Math.abs(x - Math.round(x)) > 1e-9) return { e: label + ' must be a whole number.' };
    return { v: o.int ? Math.round(x) : x };
  }
  function len(v, u, label) { var q = num(v, label); if (q.e) return q; if (!LU[u]) return { e: 'Unknown length unit.' }; return { v: q.v * LU[u].m }; }
  var PCT = function (v, label, d) { if (v === undefined || v === null || String(v).trim() === '') return { v: d }; var q = num(v, label, { zero: true, max: 100, unit: '%' }); return q; };

  /* area from a source: { kind:'area', value, unit } | { kind:'rect', l, w, unit } -> m2 */
  function areaFrom(src) {
    if (!src) return fail('Enter the area.');
    if (src.kind === 'area') { var q = num(src.value, 'Area'); if (q.e) return fail(q.e); var u = src.unit || 'm2'; if (!CONV.BY_ID[u] && u !== 'custom') return fail('Unknown area unit.'); var r = CONV.convert(q.v, u, 'm2', src.custom); if (!r.ok) return r; return { ok: true, areaM2: r.m2, text: trim(q.v) + ' ' + (CONV.BY_ID[u] ? CONV.BY_ID[u].lbl : 'custom units') }; }
    if (src.kind === 'rect') { var a = len(src.l, src.unit || 'm', 'Length'), b = len(src.w, src.unit || 'm', 'Width'); if (a.e) return fail(a.e); if (b.e) return fail(b.e); return { ok: true, areaM2: a.v * b.v, text: trim(+AREA.parseNumber(src.l)) + ' × ' + trim(+AREA.parseNumber(src.w)) + ' ' + (src.unit || 'm') }; }
    return fail('Unknown area source.');
  }
  /* walls: room L x W x H, optional ceiling, minus openings [{w,h,count}] in the room unit */
  function walls(p) {
    var u = p.unit || 'm', L = len(p.l, u, 'Room length'), W = len(p.w, u, 'Room width'), H = len(p.h, u, 'Wall height'); var bad = [L, W, H].filter(function (x) { return x.e; })[0]; if (bad) return fail(bad.e);
    var gross = 2 * (L.v + W.v) * H.v, ceil = p.ceiling ? L.v * W.v : 0, open = 0, rows = [], i; var ops = p.openings || [];
    for (i = 0; i < ops.length; i++) { var o = ops[i]; if (o.w === '' && o.h === '' || (o.w === undefined && o.h === undefined)) continue; var ow = len(o.w, o.unit || u, 'Opening ' + (i + 1) + ' width'), oh = len(o.h, o.unit || u, 'Opening ' + (i + 1) + ' height'), oc = num(o.count === undefined || o.count === '' ? 1 : o.count, 'Opening ' + (i + 1) + ' count', { int: true }); var b2 = [ow, oh, oc].filter(function (x) { return x.e; })[0]; if (b2) return fail(b2.e); var a = ow.v * oh.v * oc.v; open += a; rows.push({ name: o.name || 'Opening ' + (i + 1), areaM2: a }); }
    var net = gross + ceil - open; if (!(net > 0) || open >= gross + ceil) return fail('The openings are as large as the surface, so nothing is left to cover.');
    var warn = []; if (open > 0.6 * (gross + ceil)) warn.push('The openings are more than 60% of the surface. Check their sizes.');
    return { ok: true, grossWallsM2: gross, ceilingM2: ceil, openingsM2: open, openings: rows, areaM2: net, warnings: warn };
  }
  var COV = { 'm2L': 1, 'ft2L': 0.09290304, 'ft2usgal': 0.09290304 / USGAL, 'ft2ukgal': 0.09290304 / UKGAL, 'm2usgal': 1 / USGAL };  /* m2 per litre per unit */
  var VOL = { L: 1, usgal: USGAL, ukgal: UKGAL, mL: 0.001 };
  function paint(p) {
    var a = p.areaM2; if (!(a > 0)) return fail('Enter the area to paint.'); var coats = num(p.coats === undefined || p.coats === '' ? 2 : p.coats, 'Number of coats', { int: true, max: 10 }); if (coats.e) return fail(coats.e);
    var cov = num(p.coverage, 'Coverage'); if (cov.e) return fail(cov.e); if (!COV[p.coverageUnit || 'm2L']) return fail('Unknown coverage unit.'); var covM2L = cov.v * COV[p.coverageUnit || 'm2L'];
    var w = PCT(p.wastage, 'Wastage', 10); if (w.e) return fail(w.e); var r = { ok: true, areaM2: a, coats: coats.v, coverageM2perL: covM2L, wastagePct: w.v, warnings: [], steps: [] };
    r.coatedM2 = a * coats.v; r.litres = r.coatedM2 / covM2L; r.litresWithWaste = r.litres * (1 + w.v / 100);
    if (p.can !== undefined && String(p.can.size).trim() !== '') { var cs = num(p.can.size, 'Can size'); if (cs.e) return fail(cs.e); if (!VOL[p.can.unit || 'L']) return fail('Unknown can unit.'); var canL = cs.v * VOL[p.can.unit || 'L']; r.canL = canL; r.cans = ceilTol(r.litresWithWaste / canL); r.boughtL = r.cans * canL; r.spareL = r.boughtL - r.litresWithWaste;
      if (p.price !== undefined && String(p.price).trim() !== '') { var pr = num(p.price, 'Price per can', { zero: true }); if (pr.e) return fail(pr.e); r.cost = r.cans * pr.v; } }
    if (covM2L < 2 || covM2L > 25) r.warnings.push('A coverage of ' + trim(covM2L) + ' m² per litre is outside the usual range of about 5 to 15 m² per litre for wall paint. Check the figure on the can.');
    r.steps.push('Area to cover = area × coats = ' + trim(a) + ' m² × ' + coats.v + ' = ' + trim(r.coatedM2) + ' m²'); r.steps.push('Paint = coated area ÷ coverage = ' + trim(r.coatedM2) + ' ÷ ' + trim(covM2L) + ' = ' + trim(r.litres) + ' L'); if (w.v) r.steps.push('With ' + w.v + '% wastage = ' + trim(r.litresWithWaste) + ' L'); if (r.cans) r.steps.push('Cans = ' + trim(r.litresWithWaste) + ' ÷ ' + trim(r.canL) + ' L, rounded up = ' + r.cans);
    return r;
  }
  function tiles(p) {
    var a = p.areaM2; if (!(a > 0)) return fail('Enter the floor area.'); var u = p.unit || 'm', tl = len(p.tl, u, 'Tile length'), tw = len(p.tw, u, 'Tile width'); var bad = [tl, tw].filter(function (x) { return x.e; })[0]; if (bad) return fail(bad.e);
    var g = 0; if (p.grout !== undefined && String(p.grout).trim() !== '') { var gq = num(p.grout, 'Grout joint', { zero: true }); if (gq.e) return fail(gq.e); g = gq.v * LU[p.groutUnit || 'mm'].m; }
    var w = PCT(p.wastage, 'Wastage', 10); if (w.e) return fail(w.e); var face = tl.v * tw.v, pitch = (tl.v + g) * (tw.v + g);
    var r = { ok: true, areaM2: a, tileAreaM2: face, pitchAreaM2: pitch, groutM: g, wastagePct: w.v, warnings: [], steps: [] };
    if (tl.v > 3 || tw.v > 3) return fail('A tile larger than 3 m is not valid here. Check the unit.'); if (tl.v < 0.005 || tw.v < 0.005) r.warnings.push('The tile is under 5 mm. Check the unit.');
    r.rawTiles = a / pitch; r.tilesWithWaste = ceilTol(r.rawTiles * (1 + w.v / 100)); r.rawCeil = ceilTol(r.rawTiles); r.extraTiles = r.tilesWithWaste - r.rawCeil;
    if (p.box && p.box.mode === 'count') { var bc = num(p.box.value, 'Tiles per box', { int: true }); if (bc.e) return fail(bc.e); r.tilesPerBox = bc.v; } else if (p.box && p.box.mode === 'area') { var ba = num(p.box.value, 'Coverage per box'); if (ba.e) return fail(ba.e); r.boxAreaM2 = ba.v * (AREA.AREA_UNITS[p.box.unit || 'm2'] ? AREA.AREA_UNITS[p.box.unit || 'm2'].m2 : 1); r.tilesPerBoxExact = r.boxAreaM2 / face; r.boxesByArea = ceilTol(a * (1 + w.v / 100) / r.boxAreaM2); }
    if (r.tilesPerBox) { r.boxes = ceilTol(r.tilesWithWaste / r.tilesPerBox); r.tilesBought = r.boxes * r.tilesPerBox; r.leftover = r.tilesBought - r.rawCeil; r.boughtAreaM2 = r.tilesBought * face; }
    else if (r.boxAreaM2) { r.boxes = r.boxesByArea; r.boughtAreaM2 = r.boxes * r.boxAreaM2; r.tilesBought = null; r.leftover = null; }
    if (r.boxes !== undefined && p.price !== undefined && String(p.price).trim() !== '') { var pr = num(p.price, 'Price per box', { zero: true }); if (pr.e) return fail(pr.e); r.cost = r.boxes * pr.v; }
    r.steps.push('Area covered by one tile' + (g ? ' including its grout joint' : '') + ' = ' + (g ? '(' + trim(tl.v) + ' + ' + trim(g) + ') × (' + trim(tw.v) + ' + ' + trim(g) + ')' : trim(tl.v) + ' × ' + trim(tw.v)) + ' = ' + trim(pitch) + ' m²'); r.steps.push('Tiles before wastage = ' + trim(a) + ' ÷ ' + trim(pitch) + ' = ' + trim(r.rawTiles)); r.steps.push('With ' + w.v + '% wastage, rounded up = ' + r.tilesWithWaste);
    if (r.boxes !== undefined) r.steps.push('Boxes = ' + (r.tilesPerBox ? r.tilesWithWaste + ' ÷ ' + r.tilesPerBox + ' tiles per box' : trim(a * (1 + w.v / 100)) + ' m² ÷ ' + trim(r.boxAreaM2) + ' m² per box') + ', rounded up = ' + r.boxes); return r;
  }
  function slopeAngle(s) { /* radians */
    if (!s) return { e: 'Enter the roof slope.' }; var q, k = s.kind || 'deg';
    if (k === 'deg') { q = num(s.value, 'Roof angle', { zero: true }); if (q.e) return q; if (q.v >= 85) return { e: 'A roof angle must be below 85°.' }; return { v: q.v * PI / 180, text: trim(q.v) + '°' }; }
    if (k === 'percent') { q = num(s.value, 'Roof slope', { zero: true }); if (q.e) return q; return { v: Math.atan(q.v / 100), text: trim(q.v) + '%' }; }
    if (k === 'ratio') { q = num(s.value, 'Rise', { zero: true }); var run = num(s.run === undefined || s.run === '' ? 12 : s.run, 'Run'); if (q.e) return q; if (run.e) return run; return { v: Math.atan(q.v / run.v), text: trim(q.v) + ' in ' + trim(run.v) }; }
    return { e: 'Unknown slope type.' };
  }
  function roof(p) {
    var plan = p.planAreaM2; if (!(plan > 0)) return fail('Enter the plan area of the roof.'); var sl = slopeAngle(p.slope); if (sl.e) return fail(sl.e);
    var f = 1 / Math.cos(sl.v), surface = plan * f, w = PCT(p.wastage, 'Wastage', 10); if (w.e) return fail(w.e); var r = { ok: true, planAreaM2: plan, angleDeg: sl.v * 180 / PI, slopeText: sl.text, slopeFactor: f, surfaceM2: surface, wastagePct: w.v, warnings: [], steps: [] };
    if (sl.v * 180 / PI > 60) r.warnings.push('A roof steeper than 60° is unusual. Check the slope.');
    if (p.piece && String(p.piece.coverage).trim() !== '') { var pc = num(p.piece.coverage, 'Coverage per sheet or tile'); if (pc.e) return fail(pc.e); var covM2 = pc.v * (AREA.AREA_UNITS[p.piece.unit || 'm2'] ? AREA.AREA_UNITS[p.piece.unit || 'm2'].m2 : 1); r.pieceM2 = covM2; r.piecesRaw = surface / covM2; r.pieces = ceilTol(r.piecesRaw * (1 + w.v / 100));
      if (p.price !== undefined && String(p.price).trim() !== '') { var pr = num(p.price, 'Price per piece', { zero: true }); if (pr.e) return fail(pr.e); r.cost = r.pieces * pr.v; } }
    r.steps.push('Slope factor = 1 ÷ cos(' + trim(r.angleDeg) + '°) = ' + trim(f)); r.steps.push('Roof surface = plan area × slope factor = ' + trim(plan) + ' × ' + trim(f) + ' = ' + trim(surface) + ' m²'); if (r.pieces) { r.steps.push('Pieces before wastage = ' + trim(surface) + ' ÷ ' + trim(r.pieceM2) + ' = ' + trim(r.piecesRaw)); r.steps.push('With ' + w.v + '% wastage, rounded up = ' + r.pieces); }
    return r;
  }
  function rectPlan(p) { /* building L x W plus eaves overhang on every side -> plan area */
    var u = p.unit || 'm', L = len(p.l, u, 'Building length'), W = len(p.w, u, 'Building width'), bad = [L, W].filter(function (x) { return x.e; })[0]; if (bad) return fail(bad.e); var o = 0;
    if (p.overhang !== undefined && String(p.overhang).trim() !== '') { var q = num(p.overhang, 'Overhang', { zero: true }); if (q.e) return fail(q.e); o = q.v * LU[u].m; } return { ok: true, areaM2: (L.v + 2 * o) * (W.v + 2 * o), overhangM: o, text: trim(L.v / LU[u].m) + ' × ' + trim(W.v / LU[u].m) + ' ' + u + (o ? ' with ' + trim(o / LU[u].m) + ' ' + u + ' overhang' : '') };
  }
  var VUN = { m3: 1, ft3: 0.3048 * 0.3048 * 0.3048, yd3: 0.9144 * 0.9144 * 0.9144, L: 0.001 };
  function volume(p) {
    var a = p.areaM2; if (!(a > 0)) return fail('Enter the surface area.'); var th = len(p.thickness, p.tUnit || 'mm', 'Thickness'); if (th.e) return fail(th.e); var w = PCT(p.wastage, 'Wastage', 5); if (w.e) return fail(w.e);
    if (th.v > 5) return fail('A thickness over 5 m is not valid here. Check the unit.'); var v = a * th.v, vw = v * (1 + w.v / 100);
    var r = { ok: true, areaM2: a, thicknessM: th.v, wastagePct: w.v, volumeM3: v, volumeWithWasteM3: vw, warnings: [], steps: [] }; if (p.price !== undefined && String(p.price).trim() !== '') { var pr = num(p.price, 'Price per m³', { zero: true }); if (pr.e) return fail(pr.e); r.cost = vw * pr.v; }
    r.steps.push('Volume = area × thickness = ' + trim(a) + ' m² × ' + trim(th.v) + ' m = ' + trim(v) + ' m³'); if (w.v) r.steps.push('With ' + w.v + '% wastage = ' + trim(vw) + ' m³'); r.steps.push('Volumes use cubed length factors: 1 m³ = 35.3147 ft³ = 1.30795 yd³ = 1,000 L'); return r;
  }
  return { paint: paint, tiles: tiles, roof: roof, rectPlan: rectPlan, volume: volume, walls: walls, areaFrom: areaFrom, ceilTol: ceilTol, VUN: VUN, COV: COV, VOL: VOL, USGAL: USGAL };
});
