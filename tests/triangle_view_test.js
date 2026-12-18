/* Tests for the diagram engine (Tri.svg and Tri.svgBounds in tools/triangle_engine.js; Triangle Calculator, Mode 07 Interactive Geometry Visualizer).
   The claim to protect: the diagram is the computed triangle, not a decorative one. For every case of tests/triangle_vectors.json (engine frame) and tests/cevian_vectors.json
   (the user's own coordinates), under auto-fit, zoom and pan windows, every drawn element is mapped back to plane coordinates with the data-map transform (ox, oy, scale) and compared with
   the computed geometry: vertices, side-length ratios, angles measured on the drawing, circle centres and radii, construction lines, the Euler line, grid labels, handles.
   Also: layer switches, label switches, right-angle and equal-side marks, and the built page calculators/geometry-visualizer/index.html. */
const T = require('../tools/triangle_engine.js'), W = require('./triangle_vectors.json'), C = require('./cevian_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, m, abs, rel) => { n++; if (!(Math.abs(a - b) <= (abs || 0) + (rel || 0) * Math.abs(b))) bad(m + ': got ' + a + ', expected ' + b); };
const parse = (g) => {
  const map = /data-map="([^"]+)"/.exec(g)[1].split(',').map(Number), m = { ox: map[0], oy: map[1], sc: map[2], W: map[3], H: map[4] };
  const num = (s, k) => +new RegExp(k + '="([-0-9.e]+)"').exec(s)[1], attr = (s, k) => { const r = new RegExp(k + '="([^"]*)"').exec(s); return r ? r[1] : null; };
  const lines = [...g.matchAll(/<line [^>]*\/>/g)].map((x) => ({ x1: num(x[0], 'x1'), y1: num(x[0], 'y1'), x2: num(x[0], 'x2'), y2: num(x[0], 'y2'), stroke: attr(x[0], 'stroke'), dash: attr(x[0], 'stroke-dasharray'), w: attr(x[0], 'stroke-width') }));
  const circles = [...g.matchAll(/<circle [^>]*\/>/g)].map((x) => ({ cx: num(x[0], 'cx'), cy: num(x[0], 'cy'), r: num(x[0], 'r'), stroke: attr(x[0], 'stroke'), fill: attr(x[0], 'fill'), cls: attr(x[0], 'class'), v: attr(x[0], 'data-v') }));
  const texts = [...g.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((x) => ({ s: x[1], fill: attr(x[0], 'fill'), x: num(x[0], ' x'), y: num(x[0], ' y') })).filter((x) => x.fill !== '#fff');
  const poly = /<polygon points="([^"]+)"/.exec(g)[1].split(' ').map((p) => p.split(',').map(Number));
  const toModel = (px, py) => [(px - m.ox) / m.sc, (m.oy - py) / m.sc];
  return { m, lines, circles, texts, poly, toModel, g };
};
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const ang = (v, p, q) => Math.atan2(Math.abs((p[0] - v[0]) * (q[1] - v[1]) - (p[1] - v[1]) * (q[0] - v[0])), (p[0] - v[0]) * (q[0] - v[0]) + (p[1] - v[1]) * (q[1] - v[1]));
const ALL = { altitudes: 1, medians: 1, bisectors: 1, centres: 1, incircle: 1, circumcircle: 1, ninepoint: 1, excircles: 1, euler: 1, grid: 1, coords: 1, handles: 1 };
function check(t, tag, extraOpts) {
  const P = t.pts, size = Math.max(t.a, t.b, t.c);
  const wins = [null, 'zoom', 'pan'];
  wins.forEach((w) => {
    const opts = Object.assign({ unit: 'deg' }, ALL, extraOpts || {});
    let note = '';
    if (w) { const b = T.svgBounds(t, opts), cx = (b[0] + b[1]) / 2, cy = (b[2] + b[3]) / 2, hw = (b[1] - b[0]) / 2, hh = (b[3] - b[2]) / 2; opts.view = w === 'zoom' ? [cx - hw / 3, cx + hw / 3, cy - hh / 3, cy + hh / 3] : [b[0] + hw * 0.4, b[1] + hw * 0.4, b[2] - hh * 0.3, b[3] - hh * 0.3]; note = ' (' + w + ')'; }
    const g = T.svg(t, opts), d = parse(g), tg = tag + note, px = 0.02 + 1e-6 * d.m.sc, tol = (px / d.m.sc) * 1.5 + 1e-12 * size;
    ok(!/NaN|undefined|Infinity/.test(g), 'clean svg ' + tg);
    // the drawing maps back to the plane
    ['A', 'B', 'C'].forEach((k, i) => { const q = d.toModel(d.poly[i][0], d.poly[i][1]); near(q[0], P[k][0], 'vertex ' + k + ' x ' + tg, tol); near(q[1], P[k][1], 'vertex ' + k + ' y ' + tg, tol); });
    // proportions measured on the drawing
    const pm = d.poly.map((p) => [p[0], -p[1]]), sd = { a: dist(pm[1], pm[2]), b: dist(pm[0], pm[2]), c: dist(pm[0], pm[1]) };
    ['a', 'b', 'c'].forEach((k) => near(sd[k] / d.m.sc, t[k], 'drawn side ' + k + ' ' + tg, tol * 2));
    if (Math.min(sd.a, sd.b, sd.c) >= 30) {   /* a needle thinner than a few pixels cannot be measured on the screen grid; its vertices are still checked above */
    near(ang(pm[0], pm[1], pm[2]), t.A, 'drawn angle A ' + tg, 0.02 / Math.max(1, Math.min(sd.b, sd.c)) * 60 / 60 * 3 + 2e-4); near(ang(pm[1], pm[0], pm[2]), t.B, 'drawn angle B ' + tg, 0.02 / Math.max(1, Math.min(sd.a, sd.c)) * 3 + 2e-4);
    }
    if (!w) {
      // window really contains the drawing: the visible plane window reaches the bounds
      const b = T.svgBounds(t, opts); ok((0 - d.m.ox) / d.m.sc <= b[0] + 1e-9 * size && (d.m.W - d.m.ox) / d.m.sc >= b[1] - 1e-9 * size, 'x window covers the bounds ' + tg); ok((d.m.oy - d.m.H) / d.m.sc <= b[2] + 1e-9 * size && d.m.oy / d.m.sc >= b[3] - 1e-9 * size, 'y window covers the bounds ' + tg);
    } else { const v = opts.view; ok((0 - d.m.ox) / d.m.sc <= v[0] + 1e-9 * size && (d.m.W - d.m.ox) / d.m.sc >= v[1] - 1e-9 * size, 'view x window ' + tg); ok((d.m.oy - d.m.H) / d.m.sc <= v[2] + 1e-9 * size && d.m.oy / d.m.sc >= v[3] - 1e-9 * size, 'view y window ' + tg); }
    // circles: centre and radius (outlines only)
    const circ = d.circles.filter((c) => c.cls !== 'tri-h' && c.fill === 'none');   /* outlines only: centre dots and touch points are filled */
    const has = (cx, cy, r, stroke) => circ.some((c) => (!stroke || c.stroke === stroke) && Math.abs(d.toModel(c.cx, c.cy)[0] - cx) <= tol * 2 && Math.abs(d.toModel(c.cx, c.cy)[1] - cy) <= tol * 2 && Math.abs(c.r / d.m.sc - r) <= tol * 2 + 1e-9 * r);
    ok(has(t.incenter[0], t.incenter[1], t.r, '#B34A00'), 'incircle ' + tg); ok(has(t.circumcenter[0], t.circumcenter[1], t.R, '#0062DE'), 'circumcircle ' + tg); ok(has(t.ninePoint[0], t.ninePoint[1], t.R / 2, '#7A3E9D'), 'nine-point circle ' + tg);
    [['A', t.ra], ['B', t.rb], ['C', t.rc]].forEach((z) => ok(has(t.excenters[z[0]][0], t.excenters[z[0]][1], z[1], '#1B7F4B'), 'excircle ' + z[0] + ' ' + tg));
    // handles sit on the vertices
    const hd = d.circles.filter((c) => c.cls === 'tri-h'); eq(hd.map((h) => h.v).join(''), 'ABC', 'three handles ' + tg); hd.forEach((h) => { const q = d.toModel(h.cx, h.cy); near(q[0], P[h.v][0], 'handle ' + h.v + ' x ' + tg, tol); near(q[1], P[h.v][1], 'handle ' + h.v + ' y ' + tg, tol); });
    // construction lines
    const L = (col) => d.lines.filter((l) => l.stroke === col), onSeg = (l, p, q, tl) => { const a = d.toModel(l.x1, l.y1), b = d.toModel(l.x2, l.y2); return (dist(a, p) <= tl && dist(b, q) <= tl) || (dist(a, q) <= tl && dist(b, p) <= tl); };
    const alt = L('#B34A00').filter((l) => l.dash === '4 3'); eq(alt.length, 3, 'three altitudes ' + tg);
    const med = L('#1B7F4B'); eq(med.length, 3, 'three medians ' + tg);
    const mids = { A: [(P.B[0] + P.C[0]) / 2, (P.B[1] + P.C[1]) / 2], B: [(P.A[0] + P.C[0]) / 2, (P.A[1] + P.C[1]) / 2], C: [(P.A[0] + P.B[0]) / 2, (P.A[1] + P.B[1]) / 2] };
    ['A', 'B', 'C'].forEach((k) => ok(med.some((l) => onSeg(l, P[k], mids[k], tol * 3)), 'median from ' + k + ' runs vertex to midpoint ' + tg));
    const bis = L('#7A3E9D').filter((l) => l.dash === '2 2'); eq(bis.length, 3, 'three bisectors ' + tg);
    // the Euler line is straight through G, O, H
    const eul = L('#7A3E9D').filter((l) => l.dash === '9 4 2 4'); const e = T.euler(t);
    if (e.coincide || e.dOH * d.m.sc < 3) eq(eul.length, 0, 'no Euler line when the centres coincide or are under 3 px apart ' + tg); else { eq(eul.length, 1, 'one Euler line ' + tg); if (eul.length) { const a = d.toModel(eul[0].x1, eul[0].y1), b = d.toModel(eul[0].x2, eul[0].y2); [t.centroid, t.circumcenter, t.orthocenter].forEach((p) => near(Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / dist(a, b), 0, 'Euler line passes through a centre ' + tg, tol * 3)); } }
    // grid: every vertical line carries the plane coordinate it is labelled with
    const gl = d.lines.filter((l) => l.stroke === '#DCE3F0' || l.stroke === '#9FB0CF'); ok(gl.length >= 4, 'grid lines drawn ' + tg);
    const gv = gl.filter((l) => Math.abs(l.x1 - l.x2) < 1e-6), labs = d.texts.filter((x) => x.fill === '#6A7C9F'), xl = labs.filter((x) => Math.abs(x.y - (d.m.H - 3)) < 1e-6 && x.x !== 3);   /* y-axis labels sit at x = 3 */
    ok(xl.length >= 2, 'x labels ' + tg); xl.forEach((x) => { const model = d.toModel(x.x - 2, 0)[0], lab = parseFloat(x.s); near(model, lab, 'grid label ' + x.s + ' sits at its coordinate ' + tg, (0.15 / d.m.sc) + 1e-9, 1e-9); });
    if (xl.length >= 2) { const steps = []; for (let i = 1; i < xl.length; i++) steps.push(parseFloat(xl[i].s) - parseFloat(xl[i - 1].s)); const st = steps[0], mag = Math.pow(10, Math.floor(Math.log10(st))), r = Math.round(st / mag * 1e6) / 1e6; ok([1, 2, 5, 10].includes(r), 'grid step is 1, 2 or 5 x 10^k: ' + st + ' ' + tg); steps.forEach((s2) => near(s2, st, 'even grid spacing ' + tg, 1e-9 * Math.abs(st) + 1e-12)); }
    // coordinate labels
    ['A', 'B', 'C'].forEach((k) => ok(d.texts.some((x) => x.s === '(' + T.fmt(P[k][0], 3) + ', ' + T.fmt(P[k][1], 3) + ')'), 'coordinate label of ' + k + ' ' + tg));
  });
}
W.solve.forEach((row, ix) => { const r = T.solveCevians(Object.assign({ kind: 'any', angleUnit: row.unit }, row.inp)); if (!r.ok) { bad('any #' + ix + ' rejected'); return; } r.triangles.forEach((x) => check(x.tri, '[any #' + ix + ' ' + row.cfg + ']')); });
C.rows.forEach((e, ix) => { const P = e.pts, r = T.solveCevians({ kind: 'coords', x1: P[0][0], y1: P[0][1], x2: P[1][0], y2: P[1][1], x3: P[2][0], y3: P[2][1] }); if (!r.ok) { bad('coords #' + ix + ' rejected'); return; } check(r.triangles[0].tri, '[coords #' + ix + ']'); });
// ---- switches ----
const t = T.solveCevians({ kind: 'any', a: 3, b: 4, c: 5 }).triangles[0].tri, base = T.svg(t, {}), has = (g, re) => re.test(g), letters = (g) => ['A', 'B', 'C'].every((k) => new RegExp('>' + k + '<').test(g));
ok(letters(base) && /a = 3/.test(base) && /36\.87/.test(base), 'defaults show vertex letters, side lengths and angles');
const nov = T.svg(t, { vertexLabels: false }); ok(!/>A</.test(nov) && /a = 3/.test(nov), 'vertexLabels false hides the letters only'); const nos = T.svg(t, { sides: false }); ok(!/a = 3/.test(nos) && letters(nos), 'sides false hides side labels'); const noa = T.svg(t, { angles: false }); ok(!/36\.87/.test(noa) && /a = 3/.test(noa), 'angles false hides the angle values'); const nol = T.svg(t, { labels: false }); ok(!/>A</.test(nol) && !/a = 3/.test(nol), 'labels false hides all labels');
const lo = T.svg(t, { sideLabels: false }); ok(/>a</.test(lo) && !/a = 3/.test(lo), 'sideLabels false keeps the letter (angles-only drawings)');
ok(/<polyline/.test(base) && !/<polyline/.test(T.svg(T.solveCevians({ kind: 'any', a: 4, b: 5, c: 6 }).triangles[0].tri, {})), 'right-angle marker only for a right angle'); ok(/>90°</.test(base) || /90°/.test(base), 'right angle labelled 90');
const ticks = (g) => (g.match(/stroke="#043B79" stroke-width="1.6"/g) || []).length; eq(ticks(T.svg(T.solveCevians({ kind: 'any', a: 5, b: 5, c: 5 }).triangles[0].tri, {})), 3, 'equilateral has a tick on every side'); eq(ticks(T.svg(T.solveCevians({ kind: 'any', a: 5, b: 5, c: 8 }).triangles[0].tri, {})), 2, 'isosceles has ticks on two sides'); eq(ticks(base), 0, 'scalene has no ticks'); eq(ticks(T.svg(T.solveCevians({ kind: 'any', a: 5, b: 5, c: 5 }).triangles[0].tri, { tickEqual: false })), 0, 'tickEqual false removes them');
eq((T.svg(t, {}).match(/<line/g) || []).length, 0, 'no construction lines by default'); ok(!/tri-h/.test(base), 'no handles by default'); ok(/tri-h/.test(T.svg(t, { handles: 1 })), 'handles on request');
// proportion on a scalene obtuse triangle: not equilateral-looking
const ob = T.solveCevians({ kind: 'any', a: 2, b: 3, c: 4 }).triangles[0].tri, dd = parse(T.svg(ob, {})), pm = dd.poly.map((p) => [p[0], -p[1]]), s3 = [dist(pm[1], pm[2]), dist(pm[0], pm[2]), dist(pm[0], pm[1])]; near(s3[0] / s3[2], 0.5, 'obtuse 2-3-4 drawn with a : c = 1 : 2', 5e-3); near(s3[1] / s3[2], 0.75, 'obtuse 2-3-4 drawn with b : c = 3 : 4', 5e-3); near(ang(pm[2], pm[0], pm[1]) / T.DEG, 104.4775, 'drawn obtuse angle 104.48 degrees', 0.05);
// the bounds
const b1 = T.svgBounds(t, {}), b2 = T.svgBounds(t, { circumcircle: 1 }); ok(b2[0] <= b1[0] && b2[1] >= b1[1] && b2[2] <= b1[2] && b2[3] >= b1[3], 'bounds grow with the circumcircle'); near(b2[1] - b2[0], 5, 'circumcircle width of 3-4-5 is 2R = 5', 1e-9);
// a far-from-origin triangle stays framed
const far = T.solveCevians({ kind: 'coords', x1: 100000, y1: 200000, x2: 100004, y2: 200000, x3: 100000, y3: 200003 }).triangles[0].tri, fd = parse(T.svg(far, { handles: 1 })); fd.poly.forEach((p) => ok(p[0] > 0 && p[0] < 520 && p[1] > 0 && p[1] < 340, 'far triangle is inside the picture'));
const page = path.join(__dirname, '..', 'calculators', 'geometry-visualizer', 'index.html');
if (fs.existsSync(page)) { const h = fs.readFileSync(page, 'utf8');
  ok(/<h1>Interactive Triangle Geometry Visualizer<\/h1>/.test(h) && (h.match(/<h1/g) || []).length === 1, 'one h1'); ok(/Content-Security-Policy/.test(h), 'CSP kept');
  ok(h.indexOf(fs.readFileSync(path.join(__dirname, '..', 'tools', 'triangle_engine.js'), 'utf8').slice(0, 200)) > 0, 'engine inlined unchanged');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|www\.w3\.org|region1|analytics\.google|translate\.google\.com|translate\.googleapis\.com|translate-pa\.googleapis\.com|www\.gstatic\.com)/.test(h.replace(/<a [^>]*href="https?:[^"]*"/g, '')), 'no remote resources'); }
console.log((fail ? 'FAILED ' + fail + ' of ' : 'ok: ') + n + ' visualizer checks'); process.exit(fail ? 1 : 0);
