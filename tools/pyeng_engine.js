/* Elecmetric Right Triangle & Engineering Geometry Calculator: engine for Mode 08 (Engineering Applications), the application layer of the CEO decision note.
   Eight engineering uses of the Pythagorean theorem, each with the inputs and wording of that job, all built on the shared geometry engines of Modes 01 to 06 (decision 3: one geometry engine):
     panel        Electrical panels         diagonal measurement                        Modes 04 and 06
     cabinet      Switchgear cabinets       frame squareness from both diagonals        Mode 06, twice, and the difference of the diagonals
     transformer  Transformer enclosures    equipment (space) diagonal                  Mode 05
     foundation   Equipment foundations     perpendicularity check at a corner          Mode 06
     tray         Cable trays               straight-line offset                        displacement (this mode), from the Pythagorean theorem in 2D or 3D
     routing      Cable routing             geometric displacement between two points   displacement (this mode)
     bracket      Mounting brackets         right-triangle dimensions                   Mode 03
     room         Equipment rooms           3D diagonal clearance of an item            Mode 05 and an exact fit test
   Everything is exact: lengths are rational (BigInt), distances are exact radicals, verdicts and fit tests are exact comparisons of squares, angles use the shared fixed-point kit.
   Every result carries the engineering limitation of the note: a straight-line distance is not an installed cable length. Cable routing must allow for bends, tray paths, installation allowances and service slack,
   and for AGL work this is an engineering geometry aid, not a substitute for equipment design requirements or ICAO/FAA compliance verification.
   Works in Node (module.exports) and in the browser (global PythEng, after Quad, SquareRoot, PythSolver, PythTri, PythDiag, PythSpace and PythSquare). */
(function (root) {
  'use strict';
  var node = typeof require === 'function' && typeof module !== 'undefined';
  var Q = node ? require('./quad_engine.js') : root.Quad, SQ = node ? require('./sqrt_engine.js') : root.SquareRoot, PS = node ? require('./pyth_engine.js') : root.PythSolver, PT = node ? require('./pytri_engine.js') : root.PythTri;
  var PD = node ? require('./pydiag_engine.js') : root.PythDiag, PSP = node ? require('./pyspace_engine.js') : root.PythSpace, PQ = node ? require('./pysquare_engine.js') : root.PythSquare;
  var R = Q.R, O = Q.ops, rs = Q.rs, UNITS = PS.UNITS, MAXPLACES = 50, DEFPLACES = 4, MAXVAL = 10n ** 15n;
  var LIMIT = 'A straight-line distance is not necessarily the installed cable length. Cable routing must account for bends, tray paths, installation allowances and service slack. For airfield ground lighting this is an engineering geometry aid, not a substitute for equipment design requirements or ICAO and FAA compliance verification.';
  var APPS = {
    panel: { name: 'Electrical panel', calc: 'Diagonal measurement', mode: ['04', 'diagonal-calculator', 'Diagonal Calculator'], fields: [['W', 'Panel width'], ['H', 'Panel height'], ['M', 'Measured diagonal (optional)'], ['T', 'Tolerance \u00b1 (optional)']] },
    cabinet: { name: 'Switchgear cabinet', calc: 'Frame squareness', mode: ['06', '3-4-5-right-angle-calculator', '3-4-5 Right Angle Calculator'], fields: [['A', 'Frame width'], ['B', 'Frame depth'], ['M1', 'First measured diagonal'], ['M2', 'Second measured diagonal'], ['T', 'Tolerance \u00b1 (optional)']] },
    transformer: { name: 'Transformer enclosure', calc: 'Equipment diagonal', mode: ['05', '3d-space-diagonal-calculator', '3D Space Diagonal Calculator'], fields: [['L', 'Length'], ['W', 'Width'], ['H', 'Height']] },
    foundation: { name: 'Equipment foundation', calc: 'Perpendicularity check', mode: ['06', '3-4-5-right-angle-calculator', '3-4-5 Right Angle Calculator'], fields: [['A', 'First side from the corner'], ['B', 'Second side from the corner'], ['M', 'Measured diagonal (optional)'], ['T', 'Tolerance \u00b1 (optional)']] },
    tray: { name: 'Cable tray', calc: 'Straight-line offset', mode: ['03', 'right-triangle-calculator', 'Right Triangle Calculator'], fields: [['X', 'Run along the tray'], ['Y', 'Sideways offset'], ['Z', 'Rise (optional)']] },
    routing: { name: 'Cable routing', calc: 'Geometric displacement', mode: ['05', '3d-space-diagonal-calculator', '3D Space Diagonal Calculator'], fields: [['x1', 'Start x'], ['y1', 'Start y'], ['z1', 'Start z (optional)'], ['x2', 'End x'], ['y2', 'End y'], ['z2', 'End z (optional)']] },
    bracket: { name: 'Mounting bracket', calc: 'Right-triangle dimensions', mode: ['03', 'right-triangle-calculator', 'Right Triangle Calculator'], fields: [['A', 'Horizontal projection'], ['B', 'Vertical height'], ['C', 'Brace length']] },
    room: { name: 'Equipment room', calc: '3D diagonal clearance', mode: ['05', '3d-space-diagonal-calculator', '3D Space Diagonal Calculator'], fields: [['L', 'Room length'], ['W', 'Room width'], ['H', 'Room height'], ['X', 'Item length (optional)'], ['K', 'Clearance margin (optional)']] }
  };
  var ORDER = ['panel', 'cabinet', 'transformer', 'foundation', 'tray', 'routing', 'bracket', 'room'];
  var EXAMPLES = [
    { app: 'panel', label: 'Panel 800 \u00d7 600 mm', W: '600', H: '800', uW: 'mm', uH: 'mm', uout: 'mm', note: 'Diagonal 1000 mm' },
    { app: 'panel', label: 'Panel, measured 1004 \u00b1 5 mm', W: '600', H: '800', M: '1004', T: '5', uW: 'mm', uH: 'mm', uM: 'mm', uT: 'mm', uout: 'mm', note: 'Square within tolerance' },
    { app: 'cabinet', label: 'Frame 1200 \u00d7 900, diagonals 1501 and 1499', A: '1200', B: '900', M1: '1501', M2: '1499', T: '2', uA: 'mm', uB: 'mm', uM1: 'mm', uM2: 'mm', uT: 'mm', uout: 'mm', note: 'Both diagonals within 2 mm' },
    { app: 'cabinet', label: 'Frame racked, diagonals 1506 and 1494', A: '1200', B: '900', M1: '1506', M2: '1494', T: '2', uA: 'mm', uB: 'mm', uM1: 'mm', uM2: 'mm', uT: 'mm', uout: 'mm', note: 'Outside tolerance' },
    { app: 'transformer', label: 'Enclosure 2.4 \u00d7 1.6 \u00d7 2.2 m', L: '2.4', W: '1.6', H: '2.2', note: 'Equipment diagonal' },
    { app: 'foundation', label: 'Foundation 3.6 \u00d7 4.8, diagonal 6.004 m', A: '3.6', B: '4.8', M: '6.004', T: '0.005', note: 'Perpendicular within 5 mm' },
    { app: 'tray', label: 'Tray 12 m run, 5 m offset', X: '12', Y: '5', Z: '', note: 'Straight-line offset 13 m' },
    { app: 'tray', label: 'Tray 12 m run, 5 m offset, 3 m rise', X: '12', Y: '5', Z: '3', note: '3D displacement' },
    { app: 'routing', label: 'Route (2, 3, 0) to (14, 8, 3)', x1: '2', y1: '3', z1: '0', x2: '14', y2: '8', z2: '3', note: 'Between two plant points' },
    { app: 'bracket', label: 'Bracket 300 horizontal, 400 vertical mm', A: '300', B: '400', C: '', uA: 'mm', uB: 'mm', uC: 'mm', uout: 'mm', note: 'Brace 500 mm' },
    { app: 'bracket', label: 'Brace 500 mm, 300 mm projection', A: '300', B: '', C: '500', uA: 'mm', uB: 'mm', uC: 'mm', uout: 'mm', note: 'Missing height 400 mm' },
    { app: 'room', label: 'Room 6 \u00d7 4 \u00d7 3 m, 7.5 m item', L: '6', W: '4', H: '3', X: '7.5', K: '0.1', note: 'Fits along the space diagonal' },
    { app: 'room', label: 'Room 6 \u00d7 4 \u00d7 3 m, 8 m item', L: '6', W: '4', H: '3', X: '8', K: '0', note: 'Does not fit' }
  ];

  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function blank(s) { return String(s === undefined || s === null ? '' : s).trim() === ''; }
  function mn(s) { return Q.mn(s); }
  function parsePlaces(v) { if (v === undefined || v === null || v === '' || v === 'auto') return DEFPLACES; var p = Number(v); if (!isFinite(p) || p !== Math.floor(p) || p < 0 || p > MAXPLACES) return null; return p; }
  function ratq(t) { var m = /^(-?\d+)(?:\/(\d+))?$/.exec(String(t)); return R(BigInt(m[1]), BigInt(m[2] || '1')); }
  function nice(q) { if (q.d !== 1n && PT.terminating(q)) { var t = PT.fxq(q, 30); return t.indexOf('.') >= 0 ? t.replace(/0+$/, '').replace(/\.$/, '') : t; } return rs(q); }
  /* a length typed in its own unit, as an exact rational in the output unit. opts: zero (allow 0), neg (allow negative) */
  function len(input, key, label, outKey, opts) {
    opts = opts || {}; var uk = input['u' + key] || 'm'; if (!UNITS[uk]) return { error: label + ': choose a unit from the list.', field: key };
    var p = Q.parseNum(input[key]); if (p.error) return { error: label + ': ' + p.error, field: key };
    if (!opts.neg && (opts.zero ? O.sgn(p.v) < 0 : O.sgn(p.v) <= 0)) return { error: label + (opts.zero ? ' cannot be negative.' : ' must be greater than zero. A length cannot be zero or negative.'), field: key };
    var big = p.v.n < 0n ? -p.v.n : p.v.n; if (big > MAXVAL * p.v.d) return { error: label + ' is too large. Enter a value up to 1,000,000,000,000,000 in its own unit.', field: key };
    return { v: O.div(O.mul(p.v, R(UNITS[uk][0], UNITS[uk][1])), R(UNITS[outKey][0], UNITS[outKey][1])) };
  }
  function pass(src, map) { var o = { uout: src.uout, places: src.places }; Object.keys(map).forEach(function (to) { var from = map[to]; o[to] = src[from]; o['u' + to] = src['u' + from]; }); return o; }
  function relay(r, back) { /* a delegate's refusal, with its field named in this mode's terms */ return fail(r.error, { field: r.field ? (back[r.field] || null) : null, impossible: !!r.impossible }); }
  function verdictWord(v, what) { return { exact: what + ' is exactly square', within: what + ' is square within tolerance', long: what + ' is not square: diagonal too long (obtuse corner)', short: what + ' is not square: diagonal too short (acute corner)', inexact: what + ' is not exactly square' }[v]; }
  function shared(app, input, o) {
    var A = APPS[app];
    return { ok: true, app: app, appName: A.name, calc: A.calc, mode: { n: A.mode[0], slug: A.mode[1], name: A.mode[2] }, unit: o.unit, places: o.places, title: o.title, sentence: o.sentence, summary: [A.name + ': ' + A.calc].concat(o.summary).concat(['Limit: a straight-line distance is not an installed cable length.']).join('\n'),
      rows: o.rows, steps: o.steps, verify: o.verify, verifyOk: o.verify.every(function (v) { return v[1]; }), geom: o.geom, headline: o.headline || null, verdict: o.verdict || null, warnings: o.warnings || [], notes: o.notes || [], limitation: LIMIT, data: o.data || null };
  }

  /* ---------- 2D and 3D displacement (tray offset, cable routing) ---------- */
  function displacement(app, dx, dy, dz, ctxIn, intro) {
    var places = ctxIn.places, out = ctxIn.unit, ax = O.sgn(dx) < 0 ? O.neg(dx) : dx, ay = O.sgn(dy) < 0 ? O.neg(dy) : dy, az = O.sgn(dz) < 0 ? O.neg(dz) : dz;
    if (O.sgn(ax) === 0 && O.sgn(ay) === 0 && O.sgn(az) === 0) return fail('The start and end are the same point, so the displacement is zero. Enter two different points.', { field: ctxIn.sameField });
    var sx = O.mul(ax, ax), sy = O.mul(ay, ay), sz = O.mul(az, az), h2 = O.add(sx, sy), d2 = O.add(h2, sz), nzero = [ax, ay, az].filter(function (v) { return O.sgn(v) > 0; }).length;
    var rd = SQ.solve({ radicand: rs(d2), places: places }), rh = SQ.solve({ radicand: rs(h2), places: places }); if (!rd.ok) return fail('The result could not be calculated: ' + rd.error);
    var m = rd.perfect ? 1n : BigInt(rd.under), FL = PT.makeField(m, places), C = FL.C, N = PT.N, ZERO = R(0n), G = FL.G, K = PT.angleKit(G), S = K.S;
    function sf(q) { return O.sgn(q) === 0 ? 0n : SQ.sqrtDecimal(q, G).scaled; }
    var Dn = rd.perfect ? N(ratq(rd.rational)) : N(ZERO, ratq(rd.coeff)), Dshow = FL.show(Dn), route = O.add(O.add(ax, ay), az), ratio = C.div(N(route), Dn), ratioShow = FL.show(ratio);
    function vd(x) { return PT.wu(x) + ' ' + out + (x.decimalExact ? '' : ' \u2248 ' + x.decimal + ' ' + out); }
    function disp(r) { return { exact: r.exact, decimal: r.decimal, decimalExact: !!(r.perfect && r.decimalExact) }; }
    var Hs = disp(rh), elev = null, elevExact = null, h0 = O.sgn(h2) === 0, z0 = O.sgn(az) === 0, spec = null;
    var sdp = Math.min(places, 4), Dn2 = null;
    /* elevation angle of the displacement above the horizontal plane */
    var elevRad;
    if (z0) { elevRad = 0n; elevExact = 0; } else if (h0) { elevRad = K.HALF_PI; elevExact = 90; } else { elevRad = K.angleOfFix(sf(sz), sf(h2)); var rr = rs(O.div(sz, d2)); spec = { '1/4': 30, '1/2': 45, '3/4': 60 }[rr]; if (spec) elevExact = spec; }
    function dmsT(deg) { var D = 10n ** BigInt(sdp), tot = (deg * 3600n * D * 2n + S) / (S * 2n), whole = tot / (3600n * D), rem = tot % (3600n * D), mi = rem / (60n * D), se = rem % (60n * D), sfr = String(se % D); sfr = sdp ? '0'.repeat(Math.max(0, sdp - sfr.length)) + sfr : ''; return whole + '\u00b0 ' + mi + '\u2032 ' + String(se / D) + (sdp ? '.' + sfr : '') + '\u2033'; }
    var elevDeg = elevExact !== null ? BigInt(elevExact) * S : elevRad * 180n * S / K.PI;
    var RADT = { 0: '0', 30: '\u03c0/6', 45: '\u03c0/4', 60: '\u03c0/3', 90: '\u03c0/2' };
    elev = { deg: elevExact !== null ? String(elevExact) : PT.fixedToText(elevDeg, G, places), rad: elevExact !== null ? (elevExact === 0 ? '0' : RADT[elevExact] + ' \u2248 ' + PT.fixedToText(K.PI * BigInt(elevExact) / 180n, G, places)) : PT.fixedToText(elevRad, G, places), dms: elevExact !== null ? elevExact + '\u00b0 0\u2032 0' + (sdp ? '.' + '0'.repeat(sdp) : '') + '\u2033' : dmsT(elevDeg), exact: elevExact !== null };
    function cos(q) { return Math.sqrt(Number(q.n * d2.d * 1000000000000000n / (q.d * d2.n)) / 1e15); }
    var steps = [], verify = [], ok = true; function chk(l, v) { verify.push([l, !!v]); if (!v) ok = false; }
    intro.forEach(function (s) { steps.push(s); });
    steps.push('Square each difference: \u0394x\u00b2 = ' + rs(sx) + ', \u0394y\u00b2 = ' + rs(sy) + (O.sgn(az) > 0 || ctxIn.threeD ? ', \u0394z\u00b2 = ' + rs(sz) : '') + '.');
    if (nzero >= 2 && (O.sgn(az) > 0 && !h0)) steps.push('Across the plan first: d\u00b2 = \u0394x\u00b2 + \u0394y\u00b2 = ' + rs(h2) + ', so the horizontal distance is d = ' + vd(Hs) + '.');
    steps.push('Straight-line displacement: D\u00b2 = ' + (O.sgn(az) > 0 || ctxIn.threeD ? '\u0394x\u00b2 + \u0394y\u00b2 + \u0394z\u00b2' : '\u0394x\u00b2 + \u0394y\u00b2') + ' = ' + rs(d2) + ', so D = ' + vd(Dshow) + '.');
    steps.push('Elevation above the horizontal: ' + (z0 ? 'none, the displacement is level (0\u00b0).' : h0 ? 'the displacement is vertical (90\u00b0).' : 'tan \u03b8 = \u0394z / d, so \u03b8 ' + (elev.exact ? '= ' + elev.deg + '\u00b0 exactly' : '\u2248 ' + elev.deg + '\u00b0 = ' + elev.dms) + '.'));
    steps.push('A route that runs along the axes (a rectilinear tray route) has length \u0394x + \u0394y' + (O.sgn(az) > 0 || ctxIn.threeD ? ' + \u0394z' : '') + ' = ' + nice(route) + ' ' + out + ', which is ' + (ratioShow.decimalExact ? '' : '\u2248 ') + ratioShow.decimal + ' times the straight line. These are geometry only: they leave out bends, allowances and slack.');
    chk('Exact test: D\u00b2 = \u0394x\u00b2 + \u0394y\u00b2' + (O.sgn(az) > 0 || ctxIn.threeD ? ' + \u0394z\u00b2' : '') + ' = ' + rs(d2), O.eq(d2, O.add(O.add(sx, sy), sz)));
    chk('The straight-line displacement is at least as long as each difference', [sx, sy, sz].every(function (q) { return O.sgn(O.sub(d2, q)) >= 0; }));
    chk('A route along the axes is never shorter than the straight line: (\u0394x + \u0394y + \u0394z)\u00b2 \u2265 D\u00b2', O.sgn(O.sub(O.mul(route, route), d2)) >= 0);
    chk('The square root of ' + rs(d2) + ' passed its own checks: squared back exactly, decimal correctly rounded', rd.verifyOk);
    if (!z0 && !h0) { var tol = 10n ** BigInt(Math.max(1, G - places - 8)) * 10n, sn = K.sinFix(elevRad) * sf(d2) / S - sf(sz); if (sn < 0n) sn = -sn; chk('Independent angle check: D \u00d7 sin \u03b8 reproduces \u0394z within the working precision', sn < tol); }
    chk('Units converted exactly, with no rounding', true);
    var rows = [['Straight-line displacement D', vd(Dshow), '\u221a(\u0394x\u00b2 + \u0394y\u00b2' + (O.sgn(az) > 0 || ctxIn.threeD ? ' + \u0394z\u00b2' : '') + ')'], ['Horizontal distance', vd(Hs), '\u221a(\u0394x\u00b2 + \u0394y\u00b2)'], ['\u0394x, \u0394y' + (O.sgn(az) > 0 || ctxIn.threeD ? ', \u0394z' : ''), nice(ax) + ', ' + nice(ay) + (O.sgn(az) > 0 || ctxIn.threeD ? ', ' + nice(az) : '') + ' ' + out, 'Differences along each axis']];
    if (!z0) rows.push(['Elevation above horizontal', (elev.exact ? '' : '\u2248 ') + elev.deg + '\u00b0', (elev.exact ? '' : '\u2248 ') + elev.dms + '; ' + elev.rad + ' rad']);
    rows.push(['Route along the axes', nice(route) + ' ' + out, (ratioShow.decimalExact ? '' : '\u2248 ') + ratioShow.decimal + ' \u00d7 the straight line; geometry only']);
    var sentence = app === 'tray' ? ('run ' + nice(ax) + ', offset ' + nice(ay) + (O.sgn(az) > 0 ? ', rise ' + nice(az) : '') + ' ' + out + ' \u2192 D = ' + vd(Dshow)) : ('\u0394 = (' + nice(ax) + ', ' + nice(ay) + ', ' + nice(az) + ') ' + out + ' \u2192 D = ' + vd(Dshow));
    return { unit: out, places: places, title: 'Straight-line displacement D = ' + Dshow.exact + ' ' + out, sentence: sentence, rows: rows, steps: steps, verify: verify, geom: { kind: 'box', L: cos(sx), W: cos(sy), H: cos(sz), flat: O.sgn(az) === 0 },
      summary: ['Straight-line displacement D = ' + vd(Dshow), 'Horizontal distance = ' + vd(Hs), z0 ? 'Level run' : 'Elevation = ' + elev.deg + ' deg', 'Route along the axes = ' + nice(route) + ' ' + out + ' (geometry only)'], data: { D: Dshow, horizontal: Hs, route: nice(route), ratio: ratioShow, elevation: elev, dx: nice(ax), dy: nice(ay), dz: nice(az), squares: { dx: rs(sx), dy: rs(sy), dz: rs(sz), d: rs(d2) } }, notes: ['The route along the axes is the length of a tray that runs only parallel to the three axes. It is geometry, not an installed length.'] };
  }

  /* ---------- the applications ---------- */
  function appPanel(inp, ctx) {
    var W = len(inp, 'W', 'Panel width', ctx.outKey); if (W.error) return fail(W.error, { field: 'W' }); var H = len(inp, 'H', 'Panel height', ctx.outKey); if (H.error) return fail(H.error, { field: 'H' });
    var d = PD.solve({ L: inp.W, W: inp.H, uL: inp.uW, uW: inp.uH, uout: inp.uout, places: inp.places }); if (!d.ok) return relay(d, { L: 'W', W: 'H' });
    var meas = !blank(inp.M), q = null, steps = ['Electrical panel, diagonal measurement. The panel face is a rectangle of width W and height H, so its diagonal is D = \u221a(W\u00b2 + H\u00b2).'].concat(d.steps.slice(1)), verify = d.verify.slice(), rows = [['Panel width W', d.dims.L.exact + ' ' + ctx.unit, 'Given'], ['Panel height H', d.dims.W.exact + ' ' + ctx.unit, 'Given'], ['Calculated diagonal D', PT.wu(d.dims.D) + ' ' + ctx.unit + (d.dims.D.decimalExact ? '' : ' \u2248 ' + d.dims.D.decimal + ' ' + ctx.unit), 'Both diagonals are equal'], ['Area', PT.wu(d.area) + ' ' + ctx.unit + '\u00b2' + (d.area.decimalExact ? '' : ' \u2248 ' + d.area.decimal + ' ' + ctx.unit + '\u00b2'), 'W \u00d7 H'], ['Angle between the diagonals', (d.angles.betweenAcute.exact ? '' : '\u2248 ') + d.angles.betweenAcute.deg + '\u00b0 and ' + (d.angles.betweenObtuse.exact ? '' : '\u2248 ') + d.angles.betweenObtuse.deg + '\u00b0', 'Acute and obtuse']];
    var title = 'Panel diagonal D = ' + d.dims.D.exact + ' ' + ctx.unit, verdict = null, geomKind = { kind: 'rect', L: d.geom.L, W: d.geom.W, labelD: d.dims.D };
    var summary = ['Panel width W = ' + d.dims.L.exact + ' ' + ctx.unit, 'Panel height H = ' + d.dims.W.exact + ' ' + ctx.unit, 'Calculated diagonal D = ' + PT.wu(d.dims.D) + ' ' + ctx.unit + (d.dims.D.decimalExact ? '' : ' (~' + d.dims.D.decimal + ')')];
    if (meas) {
      q = PQ.solve({ A: inp.W, B: inp.H, M: inp.M, T: inp.T, uA: inp.uW, uB: inp.uH, uM: inp.uM, uT: inp.uT, uout: inp.uout, places: inp.places }); if (!q.ok) return relay(q, { A: 'W', B: 'H', M: 'M', T: 'T' });
      var at = q.steps.findIndex(function (s) { return /^Measured diagonal/.test(s); }); steps = steps.concat(q.steps.slice(at)); verify = verify.concat(q.verify.slice(q.ratio ? 3 : 2));
      verdict = q.verdict; title = verdictWord(q.verdict, 'The panel'); rows.push(['Measured diagonal', q.measured.value + ' ' + ctx.unit, 'From your measurement']); rows.push(['Deviation from calculated', (q.measured.deviation.decimalExact ? q.measured.deviation.decimal : '\u2248 ' + q.measured.deviation.decimal) + ' ' + ctx.unit, q.measured.deviationPercent + '% of D']);
      rows.push(['Corner angle', (q.measured.theta.exact ? '' : '\u2248 ') + q.measured.theta.deg + '\u00b0', q.measured.corner]); if (q.withinTol !== null) rows.push(['Tolerance \u00b1' + q.tolerance + ' ' + ctx.unit, q.withinTol ? 'Within tolerance' : 'Outside tolerance', 'Exact test']);
      summary.push('Measured diagonal = ' + q.measured.value + ' ' + ctx.unit, 'Verdict: ' + title); geomKind.measured = q.measured.value;
    }
    return { unit: ctx.unit, places: ctx.places, title: title, sentence: 'panel ' + d.dims.L.exact + ' \u00d7 ' + d.dims.W.exact + ' ' + ctx.unit + ' \u2192 D = ' + PT.wu(d.dims.D) + ' ' + ctx.unit + (meas ? ', ' + title.toLowerCase() : ''), rows: rows, steps: steps, verify: verify, geom: geomKind, verdict: verdict, summary: summary, data: { diagonal: d.dims.D, angles: d.angles, measured: q ? q.measured : null }, notes: ['One diagonal checks one pair of corners. A panel that is square has two equal diagonals; measure both when it matters.'] };
  }
  function appCabinet(inp, ctx) {
    var A = len(inp, 'A', 'Frame width', ctx.outKey); if (A.error) return fail(A.error, { field: 'A' }); var B = len(inp, 'B', 'Frame depth', ctx.outKey); if (B.error) return fail(B.error, { field: 'B' });
    var has1 = !blank(inp.M1), has2 = !blank(inp.M2), base = PQ.solve({ A: inp.A, B: inp.B, uA: inp.uA, uB: inp.uB, uout: inp.uout, places: inp.places }); if (!base.ok) return relay(base, { A: 'A', B: 'B' });
    var res = [], steps = ['Switchgear cabinet, frame squareness. A frame with opposite sides equal is a rectangle exactly when its two diagonals are equal and equal to D = \u221a(A\u00b2 + B\u00b2) = ' + PT.wu(base.required) + ' ' + ctx.unit + '. Compare each measured diagonal with D.'], verify = base.verify.slice(), rows = [['Frame width A', nice(A.v) + ' ' + ctx.unit, 'Given'], ['Frame depth B', nice(B.v) + ' ' + ctx.unit, 'Given'], ['Required diagonal D', PT.wu(base.required) + ' ' + ctx.unit + (base.required.decimalExact ? '' : ' \u2248 ' + base.required.decimal + ' ' + ctx.unit), 'D = \u221a(A\u00b2 + B\u00b2); both diagonals must read this']];
    var Ms = [], i, k, labs = ['First', 'Second'];
    ['M1', 'M2'].forEach(function (key, ix) {
      if (blank(inp[key])) return; var q = PQ.solve({ A: inp.A, B: inp.B, M: inp[key], T: inp.T, uA: inp.uA, uB: inp.uB, uM: inp['u' + key], uT: inp.uT, uout: inp.uout, places: inp.places }); if (!q.ok) return void (res = relay(q, { A: 'A', B: 'B', M: key, T: 'T' }));
      Ms.push({ key: key, q: q, v: len(inp, key, labs[ix] + ' measured diagonal', ctx.outKey).v });
    });
    if (res.ok === false) return res; if (res.error) return res;
    var verdict = null, summary = ['Frame ' + nice(A.v) + ' \u00d7 ' + nice(B.v) + ' ' + ctx.unit, 'Required diagonal D = ' + PT.wu(base.required) + ' ' + ctx.unit];
    Ms.forEach(function (m, ix) {
      var q = m.q, nm = m.key === 'M1' ? 'First' : 'Second'; var at = q.steps.findIndex(function (s) { return /^Measured diagonal/.test(s); });
      steps.push(nm + ' diagonal: ' + q.steps[at].replace(/^Measured diagonal M/, 'M')); steps.push(nm + ' diagonal deviation: ' + q.steps[at + 1].replace(/^Deviation M \u2212 D/, 'M \u2212 D'));
      verify = verify.concat(q.verify.slice(q.ratio ? 3 : 2).map(function (v) { return [nm + ' diagonal: ' + v[0], v[1]]; }));
      rows.push([nm + ' measured diagonal', q.measured.value + ' ' + ctx.unit, (q.measured.deviation.decimalExact ? '' : '\u2248 ') + q.measured.deviation.decimal + ' ' + ctx.unit + ' from D; ' + (q.verdict === 'exact' ? 'exact' : q.verdict === 'within' ? 'within tolerance' : q.verdict === 'inexact' ? 'not exact' : 'outside tolerance, ' + (q.verdict === 'long' ? 'too long' : 'too short'))]);
      summary.push(nm + ' diagonal = ' + q.measured.value + ' ' + ctx.unit + ' (' + (q.measured.deviation.decimalExact ? '' : '~') + q.measured.deviation.decimal + ' from D)');
    });
    var diff = null;
    if (Ms.length === 2) {
      diff = Ms[0].v; diff = O.sgn(O.sub(Ms[0].v, Ms[1].v)) >= 0 ? O.sub(Ms[0].v, Ms[1].v) : O.sub(Ms[1].v, Ms[0].v);
      steps.push('The two measured diagonals differ by ' + nice(diff) + ' ' + ctx.unit + '. In a square frame this is zero.');
      rows.push(['Difference between the diagonals', nice(diff) + ' ' + ctx.unit, O.sgn(diff) === 0 ? 'Equal: no racking' : 'A racked frame has unequal diagonals']);
      verify.push(['The difference of the diagonals is exact: |M1 \u2212 M2| = ' + nice(diff), O.eq(diff, O.sgn(O.sub(Ms[0].v, Ms[1].v)) >= 0 ? O.sub(Ms[0].v, Ms[1].v) : O.sub(Ms[1].v, Ms[0].v))]); summary.push('Difference between the diagonals = ' + nice(diff) + ' ' + ctx.unit);
    }
    var title = 'Required diagonal D = ' + PT.wu(base.required) + ' ' + ctx.unit;
    if (Ms.length) {
      var vs = Ms.map(function (m) { return m.q.verdict; }), all = function (x) { return vs.every(function (v) { return v === x; }); };
      verdict = vs.every(function (v) { return v === 'exact'; }) ? 'exact' : vs.every(function (v) { return v === 'exact' || v === 'within'; }) ? 'within' : vs.indexOf('long') >= 0 || vs.indexOf('short') >= 0 ? 'out' : 'inexact';
      title = { exact: 'The frame is exactly square', within: 'The frame is square within tolerance', out: 'The frame is not square', inexact: 'The frame is not exactly square' }[verdict]; if (Ms.length === 1) title += ' (one diagonal measured)';
      steps.push('Verdict: ' + title + (verdict === 'out' ? '. A diagonal is outside the tolerance, so the corners are not square within it; adjust the frame and measure again.' : '.')); summary.push('Verdict: ' + title);
    } else steps.push('No diagonal was measured. Set the frame out so that both diagonals read ' + PT.wu(base.required) + ' ' + ctx.unit + '.');
    return { unit: ctx.unit, places: ctx.places, title: title, sentence: 'frame ' + nice(A.v) + ' \u00d7 ' + nice(B.v) + ' ' + ctx.unit + (Ms.length ? ' \u2192 ' + title.toLowerCase() : ' \u2192 D = ' + PT.wu(base.required) + ' ' + ctx.unit), rows: rows, steps: steps, verify: verify, verdict: verdict, geom: { kind: 'rect', L: base.geom.a, W: base.geom.b, labelD: base.required, measured: Ms.map(function (m) { return m.q.measured.value; }), both: true }, summary: summary, data: { required: base.required, diagonals: Ms.map(function (m) { return { key: m.key, value: m.q.measured.value, deviation: m.q.measured.deviation, verdict: m.q.verdict, within: m.q.withinTol }; }), difference: diff ? nice(diff) : null }, notes: ['Check both diagonals: a frame can have the right sides and still be racked into a parallelogram, which makes its diagonals unequal.'] };
  }
  function appTransformer(inp, ctx) {
    var d = PSP.solve({ L: inp.L, W: inp.W, H: inp.H, uL: inp.uL, uW: inp.uW, uH: inp.uH, uout: inp.uout, places: inp.places }); if (!d.ok) return relay(d, { L: 'L', W: 'W', H: 'H' });
    function v(x) { return PT.wu(x) + ' ' + ctx.unit + (x.decimalExact ? '' : ' \u2248 ' + x.decimal + ' ' + ctx.unit); }
    var rows = [['Length L', v(d.dims.L), 'Given'], ['Width W', v(d.dims.W), 'Given'], ['Height H', v(d.dims.H), 'Given'], ['Base diagonal', v(d.faceDiagonals.LW), '\u221a(L\u00b2 + W\u00b2), across the footprint'], ['Equipment (space) diagonal D', v(d.dims.D), '\u221a(L\u00b2 + W\u00b2 + H\u00b2), corner to opposite corner'], ['Face diagonal, L \u00d7 H', v(d.faceDiagonals.LH), 'Front and back'], ['Face diagonal, W \u00d7 H', v(d.faceDiagonals.WH), 'Left and right'], ['Diagonal with the base', (d.angles.faceLW.exact ? '' : '\u2248 ') + d.angles.faceLW.deg + '\u00b0', 'Angle between the space diagonal and the footprint'], ['Volume', PT.wu(d.volume) + ' ' + ctx.unit + '\u00b3', 'L \u00d7 W \u00d7 H']];
    return { unit: ctx.unit, places: ctx.places, title: 'Equipment diagonal D = ' + d.dims.D.exact + ' ' + ctx.unit, sentence: 'enclosure ' + d.dims.L.exact + ' \u00d7 ' + d.dims.W.exact + ' \u00d7 ' + d.dims.H.exact + ' ' + ctx.unit + ' \u2192 D = ' + v(d.dims.D), rows: rows, steps: ['Transformer enclosure, equipment diagonal. The enclosure is a box, so its longest straight dimension is the space diagonal D = \u221a(L\u00b2 + W\u00b2 + H\u00b2).'].concat(d.steps.slice(1)), verify: d.verify, geom: { kind: 'box', L: d.geom.L, W: d.geom.W, H: d.geom.H, labelD: d.dims.D }, summary: ['Enclosure ' + d.dims.L.exact + ' \u00d7 ' + d.dims.W.exact + ' \u00d7 ' + d.dims.H.exact + ' ' + ctx.unit, 'Base diagonal = ' + v(d.faceDiagonals.LW), 'Equipment diagonal D = ' + v(d.dims.D)], data: { dims: d.dims, faceDiagonals: d.faceDiagonals, angles: d.angles, otherUnits: d.otherUnits }, notes: ['The equipment diagonal is the longest straight line inside the enclosure envelope; it is the figure for the largest item that fits and for tilt clearance checks.'] };
  }
  function appFoundation(inp, ctx) {
    if (blank(inp.M)) { var q0 = PQ.solve({ A: inp.A, B: inp.B, uA: inp.uA, uB: inp.uB, uout: inp.uout, places: inp.places }); if (!q0.ok) return relay(q0, { A: 'A', B: 'B' }); }
    var q = PQ.solve({ A: inp.A, B: inp.B, M: inp.M, T: inp.T, uA: inp.uA, uB: inp.uB, uM: inp.uM, uT: inp.uT, uout: inp.uout, places: inp.places }); if (!q.ok) return relay(q, { A: 'A', B: 'B', M: 'M', T: 'T' });
    var VT = { exact: 'The corner is exactly perpendicular', within: 'The corner is perpendicular within tolerance', long: 'Not perpendicular: obtuse corner (diagonal too long)', short: 'Not perpendicular: acute corner (diagonal too short)', inexact: cmpWord(q) }; function cmpWord(x) { return x.verdict === 'inexact' ? (x.measured.theta.deg && x.measured.corner.indexOf('obtuse') === 0 ? 'Not exactly perpendicular: obtuse corner (diagonal too long)' : 'Not exactly perpendicular: acute corner (diagonal too short)') : ''; }
    var title = q.measured ? VT[q.verdict] : 'Required diagonal D = ' + PT.wu(q.required) + ' ' + ctx.unit, rows = q.rows.slice();
    return { unit: ctx.unit, places: ctx.places, title: title, sentence: 'foundation ' + q.rows[0][1] + ' \u00d7 ' + q.rows[1][1] + (q.measured ? ' \u2192 ' + title.toLowerCase() : ' \u2192 D = ' + PT.wu(q.required) + ' ' + ctx.unit), rows: rows, steps: ['Equipment foundation, perpendicularity check. Mark the first side and the second side from the corner along the two edges and measure the diagonal between the marks: it must equal D = \u221a(A\u00b2 + B\u00b2).'].concat(q.steps.slice(1)), verify: q.verify, verdict: q.verdict === 'none' ? null : q.verdict, geom: { kind: 'corner', a: q.geom.a, b: q.geom.b, theta: q.geom.theta, measured: q.measured ? q.measured.value : null, required: q.required, unit: ctx.unit, thetaDeg: q.measured ? q.measured.theta : null }, summary: q.summary.split('\n').slice(1), data: { required: q.required, ratio: q.ratio, measured: q.measured, otherUnits: q.otherUnits }, notes: q.notes };
  }
  function appTray(inp, ctx) {
    var X = len(inp, 'X', 'Run along the tray', ctx.outKey); if (X.error) return fail(X.error, { field: 'X' }); var Y = len(inp, 'Y', 'Sideways offset', ctx.outKey, { zero: true }); if (Y.error) return fail(Y.error, { field: 'Y' });
    var Z = { v: R(0n) }; if (!blank(inp.Z)) { Z = len(inp, 'Z', 'Rise', ctx.outKey, { zero: true }); if (Z.error) return fail(Z.error, { field: 'Z' }); }
    var th = !blank(inp.Z);
    var r = displacement('tray', X.v, Y.v, Z.v, { places: ctx.places, unit: ctx.unit, sameField: 'X', threeD: th }, ['Cable tray, straight-line offset. The tray runs ' + nice(X.v) + ' ' + ctx.unit + ' along its length and is offset ' + nice(Y.v) + ' ' + ctx.unit + ' sideways' + (th ? ' and ' + nice(Z.v) + ' ' + ctx.unit + ' vertically' : '') + '. The straight-line offset between the two ends is the hypotenuse of the right triangle (or the space diagonal of the box) these make.']);
    if (r.ok === false) return r; return r;
  }
  function appRouting(inp, ctx) {
    var names = [['x1', 'Start x'], ['y1', 'Start y'], ['x2', 'End x'], ['y2', 'End y']], v = {}, i;
    for (i = 0; i < names.length; i++) { var p = len(Object.assign({}, inp, (function () { var o = {}; o['u' + names[i][0]] = inp.uP; return o; })()), names[i][0], names[i][1], ctx.outKey, { neg: true }); if (p.error) return fail(p.error, { field: names[i][0] }); v[names[i][0]] = p.v; }
    ['z1', 'z2'].forEach(function (k) { v[k] = R(0n); }); var three = !blank(inp.z1) || !blank(inp.z2);
    for (i = 0; i < 2; i++) { var kz = ['z1', 'z2'][i]; if (blank(inp[kz])) continue; var pz = len(Object.assign({}, inp, (function () { var o = {}; o['u' + kz] = inp.uP; return o; })()), kz, i ? 'End z' : 'Start z', ctx.outKey, { neg: true }); if (pz.error) return fail(pz.error, { field: kz }); v[kz] = pz.v; }
    var dx = O.sub(v.x2, v.x1), dy = O.sub(v.y2, v.y1), dz = O.sub(v.z2, v.z1);
    var r = displacement('routing', dx, dy, dz, { places: ctx.places, unit: ctx.unit, sameField: 'x2', threeD: three }, ['Cable routing, geometric displacement. The start point is (' + nice(v.x1) + ', ' + nice(v.y1) + (three ? ', ' + nice(v.z1) : '') + ') and the end point is (' + nice(v.x2) + ', ' + nice(v.y2) + (three ? ', ' + nice(v.z2) : '') + ') ' + ctx.unit + ', so the displacement along each axis is \u0394x = ' + nice(dx) + ', \u0394y = ' + nice(dy) + (three ? ', \u0394z = ' + nice(dz) : '') + '.']);
    return r;
  }
  function appBracket(inp, ctx) {
    var t = PT.solve({ a: inp.B, b: inp.A, c: inp.C, ua: inp.uB, ub: inp.uA, uc: inp.uC, uout: inp.uout, places: inp.places }); if (!t.ok) { if (t.notRight) return fail('The horizontal projection, vertical height and brace length you entered do not fit together at a right angle: with the first two, the brace would be a different length. Leave one of the three blank to calculate it, or compare your three values with the Right Triangle Checker.', { field: 'C', notRight: true }); if (t.empty) return hint(t.hint.replace(/legs? a/g, 'the vertical height').replace(/side c/g, 'the brace length')); return fail(t.error.replace(/Side a/g, 'Vertical height').replace(/Side b/g, 'Horizontal projection').replace(/Side c/g, 'Brace length').replace(/The hypotenuse c/g, 'The brace length').replace(/hypotenuse c/g, 'brace length').replace(/side c/g, 'brace length').replace(/leg b/g, 'the horizontal projection').replace(/leg a/g, 'the vertical height').replace(/a leg/g, 'a leg of the bracket').replace(/hypotenuse/g, 'brace').replace(/No right triangle has these sides/g, 'No bracket has these dimensions'), { field: t.field ? { a: 'B', b: 'A', c: 'C' }[t.field] : null, impossible: !!t.impossible, notRight: !!t.notRight }); }
    function v(x) { return PT.wu(x) + ' ' + ctx.unit + (x.decimalExact ? '' : ' \u2248 ' + x.decimal + ' ' + ctx.unit); }
    var rows = [['Horizontal projection', v(t.sides.b), t.given.indexOf('b') >= 0 ? 'Given' : 'Calculated'], ['Vertical height', v(t.sides.a), t.given.indexOf('a') >= 0 ? 'Given' : 'Calculated'], ['Brace length', v(t.sides.c), t.given.indexOf('c') >= 0 ? 'Given' : 'Calculated'],
      ['Brace angle with the horizontal', (t.angles.A.exact ? '' : '\u2248 ') + t.angles.A.deg + '\u00b0', t.angles.A.rad + ' rad; ' + t.angles.A.dms], ['Brace angle with the vertical', (t.angles.B.exact ? '' : '\u2248 ') + t.angles.B.deg + '\u00b0', t.angles.B.rad + ' rad; ' + t.angles.B.dms],
      ['Gusset plate area', PT.wu(t.area) + ' ' + ctx.unit + '\u00b2' + (t.area.decimalExact ? '' : ' \u2248 ' + t.area.decimal + ' ' + ctx.unit + '\u00b2'), 'If the bracket is a solid triangle: projection \u00d7 height / 2'], ['Perimeter', v(t.perimeter), 'Projection + height + brace']];
    var ttl = (t.found === 'c' ? 'Brace length' : t.found === 'a' ? 'Vertical height' : 'Horizontal projection') + ' = ' + t.sides[t.found].exact + ' ' + ctx.unit;
    return { unit: ctx.unit, places: ctx.places, title: ttl, sentence: t.sentence.replace(/a = |b = |c = /g, '') + '', rows: rows, steps: ['Mounting bracket, right-triangle dimensions. The horizontal projection and the vertical height are the legs, and the brace is the hypotenuse.'].concat(t.steps.slice(1)), verify: t.verify, geom: { kind: 'tri', a: t.geom.a, b: t.geom.b, labels: { vertical: t.sides.a, horizontal: t.sides.b, brace: t.sides.c }, given: t.given }, summary: ['Horizontal projection = ' + v(t.sides.b), 'Vertical height = ' + v(t.sides.a), 'Brace length = ' + v(t.sides.c), 'Brace angle with the horizontal = ' + t.angles.A.deg + ' deg'], data: { sides: t.sides, angles: t.angles, area: t.area }, notes: ['The brace angle is measured from the horizontal projection to the brace. Allow for the thickness of the member and for the fixing positions.'] };
  }
  function appRoom(inp, ctx) {
    var d = PSP.solve({ L: inp.L, W: inp.W, H: inp.H, uL: inp.uL, uW: inp.uW, uH: inp.uH, uout: inp.uout, places: inp.places }); if (!d.ok) return relay(d, { L: 'L', W: 'W', H: 'H' });
    function v(x) { return PT.wu(x) + ' ' + ctx.unit + (x.decimalExact ? '' : ' \u2248 ' + x.decimal + ' ' + ctx.unit); }
    var rows = [['Room length L', v(d.dims.L), 'Given'], ['Room width W', v(d.dims.W), 'Given'], ['Room height H', v(d.dims.H), 'Given'], ['Floor diagonal', v(d.faceDiagonals.LW), '\u221a(L\u00b2 + W\u00b2)'], ['Space diagonal D', v(d.dims.D), 'Longest straight line in the room, corner to opposite corner']];
    var steps = ['Equipment room, 3D diagonal clearance. The room is a box, so the longest straight line in it is the space diagonal D = \u221a(L\u00b2 + W\u00b2 + H\u00b2).'].concat(d.steps.slice(1)), verify = d.verify.slice(), verdict = null, title = 'Space diagonal D = ' + d.dims.D.exact + ' ' + ctx.unit, summary = ['Room ' + d.dims.L.exact + ' \u00d7 ' + d.dims.W.exact + ' \u00d7 ' + d.dims.H.exact + ' ' + ctx.unit, 'Space diagonal D = ' + v(d.dims.D)], fit = null;
    if (!blank(inp.X)) {
      var X = len(inp, 'X', 'Item length', ctx.outKey); if (X.error) return fail(X.error, { field: 'X' }); var Kv = { v: R(0n) }; if (!blank(inp.K)) { Kv = len(inp, 'K', 'Clearance margin', ctx.outKey, { zero: true }); if (Kv.error) return fail(Kv.error, { field: 'K' }); }
      var need = O.add(X.v, Kv.v), sD = ratq(d.squares.D), fits = O.sgn(O.sub(sD, O.mul(need, need))) >= 0, rdd = SQ.solve({ radicand: d.squares.D, places: ctx.places }), m = rdd.perfect ? 1n : BigInt(rdd.under), FL = PT.makeField(m, ctx.places), N = PT.N, Dn = rdd.perfect ? N(ratq(rdd.rational)) : N(R(0n), ratq(rdd.coeff)), marginN = FL.C.sub(Dn, N(need)), ms = FL.show(marginN);
      var mtxt = (ms.decimalExact ? '' : '\u2248 ') + ms.decimal + ' ' + ctx.unit;
      steps.push('The item is ' + nice(X.v) + ' ' + ctx.unit + ' long' + (O.sgn(Kv.v) > 0 ? ' and you want ' + nice(Kv.v) + ' ' + ctx.unit + ' of clearance, so it needs ' + nice(need) + ' ' + ctx.unit + ' of straight line' : '') + '. It fits along the space diagonal only if (item + clearance)\u00b2 \u2264 D\u00b2: ' + rs(O.mul(need, need)) + (fits ? ' \u2264 ' : ' > ') + d.squares.D + '.');
      steps.push(fits ? 'It fits, with ' + mtxt + ' to spare along the diagonal.' : 'It does not fit: it is ' + mtxt.replace('-', '') + ' too long for the space diagonal.'); steps.push('This considers the item as a thin straight rod. A real item has width and depth, and must be turned into the diagonal position, so leave a larger margin.');
      verify.push(['Exact fit test: (item + clearance)\u00b2 ' + (fits ? '\u2264' : '>') + ' D\u00b2, that is ' + rs(O.mul(need, need)) + (fits ? ' \u2264 ' : ' > ') + d.squares.D, fits === (O.sgn(O.sub(sD, O.mul(need, need))) >= 0)]);
      var G2 = FL.G, tolx = 10n ** BigInt(Math.max(1, G2 - ctx.places - 8)); var mf = FL.valFix(marginN); verify.push(['The decimal margin agrees with the exact test: its sign is ' + (fits ? 'not negative' : 'negative'), fits ? mf >= -tolx : mf <= tolx]);
      rows.push(['Item length + clearance', nice(need) + ' ' + ctx.unit, 'Straight length needed']); rows.push(['Margin along the diagonal', mtxt, fits ? 'Fits: D minus the length needed' : 'Does not fit: negative margin']);
      verdict = fits ? 'fits' : 'nofit'; title = fits ? 'The item fits along the space diagonal' : 'The item does not fit along the space diagonal'; summary.push('Item + clearance = ' + nice(need) + ' ' + ctx.unit, 'Margin = ' + mtxt, 'Verdict: ' + title); fit = { fits: fits, margin: ms, need: nice(need) };
    }
    return { unit: ctx.unit, places: ctx.places, title: title, sentence: 'room ' + d.dims.L.exact + ' \u00d7 ' + d.dims.W.exact + ' \u00d7 ' + d.dims.H.exact + ' ' + ctx.unit + ' \u2192 ' + (fit ? title.toLowerCase() : 'D = ' + v(d.dims.D)), rows: rows, steps: steps, verify: verify, verdict: verdict, geom: { kind: 'box', L: d.geom.L, W: d.geom.W, H: d.geom.H, labelD: d.dims.D }, summary: summary, data: { dims: d.dims, faceDiagonals: d.faceDiagonals, fit: fit, otherUnits: d.otherUnits }, notes: ['The space diagonal is the longest straight line in the room. A rigid item must also clear doors, ceilings and fittings on its way in.'] };
  }

  function solve(input) {
    input = input || {}; var app = input.app || 'panel'; if (!APPS[app]) return fail('Choose one of the eight applications.');
    var places = parsePlaces(input.places); if (places === null) return fail('Decimal places must be a whole number from 0 to ' + MAXPLACES + '.');
    var outKey = input.uout || 'm'; if (!UNITS[outKey]) return fail('Choose an output unit from the list.');
    var ctx = { outKey: outKey, unit: UNITS[outKey][2], places: places }, A = APPS[app], need = A.fields.filter(function (f) { return !/optional/.test(f[1]); }).map(function (f) { return f[0]; });
    if (app === 'bracket') { if (['A', 'B', 'C'].filter(function (k) { return !blank(input[k]); }).length < 2) return hint('Enter any two of the horizontal projection, the vertical height and the brace length. The blank one is calculated.'); }
    else if (app === 'cabinet') { if (blank(input.A) || blank(input.B)) return hint('Enter the frame width and depth. Add the two measured diagonals to check the frame for squareness.'); }
    else if (app === 'routing') { if (['x1', 'y1', 'x2', 'y2'].every(function (k) { return blank(input[k]); })) return hint('Enter the start and end point coordinates, for example (2, 3) and (14, 8). Add z for a 3D displacement.'); if (['x1', 'y1', 'x2', 'y2'].some(function (k) { return blank(input[k]); })) return hint('Enter x and y for both the start and the end point.'); }
    else { var miss = need.filter(function (k) { return blank(input[k]); }); if (miss.length === need.length) return hint('Enter the ' + A.fields.filter(function (f) { return need.indexOf(f[0]) >= 0; }).map(function (f) { return f[1].toLowerCase(); }).join(' and ') + '.'); if (miss.length) return hint('Enter ' + A.fields.filter(function (f) { return miss.indexOf(f[0]) >= 0; }).map(function (f) { return f[1].toLowerCase(); }).join(' and ') + ' as well.'); }
    var r = { panel: appPanel, cabinet: appCabinet, transformer: appTransformer, foundation: appFoundation, tray: appTray, routing: appRouting, bracket: appBracket, room: appRoom }[app](input, ctx);
    if (r.ok === false) return r;
    return shared(app, input, r);
  }
  var api = { solve: solve, APPS: APPS, ORDER: ORDER, EXAMPLES: EXAMPLES, LIMITATION: LIMIT, MAXPLACES: MAXPLACES, DEFPLACES: DEFPLACES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PythEng = api;
})(typeof self !== 'undefined' ? self : this);
