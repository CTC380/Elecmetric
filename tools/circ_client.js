/* Elecmetric Permutation & Combination Calculator: page script for Mode 05 (Circular Permutation Calculator). Inlined by tools/circ_page.js after tools/combo_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, C = window.COMBO, IN = $('ns-n'), IR = $('ns-r'), IK = $('ns-k'), IW = $('ns-w'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.combo.circ.history';
  var H = [], last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && /^\d+$/.test(x.n) && /^\d*$/.test(x.r) && /^\d*$/.test(x.k) && (x.t === 'circular' || x.t === 'bracelet'); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function lab(x) { return (x.t === 'bracelet' ? 'Bracelet ' : 'Circle ') + 'n=' + x.n + (x.r !== '' ? ', r=' + x.r : '') + (x.k !== '' ? ', k=' + x.k : ''); }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(lab(x)) + '">' + esc(lab(x)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(r) { var q = { n: r.n, r: IR.value.trim() === '' ? '' : r.r, k: r.k, t: r.type }; if (H.length && JSON.stringify(H[0]) === JSON.stringify(q)) return; H.unshift(q); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function preview() { var n = IN.value.trim(), r = IR.value.trim(); $('ns-q').textContent = n !== '' ? 'Seat ' + (r !== '' ? r + ' of ' + n : n) + ' different items around a circle' + (IW.value === 'bracelet' ? ' (turning over allowed)' : '') : 'Arrangements around a circle: (n \u2212 1)!'; }
  function exportText(r) {
    var t = 'Elecmetric Circular Permutation Calculator (Mode 05)\n' + (r.type === 'bracelet' ? 'Bracelet / necklace (rotations and reflections equal)' : 'Circular (rotations equal)') + '\nn = ' + r.n + ', r = ' + r.r + (r.k !== '' ? ', k together = ' + r.k : '') + '\n\nResult: ' + r.value + '\nDigits: ' + r.digits + '\nScientific notation: ' + r.sci;
    t += '\n\nWorking\n' + r.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nComparison\n' + r.compare.map(function (c) { return c[0] + ' (' + c[1] + '): ' + c[2]; }).join('\n');
    return t + '\n\nChecks\n' + r.verify.map(function (c) { return (c[1] ? 'PASS ' : 'FAIL ') + c[0]; }).join('\n') + '\n\nCalculated exactly with whole-number (BigInt) arithmetic at elecmetric.com\n';
  }
  function card(title, formula, grouped, digits, sci, key) {
    return '<div class="rcard"><div class="rt">' + esc(title) + '</div><div class="rf">' + esc(formula) + '</div><div class="big">' + esc(grouped) + '</div><div class="sub">' + esc(digits === 1 ? '1 digit' : digits + ' digits') + (digits > 6 ? ' · about ' + esc(sci) : '') + '</div><button type="button" class="btn2" data-copy="' + key + '">Copy exact</button></div>';
  }
  function pv(title, list, total) { if (!list) return ''; return '<h3 class="rh">' + title + '</h3><p class="note">' + (BigInt(total) <= BigInt(C.PREVIEW_MAX) ? 'All ' + esc(total) + ' listed' : 'First ' + list.length + ' of ' + esc(C.group(total))) + ', in dictionary order.</p><p class="pv">' + list.map(function (p) { return '<span>' + esc(p || '(empty)') + '</span>'; }).join('') + '</p>'; }
  function show(r) {
    err.textContent = ''; err.classList.remove('ns-hint'); [IN, IR, IK].forEach(function (e) { e.classList.remove('bad'); e.removeAttribute('aria-invalid'); });
    last = r; var h = '<div class="res"><div class="big" aria-label="Result">' + esc(r.grouped) + '</div><div class="sub">' + esc(r.digits === 1 ? '1 distinct arrangement' : r.digits + ' digits') + (r.digits > 6 ? ' \u00b7 about ' + esc(r.sci) + ' (rounded; the number above is exact)' : '') + '</div>';
    h += '<p class="note">' + esc(r.type === 'bracelet' ? 'Bracelet or necklace: rotations and mirror images count as the same.' : 'Circular: rotations count as the same; clockwise and anticlockwise orders are different.') + (r.k !== '' ? ' Items that must sit together: ' + esc(r.k) + '.' : '') + '</p>';
    h += '<div class="ns-act"><button type="button" class="btn2" data-copy="exact">Copy exact result</button><button type="button" class="btn2" data-act="export">Download working (.txt)</button></div>';
    h += '<h3 class="rh">Linear, circular and bracelet counts for n = ' + esc(r.n) + ', r = ' + esc(r.r) + '</h3>' + table(['Arrangement', 'Formula', 'Count'], r.compare.map(function (c, i) { return '<tr' + ((i === 1 && r.type === 'circular' && r.k === '') || (i === 2 && r.type === 'bracelet' && r.k === '') ? ' class="cu"' : '') + '><td>' + esc(c[0]) + '</td><td class="f2">' + esc(c[1]) + '</td><td class="r">' + esc(C.cutg(c[2], 40)) + '</td></tr>'; }));
    if (r.preview) h += '<h3 class="rh">Arrangement preview</h3><p class="note">' + (BigInt(r.previewTotal) <= BigInt(C.PREVIEW_MAX) ? 'All ' + esc(r.previewTotal) : 'First ' + r.preview.length + ' of ' + esc(C.group(r.previewTotal))) + ' arrangements, each written starting from its alphabetically first item and read clockwise.</p><p class="pv">' + r.preview.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') + '</p>';
    out.innerHTML = h + '</div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '\u2714 ' : '\u2718 ') + esc(c[0]) + '</li>'; }).join('') + '</ul><p class="note">' + (r.verifyOk ? 'Every check passed. Each one reaches the answer by a different route from the main calculation.' : 'A check failed. Do not rely on this result.') + '</p>';
    push(r); note(r.sentence);
  }
  function fail(r) {
    IN.classList.toggle('bad', r.field === 'n'); IR.classList.toggle('bad', r.field === 'r'); IK.classList.toggle('bad', r.field === 'k'); err.textContent = r.error || r.hint || ''; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter n and r to see the working.</p>'; preview();
  }
  function run() { var r = C.solveCirc({ n: IN.value, r: IR.value, k: IK.value, type: IW.value }); preview(); if (r.ok) show(r); else fail(r); }
  function later() { clearTimeout(timer); timer = setTimeout(run, 180); }
  function setVals(n, r, k, t) { IN.value = n; IR.value = r || ''; IK.value = k || ''; IW.value = t || 'circular'; run(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('#ns button') : null; if (!b) return;
    if (b.dataset.ex) { var p = b.dataset.ex.split(','); setVals(p[0], p[1], p[2], p[3]); return; }
    if (b.dataset.h !== undefined) { var x = H[+b.dataset.h]; if (x) setVals(x.n, x.r, x.k, x.t); return; }
    if (b.dataset.copy && last) { copy(last.value); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'reset') setVals('6', '', '', 'circular');
    else if (a === 'clearall') { IN.value = ''; IR.value = ''; IK.value = ''; run(); IN.focus(); }
    else if (a === 'clearh') { H = []; saveH(); drawH(); }
    else if (a === 'export' && last) { try { var bl = new Blob([exportText(last)], { type: 'text/plain' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = 'circular-n' + last.n + (last.type === 'bracelet' ? '-bracelet' : '') + '.txt'; document.body.appendChild(l); l.click(); document.body.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e2) { copy(exportText(last)); } }
  });
  IN.addEventListener('input', later); IR.addEventListener('input', later); IK.addEventListener('input', later); IW.addEventListener('change', run);
  [IN, IR, IK].forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } }); });
  loadH(); drawH(); IN.value = '6'; IR.value = ''; IK.value = ''; run();
})();
