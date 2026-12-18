/* Elecmetric Number Sequence Calculator, Mode 05: Polynomial & Finite Differences, page script (browser only; the maths is in arithseq_engine.js). */
(function () {
'use strict';
var N = window.Poly, $ = function (id) { return document.getElementById(id); }, tmr, tab = 1;
var EX1 = [['Quadratic', '2, 6, 12, 20, 30, 42', 1], ['Cubes', '1, 8, 27, 64, 125, 216', 1], ['Linear with a gap', '5, 8, ?, 14, 17', 1], ['Fractions', '1/2, 2, 9/2, 8, 25/2', 1], ['Fourth powers', '1, 16, 81, 256, 625, 1296, 2401', 1], ['Index from 0', '1, 2, 5, 10, 17, 26', 0], ['Not polynomial', '1, 2, 4, 8, 16, 32', 1], ['Too few terms', '1, 4, 9', 1]];
var PRE = { lin: ['First degree: 3n + 2', '', '', '', '3', '2'], quad: ['Second degree: n² + n', '', '', '1', '1', ''], cube: ['Third degree: n³', '', '1', '', '', ''], quart: ['Fourth degree: n⁴', '1', '', '', '', ''], cust: ['Custom: 2n⁴ − 3n³ + 5n − 1', '2', '-3', '', '5', '-1'] };
var CF = ['pl-c4', 'pl-c3', 'pl-c2', 'pl-c1', 'pl-c0'];
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function sb(k) { return String(k).replace(/-/g, '₋').replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'[+d]; }); }
function whole(s) { s = String(s).trim().replace(/[,\s_]/g, '').replace('−', '-'); return /^-?\d+$/.test(s) ? parseInt(s, 10) : NaN; }
function fm(q, st) { return N.fmtQ(q, st); }
function short(x) { if (x === 0) return '0'; var a = Math.abs(x); if (a >= 1e6 || a < 1e-3) return x.toExponential(2); return String(parseFloat(x.toPrecision(4))); }
function row(k, v, small, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th scope="row">' + k + '</th><td class="r">' + v + (small ? '<small>' + small + '</small>' : '') + '</td></tr>'; }
function steps(a) { return '<div class="card"><h3 style="margin-top:0">Working</h3><ol class="steps">' + a.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>'; }
function plot(rows, hollow, startIdx, note) {
  var pts = rows.map(function (t) { return Number(t.n) / Number(t.d); });
  if (!pts.every(isFinite) || pts.some(function (v) { return Math.abs(v) > 1e15; })) return '<p class="note">The graph is not drawn because the values are too large to plot.</p>';
  var W = 640, H = 250, L = 58, R = 14, T = 14, Bm = 34, lo = Math.min(0, Math.min.apply(null, pts)), hi = Math.max(0, Math.max.apply(null, pts)); if (hi === lo) hi = lo + 1;
  var pad = (hi - lo) * .06; hi += pad; if (lo < 0) lo -= pad;
  var X = function (i) { return L + (pts.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (pts.length - 1)); }, Y = function (v) { return T + (hi - v) * (H - T - Bm) / (hi - lo); };
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Stem plot of the terms of the sequence against the term number">';
  for (var g = 0; g <= 4; g++) { var gv = lo + (hi - lo) * g / 4, gy = Y(gv); s += '<line class="gax" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/><text class="gtx" x="' + (L - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + short(gv) + '</text>'; }
  s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="currentColor" stroke-opacity=".55"/>';
  var every = Math.ceil(pts.length / 14);
  pts.forEach(function (v, i) { var h = hollow[i], x = X(i), y = Y(v); s += '<line class="' + (h ? 'gps' : 'gst') + '" x1="' + x + '" x2="' + x + '" y1="' + Y(0) + '" y2="' + y + '"/><circle class="' + (h ? 'gpr' : 'gpt') + '" cx="' + x + '" cy="' + y + '" r="4.5"/>'; if (i % every === 0) s += '<text class="gtx" x="' + x + '" y="' + (H - 12) + '" text-anchor="middle">' + (startIdx + i) + '</text>'; });
  return s + '<text class="gtx" x="' + L + '" y="' + (H - 1) + '">n →</text></svg><p class="note">' + note + '</p>';
}
function termTable(rows, st) {
  var h = '<div class="tw"><table class="dt"><thead><tr><th scope="col">n</th><th scope="col">aₙ</th><th scope="col">Sₙ (running sum)</th></tr></thead><tbody>';
  rows.forEach(function (r) { h += '<tr' + (r.next ? ' class="nx"' : '') + '><td>' + r.n + '</td><td>' + esc(fm(r.term, st)) + (r.filled ? '<small>filled in</small>' : '') + '</td><td>' + esc(fm(r.sum, st)) + '</td></tr>'; });
  return h + '</tbody></table></div>';
}
function warn(a) { return a && a.length ? '<ul class="warn">' + a.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : ''; }
/* ---------- render ---------- */
function diffTable(rows, deg, st) {
  var L = Math.min(rows[0].length, 12), cols = 2 * L, h = '<div class="tw"><table class="dt dft"><thead><tr><th scope="col">Row</th><th scope="col" colspan="' + cols + '">Terms and their differences' + (rows[0].length > L ? ' (first ' + L + ' terms)' : '') + '</th></tr></thead><tbody>';
  rows.forEach(function (r, j) {
    h += '<tr' + (deg !== null && j === deg ? ' class="me"' : '') + '><th scope="row">' + (j === 0 ? 'terms' : 'Δ' + sb(j)) + '</th>' + (j ? '<td colspan="' + j + '"></td>' : '');
    r.slice(0, L - j > 0 ? L - j : 0).forEach(function (v) { h += '<td colspan="2">' + esc(fm(v, st)) + '</td>'; });
    h += '</tr>';
  });
  return h + '</tbody></table></div>';
}
function render(r) {
  var st = r.style, h = '', A = function (k) { return 'a' + sb(k); }, last = r.n0 + r.n - 1, cr = r.diff[r.deg];
  h += '<div class="card ans"><div><span class="kind">Polynomial · ' + esc(r.kind) + (r.deg > 0 && r.deg < 5 ? ' (degree ' + r.deg + ')' : '') + '</span><div class="big">' + esc(r.formulaN) + '</div><div class="sub">' + (r.deg === 0 ? 'Every term equals ' + esc(fm(r.coef[0], st)) : 'Difference row ' + r.deg + ' is constant at ' + esc(fm(cr[0], st)) + ' · leading coefficient ' + esc(fm(r.coef[r.deg], st))) + '</div></div><span class="ns-flag ' + (r.fromList && r.confirms === 1 ? 'q' : '') + '">' + (r.fromList ? 'Degree confirmed by ' + r.confirms + ' more term' + (r.confirms === 1 ? '' : 's') : 'Exact formula') + '</span></div>';
  h += warn(r.warnings);
  h += '<div class="card"><h3 style="margin-top:0">Analysis</h3><div class="tw"><table class="an"><tbody>';
  if (r.fromList) { h += row('Input terms (index ' + r.n0 + ' to ' + last + ')', esc(r.given.map(function (t) { return t ? fm(t, st) : '?'; }).join(', '))); if (r.filled.length) h += row('After filling the missing terms', esc(r.terms.map(function (t) { return fm(t, st); }).join(', ')), r.filled.length + ' term' + (r.filled.length === 1 ? '' : 's') + ' worked out from the polynomial'); }
  h += row('Degree', String(r.deg), esc(r.kind));
  h += row('Formula (standard form)', esc(r.formulaN));
  h += row('Newton forward differences', esc(r.newtonText), 'Δʲ' + A(r.n0) + ' = ' + esc(r.newton.map(function (v) { return fm(v, st); }).join(', ')));
  h += row('Term ' + r.findN + ', ' + A(r.findN), esc(fm(r.nth, st)));
  h += row('Series sum S' + sb(r.findN) + ' (index ' + r.n0 + ' to ' + r.findN + ', ' + r.count + ' term' + (r.count === 1 ? '' : 's') + ')', esc(fm(r.sum, st)));
  if (r.next.length) h += row('Next ' + r.next.length + ' term' + (r.next.length === 1 ? '' : 's'), esc(r.next.map(function (t) { return fm(t, st); }).join(', ')));
  h += '</tbody></table></div></div>';
  h += '<div class="card"><h3 style="margin-top:0">Difference table</h3>' + diffTable(r.diff, r.deg, st) + '<p class="note">The highlighted row is the first row that is constant; the row below it is all zeros. A constant row k means degree k.</p></div>';
  h += steps(r.steps);
  h += '<div class="card"><h3 style="margin-top:0">Terms and running sum</h3>' + termTable(r.rows, st) + '</div>';
  h += '<div class="card"><h3 style="margin-top:0">Graph</h3>' + plot(r.rows.map(function (x) { return x.term; }), r.rows.map(function (x) { return x.filled || x.next; }), r.n0, 'Discrete points (stems), not a continuous line. Filled: the terms you entered or generated. Hollow, dashed: terms filled in or continued.') + '</div>';
  return h;
}
function renderBad(r) {
  var h = '<div class="card ans"><div><span class="kind">Result</span><div class="big">' + (r.notPolynomial ? 'No polynomial fits' : 'Cannot calculate') + '</div><div class="sub">' + esc(r.error) + '</div></div></div>';
  if (r.notPolynomial && r.diff) h += '<div class="card"><h3 style="margin-top:0">Difference table</h3>' + diffTable(r.diff, null, r.style) + '</div>';
  if (r.notPolynomial) h += '<p>For exponential and other patterns use <a href="../geometric-sequence-calculator/">Mode 03</a>, <a href="../fibonacci-calculator/">Mode 04</a> or the <a href="../number-sequence-pattern-finder/">Automatic Pattern Finder (Mode 01)</a>.</p>';
  return h;
}
/* ---------- wiring ---------- */
var F1 = ['pl-in', 'pl-n0', 'pl-n', 'pl-nx'], F2 = CF.concat(['pl-n0b', 'pl-cnt', 'pl-nb']);
function clearErr() { $('pl-err').textContent = ''; F1.concat(F2).forEach(function (id) { $(id).classList.remove('bad'); }); }
function fail(msg, id) { $('pl-err').textContent = msg; if (id) $(id).classList.add('bad'); }
var MAP1 = { n0: 'pl-n0', findN: 'pl-n' }, MAP2 = { n0: 'pl-n0b', findN: 'pl-nb', count: 'pl-cnt', c4: 'pl-c4', c3: 'pl-c3', c2: 'pl-c2', c1: 'pl-c1', c0: 'pl-c0' };
function runList() {
  var out = $('plq-out'), r = N.fromList({ text: $('pl-in').value, n0: $('pl-n0').value.trim(), findN: $('pl-n').value.trim(), next: $('pl-nx').value });
  if (!r.ok) { if (r.notPolynomial) { out.innerHTML = renderBad(r); return; } if (r.needMore) { $('pl-err').textContent = ''; out.innerHTML = '<p class="note">' + esc(r.error) + '</p>'; return; } fail(r.error, r.field ? MAP1[r.field] : 'pl-in'); out.innerHTML = ''; return; }
  out.innerHTML = render(r);
}
function runForm() {
  var out = $('plq-out'), o = { c4: $('pl-c4').value, c3: $('pl-c3').value, c2: $('pl-c2').value, c1: $('pl-c1').value, c0: $('pl-c0').value, n0: $('pl-n0b').value.trim(), count: $('pl-cnt').value.trim(), findN: $('pl-nb').value.trim(), next: 5 }, r = N.fromFormula(o);
  if (!r.ok) { fail(r.error, MAP2[r.field]); out.innerHTML = ''; return; }
  out.innerHTML = render(r);
}
function run() { clearErr(); if (tab === 1) runList(); else runForm(); }
function setTab(t) { tab = t; $('pl-t1').setAttribute('aria-pressed', t === 1 ? 'true' : 'false'); $('pl-t2').setAttribute('aria-pressed', t === 2 ? 'true' : 'false'); $('pl-p1').hidden = t !== 1; $('pl-p2').hidden = t !== 2; run(); }
function applyPre(k) { var p = PRE[k]; if (!p) return; CF.forEach(function (id, i) { $(id).value = p[i + 1]; }); run(); }
function init() {
  $('pl-ex1').innerHTML = EX1.map(function (e, i) { return '<button type="button" class="chipb" data-i="' + i + '">' + esc(e[0]) + '</button>'; }).join('');
  $('pl-ex1').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; var e = EX1[+b.getAttribute('data-i')]; $('pl-in').value = e[1]; $('pl-n0').value = String(e[2]); run(); });
  $('pl-pre').innerHTML = Object.keys(PRE).map(function (k) { return '<option value="' + k + '">' + esc(PRE[k][0]) + '</option>'; }).join('') + '<option value="own">Enter my own coefficients</option>';
  $('pl-pre').addEventListener('change', function () { applyPre($('pl-pre').value); });
  $('pl-t1').addEventListener('click', function () { setTab(1); }); $('pl-t2').addEventListener('click', function () { setTab(2); });
  $('pl-go').addEventListener('click', run); $('pl-go2').addEventListener('click', run);
  $('pl-clr').addEventListener('click', function () { $('pl-in').value = ''; clearErr(); $('plq-out').innerHTML = ''; $('pl-in').focus(); });
  $('pl-clr2').addEventListener('click', function () { CF.forEach(function (id) { $(id).value = ''; }); $('pl-pre').value = 'own'; clearErr(); $('plq-out').innerHTML = ''; $('pl-c4').focus(); });
  F1.concat(F2).forEach(function (id) { var el = $(id); el.addEventListener('input', function () { if (CF.indexOf(id) >= 0) $('pl-pre').value = 'own'; clearTimeout(tmr); tmr = setTimeout(run, 250); }); el.addEventListener('change', function () { if (id === 'pl-nx') run(); }); el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && id !== 'pl-in') { e.preventDefault(); run(); } }); });
  $('pl-pre').value = 'quad'; applyPre('quad'); $('pl-nb').value = '10'; run();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
