/* Elecmetric Permutation & Combination Calculator: page script for Mode 06 (Repeated-Letter & Multiset Permutation Calculator). Inlined by tools/multi_page.js after tools/combo_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, C = window.COMBO, IT = $('ns-t'), IR = $('ns-r'), IM = $('ns-m'), CC = $('ns-case'), CO = $('ns-other'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.combo.multi.history';
  var H = [], last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function lab(x) { return (x.m === 'counts' ? 'Sizes ' : '') + (x.t.length > 22 ? x.t.slice(0, 20) + '…' : x.t) + (x.r !== '' ? ' (r=' + x.r + ')' : ''); }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.t === 'string' && x.t.length <= 5000 && (x.m === 'word' || x.m === 'counts') && typeof x.r === 'string' && /^\d*$/.test(x.r); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(lab(x)) + '">' + esc(lab(x)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function cur() { return { t: IT.value, m: IM.value, r: IR.value.trim(), c: CC.checked, o: CO.checked }; }
  function push() { var q = cur(); if (H.length && JSON.stringify(H[0]) === JSON.stringify(q)) return; H.unshift(q); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function sync() { var w = IM.value === 'word'; $('ns-opts').hidden = !w; IT.placeholder = w ? 'MISSISSIPPI' : '4, 4, 2, 1'; $('ns-tl').textContent = w ? 'Word, phrase or list of items' : 'Sizes of the groups of identical items (comma separated)'; }
  function preview() { var t = IT.value.trim(); $('ns-q').textContent = t !== '' ? (IM.value === 'word' ? 'Distinct arrangements of “' + (t.length > 40 ? t.slice(0, 38) + '…' : t) + '”' : 'Distinct arrangements with group sizes ' + t.slice(0, 40)) : 'Distinct arrangements of items that include repeats: n! / (n₁! × n₂! × …)'; }
  function exportText(r) {
    var t = 'Elecmetric Repeated-Letter & Multiset Permutation Calculator (Mode 06)\nDistinct arrangements = ' + r.value + '\nn = ' + r.n + ' items in ' + r.k + ' groups\nDigits: ' + r.digits + '\nScientific notation: ' + r.sci + '\n\nGroups\n' + r.groups.map(function (g) { return g.label + ' x ' + g.count; }).join('\n');
    if (r.rValue !== '') t += '\n\nArrangements of r = ' + r.r + ' items: ' + r.rValue;
    t += '\n\nWorking\n' + r.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nComparison\n' + r.compare.map(function (c) { return c[0] + ' (' + c[1] + '): ' + c[2]; }).join('\n');
    return t + '\n\nChecks\n' + r.verify.map(function (c) { return (c[1] ? 'PASS ' : 'FAIL ') + c[0]; }).join('\n') + '\n\nCalculated exactly with whole-number (BigInt) arithmetic at elecmetric.com\n';
  }
  function show(r) {
    err.textContent = ''; err.classList.remove('ns-hint'); [IT, IR].forEach(function (e) { e.classList.remove('bad'); e.removeAttribute('aria-invalid'); });
    last = r; var h = '<div class="res"><div class="big" aria-label="Result">' + esc(r.grouped) + '</div><div class="sub">distinct arrangements · ' + esc(r.digits === 1 ? '1 digit' : r.digits + ' digits') + (r.digits > 6 ? ' · about ' + esc(r.sci) + ' (rounded; the number above is exact)' : '') + '</div>';
    if (r.ignored) h += '<p class="note">' + r.ignored + ' space or punctuation character' + (r.ignored === 1 ? ' was' : 's were') + ' ignored. Tick “count spaces and punctuation” to include them.</p>';
    h += '<div class="ns-act"><button type="button" class="btn2" data-copy="exact">Copy exact result</button><button type="button" class="btn2" data-act="export">Download working (.txt)</button></div>';
    h += '<h3 class="rh">Groups of identical items</h3>' + table(['Item', 'Count (nᵢ)', 'nᵢ!'], r.groups.slice(0, 60).map(function (g) { return '<tr><td>' + esc(g.label) + '</td><td class="r">' + g.count + '</td><td class="r">' + esc(g.factorial.length > 30 ? C.cut(g.factorial, 30) : C.group(g.factorial)) + '</td></tr>'; })) + (r.groups.length > 60 ? '<p class="note">The first 60 of ' + r.groups.length + ' groups are shown.</p>' : '');
    h += '<p class="note">n = ' + r.n + ', k = ' + r.k + ' different item' + (r.k === 1 ? '' : 's') + '. Divisor n₁! × n₂! × … = ' + esc(r.divisor.length > 40 ? C.cut(r.divisor, 40) : C.group(r.divisor)) + '.</p>';
    if (r.rValue !== '') h += '<div class="rcard" style="margin:10px 0"><div class="rt">Arrangements of r = ' + esc(r.r) + ' items chosen from these items</div><div class="big" style="font-size:26px!important">' + esc(C.group(r.rValue)) + '</div><button type="button" class="btn2" data-copy="r">Copy exact</button></div>';
    h += '<h3 class="rh">Comparison</h3>' + table(['Counting', 'Formula', 'Count'], r.compare.map(function (c, i) { return '<tr' + (i === 1 ? ' class="cu"' : '') + '><td>' + esc(c[0]) + '</td><td class="f2">' + esc(c[1]) + '</td><td class="r">' + esc(C.cutg(c[2], 40)) + '</td></tr>'; }));
    if (r.preview) h += '<h3 class="rh">Arrangement preview</h3><p class="note">' + (BigInt(r.previewTotal) <= BigInt(C.PREVIEW_MAX) ? 'All ' + esc(r.previewTotal) : 'First ' + r.preview.length + ' of ' + esc(C.group(r.previewTotal))) + ' distinct arrangements in dictionary order.</p><p class="pv">' + r.preview.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') + '</p>';
    out.innerHTML = h + '</div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '✔ ' : '✘ ') + esc(c[0]) + '</li>'; }).join('') + '</ul><p class="note">' + (r.verifyOk ? 'Every check passed. Each one reaches the answer by a different route from the main calculation.' : 'A check failed. Do not rely on this result.') + '</p>';
    push(); note('Distinct arrangements: ' + r.grouped);
  }
  function fail(r) {
    IT.classList.toggle('bad', r.field === 'text'); IR.classList.toggle('bad', r.field === 'r'); err.textContent = r.error || r.hint || ''; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter a word or the group sizes to see the working.</p>'; preview();
  }
  function run() { var q = cur(), r = C.solveMulti({ text: q.t, mode: q.m, r: q.r, caseSensitive: q.c, keepOther: q.o }); preview(); if (r.ok) show(r); else fail(r); }
  function later() { clearTimeout(timer); timer = setTimeout(run, 200); }
  function setVals(t, m, r, c, o) { IM.value = m || 'word'; IT.value = t; IR.value = r || ''; CC.checked = !!c; CO.checked = !!o; sync(); run(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('#ns button') : null; if (!b) return;
    if (b.dataset.ex !== undefined) { var p = b.dataset.ex.split('|'); setVals(p[0], p[1], p[2], false, false); return; }
    if (b.dataset.h !== undefined) { var x = H[+b.dataset.h]; if (x) setVals(x.t, x.m, x.r, x.c, x.o); return; }
    if (b.dataset.copy && last) { copy(b.dataset.copy === 'r' ? last.rValue : last.value); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'reset') setVals('MISSISSIPPI', 'word', '', false, false);
    else if (a === 'clearall') { IT.value = ''; IR.value = ''; run(); IT.focus(); }
    else if (a === 'clearh') { H = []; saveH(); drawH(); }
    else if (a === 'export' && last) { try { var bl = new Blob([exportText(last)], { type: 'text/plain' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = 'multiset-permutations-n' + last.n + '.txt'; document.body.appendChild(l); l.click(); document.body.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e2) { copy(exportText(last)); } }
  });
  IT.addEventListener('input', later); IR.addEventListener('input', later); IM.addEventListener('change', function () { sync(); run(); }); CC.addEventListener('change', run); CO.addEventListener('change', run);
  [IT, IR].forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } }); });
  loadH(); drawH(); setVals('MISSISSIPPI', 'word', '', false, false);
})();
