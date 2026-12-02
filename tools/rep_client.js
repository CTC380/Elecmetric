/* Elecmetric Permutation & Combination Calculator: page script for Mode 03 (Permutations & Combinations With Repetition). Inlined by tools/rep_page.js after tools/combo_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, C = window.COMBO, IN = $('ns-n'), IR = $('ns-r'), IW = $('ns-w'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.combo.rep.history';
  var H = [], last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && /^\d+$/.test(x.n) && /^\d+$/.test(x.r); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: n ' + x.n + ', r ' + x.r + '">n=' + x.n + ', r=' + x.r + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(r) { if (H.length && H[0].n === r.n && H[0].r === r.r) return; H.unshift({ n: r.n, r: r.r }); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function preview() { var n = IN.value.trim(), r = IR.value.trim(); $('ns-q').textContent = (n !== '' && r !== '') ? 'Pick ' + r + ' from ' + n + ' item types, repeats allowed' : 'Picks of r items from n types when repeats are allowed'; }
  function exportText(r) {
    var t = 'Elecmetric Permutations & Combinations With Repetition (Mode 03)\nn = ' + r.n + ', r = ' + r.r + '\n';
    if (r.which !== 'comb') t += '\nPermutation with repetition (order matters): n^r = ' + r.perm + '\nDigits: ' + r.permDigits;
    if (r.which !== 'perm') t += '\nCombination with repetition (order ignored): C(n+r-1, r) = ' + r.comb + '\nDigits: ' + r.combDigits;
    t += '\n\nWorking\n' + r.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nComparison\n' + r.compare.map(function (c) { return c[0] + ' (' + c[1] + '): ' + c[2]; }).join('\n');
    return t + '\n\nChecks\n' + r.verify.map(function (c) { return (c[1] ? 'PASS ' : 'FAIL ') + c[0]; }).join('\n') + '\n\nCalculated exactly with whole-number (BigInt) arithmetic at elecmetric.com\n';
  }
  function card(title, formula, grouped, digits, sci, key) {
    return '<div class="rcard"><div class="rt">' + esc(title) + '</div><div class="rf">' + esc(formula) + '</div><div class="big">' + esc(grouped) + '</div><div class="sub">' + esc(digits === 1 ? '1 digit' : digits + ' digits') + (digits > 6 ? ' · about ' + esc(sci) : '') + '</div><button type="button" class="btn2" data-copy="' + key + '">Copy exact</button></div>';
  }
  function pv(title, list, total) { if (!list) return ''; return '<h3 class="rh">' + title + '</h3><p class="note">' + (BigInt(total) <= BigInt(C.PREVIEW_MAX) ? 'All ' + esc(total) + ' listed' : 'First ' + list.length + ' of ' + esc(C.group(total))) + ', in dictionary order.</p><p class="pv">' + list.map(function (p) { return '<span>' + esc(p || '(empty)') + '</span>'; }).join('') + '</p>'; }
  function show(r) {
    err.textContent = ''; err.classList.remove('ns-hint'); [IN, IR].forEach(function (e) { e.classList.remove('bad'); e.removeAttribute('aria-invalid'); });
    last = r; var h = '<div class="res"><div class="rgrid2">';
    if (r.which !== 'comb') h += card('Permutation with repetition (order matters)', 'n^r = ' + r.n + '^' + r.r, r.permGrouped, r.permDigits, r.permSci, 'perm');
    if (r.which !== 'perm') h += card('Combination with repetition (order ignored)', 'C(n + r − 1, r) = C(' + (Number(r.n) + Number(r.r) - 1) + ', ' + r.r + ')', r.combGrouped, r.combDigits, r.combSci, 'comb');
    h += '</div><div class="ns-act"><button type="button" class="btn2" data-act="export">Download working (.txt)</button></div>';
    h += '<h3 class="rh">Four-way comparison</h3>' + table(['Counting model', 'Formula', 'Count for n = ' + r.n + ', r = ' + r.r], r.compare.map(function (c, i) { var cur = /this mode/.test(c[0]); return '<tr' + (cur ? ' class="cu"' : '') + '><td>' + esc(c[0]) + '</td><td class="f2">' + esc(c[1]) + '</td><td class="r">' + esc(C.cutg(c[2], 40)) + '</td></tr>'; }));
    if (Number(r.r) > Number(r.n)) h += '<p class="note">r is larger than n, so without repetition the counts are 0. With repetition they are not.</p>';
    if (r.which !== 'comb') h += pv('Ordered picks preview', r.previewPerm, r.perm);
    if (r.which !== 'perm') h += pv('Unordered picks preview', r.previewComb, r.comb);
    out.innerHTML = h + '</div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '✔ ' : '✘ ') + esc(c[0]) + '</li>'; }).join('') + '</ul><p class="note">' + (r.verifyOk ? 'Every check passed. Each one reaches the answer by a different route from the main calculation.' : 'A check failed. Do not rely on this result.') + '</p>';
    push(r); note(r.sentence);
  }
  function fail(r) {
    IN.classList.toggle('bad', r.field === 'n'); IR.classList.toggle('bad', r.field === 'r'); err.textContent = r.error || r.hint || ''; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter n and r to see the working.</p>'; preview();
  }
  function run() { var r = C.solveRep({ n: IN.value, r: IR.value, which: IW.value }); preview(); if (r.ok) show(r); else fail(r); }
  function later() { clearTimeout(timer); timer = setTimeout(run, 180); }
  function setVals(n, r) { IN.value = n; IR.value = r; run(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('#ns button') : null; if (!b) return;
    if (b.dataset.ex) { var p = b.dataset.ex.split(','); setVals(p[0], p[1]); return; }
    if (b.dataset.h !== undefined) { var x = H[+b.dataset.h]; if (x) setVals(x.n, x.r); return; }
    if (b.dataset.copy && last) { copy(b.dataset.copy === 'perm' ? last.perm : last.comb); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'reset') { IW.value = 'both'; setVals('5', '3'); }
    else if (a === 'clearall') { IN.value = ''; IR.value = ''; run(); IN.focus(); }
    else if (a === 'clearh') { H = []; saveH(); drawH(); }
    else if (a === 'export' && last) { try { var bl = new Blob([exportText(last)], { type: 'text/plain' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = 'repetition-n' + last.n + '-r' + last.r + '.txt'; document.body.appendChild(l); l.click(); document.body.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e2) { copy(exportText(last)); } }
  });
  IN.addEventListener('input', later); IR.addEventListener('input', later); IW.addEventListener('change', run);
  [IN, IR].forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } }); });
  loadH(); drawH(); IN.value = '5'; IR.value = '3'; run();
})();
