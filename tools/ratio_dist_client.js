/* Elecmetric Ratio Calculator: page script for Mode 04 (Ratio Distribution). Inlined by tools/ratio_dist_page.js after tools/quad_engine.js, tools/ratio_engine.js and tools/ratio_dist_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, D = window.RatioDist, Qd = window.Quad, out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), err = $('ns-err'), KEY = 'elecmetric.ratio.distribution.history';
  var F = { ratio: $('ns-r'), mode: $('ns-mode'), total: $('ns-total'), known: $('ns-known'), which: $('ns-which'), places: $('ns-pl'), policy: $('ns-pol'), unit: $('ns-unit'), labels: $('ns-labels') };
  var DEF = { ratio: '3:2:1', mode: 'total', total: '90000', known: '45000', which: '1', places: '2', policy: 'largest', unit: '₹', labels: '' };
  var H = [], last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return Qd.mn(s); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && x.f && typeof x.f === 'object' && typeof x.t === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten distributions appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.t) + '">' + esc(mn(x.t)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && JSON.stringify(H[0].f) === JSON.stringify(x.f)) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function vals() { var o = {}; Object.keys(F).forEach(function (k) { o[k] = F[k].value; }); return o; }
  function setVals(o) { Object.keys(F).forEach(function (k) { if (o[k] !== undefined) F[k].value = o[k]; }); }
  function mark(field, bad) { Object.keys(F).forEach(function (k) { F[k].classList.remove('bad'); F[k].setAttribute('aria-invalid', 'false'); }); if (bad && F[field]) { F[field].classList.add('bad'); F[field].setAttribute('aria-invalid', 'true'); } }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function show(id, on) { var el = $(id); if (el) el.hidden = !on; }
  function drawFields() { var k = F.mode.value === 'known'; show('ns-f-total', !k); show('ns-f-known', k); show('ns-f-which', k); }
  function fail(r) {
    mark(r.empty ? '' : r.field, !r.empty); err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; $('ns-q').textContent = 'Share a total in a ratio'; stp.innerHTML = '<p class="note">Enter a ratio and a total to see the working.</p>';
  }
  function bars(r) {
    var html = '<div class="rbar" role="img" aria-label="Shares of the total: ' + esc(r.shares.map(function (s) { return s.label + ' ' + s.percent; }).join(', ')) + '">';
    r.shares.forEach(function (s, i) { var w = Number(s.part) / Number(r.partsTotal); if (!isFinite(w)) w = 1 / r.n; html += '<span class="rseg c' + (i % 6) + '" style="flex:' + Math.max(w, 0.0001) + ' 1 0"><b>' + esc(s.label.slice(0, 3)) + '</b></span>'; });
    return html + '</div>';
  }
  function render() {
    drawFields();
    var v = vals(), r = D.distribute(v);
    if (!r.ok) return fail(r);
    mark('', false); err.textContent = ''; err.classList.remove('ns-hint');
    $('ns-q').textContent = (v.mode === 'known' ? 'Work back to the total, then share it ' : 'Share ' + r.totalText + ' ') + 'in the ratio ' + r.ratioText;
    var rows = r.shares.map(function (s) { return '<tr>' + td(s.label) + td(s.part, 'r') + td(s.fraction, 'r') + td(s.percent, 'r') + td(s.final, 'r') + (s.adjusted ? '<td>' + flag('+1 unit', false) + '</td>' : '<td></td>') + '</tr>'; });
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.headline)) + '</span>' + (r.sumsToTotal ? flag('adds to the total', false) : flag('does not add up', true)) + cp(r.summary, 'Copy the whole result', 'Copy result') + '</div><div class="sub">Total ' + esc(mn(r.totalText)) + ' · ' + esc(mn(r.partsText)) + ' = ' + esc(r.partsTotal) + ' parts</div></div>';
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + bars(r) +
      table(['Name', 'Ratio parts', 'Fraction of total', 'Percentage', 'Share', ''], rows) +
      '<p class="note">' + esc(r.notes[0]) + '</p><div class="ns-act"><button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (x) { return '<li>' + (x[1] ? '✓ ' : '✗ ') + esc(x[0]) + '</li>'; }).join('') + '</ul>';
    last = { f: v, t: (v.mode === 'known' ? 'Known ' + v.known + ' = ' : v.total + ' in ') + v.ratio, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated exactly in the browser by Elecmetric Ratio Calculator (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'ratio-distribution.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setVals(x.f); render(); } return; }
    if (b.dataset.ex) { try { setVals(Object.assign({}, DEF, JSON.parse(b.dataset.ex))); } catch (er) { return; } render(); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { setVals(DEF); render(); F.ratio.focus(); }
  });
  Object.keys(F).forEach(function (k) { F[k].addEventListener(F[k].tagName === 'SELECT' ? 'change' : 'input', render); });
  F.ratio.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } });
  loadH(); drawH(); setVals(DEF); render();
})();
