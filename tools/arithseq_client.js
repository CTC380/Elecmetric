/* Elecmetric Number Sequence Calculator, Mode 02: Arithmetic Sequence & Series, page script (browser only; the maths is in arithseq_engine.js). */
(function () {
'use strict';
var N = window.ArithSeq, $ = function (id) { return document.getElementById(id); }, tmr, tab = 1;
var IDS = { a1: 'as-a1', d: 'as-d', n: 'as-nn', an: 'as-an', sn: 'as-sn' };
var EX1 = [['Increasing', '2, 5, 8, 11, 14', 1], ['Decreasing', '10, 7, 4, 1', 1], ['Fractions', '1/2, 1, 3/2, 2', 1], ['Decimals', '0.5, 1.25, 2, 2.75', 1], ['Missing terms', '2, ?, 8, ?, 14', 1], ['Constant', '5, 5, 5, 5', 1], ['Index from 0', '0, 3, 6, 9', 0], ['Not arithmetic', '2, 6, 12, 20, 30', 1]];
var EX2 = [['a₁, d and n', { a1: '2', d: '3', n: '10' }], ['Which term is 101?', { a1: '2', d: '3', an: '101' }], ['How many terms sum to 155?', { a1: '2', d: '3', sn: '155' }], ['Two answers for n', { a1: '10', d: '-2', sn: '30' }], ['Find d', { a1: '5', n: '8', an: '47' }], ['Find a₁', { d: '3', n: '10', sn: '155' }], ['Fractions', { a1: '1/2', d: '1/4', n: '8' }]];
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
/* ---------- list mode ---------- */
function renderList(r) {
  var st = r.style, h = '', A = function (k) { return 'a' + sb(k); }, last = r.n0 + r.n - 1;
  var kindTxt = r.kind === 'constant' ? 'constant (d = 0)' : r.kind;
  h += '<div class="card ans"><div><span class="kind">Arithmetic sequence · ' + esc(kindTxt) + '</span><div class="big">' + esc(r.formulaN) + '</div><div class="sub">Common difference d = ' + esc(fm(r.d, st)) + ' · first term ' + A(r.n0) + ' = ' + esc(fm(r.a1, st)) + '</div></div><span class="ns-flag ' + (r.checked === 0 ? 'q' : '') + '">' + (r.checked === 0 ? 'Not yet checked by any extra term' : 'Rule checked by ' + r.checked + ' more term' + (r.checked === 1 ? '' : 's')) + '</span></div>';
  h += warn(r.warnings);
  h += '<div class="card"><h3 style="margin-top:0">Analysis</h3><div class="tw"><table class="an"><tbody>';
  h += row('Input terms (index ' + r.n0 + ' to ' + last + ')', esc(r.given.map(function (t) { return t ? fm(t, st) : '?'; }).join(', ')));
  if (r.filled.length) h += row('After filling the missing terms', esc(r.terms.map(function (t) { return fm(t, st); }).join(', ')), r.filled.length + ' term' + (r.filled.length === 1 ? '' : 's') + ' worked out from the known ones');
  h += row('Common difference d', esc(fm(r.d, st)), 'every term is d more than the one before');
  h += row('First term ' + A(r.n0), esc(fm(r.a1, st)));
  h += row('Formula', esc(r.formulaN), 'the same as ' + esc(r.formulaA));
  h += row('Term ' + r.findN + ', ' + A(r.findN), esc(fm(r.nth, st)), r.findN <= last ? 'this is one of the terms you entered' : '');
  h += row('Series sum ' + 'S' + sb(r.findN) + ' (index ' + r.n0 + ' to ' + r.findN + ', ' + r.count + ' term' + (r.count === 1 ? '' : 's') + ')', esc(fm(r.sum, st)), 'the sequence is the list of terms; the series is their sum');
  h += row('Sum of the ' + r.n + ' terms entered', esc(fm(r.lastSum, st)));
  if (r.next.length) h += row('Next ' + r.next.length + ' term' + (r.next.length === 1 ? '' : 's'), esc(r.next.map(function (t) { return fm(t, st); }).join(', ')));
  h += row('Infinite series', esc(r.infinite));
  h += '</tbody></table></div></div>' + steps(r.steps);
  h += '<div class="card"><h3 style="margin-top:0">Terms and running sum</h3>' + termTable(r.rows, st) + '</div>';
  var vals = r.rows.map(function (x) { return x.term; }), hol = r.rows.map(function (x) { return x.filled || x.next; });
  h += '<div class="card"><h3 style="margin-top:0">Graph</h3>' + plot(vals, hol, r.n0, 'Discrete points (stems), not a continuous line. Filled: the terms you entered. Hollow, dashed: terms filled in or continued.') + '</div>';
  return h;
}
function renderBad(r) {
  var h = '<div class="card ans"><div><span class="kind">Result</span><div class="big">' + (r.notArithmetic ? 'Not an arithmetic sequence' : 'Cannot calculate') + '</div><div class="sub">' + esc(r.error) + '</div></div></div>';
  if (r.notArithmetic) h += '<p>An arithmetic sequence adds the same number each time. To test for geometric, quadratic, Fibonacci and other rules, use the <a href="../number-sequence-pattern-finder/">Automatic Pattern Finder (Mode 01)</a>.</p>';
  return h;
}
/* ---------- solve mode ---------- */
function renderSolve(r) {
  var st = r.style, h = '', K = N.KEYS, NAME = N.NAME, LONG = { a1: 'First term a₁', d: 'Common difference d', n: 'Number of terms n', an: 'Last term aₙ', sn: 'Sum Sₙ' };
  if (r.underdetermined) {
    h += '<div class="card ans"><div><span class="kind">Result</span><div class="big">Not fixed by these values</div><div class="sub">' + esc(r.message) + '</div></div></div>';
    h += '<div class="card"><div class="tw"><table class="an"><tbody>' + r.partial.map(function (p) { return row(esc(p.name), esc(p.text)); }).join('') + '</tbody></table></div></div>';
    return h;
  }
  var two = r.solutions.length > 1, head;
  if (two) head = '<div class="big">Two solutions</div><div class="sub">n = ' + r.solutions.map(function (s) { return esc(s.text.n); }).join(' or n = ') + '</div>';
  else head = '<div class="big">' + r.solved.map(function (k) { return esc(NAME[k] + ' = ' + r.solutions[0].text[k]); }).join(' · ') + '</div><div class="sub">' + esc(r.solutions[0].formulaN) + ' · ' + r.solutions[0].kind + ' sequence</div>';
  h += '<div class="card ans"><div><span class="kind">Solved for ' + r.solved.map(function (k) { return esc(NAME[k]); }).join(' and ') + '</span>' + head + '</div><span class="ns-flag">Checked in both formulas</span></div>';
  h += warn(r.notes);
  h += steps(r.steps);
  r.solutions.forEach(function (s, i) {
    if (two) h += '<h3>Solution ' + (i + 1) + ': n = ' + esc(s.text.n) + '</h3>';
    h += '<div class="card"><div class="tw"><table class="an"><tbody>' + K.map(function (k) { return row(LONG[k], esc(s.text[k]), r.solved.indexOf(k) >= 0 ? 'found' : 'given', r.solved.indexOf(k) >= 0 ? 'me' : ''); }).join('') + row('Formula', esc(s.formulaN)) +
      row('First terms', esc(s.terms.map(function (t) { return fm(t, st); }).join(', ') + (s.tail.length ? ', …, ' + fm(s.tail[0], st) : ''))) + '</tbody></table></div></div>';
    h += '<div class="card"><h3 style="margin-top:0">Terms and running sum' + (s.rowsTruncated ? ' (first 20 of ' + esc(s.text.n) + ')' : '') + '</h3>' + termTable(s.rows, st) + '</div>';
    h += '<div class="card"><h3 style="margin-top:0">Graph</h3>' + plot(s.rows.map(function (x) { return x.term; }), s.rows.map(function () { return false; }), 1, 'Discrete points (stems), not a continuous line' + (s.rowsTruncated ? '; the first 20 terms are drawn' : '') + '.') + '</div>';
  });
  return h;
}
/* ---------- wiring ---------- */
function clearErr() { $('as-err').textContent = ''; ['as-in', 'as-n', 'as-n0', 'as-a1', 'as-d', 'as-nn', 'as-an', 'as-sn'].forEach(function (id) { $(id).classList.remove('bad'); }); }
function fail(msg, id) { $('as-err').textContent = msg; if (id) $(id).classList.add('bad'); }
function runList() {
  var n0 = whole($('as-n0').value), fnRaw = $('as-n').value.trim(), fn = fnRaw === '' ? '' : whole(fnRaw), out = $('asq-out');
  if (isNaN(n0)) { fail('The index of the first term must be a whole number.', 'as-n0'); out.innerHTML = ''; return; }
  if (fn !== '' && isNaN(fn)) { fail('The term number n must be a whole number.', 'as-n'); out.innerHTML = ''; return; }
  var r = N.fromList({ text: $('as-in').value, n0: n0, findN: fn, next: $('as-cnt').value });
  if (!r.ok) { if (r.notArithmetic) { out.innerHTML = renderBad(r); return; } fail(r.error, /index of the first/.test(r.error) ? 'as-n0' : (/term number n/.test(r.error) ? 'as-n' : 'as-in')); out.innerHTML = ''; return; }
  out.innerHTML = renderList(r);
}
function runSolve() {
  var o = {}, out = $('asq-out'); Object.keys(IDS).forEach(function (k) { o[k] = $(IDS[k]).value; });
  var r = N.solve(o);
  if (!r.ok) { if (r.needMore) { out.innerHTML = '<p class="note">Fill in any three of the five boxes. The other two are worked out for you.</p>'; return; } if (r.field) fail(r.error, IDS[r.field]); out.innerHTML = r.field ? '' : renderBad(r); return; }
  out.innerHTML = renderSolve(r);
}
function run() { clearErr(); if (tab === 1) runList(); else runSolve(); }
function setTab(t) { tab = t; $('as-t1').setAttribute('aria-pressed', t === 1 ? 'true' : 'false'); $('as-t2').setAttribute('aria-pressed', t === 2 ? 'true' : 'false'); $('as-p1').hidden = t !== 1; $('as-p2').hidden = t !== 2; run(); }
function chips() {
  $('as-ex1').innerHTML = EX1.map(function (e, i) { return '<button type="button" class="chipb" data-i="' + i + '">' + esc(e[0]) + '</button>'; }).join('');
  $('as-ex2').innerHTML = EX2.map(function (e, i) { return '<button type="button" class="chipb" data-i="' + i + '">' + esc(e[0]) + '</button>'; }).join('');
  $('as-ex1').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; var e = EX1[+b.getAttribute('data-i')]; $('as-in').value = e[1]; $('as-n0').value = String(e[2]); run(); });
  $('as-ex2').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; var e = EX2[+b.getAttribute('data-i')][1]; Object.keys(IDS).forEach(function (k) { $(IDS[k]).value = e[k] || ''; }); run(); });
}
function init() {
  chips();
  $('as-t1').addEventListener('click', function () { setTab(1); }); $('as-t2').addEventListener('click', function () { setTab(2); });
  $('as-go').addEventListener('click', run); $('as-solve').addEventListener('click', run);
  $('as-clr').addEventListener('click', function () { $('as-in').value = ''; $('as-n').value = '10'; $('as-n0').value = '1'; clearErr(); $('asq-out').innerHTML = ''; $('as-in').focus(); });
  $('as-clr2').addEventListener('click', function () { Object.keys(IDS).forEach(function (k) { $(IDS[k]).value = ''; }); clearErr(); $('asq-out').innerHTML = ''; $(IDS.a1).focus(); });
  ['as-in', 'as-n', 'as-n0', 'as-a1', 'as-d', 'as-nn', 'as-an', 'as-sn'].forEach(function (id) { $(id).addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(run, 250); }); $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter' && id !== 'as-in') { e.preventDefault(); run(); } }); });
  $('as-cnt').addEventListener('change', run);
  run();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
