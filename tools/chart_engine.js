/* Elecmetric Statistics Calculator, Mode 07: Statistical Charts & Visualisation (engine + SVG renderer, global CH).
   Chart models (bins, frequency polygon, kernel density, fitted normal curve, box plot, normal Q-Q) and an SVG string renderer.
   Bin edges, bin counts, quartiles, whiskers and outlier flags are exact (BigInt rationals); curves and positions are float64.
   Every value shown on a chart is also available in a text table. Node (module.exports) and browser (global CH). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.CH = factory(); }(typeof self !== 'undefined' ? self : this, function () {
'use strict';
var VERSION = '1.0', MAXN = 5000, MAXBINS = 200;
function gcd(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { var t = a % b; a = b; b = t; } return a; }
function mk(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
function add(a, b) { return mk(a.n * b.d + b.n * a.d, a.d * b.d); }
function sub(a, b) { return mk(a.n * b.d - b.n * a.d, a.d * b.d); }
function mul(a, b) { return mk(a.n * b.n, a.d * b.d); }
function div(a, b) { return mk(a.n * b.d, a.d * b.n); }
function cmp(a, b) { var l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0; }
function big(k) { return { n: BigInt(k), d: 1n }; }
function sgn(a) { return a.n < 0n ? -1 : a.n > 0n ? 1 : 0; }
function floorR(r) { var q = r.n / r.d; if (r.n < 0n && q * r.d !== r.n) q -= 1n; return q; }
var P10c = {}; function p10(k) { return P10c[k] || (P10c[k] = 10n ** BigInt(k)); }
function bits(x) { return (x < 0n ? -x : x).toString(2).length; }
function pow2(k) { var r = 1; while (k > 1000) { r *= Math.pow(2, 1000); k -= 1000; } while (k < -1000) { r *= Math.pow(2, -1000); k += 1000; } return r * Math.pow(2, k); }
function fdiv(x, y) { if (x === 0n) return 0; var neg = x < 0n, ax = neg ? -x : x, k = 64 - (bits(ax) - bits(y)), q = k >= 0 ? (ax << BigInt(k)) / y : ax / (y << BigInt(-k)), v = Number(q) * pow2(-k); return neg ? -v : v; }
function toF(r) { return fdiv(r.n, r.d); }
function parseToken(t) {
  t = t.replace(/\u2212/g, '-');
  if (t.length > 60) return { err: 'is too long (limit 60 characters)' };
  var m = /^([+-]?)(\d+)\/(\d+)$/.exec(t), r;
  if (m) { var d = BigInt(m[3]); if (d === 0n) return { err: 'has a zero denominator' }; r = mk(BigInt(m[2]) * (m[1] === '-' ? -1n : 1n), d); }
  else {
    m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(t);
    if (!m || (m[2] === '' && !m[3])) return { err: 'is not a number' };
    var ip = m[2] || '', fp = m[3] || '', ex = m[4] ? parseInt(m[4], 10) : 0;
    if (Math.abs(ex) > 300) return { err: 'has an exponent outside the range -300 to 300' };
    var digits = BigInt((ip + fp) || '0'), e10 = ex - fp.length;
    r = e10 >= 0 ? { n: digits * p10(e10), d: 1n } : mk(digits, p10(-e10));
    if (m[1] === '-') r = { n: -r.n, d: r.d };
  }
  if (r.n !== 0n) { var e = bits(r.n) - bits(r.d); if (e > 1000 || e < -1000) return { err: 'is outside the range 1e-300 to 1e300' }; }
  return { r: r };
}
function parseList(text, what) {
  var raw = String(text == null ? '' : text).trim();
  if (raw === '') return { error: what + ' are empty. Enter at least one number.' };
  var toks = raw.split(/[\s,;]+/).filter(Boolean);
  if (toks.length > MAXN) return { error: what + ': ' + toks.length + ' items entered; the limit is ' + MAXN + '.' };
  var out = [];
  for (var i = 0; i < toks.length; i++) {
    var p = parseToken(toks[i]);
    if (p.err) return { error: what + ': item ' + (i + 1) + ' ("' + toks[i].slice(0, 30) + '") ' + p.err + '. Use a dot as the decimal point; commas, spaces, tabs and new lines separate values.' };
    out.push({ r: p.r, t: toks[i], i: i + 1 });
  }
  return { items: out };
}
function scaled(q, dp, neg) { var s = q.toString(); if (dp > 0) { s = s.padStart(dp + 1, '0'); s = s.slice(0, s.length - dp) + '.' + s.slice(s.length - dp); } return (neg && q !== 0n ? '-' : '') + s; }
function fmtDec(r, dp) { var neg = r.n < 0n, n = neg ? -r.n : r.n; return scaled((n * p10(dp) * 2n + r.d) / (2n * r.d), dp, neg); }
function canon(r) { var d = r.d, a = 0, b = 0; while (d % 2n === 0n) { d /= 2n; a++; } while (d % 5n === 0n) { d /= 5n; b++; } if (d !== 1n) return null; var k = Math.max(a, b), q = r.n * p10(k) / r.d; return scaled(q < 0n ? -q : q, k, q < 0n); }
function txt(r, dp) { var c = canon(r); if (c !== null && c.length <= 24) return c; return fmtDec(r, dp == null ? 6 : dp); }
function fail(m) { return { ok: false, error: m }; }

/* ---------- normal helpers ---------- */
function erfcPos(x) { if (x < 2.5) { var s = x, t = x, n = 0; for (;;) { n++; t *= -x * x / n; var u = t / (2 * n + 1); s += u; if (Math.abs(u) < 1e-18 * Math.abs(s) || n > 200) break; } return 1 - 2 / Math.sqrt(Math.PI) * s; } var f = 0; for (var k = 60; k >= 1; k--) f = k / 2 / (x + f); return Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f); }
function pnorm(z) { var c = 0.5 * erfcPos(Math.abs(z) / Math.SQRT2); return z < 0 ? c : 1 - c; }
function qnorm(p) {
  var a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00], b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01],
    c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00], d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00], x, q, r;
  if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else { q = p - 0.5; r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  for (var i = 0; i < 3; i++) { var e = pnorm(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); x = x - u / (1 + x * u / 2); }
  return x;
}
function npdf(z) { return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI); }

/* ---------- ticks and number formatting ---------- */
function niceTicks(lo, hi, target) {
  if (!(hi > lo)) { lo -= 0.5; hi += 0.5; }
  var span = hi - lo, raw = span / Math.max(1, target || 6), mag = Math.pow(10, Math.floor(Math.log10(raw))), nm = raw / mag, step = (nm <= 1 ? 1 : nm <= 2 ? 2 : nm <= 5 ? 5 : 10) * mag;
  var ks = Math.floor(lo / step + 1e-9), ke = Math.ceil(hi / step - 1e-9), ticks = [];
  for (var i = ks; i <= ke; i++) ticks.push(Number((i * step).toPrecision(15)));
  return { ticks: ticks, step: step, min: ticks[0], max: ticks[ticks.length - 1] };
}
function fmtTick(v, step) { var d = step >= 1 ? 0 : Math.min(10, Math.ceil(-Math.log10(step) - 1e-9)); var s = v.toFixed(d); if (/^-0(\.0*)?$/.test(s)) s = s.slice(1); return s; }
function fmtV(v) { if (!isFinite(v)) return 'NaN'; var s = Number(v.toPrecision(6)); return Math.abs(s) >= 1e15 || (s !== 0 && Math.abs(s) < 1e-6) ? s.toExponential(3) : String(s); }

/* ---------- data preparation ---------- */
function prepare(text) {
  var vp = parseList(text, 'Values'); if (vp.error) return fail(vp.error);
  var items = vp.items, n = items.length, sorted = items.slice().sort(function (a, b) { return cmp(a.r, b.r); }), xs = sorted.map(function (s) { return s.r; });
  var sum = xs.reduce(function (a, b) { return add(a, b); }, big(0)), mean = div(sum, big(n)), ss = xs.reduce(function (a, x) { var d = sub(x, mean); return add(a, mul(d, d)); }, big(0));
  var varS = n > 1 ? div(ss, big(n - 1)) : null, varP = div(ss, big(n)), one = big(1);
  function lin(p) { var h = add(one, mul(big(n - 1), p)), lo = floorR(h); if (lo >= BigInt(n)) return xs[n - 1]; var L = Number(lo), f = sub(h, big(lo)); return add(xs[L - 1], mul(f, sub(xs[L], xs[L - 1]))); }
  var q1 = lin(mk(1n, 4n)), q2 = lin(mk(1n, 2n)), q3 = lin(mk(3n, 4n));
  var xf = items.map(function (it) { return toF(it.r); });
  return { ok: true, n: n, items: items, sorted: sorted, xs: xs, xf: xf, xsF: xs.map(toF), min: xs[0], max: xs[n - 1], mean: mean, meanF: toF(mean), median: q2, medianF: toF(q2), q1: q1, q3: q3, iqr: sub(q3, q1), varS: varS, sdS: varS ? Math.sqrt(toF(varS)) : null, sdP: Math.sqrt(toF(varP)), flat: cmp(xs[0], xs[n - 1]) === 0 };
}

/* ---------- histogram bins ---------- */
var BIN_RULES = [{ id: 'sturges', name: 'Sturges' }, { id: 'rice', name: 'Rice' }, { id: 'sqrt', name: 'Square root' }, { id: 'scott', name: 'Scott' }, { id: 'fd', name: 'Freedman\u2013Diaconis' }, { id: 'count', name: 'Number of bins (manual)' }, { id: 'width', name: 'Bin width (manual)' }];
function binModel(P, o) {
  o = o || {}; var n = P.n, rule = o.rule || 'sturges', note = '';
  if (P.flat) { var lo0 = sub(P.min, mk(1n, 2n)), hi0 = add(P.min, mk(1n, 2n)); return { ok: true, rule: rule, k: 1, lo: lo0, width: big(1), edges: [lo0, hi0], edgesF: [toF(lo0), toF(hi0)], counts: [n], note: 'All values are equal, so they are shown in a single bin of width 1.' }; }
  var range = sub(P.max, P.min), rangeF = toF(range), k, lo = P.min, w;
  if (rule === 'width') {
    var wp = parseToken(String(o.width == null ? '' : o.width).trim()); if (wp.err || sgn(wp.r) <= 0) return fail('The bin width must be a positive number.');
    w = wp.r; var sp = String(o.start == null ? '' : o.start).trim(); if (sp !== '') { var st = parseToken(sp); if (st.err) return fail('The first bin edge is not a number.'); lo = st.r; if (cmp(lo, P.min) > 0) return fail('The first bin edge must not be above the smallest value (' + txt(P.min) + ').'); }
    else lo = mul(w, big(floorR(div(P.min, w))));
    var kq = div(sub(P.max, lo), w); k = Number(floorR(kq)) + (kq.d === 1n ? 0 : 1); if (k < 1) k = 1;
  } else {
    if (rule === 'count') { k = parseInt(o.count, 10); if (!(k >= 1)) return fail('The number of bins must be a whole number of at least 1.'); }
    else {
      var sdp = P.sdP, iqrF = toF(P.iqr), wf;
      if (rule === 'sturges') k = Math.ceil(Math.log2(n)) + 1; else if (rule === 'rice') k = Math.ceil(2 * Math.cbrt(n)); else if (rule === 'sqrt') k = Math.ceil(Math.sqrt(n));
      else if (rule === 'scott') wf = Math.cbrt(24 * Math.sqrt(Math.PI) / n) * sdp; else if (rule === 'fd') { wf = 2 * iqrF * Math.cbrt(1 / n); if (!(wf > 0)) { k = Math.ceil(Math.log2(n)) + 1; note = 'The interquartile range is 0, so the Freedman\u2013Diaconis rule has no width; Sturges was used instead.'; } }
      else return fail('Unknown bin rule "' + rule + '".');
      if (wf !== undefined && k === undefined) k = Math.max(1, Math.ceil(rangeF / wf));
      if (k < 1) k = 1;
      if (k > MAXBINS) { note = (note ? note + ' ' : '') + 'The ' + (BIN_RULES.filter(function (r) { return r.id === rule; })[0].name) + ' rule suggested ' + k + ' bins; the display is capped at ' + MAXBINS + '.'; k = MAXBINS; }
    }
    w = div(range, big(k));
  }
  if (k > MAXBINS) return fail('That would make ' + k + ' bins; the limit is ' + MAXBINS + '. Choose a larger bin width or a smaller number of bins.');
  var edges = []; for (var i = 0; i <= k; i++) edges.push(add(lo, mul(w, big(i))));
  var counts = new Array(k).fill(0);
  P.xs.forEach(function (x) { var idx = Number(floorR(div(sub(x, lo), w))); if (idx >= k) idx = k - 1; if (idx < 0) idx = 0; counts[idx]++; });
  return { ok: true, rule: rule, k: k, lo: lo, width: w, edges: edges, edgesF: edges.map(toF), counts: counts, note: note };
}

/* ---------- other models ---------- */
function boxModel(P, kmul) {
  var k = parseFloat(kmul); if (!(k > 0)) k = 1.5; var kq = mk(BigInt(Math.round(k * 1000)), 1000n);
  var lo = sub(P.q1, mul(kq, P.iqr)), hi = add(P.q3, mul(kq, P.iqr)), inside = P.sorted.filter(function (s) { return cmp(s.r, lo) >= 0 && cmp(s.r, hi) <= 0; }), out = [];
  P.items.forEach(function (it) { var b = cmp(it.r, lo) < 0, a = cmp(it.r, hi) > 0; if (a || b) out.push({ pos: it.i, r: it.r, f: toF(it.r), side: b ? 'below' : 'above' }); });
  return { k: k, q1: P.q1, med: P.median, q3: P.q3, iqr: P.iqr, lower: lo, upper: hi, whiskLo: inside.length ? inside[0].r : P.q1, whiskHi: inside.length ? inside[inside.length - 1].r : P.q3, outliers: out, min: P.min, max: P.max, mean: P.mean };
}
function kdeModel(P, bwRule, grid) {
  var n = P.n; if (P.flat || n < 2) return null;
  var h = P.sdS * Math.pow(0.75 * n, -0.2); if (!(h > 0)) return null;
  var lo = toF(P.min) - 3 * h, hi = toF(P.max) + 3 * h, m = grid || 200, xs = [], ys = [];
  for (var i = 0; i < m; i++) { var x = lo + (hi - lo) * i / (m - 1), s = 0; for (var j = 0; j < n; j++) s += npdf((x - P.xf[j]) / h); xs.push(x); ys.push(s / (n * h)); }
  return { h: h, x: xs, y: ys };
}
function normalCurve(P, lo, hi, m) { if (P.flat || P.n < 2) return null; var s = P.sdS, mu = P.meanF, xs = [], ys = []; m = m || 160; for (var i = 0; i < m; i++) { var x = lo + (hi - lo) * i / (m - 1); xs.push(x); ys.push(npdf((x - mu) / s) / s); } return { x: xs, y: ys, mean: mu, sd: s }; }
function qqModel(P) {
  var n = P.n, osm = [], osr = P.xsF.slice();
  for (var i = 1; i <= n; i++) { var m = i === 1 ? 1 - Math.pow(0.5, 1 / n) : i === n ? Math.pow(0.5, 1 / n) : (i - 0.3175) / (n + 0.365); osm.push(qnorm(m)); }
  var mx = 0, my = 0; for (i = 0; i < n; i++) { mx += osm[i]; my += osr[i]; } mx /= n; my /= n;
  var sxx = 0, syy = 0, sxy = 0; for (i = 0; i < n; i++) { sxx += (osm[i] - mx) * (osm[i] - mx); syy += (osr[i] - my) * (osr[i] - my); sxy += (osm[i] - mx) * (osr[i] - my); }
  var slope = sxx > 0 ? sxy / sxx : 0, icpt = my - slope * mx, r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN;
  return { osm: osm, osr: osr, slope: slope, intercept: icpt, r: r };
}

/* ---------- SVG renderer ---------- */
var LIGHT = { bg: '#ffffff', fg: '#0f2a4a', mut: '#51627a', grid: '#d5deea', bar: '#2f6fb3', barEdge: '#ffffff', accent: '#d95f02', second: '#1b7a4b' };
var DARK = { bg: '#142238', fg: '#e6edf8', mut: '#9fb2cc', grid: '#2a3f5f', bar: '#6fa8ff', barEdge: '#142238', accent: '#ffa24a', second: '#5fd39a' };
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function f2(v) { return isFinite(v) ? v.toFixed(2) : 'NaN'; }
var TYPES = [{ id: 'histogram', name: 'Histogram' }, { id: 'polygon', name: 'Frequency polygon' }, { id: 'curve', name: 'Distribution curve' }, { id: 'box', name: 'Box plot' }, { id: 'qq', name: 'Normal Q-Q plot' }];

function build(textOrP, o, theme) {
  o = o || {}; theme = theme || LIGHT;
  var P = typeof textOrP === 'string' ? prepare(textOrP) : textOrP; if (!P.ok) return P;
  var type = o.type || 'histogram', dp = 6, W = 720, H = type === 'box' ? 340 : 420, M = { l: 72, r: 24, t: 50, b: 62 }, PW = W - M.l - M.r, PH = H - M.t - M.b, parts = [], table = { headers: [], rows: [] }, notes = [];
  var yMode = o.yMode === 'relative' || o.yMode === 'density' ? o.yMode : 'count';
  function T(x, y, s, a) { a = a || {}; parts.push('<text x="' + f2(x) + '" y="' + f2(y) + '" fill="' + (a.fill || theme.fg) + '" font-size="' + (a.size || 12) + '" text-anchor="' + (a.anchor || 'middle') + '"' + (a.weight ? ' font-weight="' + a.weight + '"' : '') + (a.rot ? ' transform="rotate(' + a.rot + ' ' + f2(x) + ' ' + f2(y) + ')"' : '') + '>' + esc(s) + '</text>'); }
  function L(x1, y1, x2, y2, c, w, dash) { parts.push('<line x1="' + f2(x1) + '" y1="' + f2(y1) + '" x2="' + f2(x2) + '" y2="' + f2(y2) + '" stroke="' + c + '" stroke-width="' + (w || 1) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'); }
  var res = { ok: true, type: type, P: P };
  var title = o.title != null && String(o.title).trim() !== '' ? String(o.title) : null, xl = o.xLabel != null && String(o.xLabel).trim() !== '' ? String(o.xLabel) : null, yl = o.yLabel != null && String(o.yLabel).trim() !== '' ? String(o.yLabel) : null;
  /* data domain */
  var bm = null, kd = null, nc = null, bx = null, qq = null, xmin, xmax, ymax = 1, yTitle = '', xTitle = '', ctitle = '';
  var legend = [];
  if (type === 'histogram' || type === 'polygon' || type === 'curve') {
    bm = binModel(P, o); if (!bm.ok) return bm; if (bm.note) notes.push(bm.note);
    var w = toF(bm.width), n = P.n;
    if (type === 'curve') yMode = 'density';
    var conv = function (c) { return yMode === 'count' ? c : yMode === 'relative' ? c / n : c / (n * w); };
    var ys = bm.counts.map(conv); xmin = bm.edgesF[0]; xmax = bm.edgesF[bm.k];
    if (type === 'polygon') { xmin -= w; xmax += w; }
    if (type === 'curve') { kd = kdeModel(P); nc = normalCurve(P, xmin - w, xmax + w, 160); if (kd) { xmin = Math.min(xmin, kd.x[0]); xmax = Math.max(xmax, kd.x[kd.x.length - 1]); } else if (nc) { xmin -= w; xmax += w; } }
    if (o.normalCurve && type !== 'polygon' && type !== 'curve') nc = normalCurve(P, xmin, xmax, 160);
    var scaleN = function (d) { return yMode === 'density' ? d : yMode === 'relative' ? d * w : d * n * w; };
    ymax = Math.max.apply(null, ys.concat(nc ? nc.y.map(scaleN) : [], kd ? kd.y : [])); if (!(ymax > 0)) ymax = 1;
    yTitle = yMode === 'count' ? 'Frequency' : yMode === 'relative' ? 'Relative frequency' : 'Density'; xTitle = 'Value';
    ctitle = type === 'histogram' ? 'Histogram' : type === 'polygon' ? 'Frequency polygon' : 'Distribution curve';
    res.bm = bm; res.kde = kd; res.nc = nc; res.ys = ys;
    table.headers = ['Bin', 'Count', 'Relative frequency', 'Density'];
    for (var bi = 0; bi < bm.k; bi++) table.rows.push(['[' + txt(bm.edges[bi]) + ', ' + txt(bm.edges[bi + 1]) + (bi === bm.k - 1 ? ']' : ')'), String(bm.counts[bi]), fmtV(bm.counts[bi] / n), fmtV(bm.counts[bi] / (n * w))]);
  } else if (type === 'box') {
    bx = boxModel(P, o.k); res.box = bx; xmin = toF(P.min); xmax = toF(P.max); xTitle = 'Value'; ctitle = 'Box plot'; ymax = 1;
    table.headers = ['Statistic', 'Value']; table.rows = [['Minimum', txt(P.min)], ['Lower whisker end', txt(bx.whiskLo)], ['Q1', txt(bx.q1)], ['Median', txt(bx.med)], ['Q3', txt(bx.q3)], ['Upper whisker end', txt(bx.whiskHi)], ['Maximum', txt(P.max)], ['Mean', txt(P.mean)], ['IQR', txt(bx.iqr)], ['Lower fence (k = ' + bx.k + ')', txt(bx.lower)], ['Upper fence (k = ' + bx.k + ')', txt(bx.upper)], ['Outliers', bx.outliers.length ? bx.outliers.map(function (q) { return fmtV(q.f) + ' (position ' + q.pos + ')'; }).join(', ') : 'none']];
  } else if (type === 'qq') {
    qq = qqModel(P); res.qq = qq; xmin = qq.osm[0]; xmax = qq.osm[P.n - 1]; var ylo = Math.min(qq.osr[0], qq.intercept + qq.slope * xmin), yhi = Math.max(qq.osr[P.n - 1], qq.intercept + qq.slope * xmax); ymax = yhi; res.ylo = ylo;
    xTitle = 'Theoretical quantiles (standard normal)'; yTitle = 'Sample quantiles'; ctitle = 'Normal Q-Q plot';
    table.headers = ['Rank', 'Theoretical quantile', 'Sample value']; for (var qi = 0; qi < Math.min(P.n, 500); qi++) table.rows.push([String(qi + 1), fmtV(qq.osm[qi]), fmtV(qq.osr[qi])]);
  } else return fail('Unknown chart type "' + type + '".');
  /* zoom */
  var zx0 = parseFloat(o.xmin), zx1 = parseFloat(o.xmax);
  if (isFinite(zx0) && isFinite(zx1) && zx1 > zx0) { xmin = zx0; xmax = zx1; } else if (type !== 'histogram' && type !== 'polygon' && type !== 'curve') { /* keep data range, padded below */ }
  var padX = type === 'qq' || type === 'box' ? (xmax - xmin) * 0.06 || 0.5 : 0; if (!(isFinite(zx0) && isFinite(zx1) && zx1 > zx0)) { xmin -= padX; xmax += padX; }
  var xt = niceTicks(xmin, xmax, 7); var X0 = (isFinite(zx0) && isFinite(zx1) && zx1 > zx0) ? xmin : (type === 'histogram' || type === 'polygon' || type === 'curve' ? xmin : xt.min), X1 = (isFinite(zx0) && isFinite(zx1) && zx1 > zx0) ? xmax : (type === 'histogram' || type === 'polygon' || type === 'curve' ? xmax : xt.max);
  if (!(X1 > X0)) { X0 -= 0.5; X1 += 0.5; }
  var sx = function (v) { return M.l + (v - X0) / (X1 - X0) * PW; };
  var yTop = type === 'qq' ? ymax : ymax * 1.12, yBot = type === 'qq' ? res.ylo : 0, yt = type === 'box' ? null : niceTicks(yBot, yTop, 6), Y1 = yt ? (type === 'qq' ? yt.max : yt.max) : 1, Y0 = yt ? (type === 'qq' ? yt.min : 0) : 0;
  var sy = function (v) { return M.t + PH - (v - Y0) / (Y1 - Y0) * PH; };
  /* chrome */
  parts.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="' + theme.bg + '"/>');
  T(W / 2, 26, title || ctitle, { size: 16, weight: 700 });
  parts.push('<defs><clipPath id="pa"><rect x="' + M.l + '" y="' + M.t + '" width="' + PW + '" height="' + PH + '"/></clipPath></defs>');
  if (yt) yt.ticks.forEach(function (v) { if (v < Y0 - 1e-9 || v > Y1 + 1e-9) return; var y = sy(v); L(M.l, y, M.l + PW, y, theme.grid, 1); T(M.l - 8, y + 4, fmtTick(v, yt.step), { anchor: 'end', size: 11, fill: theme.mut }); });
  xt.ticks.forEach(function (v) { if (v < X0 - 1e-9 || v > X1 + 1e-9) return; var x = sx(v); L(x, M.t + PH, x, M.t + PH + 5, theme.mut, 1); T(x, M.t + PH + 19, fmtTick(v, xt.step), { size: 11, fill: theme.mut }); if (type !== 'box' || true) L(x, M.t, x, M.t + PH, theme.grid, 0.5); });
  L(M.l, M.t + PH, M.l + PW, M.t + PH, theme.fg, 1.2); L(M.l, M.t, M.l, M.t + PH, theme.fg, 1.2);
  T(M.l + PW / 2, H - 14, xl || xTitle, { size: 13 }); if (yTitle || yl) T(18, M.t + PH / 2, yl || yTitle, { size: 13, rot: -90 });
  parts.push('<g clip-path="url(#pa)">');
  var markers = function () {
    if (!o.markers) return; var mx = P.meanF, md = P.medianF, close = Math.abs(sx(mx) - sx(md)) < 46;
    if (mx >= X0 && mx <= X1) { L(sx(mx), M.t, sx(mx), M.t + PH, theme.accent, 2, '6 4'); }
    if (md >= X0 && md <= X1) { L(sx(md), M.t, sx(md), M.t + PH, theme.second, 2, '2 3'); }
    legend.push({ c: theme.accent, d: '6 4', t: 'Mean ' + fmtV(mx) }); legend.push({ c: theme.second, d: '2 3', t: 'Median ' + fmtV(md) }); res.closeMarkers = close;
  };
  var outliersRug = function () { if (!o.outliers) return; var b = boxModel(P, o.k); b.outliers.forEach(function (q) { if (q.f < X0 || q.f > X1) return; var x = sx(q.f), y = M.t + PH; parts.push('<polygon points="' + f2(x - 5) + ',' + f2(y - 1) + ' ' + f2(x + 5) + ',' + f2(y - 1) + ' ' + f2(x) + ',' + f2(y - 11) + '" fill="' + theme.accent + '"><title>Outlier ' + esc(fmtV(q.f)) + ' (position ' + q.pos + ')</title></polygon>'); }); if (b.outliers.length) legend.push({ c: theme.accent, d: '', t: 'Outliers beyond ' + b.k + '\u00d7IQR (' + b.outliers.length + ')', tri: true }); res.outlierList = b.outliers; };
  if (type === 'histogram' || type === 'curve') {
    var drawBars = type === 'histogram' || o.showBars;
    if (drawBars) for (var i = 0; i < bm.k; i++) {
      var x0 = sx(bm.edgesF[i]), x1 = sx(bm.edgesF[i + 1]), yv = sy(res.ys[i]), op = type === 'curve' ? ' fill-opacity="0.28"' : '';
      parts.push('<rect x="' + f2(x0) + '" y="' + f2(yv) + '" width="' + f2(Math.max(0, x1 - x0)) + '" height="' + f2(Math.max(0, sy(0) - yv)) + '" fill="' + theme.bar + '" stroke="' + theme.barEdge + '" stroke-width="1"' + op + '><title>[' + esc(txt(bm.edges[i])) + ', ' + esc(txt(bm.edges[i + 1])) + (i === bm.k - 1 ? ']' : ')') + ': ' + bm.counts[i] + '</title></rect>');
    }
    if (type === 'curve' && kd) { parts.push('<polyline fill="none" stroke="' + theme.bar + '" stroke-width="2.5" points="' + kd.x.map(function (x, j) { return f2(sx(x)) + ',' + f2(sy(kd.y[j])); }).join(' ') + '"/>'); legend.push({ c: theme.bar, d: '', t: 'Kernel density (bandwidth ' + fmtV(kd.h) + ')' }); }
    if (nc && (type === 'curve' || o.normalCurve)) { parts.push('<polyline fill="none" stroke="' + theme.second + '" stroke-width="2" stroke-dasharray="7 4" points="' + nc.x.map(function (x, j) { return f2(sx(x)) + ',' + f2(sy(scaleN(nc.y[j]))); }).join(' ') + '"/>'); legend.push({ c: theme.second, d: '7 4', t: 'Fitted normal (mean ' + fmtV(nc.mean) + ', s ' + fmtV(nc.sd) + ')' }); }
    markers(); outliersRug();
  } else if (type === 'polygon') {
    var pts = [], k = bm.k, mids = []; var ww = toF(bm.width);
    mids.push([bm.edgesF[0] - ww / 2, 0]); for (var j = 0; j < k; j++) mids.push([(bm.edgesF[j] + bm.edgesF[j + 1]) / 2, res.ys[j]]); mids.push([bm.edgesF[k] + ww / 2, 0]);
    parts.push('<polyline fill="none" stroke="' + theme.bar + '" stroke-width="2.5" points="' + mids.map(function (p) { return f2(sx(p[0])) + ',' + f2(sy(p[1])); }).join(' ') + '"/>');
    mids.forEach(function (p, j) { parts.push('<circle cx="' + f2(sx(p[0])) + '" cy="' + f2(sy(p[1])) + '" r="4" fill="' + theme.bar + '" stroke="' + theme.bg + '"><title>midpoint ' + esc(fmtV(p[0])) + ': ' + (j === 0 || j === mids.length - 1 ? 0 : bm.counts[j - 1]) + '</title></circle>'); });
    res.mids = mids; markers(); outliersRug();
    table.headers = ['Class midpoint', 'Count', 'Relative frequency', 'Density']; table.rows = mids.map(function (p, j) { var c = j === 0 || j === mids.length - 1 ? 0 : bm.counts[j - 1]; return [fmtV(p[0]), String(c), fmtV(c / P.n), fmtV(c / (P.n * ww))]; });
  } else if (type === 'box') {
    var cy = M.t + PH * 0.5, bh = PH * 0.34, q1 = toF(bx.q1), q3 = toF(bx.q3), md2 = toF(bx.med), wl = toF(bx.whiskLo), wh = toF(bx.whiskHi);
    L(sx(wl), cy, sx(q1), cy, theme.fg, 2); L(sx(q3), cy, sx(wh), cy, theme.fg, 2); L(sx(wl), cy - bh / 3, sx(wl), cy + bh / 3, theme.fg, 2); L(sx(wh), cy - bh / 3, sx(wh), cy + bh / 3, theme.fg, 2);
    parts.push('<rect x="' + f2(sx(q1)) + '" y="' + f2(cy - bh / 2) + '" width="' + f2(Math.max(0, sx(q3) - sx(q1))) + '" height="' + f2(bh) + '" fill="' + theme.bar + '" fill-opacity="0.45" stroke="' + theme.fg + '" stroke-width="2"><title>Q1 ' + esc(fmtV(q1)) + ' to Q3 ' + esc(fmtV(q3)) + '</title></rect>');
    L(sx(md2), cy - bh / 2, sx(md2), cy + bh / 2, theme.fg, 3);
    bx.outliers.forEach(function (q) { var hl = !!o.outliers; parts.push('<circle cx="' + f2(sx(q.f)) + '" cy="' + f2(cy) + '" r="' + (hl ? 6 : 4) + '" fill="' + (hl ? theme.accent : 'none') + '" stroke="' + (hl ? theme.accent : theme.fg) + '" stroke-width="1.5"><title>Outlier ' + esc(fmtV(q.f)) + ' (position ' + q.pos + ')</title></circle>'); });
    if (o.markers) { var mx2 = sx(P.meanF); parts.push('<polygon points="' + f2(mx2) + ',' + f2(cy - 9) + ' ' + f2(mx2 + 9) + ',' + f2(cy) + ' ' + f2(mx2) + ',' + f2(cy + 9) + ' ' + f2(mx2 - 9) + ',' + f2(cy) + '" fill="' + theme.accent + '" stroke="' + theme.bg + '"><title>Mean ' + esc(fmtV(P.meanF)) + '</title></polygon>'); legend.push({ c: theme.accent, d: '', t: 'Mean ' + fmtV(P.meanF), dia: true }); }
    if (o.labels) { [[wl, 'min'], [q1, 'Q1'], [md2, 'median'], [q3, 'Q3'], [wh, 'max']].forEach(function (p, idx) { T(sx(p[0]), cy - bh / 2 - 12 - (idx % 2) * 14, fmtV(p[0]), { size: 11 }); }); }
    if (bx.outliers.length) legend.push({ c: o.outliers ? theme.accent : theme.fg, d: '', t: bx.outliers.length + ' outlier' + (bx.outliers.length === 1 ? '' : 's') + ' beyond ' + bx.k + '\u00d7IQR', dot: true });
    res.outlierList = bx.outliers;
  } else if (type === 'qq') {
    L(sx(X0), sy(qq.intercept + qq.slope * X0), sx(X1), sy(qq.intercept + qq.slope * X1), theme.second, 2, '7 4'); legend.push({ c: theme.second, d: '7 4', t: 'Least-squares line (r = ' + fmtV(qq.r) + ')' });
    for (var qi2 = 0; qi2 < P.n; qi2++) parts.push('<circle cx="' + f2(sx(qq.osm[qi2])) + '" cy="' + f2(sy(qq.osr[qi2])) + '" r="3.5" fill="' + theme.bar + '" fill-opacity="0.8"/>');
  }
  /* data labels for bars and polygon points */
  if (o.labels && (type === 'histogram' || type === 'polygon') && bm.k <= 30) {
    var fl = function (v) { return yMode === 'count' ? String(v) : fmtV(v); };
    for (var b2 = 0; b2 < bm.k; b2++) T(sx((bm.edgesF[b2] + bm.edgesF[b2 + 1]) / 2), sy(res.ys[b2]) - 6, fl(res.ys[b2]), { size: 11 });
  } else if (o.labels && type !== 'box' && type !== 'qq') notes.push('Data labels are hidden when there are more than 30 bins.');
  parts.push('</g>');
  /* legend */
  if (legend.length) { var ly = M.t + 8, lx = M.l + PW - 8, widest = Math.max.apply(null, legend.map(function (g) { return g.t.length; })) * 6.4 + 34; parts.push('<rect x="' + f2(lx - widest) + '" y="' + f2(ly - 6) + '" width="' + f2(widest) + '" height="' + (legend.length * 18 + 4) + '" fill="' + theme.bg + '" fill-opacity="0.85" stroke="' + theme.grid + '"/>'); legend.forEach(function (g, idx) { var y = ly + 8 + idx * 18; if (g.tri || g.dot || g.dia) parts.push('<circle cx="' + f2(lx - widest + 14) + '" cy="' + f2(y - 4) + '" r="5" fill="' + g.c + '"/>'); else L(lx - widest + 4, y - 4, lx - widest + 24, y - 4, g.c, 2.5, g.d); T(lx - widest + 30, y, g.t, { size: 11, anchor: 'start' }); }); }
  /* summary / accessible description */
  var summary = ctitle + ' of ' + P.n + ' value' + (P.n === 1 ? '' : 's') + ': ' + (type === 'box' ? 'median ' + fmtV(toF(bx.med)) + ', Q1 ' + fmtV(toF(bx.q1)) + ', Q3 ' + fmtV(toF(bx.q3)) + ', ' + bx.outliers.length + ' outlier' + (bx.outliers.length === 1 ? '' : 's') + '.' : type === 'qq' ? 'points near the line suggest approximate normality; correlation r = ' + fmtV(qq.r) + '.' : bm.k + ' bins of width ' + txt(bm.width, 6) + '; tallest bin holds ' + Math.max.apply(null, bm.counts) + ' value' + (Math.max.apply(null, bm.counts) === 1 ? '' : 's') + '.');
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-labelledby="ct cd" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif"><title id="ct">' + esc(title || ctitle) + '</title><desc id="cd">' + esc(summary) + '</desc>' + parts.join('') + '</svg>';
  res.svg = svg; res.table = table; res.summary = summary; res.notes = notes; res.domain = { x0: X0, x1: X1 }; res.W = W; res.H = H; res.yMode = yMode;
  var st = P; res.stats = [['Count (n)', String(st.n)], ['Mean', txt(st.mean)], ['Median', txt(st.median)], ['Standard deviation (sample)', st.sdS === null ? 'n/a' : fmtV(st.sdS)], ['Minimum', txt(st.min)], ['Maximum', txt(st.max)], ['Q1 (linear interpolation)', txt(st.q1)], ['Q3 (linear interpolation)', txt(st.q3)], ['IQR', txt(st.iqr)]];
  return res;
}
return { VERSION: VERSION, MAXN: MAXN, MAXBINS: MAXBINS, TYPES: TYPES, BIN_RULES: BIN_RULES, LIGHT: LIGHT, DARK: DARK, prepare: prepare, binModel: binModel, boxModel: boxModel, kdeModel: kdeModel, normalCurve: normalCurve, qqModel: qqModel, niceTicks: niceTicks, build: build, parseList: parseList, esc: esc };
}));
