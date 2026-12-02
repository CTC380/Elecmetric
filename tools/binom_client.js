/* Elecmetric Permutation & Combination Calculator: page script for Mode 07 (Binomial Coefficient & Pascal's Triangle). Inlined by tools/binom_page.js after tools/combo_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, C = window.COMBO, IN = $('ns-n'), IR = $('ns-r'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.combo.binom.history';
  var H = [], last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function lab(x) { return x.k === '' ? 'row ' + x.n : 'C(' + x.n + ',' + x.k + ')'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && /^\d+$/.test(x.n) && /^\d*$/.test(x.k); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(lab(x)) + '">' + esc(lab(x)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(r) { if (H.length && H[0].n === r.n && H[0].k === r.k) return; H.unshift({ n: r.n, k: r.k }); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function preview() { var n = IN.value.trim(), k = IR.value.trim(); $('ns-q').textContent = n !== '' ? (k !== '' ? 'Row ' + n + ', position ' + k + ' of Pascal’s triangle: C(' + n + ', ' + k + ')' : 'Row ' + n + ' of Pascal’s triangle') : 'Binomial coefficient C(n, k) and Pascal’s triangle'; }
  function triangle(r) {
    var N = +r.n, K = r.k === '' ? -1 : +r.k, h = '<div class="tw tri" tabindex="0" role="region" aria-label="Pascal’s triangle, rows 0 to ' + r.triangleRows + '"><div class="triin">', i, j;
    for (i = 0; i <= r.triangleRows; i++) {
      h += '<div class="trow" aria-label="Row ' + i + '"><span class="trn">' + i + '</span>';
      for (j = 0; j <= i; j++) { var cls = ''; if (i === N && j === K) cls = ' cur'; else if (K >= 0 && N === i + 1 && (j === K || j === K - 1)) cls = ' par'; else if (i === N) cls = ' rw'; h += '<span class="tc' + cls + '">' + esc(r.triangle[i][j]) + '</span>'; }
      h += '</div>';
    }
    return h + '</div></div>';
  }
  function exportText(r) {
    var t = 'Elecmetric Binomial Coefficient & Pascal’s Triangle (Mode 07)\n' + (r.k === '' ? 'Row ' + r.n + ' of Pascal’s triangle' : r.sentence) + '\n\nn = ' + r.n + (r.k === '' ? '' : ', k = ' + r.k) + '\n';
    if (r.k !== '') t += 'Digits: ' + r.digits + '\nScientific notation: ' + r.sci + '\n';
    t += 'Row sum 2^n: ' + r.rowSum + '\nMiddle entry C(' + r.n + ', ' + r.middleIndex + '): ' + r.middle + '\nOdd entries in the row: ' + r.oddCount + '\n';
    if (r.row) t += '\nRow ' + r.n + '\n' + r.row.map(function (v, i) { return 'C(' + r.n + ', ' + i + ') = ' + v; }).join('\n') + '\n';
    if (r.expansion) t += '\n(x + y)^' + r.n + ' = ' + r.expansion + '\n';
    t += '\nWorking\n' + r.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nChecks\n' + r.verify.map(function (c) { return (c[1] ? 'PASS ' : 'FAIL ') + c[0]; }).join('\n') + '\n\nCalculated exactly with whole-number (BigInt) arithmetic at elecmetric.com\n';
    return t;
  }
  function show(r) {
    err.textContent = ''; err.classList.remove('ns-hint'); IN.classList.remove('bad'); IR.classList.remove('bad'); IN.removeAttribute('aria-invalid'); IR.removeAttribute('aria-invalid');
    last = r; var h = '<div class="res">', hasK = r.k !== '';
    if (hasK) {
      h += '<div class="big" aria-label="Result">' + esc(r.sentence) + '</div><div class="sub">' + esc(r.digits === 1 ? '1 digit' : r.digits + ' digits') + (r.digits > 6 ? ' · about ' + esc(r.sci) + ' (rounded; the number above is exact)' : '') + '</div>';
      h += '<div class="ns-act"><button type="button" class="btn2" data-copy="exact">Copy exact result</button><button type="button" class="btn2" data-copy="sentence">Copy C(' + esc(r.n) + ', ' + esc(r.k) + ') = result</button><button type="button" class="btn2" data-act="export">Download working (.txt)</button></div>';
    } else {
      h += '<div class="big" aria-label="Result">Row ' + esc(r.n) + ': ' + esc(r.n) + ' + 1 = ' + (+r.n + 1) + ' entries</div><div class="sub">Row sum 2^' + esc(r.n) + ' = ' + esc(C.cutg(r.rowSum, 40)) + '. Enter k as well to get one entry.</div>';
      h += '<div class="ns-act"><button type="button" class="btn2" data-copy="middle">Copy middle entry</button><button type="button" class="btn2" data-act="export">Download working (.txt)</button></div>';
    }
    h += '<ul class="ns-facts"><li>Row sum 2^n = <b>' + esc(C.cutg(r.rowSum, 40)) + '</b></li><li>Largest entry C(' + esc(r.n) + ', ' + r.middleIndex + ') = <b>' + esc(C.cutg(r.middle, 40)) + '</b></li><li>Odd entries in row ' + esc(r.n) + ': <b>' + esc(C.group(r.oddCount)) + '</b></li>';
    if (hasK) { h += '<li>Hockey stick: sum of C(i, ' + esc(r.k) + ') for i = ' + esc(r.k) + ' to ' + esc(r.n) + ' = C(' + (+r.n + 1) + ', ' + (+r.k + 1) + ') = <b>' + esc(C.cutg(r.hockey.sum, 40)) + '</b></li>'; if (r.parents) h += '<li>Parents above: C(' + (+r.n - 1) + ', ' + (+r.k - 1) + ') = <b>' + esc(C.cutg(r.parents[0], 30)) + '</b> and C(' + (+r.n - 1) + ', ' + r.k + ') = <b>' + esc(C.cutg(r.parents[1], 30)) + '</b></li>'; }
    h += '</ul>';
    h += '<h3 class="rh">Pascal’s triangle' + (+r.n > C.MAX_TRI ? ', rows 0 to ' + r.triangleRows + ' (n is larger, so the triangle stops there)' : ', rows 0 to ' + r.n) + '</h3>' + triangle(r) + (hasK && +r.n <= C.MAX_TRI ? '<p class="note">Highlighted: the entry C(' + esc(r.n) + ', ' + esc(r.k) + ') and, when it has them, the two entries above it that add up to it.</p>' : '');
    if (r.row) h += '<h3 class="rh">Row ' + esc(r.n) + ' in full</h3>' + table(['k', 'C(' + r.n + ', k)'], r.row.map(function (v, i) { return '<tr' + (String(i) === r.k ? ' class="cu"' : '') + '><td>' + i + '</td><td class="r">' + esc(C.cutg(v, 60)) + '</td></tr>'; }));
    else h += '<p class="note">Rows above ' + C.MAX_ROW + ' are not listed in full. The middle entry and the row sum above are exact.</p>';
    if (r.expansion) h += '<h3 class="rh">Binomial expansion</h3><p class="f">(x + y)^' + esc(r.n) + ' = ' + esc(r.expansion) + '</p><p class="note">The coefficients are row ' + esc(r.n) + ' of the triangle.</p>';
    out.innerHTML = h + '</div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '✔ ' : '✘ ') + esc(c[0]) + '</li>'; }).join('') + '</ul><p class="note">' + (r.verifyOk ? 'Every check passed. Each one reaches the answer by a different route from the main calculation.' : 'A check failed. Do not rely on this result.') + '</p>';
    push(r); note(hasK ? r.sentence : 'Row ' + r.n);
  }
  function fail(r) {
    var which = r.field; IN.classList.toggle('bad', which === 'n'); IR.classList.toggle('bad', which === 'k');
    err.textContent = r.error || r.hint || ''; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter n, and optionally k, to see the working.</p>'; preview();
  }
  function run() { var r = C.solveBinom({ n: IN.value, k: IR.value }); preview(); if (r.ok) show(r); else fail(r); }
  function later() { clearTimeout(timer); timer = setTimeout(run, 180); }
  function setVals(n, k) { IN.value = n; IR.value = k; run(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('#ns button') : null; if (!b) return;
    if (b.dataset.ex !== undefined) { var p = b.dataset.ex.split(','); setVals(p[0], p[1] || ''); return; }
    if (b.dataset.h !== undefined) { var x = H[+b.dataset.h]; if (x) setVals(x.n, x.k); return; }
    if (b.dataset.copy && last) { copy(b.dataset.copy === 'exact' ? last.value : b.dataset.copy === 'middle' ? last.middle : last.sentence); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'reset') setVals('10', '3');
    else if (a === 'clearall') { IN.value = ''; IR.value = ''; run(); IN.focus(); }
    else if (a === 'clearh') { H = []; saveH(); drawH(); }
    else if (a === 'export' && last) { try { var bl = new Blob([exportText(last)], { type: 'text/plain' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = 'binomial-' + last.n + (last.k === '' ? '' : '-' + last.k) + '.txt'; document.body.appendChild(l); l.click(); document.body.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e2) { copy(exportText(last)); } }
  });
  IN.addEventListener('input', later); IR.addEventListener('input', later);
  [IN, IR].forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } }); });
  loadH(); drawH(); IN.value = '10'; IR.value = '3'; run();
})();
