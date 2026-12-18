/* Elecmetric Number Sequence Calculator, Mode 06: Sequence Generator & Visualiser, page script (browser only; the maths and exports are in seqgen_engine.js). */
(function () {
'use strict';
var G = window.Gen, $ = function (id) { return document.getElementById(id); }, tmr, last = null, HKEY = 'elecmetric-seqgen-history', hist = [];
var IDS = { a0: 'gn-a0', a1: 'gn-a1', d: 'gn-d', r: 'gn-r', p: 'gn-p', q: 'gn-q', c4: 'gn-c4', c3: 'gn-c3', c2: 'gn-c2', c1: 'gn-c1', c0: 'gn-c0' };
var SHOW = { arith: ['a1', 'd'], geo: ['a1', 'r'], rec: ['a0', 'a1', 'p', 'q'], poly: ['c4', 'c3', 'c2', 'c1', 'c0'] };
var LABEL = { arith: { a1: 'First term a₁', d: 'Common difference d' }, geo: { a1: 'First term a₁', r: 'Common ratio r' }, rec: { a0: 'Initial term 1', a1: 'Initial term 2', p: 'Coefficient p', q: 'Coefficient q' }, poly: { c4: 'n⁴ coefficient', c3: 'n³ coefficient', c2: 'n² coefficient', c1: 'n coefficient', c0: 'Constant' } };
var PRESETS = [['Arithmetic: 2, 5, 8, …', { type: 'arith', a1: '2', d: '3', n0: '1', count: '20', prec: '4' }], ['Geometric: ×2', { type: 'geo', a1: '3', r: '2', n0: '1', count: '15', prec: 'exact' }], ['Geometric: ×½', { type: 'geo', a1: '1', r: '1/2', n0: '0', count: '12', prec: '6' }], ['Fibonacci', { type: 'rec', a0: '0', a1: '1', p: '1', q: '1', n0: '0', count: '20', prec: 'exact' }], ['Lucas', { type: 'rec', a0: '2', a1: '1', p: '1', q: '1', n0: '0', count: '20', prec: 'exact' }], ['Squares', { type: 'poly', c2: '1', n0: '1', count: '15', prec: 'exact' }], ['Triangular numbers', { type: 'poly', c2: '1/2', c1: '1/2', n0: '1', count: '15', prec: 'exact' }], ['Cubes', { type: 'poly', c3: '1', n0: '1', count: '12', prec: 'exact' }]];
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function sb(k) { return String(k).replace(/-/g, '₋').replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'[+d]; }); }
function whole(s) { s = String(s).trim().replace(/[,\s_]/g, '').replace('−', '-'); return /^-?\d+$/.test(s) ? parseInt(s, 10) : NaN; }
function short(x) { if (x === 0) return '0'; var a = Math.abs(x); if (a >= 1e6 || a < 1e-3) return x.toExponential(2); return String(parseFloat(x.toPrecision(4))); }
function row(k, v, small, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th scope="row">' + k + '</th><td class="r">' + v + (small ? '<small>' + small + '</small>' : '') + '</td></tr>'; }
function plot(rows, n0, stem) {
  var pts = rows.map(function (t) { return Number(t.n) / Number(t.d); });
  if (!pts.every(isFinite) || pts.some(function (v) { return Math.abs(v) > 1e15; })) return '<p class="note">The graph is not drawn because the values are too large to plot.</p>';
  var W = 640, H = 260, L = 58, R = 14, T = 14, Bm = 34, lo = Math.min(0, Math.min.apply(null, pts)), hi = Math.max(0, Math.max.apply(null, pts)); if (hi === lo) hi = lo + 1;
  var pad = (hi - lo) * .06; hi += pad; if (lo < 0) lo -= pad;
  var X = function (i) { return L + (pts.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (pts.length - 1)); }, Y = function (v) { return T + (hi - v) * (H - T - Bm) / (hi - lo); };
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (stem ? 'Stem plot' : 'Point plot') + ' of the terms of the sequence against the term number">';
  for (var g = 0; g <= 4; g++) { var gv = lo + (hi - lo) * g / 4, gy = Y(gv); s += '<line class="gax" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/><text class="gtx" x="' + (L - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + short(gv) + '</text>'; }
  s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="currentColor" stroke-opacity=".55"/>';
  var every = Math.ceil(pts.length / 14), rr = pts.length > 120 ? 2 : (pts.length > 60 ? 3 : 4.5);
  pts.forEach(function (v, i) { var x = X(i), y = Y(v); if (stem) s += '<line class="gst" x1="' + x + '" x2="' + x + '" y1="' + Y(0) + '" y2="' + y + '"/>'; s += '<circle class="gpt" cx="' + x + '" cy="' + y + '" r="' + rr + '"/>'; if (i % every === 0) s += '<text class="gtx" x="' + x + '" y="' + (H - 12) + '" text-anchor="middle">' + (n0 + i) + '</text>'; });
  return s + '<text class="gtx" x="' + L + '" y="' + (H - 1) + '">n →</text></svg>';
}
/* ---------- fields ---------- */
function type() { return $('gn-type').value; }
function layout() {
  var t = type(), keys = SHOW[t];
  Object.keys(IDS).forEach(function (k) { var w = $(IDS[k]).closest('.ns-f'); var on = keys.indexOf(k) >= 0; w.hidden = !on; if (on) w.querySelector('label').textContent = LABEL[t][k]; });
  $('gn-pg').className = 'ns-grid5';
}
function read() { var o = { type: type(), n0: $('gn-n0').value.trim(), count: $('gn-count').value.trim(), precision: $('gn-prec').value, findN: $('gn-n').value.trim() }; SHOW[o.type].forEach(function (k) { o[k] = $(IDS[k]).value; }); return o; }
function write(o) { $('gn-type').value = o.type; layout(); Object.keys(IDS).forEach(function (k) { $(IDS[k]).value = o[k] || ''; }); $('gn-n0').value = o.n0 === undefined ? '1' : o.n0; $('gn-count').value = o.count || '20'; $('gn-prec').value = o.prec || o.precision || 'exact'; $('gn-n').value = o.findN || ''; }
function clearErr() { $('gn-err').textContent = ''; document.querySelectorAll('#gnq .bad').forEach(function (e) { e.classList.remove('bad'); }); }
/* ---------- output ---------- */
function actionsBar() { return '<div class="ns-act gn-act"><button type="button" class="btn2" id="gn-copyT">Copy table</button><button type="button" class="btn2" id="gn-copyS">Copy sequence</button><button type="button" class="btn2" id="gn-csv">Download CSV</button><button type="button" class="btn2" id="gn-xlsx">Download Excel (.xlsx)</button><span class="note" id="gn-msg" role="status"></span></div>'; }
function render(r) {
  var p = r.precision, h = '', A = function (k) { return 'a' + sb(k); }, cellT = function (q) { return esc(G.fmtP(q, p)); };
  h += '<div class="card ans"><div><span class="kind">' + esc(r.typeName) + ' sequence</span><div class="big">' + esc(r.formulaN) + '</div><div class="sub">' + esc(r.params) + ' · index ' + r.n0 + ' to ' + (r.n0 + r.count - 1) + ' · ' + r.count + ' terms</div></div><span class="ns-flag">' + (p === 'exact' ? 'Exact values' : 'Rounded to ' + p + ' decimal' + (p === 1 ? '' : 's')) + '</span></div>';
  h += actionsBar();
  h += '<div class="card"><h3 style="margin-top:0">Summary</h3><div class="tw"><table class="an"><tbody>';
  h += row('Formula', esc(r.formulaN), esc(r.formulaG));
  h += row('Term ' + r.findN + ', ' + A(r.findN), r.nth ? esc(G.fmtP(r.nth, p)) : esc(r.nthNote));
  h += row('Sum of the ' + r.count + ' terms listed', esc(G.fmtP(r.total, p)));
  h += row('Last term listed, ' + A(r.n0 + r.count - 1), esc(G.fmtP(r.terms[r.count - 1], p)));
  h += '</tbody></table></div></div>';
  h += '<div class="card"><h3 style="margin-top:0">Sequence table</h3><div class="tw gn-tw"><table class="dt"><thead><tr><th scope="col">n</th><th scope="col">aₙ</th><th scope="col">Sₙ (running sum)</th><th scope="col">Δaₙ (first difference)</th></tr></thead><tbody>';
  r.rows.forEach(function (x) { h += '<tr><td>' + x.n + '</td><td>' + cellT(x.term) + '</td><td>' + cellT(x.sum) + '</td><td>' + (x.diff ? cellT(x.diff) : '—') + '</td></tr>'; });
  h += '</tbody></table></div></div>';
  h += '<div class="card"><h3 style="margin-top:0">Graph</h3><div class="ns-try"><span class="ns-l">Style</span><button type="button" class="chipb' + (stemOn ? ' on' : '') + '" id="gn-st1" aria-pressed="' + stemOn + '">Stem plot</button><button type="button" class="chipb' + (stemOn ? '' : ' on') + '" id="gn-st2" aria-pressed="' + !stemOn + '">Points only</button></div><div id="gn-plot">' + plot(r.terms, r.n0, stemOn) + '</div><p class="note">Discrete points: a sequence has values only at whole term numbers, so the points are not joined by a line.</p></div>';
  return h;
}
var stemOn = true;
function history() { return '<div class="card" id="gn-hist"><h3 style="margin-top:0">History <small style="font-weight:400">(saved in this browser only)</small></h3>' + (hist.length ? '<ul class="gn-hl">' + hist.map(function (e, i) { return '<li><span>' + esc(e.summary) + ' <small>' + esc(e.when) + '</small></span><button type="button" class="chipb" data-restore="' + i + '">Restore</button></li>'; }).join('') + '</ul><div class="ns-act"><button type="button" class="btn2" id="gn-hclr">Clear history</button></div>' : '<p class="note">Your recent sequences appear here after you press Generate or choose an example.</p>') + '</div>'; }
function loadHist() { try { var s = localStorage.getItem(HKEY); hist = s ? JSON.parse(s) : []; if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; } }
function saveHist(o, r) {
  var entry = { f: o, summary: r.summary, when: new Date().toLocaleString() }, key = JSON.stringify(o);
  if (hist.length && JSON.stringify(hist[0].f) === key) return; hist.unshift(entry); hist = hist.slice(0, 20); try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) { /* storage unavailable: history simply is not kept */ }
}
function msg(t) { var m = $('gn-msg'); if (m) { m.textContent = t; setTimeout(function () { if (m.textContent === t) m.textContent = ''; }, 2500); } }
function copyText(t, done) { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { msg(done); }, function () { fallbackCopy(t, done); }); else fallbackCopy(t, done); }
function fallbackCopy(t, done) { var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } document.body.removeChild(a); msg(ok ? done : 'Copy was blocked by the browser; select the table and copy it by hand.'); }
function download(name, data, mime) { var b = new Blob([data], { type: mime }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }
function fname(ext) { return 'sequence-' + last.type + '-' + last.count + '-terms.' + ext; }
/* ---------- run ---------- */
function run(save) {
  clearErr(); var o = read(), r = G.generate(o), out = $('gnq-out');
  if (!r.ok) { $('gn-err').textContent = r.error; var id = r.field && IDS[r.field] ? IDS[r.field] : ({ n0: 'gn-n0', count: 'gn-count', findN: 'gn-n', precision: 'gn-prec' })[r.field]; if (id) $(id).classList.add('bad'); last = null; out.innerHTML = '' + history(); return; }
  last = r; if (save) saveHist({ type: o.type, a0: o.a0, a1: o.a1, d: o.d, r: o.r, p: o.p, q: o.q, c4: o.c4, c3: o.c3, c2: o.c2, c1: o.c1, c0: o.c0, n0: o.n0, count: o.count, prec: o.precision, findN: o.findN }, r);
  out.innerHTML = render(r) + history();
}
function stylePlot(on) { stemOn = on; if (!last) return; $('gn-plot').innerHTML = plot(last.terms, last.n0, stemOn); $('gn-st1').classList.toggle('on', on); $('gn-st2').classList.toggle('on', !on); $('gn-st1').setAttribute('aria-pressed', on); $('gn-st2').setAttribute('aria-pressed', !on); }
function init() {
  loadHist();
  $('gn-ex').innerHTML = PRESETS.map(function (e, i) { return '<button type="button" class="chipb" data-i="' + i + '">' + esc(e[0]) + '</button>'; }).join('');
  $('gn-ex').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; write(PRESETS[+b.getAttribute('data-i')][1]); run(true); });
  $('gn-type').addEventListener('change', function () { layout(); run(false); });
  $('gn-go').addEventListener('click', function () { run(true); });
  $('gn-clr').addEventListener('click', function () { Object.keys(IDS).forEach(function (k) { $(IDS[k]).value = ''; }); clearErr(); last = null; $('gnq-out').innerHTML = history(); $(IDS[SHOW[type()][0]]).focus(); });
  Object.keys(IDS).map(function (k) { return IDS[k]; }).concat(['gn-n0', 'gn-count', 'gn-n']).forEach(function (id) { var el = $(id); el.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(function () { run(false); }, 300); }); el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(true); } }); });
  $('gn-prec').addEventListener('change', function () { run(false); });
  $('gnq-out').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    var id = b.id;
    if (id === 'gn-copyT' && last) copyText(G.toTSV(last), 'Table copied (paste it into Excel or Sheets).');
    else if (id === 'gn-copyS' && last) copyText(G.toList(last), 'Sequence copied.');
    else if (id === 'gn-csv' && last) { download(fname('csv'), G.toCSV(last), 'text/csv;charset=utf-8'); msg('CSV downloaded.'); }
    else if (id === 'gn-xlsx' && last) { download(fname('xlsx'), G.toXLSX(last), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); msg('Excel file downloaded.'); }
    else if (id === 'gn-st1') stylePlot(true); else if (id === 'gn-st2') stylePlot(false);
    else if (id === 'gn-hclr') { hist = []; try { localStorage.removeItem(HKEY); } catch (e) { /* nothing to clear */ } $('gn-hist').outerHTML = history(); }
    else if (b.hasAttribute('data-restore')) { var e2 = hist[+b.getAttribute('data-restore')]; if (e2) { write(e2.f); run(false); window.scrollTo({ top: $('gnq').offsetTop, behavior: 'smooth' }); } }
  });
  write(PRESETS[0][1]); run(false);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
