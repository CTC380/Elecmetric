/* Elecmetric Permutation & Combination Calculator: page script for Mode 02 (Combination Calculator, nCr). Inlined by tools/comb_page.js after tools/combo_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, C = window.COMBO, IN = $('ns-n'), IR = $('ns-r'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.combo.comb.history';
  var H = [], last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && /^\d+$/.test(x.n) && /^\d+$/.test(x.r); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + x.n + 'C' + x.r + '">' + x.n + 'C' + x.r + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(r) { if (H.length && H[0].n === r.n && H[0].r === r.r) return; H.unshift({ n: r.n, r: r.r }); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function preview() { var n = IN.value.trim(), r = IR.value.trim(); $('ns-q').textContent = (n !== '' && r !== '') ? 'Choose ' + r + ' of ' + n + ' different items, order ignored: ' + n + 'C' + r : 'Unordered selections of r items chosen from n, nCr'; }

  function exportText(r) {
    var t = 'Elecmetric Combination Calculator (Mode 02, nCr)\n' + r.n + 'C' + r.r + ' = ' + r.value + '\n\nn = ' + r.n + ', r = ' + r.r + '\nDigits: ' + r.digits + '\nScientific notation: ' + r.sci + '\n\nWorking\n' + r.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n');
    t += '\n\nComparison for n = ' + r.n + ', r = ' + r.r + '\n' + r.compare.map(function (c) { return c[0] + ' (' + c[1] + '): ' + c[2]; }).join('\n');
    t += '\n\nChecks\n' + r.verify.map(function (c) { return (c[1] ? 'PASS ' : 'FAIL ') + c[0]; }).join('\n') + '\n\nCalculated exactly with whole-number (BigInt) arithmetic at elecmetric.com\n';
    return t;
  }
  function show(r) {
    err.textContent = ''; err.classList.remove('ns-hint'); IN.classList.remove('bad'); IR.classList.remove('bad'); IN.removeAttribute('aria-invalid'); IR.removeAttribute('aria-invalid');
    last = r; var h = '<div class="res"><div class="big" aria-label="Result">' + esc(r.sentence) + '</div>';
    h += '<div class="sub">' + esc(r.digits === 1 ? '1 digit' : r.digits + ' digits') + (r.digits > 6 ? ' · about ' + esc(r.sci) + ' (rounded; the number above is exact)' : '') + '</div>';
    h += '<div class="ns-act"><button type="button" class="btn2" data-copy="exact">Copy exact result</button><button type="button" class="btn2" data-copy="sentence">Copy ' + esc(r.n) + 'C' + esc(r.r) + ' = result</button><button type="button" class="btn2" data-act="export">Download working (.txt)</button></div>';
    h += '<ul class="ns-facts"><li>n! = <b>' + esc(C.cutg(r.factorials.n, 40)) + '</b></li><li>r! = <b>' + esc(C.cutg(r.factorials.r, 40)) + '</b></li><li>(n − r)! = <b>' + esc(C.cutg(r.factorials.nr, 40)) + '</b></li></ul>';
    h += '<p class="note">' + esc(r.symmetry) + ' (symmetry check)</p><h3 class="rh">Combination comparison</h3>' + table(['Counting model', 'Formula', 'Count for n = ' + r.n + ', r = ' + r.r], r.compare.map(function (c, i) { return '<tr' + (i === 0 ? ' class="cu"' : '') + '><td>' + esc(c[0]) + '</td><td class="f2">' + esc(c[1]) + '</td><td class="r">' + esc(C.cutg(c[2], 40)) + '</td></tr>'; }));
    h += '<p class="note">' + esc(r.ratioNote) + '. Dividing nPr by r! removes the r! orders of each selection, so each group is counted once.</p>';
    if (r.preview) h += '<h3 class="rh">Selection preview</h3><p class="note">' + (BigInt(r.previewTotal) <= BigInt(C.PREVIEW_MAX) ? 'All ' + esc(r.previewTotal) + ' selections' : 'First ' + r.preview.length + ' of ' + esc(C.group(r.previewTotal)) + ' selections') + ', in dictionary order, using the labels ' + (BigInt(r.n) <= 26n ? 'A, B, C, …' : 'x1, x2, …') + '.</p><p class="pv">' + r.preview.map(function (p) { return '<span>' + esc(p || '(empty)') + '</span>'; }).join('') + '</p>';
    out.innerHTML = h + '</div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '✔ ' : '✘ ') + esc(c[0]) + '</li>'; }).join('') + '</ul><p class="note">' + (r.verifyOk ? 'Every check passed. Each one reaches the answer by a different route from the main calculation.' : 'A check failed. Do not rely on this result.') + '</p>';
    push(r); note(r.sentence);
  }
  function fail(r) {
    var which = r.field; IN.classList.toggle('bad', which === 'n'); IR.classList.toggle('bad', which === 'r');
    err.textContent = r.error || r.hint || ''; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter n and r to see the working.</p>'; preview();
  }
  function run() { var r = C.solveComb({ n: IN.value, r: IR.value }); preview(); if (r.ok) show(r); else fail(r); }
  function later() { clearTimeout(timer); timer = setTimeout(run, 180); }
  function setVals(n, r) { IN.value = n; IR.value = r; run(); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('#ns button') : null; if (!b) return;
    if (b.dataset.ex) { var p = b.dataset.ex.split(','); setVals(p[0], p[1]); return; }
    if (b.dataset.h !== undefined) { var x = H[+b.dataset.h]; if (x) setVals(x.n, x.r); return; }
    if (b.dataset.copy && last) { copy(b.dataset.copy === 'exact' ? last.value : last.n + 'C' + last.r + ' = ' + last.value); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'reset') setVals('10', '3');
    else if (a === 'clearall') { IN.value = ''; IR.value = ''; run(); IN.focus(); }
    else if (a === 'clearh') { H = []; saveH(); drawH(); }
    else if (a === 'export' && last) { try { var bl = new Blob([exportText(last)], { type: 'text/plain' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = 'combination-' + last.n + 'C' + last.r + '.txt'; document.body.appendChild(l); l.click(); document.body.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e2) { copy(exportText(last)); } }
  });
  IN.addEventListener('input', later); IR.addEventListener('input', later);
  [IN, IR].forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } }); });
  loadH(); drawH(); IN.value = '10'; IR.value = '3'; run();
})();
