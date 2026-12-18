/* Elecmetric Number Sequence Calculator, Mode 04: Fibonacci & Recurrence Solver, page script (browser only; the maths is in arithseq_engine.js). */
(function () {
'use strict';
var N = window.Recur, $ = function (id) { return document.getElementById(id); }, tmr, tab = 1;
var PRE = { fib: ['Fibonacci', '0', '1', '1', '1', 0], lucas: ['Lucas', '2', '1', '1', '1', 0], pell: ['Pell', '0', '1', '2', '1', 0], jac: ['Jacobsthal', '0', '1', '1', '2', 0], cust: ['Custom Fibonacci-type: 2, 3, 5, 8, …', '2', '3', '1', '1', 1], ari: ['Arithmetic as a recurrence (p = 2, q = −1)', '1', '3', '2', '-1', 0], pow: ['Powers of 2 plus 1 (p = 3, q = −2)', '2', '3', '3', '-2', 0], per: ['Periodic (p = 1, q = −1)', '1', '1', '1', '-1', 0] };
var EX2 = [['Fibonacci', '0, 1, 1, 2, 3, 5, 8, 13'], ['Lucas', '2, 1, 3, 4, 7, 11, 18'], ['Pell', '0, 1, 2, 5, 12, 29, 70'], ['Custom', '2, 3, 5, 8, 13, 21'], ['Tribonacci-like (not 2nd order)', '0, 0, 1, 1, 2, 4, 7, 13'], ['Powers of 3', '1, 3, 9, 27, 81']];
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
function termTableOld(rows, st) {
  var h = '<div class="tw"><table class="dt"><thead><tr><th scope="col">n</th><th scope="col">aₙ</th><th scope="col">Sₙ (running sum)</th></tr></thead><tbody>';
  rows.forEach(function (r) { h += '<tr' + (r.next ? ' class="nx"' : '') + '><td>' + r.n + '</td><td>' + esc(fm(r.term, st)) + (r.filled ? '<small>filled in</small>' : '') + '</td><td>' + esc(fm(r.sum, st)) + '</td></tr>'; });
  return h + '</tbody></table></div>';
}
function warn(a) { return a && a.length ? '<ul class="warn">' + a.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : ''; }
function termTable(rows, st) {
  var h = '<div class="tw"><table class="dt"><thead><tr><th scope="col">n</th><th scope="col">aₙ</th><th scope="col">Sₙ (running sum)</th><th scope="col">aₙ / aₙ₋₁</th></tr></thead><tbody>';
  rows.forEach(function (r) { h += '<tr><td>' + r.n + '</td><td>' + esc(fm(r.term, st)) + '</td><td>' + esc(fm(r.sum, st)) + '</td><td>' + (r.ratio ? esc(N.ratioTxt(r.ratio)) : '—') + '</td></tr>'; });
  return h + '</tbody></table></div>';
}
/* ---------- render ---------- */
function render(r) {
  var st = r.style, h = '', A = function (k) { return 'a' + sb(k); }, rec = r.steps[0].replace(/^Recurrence: /, '').replace(/, starting from.*$/, '');
  var nthTxt = fm(r.nth, st);
  h += '<div class="card ans"><div><span class="kind">' + esc(r.name === 'second-order linear recurrence' ? 'Second-order linear recurrence' : r.name + ' · second-order recurrence') + '</span><div class="big">' + esc(rec) + '</div><div class="sub">' + A(r.findN) + ' = ' + esc(nthTxt) + '</div></div><span class="ns-flag ' + (r.fromList && r.checked === 0 ? 'q' : '') + '">' + (r.fromList ? (r.checked === 0 ? 'Not yet checked by any extra term' : 'Rule checked by ' + r.checked + ' more term' + (r.checked === 1 ? '' : 's')) : 'Exact (matrix power)') + '</span></div>';
  h += warn(r.warnings);
  h += '<div class="card"><h3 style="margin-top:0">Analysis</h3><div class="tw"><table class="an"><tbody>';
  h += row('Starting values', esc(A(r.n0) + ' = ' + fm(r.a0, st) + ', ' + A(r.n0 + 1) + ' = ' + fm(r.a1, st)));
  h += row('Recurrence', esc(rec), 'each term is built from the two before it');
  h += row('Characteristic equation', esc(r.info.charEq), 'discriminant p² + 4q = ' + esc(fm(r.info.D, st)));
  h += row('Roots', esc(r.info.roots.replace(/^x = /, '')), esc(r.info.kind));
  h += row('Closed form', esc(r.info.closed));
  h += row('Term ' + r.findN + ', ' + A(r.findN), esc(nthTxt) + (r.nthFull && r.digitsNth > 60 ? '<details><summary>Show all ' + r.digitsNth + ' digits</summary><div class="digits">' + r.nthFull + '</div></details>' : ''), r.digitsNth > 60 ? r.digitsNth + ' digits' : '');
  h += row('Sum of the ' + (r.findN - r.n0 + 1) + ' terms from index ' + r.n0 + ' to ' + r.findN, esc(fm(r.sum, st)));
  h += row('Behaviour', esc(r.info.behaviour));
  if (r.limitText) h += row('Ratio of neighbouring terms', esc(r.limitText), r.rows.length > 1 && r.rows[r.rows.length - 1].ratio ? 'last ratio shown: ' + esc(N.ratioTxt(r.rows[r.rows.length - 1].ratio)) : '');
  h += '</tbody></table></div></div>' + steps(r.steps);
  h += '<div class="card"><h3 style="margin-top:0">Terms and running sum</h3>' + termTable(r.rows, st) + '</div>';
  h += '<div class="card"><h3 style="margin-top:0">Graph</h3>' + plot(r.rows.map(function (x) { return x.term; }), r.rows.map(function () { return false; }), r.n0, 'Discrete points (stems), not a continuous line.') + '</div>';
  return h;
}
function renderBad(r) {
  var h = '<div class="card ans"><div><span class="kind">Result</span><div class="big">' + (r.notRecurrence ? 'No such recurrence' : 'Cannot calculate') + '</div><div class="sub">' + esc(r.error) + '</div></div></div>';
  if (r.notRecurrence) h += '<p>The <a href="../number-sequence-pattern-finder/">Automatic Pattern Finder (Mode 01)</a> tests many other rules, and <a href="../arithmetic-sequence-calculator/">Mode 02</a> and <a href="../geometric-sequence-calculator/">Mode 03</a> handle arithmetic and geometric sequences.</p>';
  return h;
}
/* ---------- wiring ---------- */
var F1 = ['rc-a0', 'rc-a1', 'rc-p', 'rc-q', 'rc-n0', 'rc-n', 'rc-cnt'], F2 = ['rc-in', 'rc-n0b', 'rc-nb', 'rc-cntb'];
function clearErr() { $('rc-err').textContent = ''; F1.concat(F2).forEach(function (id) { $(id).classList.remove('bad'); }); }
function fail(msg, id) { $('rc-err').textContent = msg; if (id) $(id).classList.add('bad'); }
var FMAP = { a0: 'rc-a0', a1: 'rc-a1', p: 'rc-p', q: 'rc-q', n0: 'rc-n0', findN: 'rc-n', count: 'rc-cnt' }, FMAP2 = { n0: 'rc-n0b', findN: 'rc-nb', count: 'rc-cntb' };
function runGen() {
  var out = $('rcq-out'), o = { a0: $('rc-a0').value, a1: $('rc-a1').value, p: $('rc-p').value, q: $('rc-q').value, n0: $('rc-n0').value.trim(), findN: $('rc-n').value.trim(), count: $('rc-cnt').value.trim() }, r = N.generate(o);
  if (!r.ok) { fail(r.error, FMAP[r.field]); out.innerHTML = ''; return; }
  out.innerHTML = render(r);
}
function runList() {
  var out = $('rcq-out'), r = N.fromList({ text: $('rc-in').value, n0: $('rc-n0b').value.trim(), findN: $('rc-nb').value.trim(), count: $('rc-cntb').value.trim() });
  if (!r.ok) { if (r.notRecurrence) { out.innerHTML = renderBad(r); return; } fail(r.error, r.field ? FMAP2[r.field] : 'rc-in'); out.innerHTML = ''; return; }
  out.innerHTML = render(r);
}
function run() { clearErr(); if (tab === 1) runGen(); else runList(); }
function setTab(t) { tab = t; $('rc-t1').setAttribute('aria-pressed', t === 1 ? 'true' : 'false'); $('rc-t2').setAttribute('aria-pressed', t === 2 ? 'true' : 'false'); $('rc-p1').hidden = t !== 1; $('rc-p2').hidden = t !== 2; run(); }
function applyPre(k) { var p = PRE[k]; if (!p) return; $('rc-a0').value = p[1]; $('rc-a1').value = p[2]; $('rc-p').value = p[3]; $('rc-q').value = p[4]; $('rc-n0').value = String(p[5]); $('rc-n').value = String(p[5] + 14); run(); }
function init() {
  $('rc-pre').innerHTML = Object.keys(PRE).map(function (k) { return '<option value="' + k + '">' + esc(PRE[k][0]) + '</option>'; }).join('') + '<option value="own">Enter my own values</option>';
  $('rc-ex2').innerHTML = EX2.map(function (e, i) { return '<button type="button" class="chipb" data-i="' + i + '">' + esc(e[0]) + '</button>'; }).join('');
  $('rc-ex2').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; $('rc-in').value = EX2[+b.getAttribute('data-i')][1]; $('rc-n0b').value = '0'; run(); });
  $('rc-pre').addEventListener('change', function () { applyPre($('rc-pre').value); });
  $('rc-t1').addEventListener('click', function () { setTab(1); }); $('rc-t2').addEventListener('click', function () { setTab(2); });
  $('rc-go').addEventListener('click', run); $('rc-go2').addEventListener('click', run);
  $('rc-clr').addEventListener('click', function () { ['rc-a0', 'rc-a1', 'rc-p', 'rc-q'].forEach(function (id) { $(id).value = ''; }); $('rc-pre').value = 'own'; clearErr(); $('rcq-out').innerHTML = ''; $('rc-a0').focus(); });
  $('rc-clr2').addEventListener('click', function () { $('rc-in').value = ''; clearErr(); $('rcq-out').innerHTML = ''; $('rc-in').focus(); });
  F1.concat(F2).forEach(function (id) { var el = $(id); el.addEventListener('input', function () { if (F1.indexOf(id) >= 0 && id !== 'rc-n' && id !== 'rc-cnt') $('rc-pre').value = 'own'; clearTimeout(tmr); tmr = setTimeout(run, 250); }); el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && id !== 'rc-in') { e.preventDefault(); run(); } }); });
  $('rc-pre').value = 'fib'; applyPre('fib');
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
