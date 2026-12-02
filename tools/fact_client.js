/* Elecmetric Permutation & Combination Calculator: page script for Mode 04 (Factorial Calculator). Inlined by tools/fact_page.js after tools/combo_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, C = window.COMBO, IN = $('ns-n'), IR = $('ns-r'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.combo.fact.history', INLINE = 1500;
  var H = [], last = null, timer = 0, full = false;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && /^\d+$/.test(x.n) && (x.r === '' || /^\d+$/.test(x.r)); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function lab(x) { return x.n + '!' + (x.r !== '' ? ' (r=' + x.r + ')' : ''); }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(lab(x)) + '">' + esc(lab(x)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(r) { var q = { n: r.n, r: r.r || '' }; if (H.length && H[0].n === q.n && H[0].r === q.r) return; H.unshift(q); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function preview() { var n = IN.value.trim(); $('ns-q').textContent = n !== '' ? 'Factorial of ' + n + ': ' + n + '!' : 'n! = n × (n − 1) × … × 2 × 1'; }
  function exportText(r) {
    var t = 'Elecmetric Factorial Calculator (Mode 04)\n' + r.n + '! = ' + r.value + '\n\nDigits: ' + r.digits + '\nScientific notation: ' + r.sci + '\nTrailing zeros: ' + r.trailingZeros + '\nDouble factorial ' + r.n + '!! = ' + r.doubleFactorial;
    if (r.r !== undefined) t += '\n\nr = ' + r.r + '\nr! = ' + r.rFact + '\n(n-r)! = ' + r.nrFact + '\nnPr = ' + r.perm + '\nnCr = ' + r.comb;
    t += '\n\nWorking\n' + r.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nChecks\n' + r.verify.map(function (c) { return (c[1] ? 'PASS ' : 'FAIL ') + c[0]; }).join('\n');
    return t + '\n\nCalculated exactly with whole-number (BigInt) arithmetic at elecmetric.com\n';
  }
  function stat(k, v) { return '<div class="st"><div class="sk">' + esc(k) + '</div><div class="sv">' + esc(v) + '</div></div>'; }
  function show(r) {
    err.textContent = ''; err.classList.remove('ns-hint'); [IN, IR].forEach(function (e) { e.classList.remove('bad'); e.removeAttribute('aria-invalid'); });
    last = r; var inl = r.value.length <= INLINE, h = '<div class="res"><div class="big" aria-label="Result">' + esc(r.n) + '! = ' + (inl ? esc(r.grouped) : esc(C.cut(r.value, 40))) + '</div>';
    h += '<div class="sub">' + esc(r.digits === 1 ? '1 digit' : C.group(r.digits) + ' digits') + (r.digits > 6 ? ' · about ' + esc(r.sci) + ' (rounded; the digits above and below are exact)' : '') + '</div>';
    if (!inl) h += '<p class="note">The full value has ' + esc(C.group(r.digits)) + ' digits, so only the first and last are shown here. Use Copy exact result, or show every digit below.</p><button type="button" class="btn2" data-act="toggle" aria-expanded="' + full + '">' + (full ? 'Hide all digits' : 'Show all digits') + '</button>' + (full ? '<textarea class="alld" readonly rows="8" aria-label="All digits of ' + esc(r.n) + ' factorial">' + esc(r.value) + '</textarea>' : '');
    h += '<div class="ns-act"><button type="button" class="btn2" data-copy="exact">Copy exact result</button><button type="button" class="btn2" data-copy="grouped">Copy with thousands separators</button><button type="button" class="btn2" data-act="export">Download working (.txt)</button></div>';
    h += '<div class="stats">' + stat('Digits', C.group(r.digits)) + stat('Trailing zeros', C.group(r.trailingZeros)) + stat('Scientific notation', r.sci) + stat('log₁₀(n!)', String(r.log10)) + stat('Double factorial ' + r.n + '!!', r.doubleFactorial.length > 30 ? C.cut(r.doubleFactorial, 30) : C.group(r.doubleFactorial)) + (r.prev !== null ? stat('(n − 1)!', r.prev.length > 30 ? C.cut(r.prev, 30) : C.group(r.prev)) : '') + '</div>';
    if (r.stirling) h += '<p class="note">Stirling’s approximation gives about ' + esc(r.stirling.text) + ', which differs from the exact value by ' + (r.stirling.relErr * 100 < 0.0001 ? 'less than 0.0001%' : esc((r.stirling.relErr * 100).toPrecision(2)) + '%') + '. It is shown for comparison only; the result above is exact, not approximated.</p>';
    if (r.r !== undefined) h += '<h3 class="rh">With r = ' + esc(r.r) + '</h3>' + table(['Quantity', 'Value'], [['r!', r.rFact], ['(n − r)!', r.nrFact], ['nPr = n! / (n − r)!', r.perm], ['nCr = n! / (r! (n − r)!)', r.comb]].map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td class="r">' + esc(x[1].length > 40 ? C.cut(x[1], 40) : C.group(x[1])) + '</td></tr>'; }));
    out.innerHTML = h + '</div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<ul class="vl">' + r.verify.map(function (c) { return '<li>' + (c[1] ? '✔ ' : '✘ ') + esc(c[0]) + '</li>'; }).join('') + '</ul><p class="note">' + (r.verifyOk ? 'Every check passed. Each one reaches the answer by a different route from the main calculation.' : 'A check failed. Do not rely on this result.') + '</p>';
    push(r); note(r.n + ' factorial has ' + r.digits + ' digits');
  }
  function fail(r) {
    IN.classList.toggle('bad', r.field === 'n'); IR.classList.toggle('bad', r.field === 'r'); err.textContent = r.error || r.hint || ''; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter n to see the working.</p>'; preview();
  }
  function run() { var r = C.solveFact({ n: IN.value, r: IR.value }); preview(); if (r.ok) show(r); else fail(r); }
  function later() { clearTimeout(timer); timer = setTimeout(function () { full = false; run(); }, 220); }
  function setVals(n, r) { IN.value = n; IR.value = r; full = false; run(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('#ns button') : null; if (!b) return;
    if (b.dataset.ex) { var p = b.dataset.ex.split(','); setVals(p[0], p[1] || ''); return; }
    if (b.dataset.h !== undefined) { var x = H[+b.dataset.h]; if (x) setVals(x.n, x.r); return; }
    if (b.dataset.copy && last) { copy(b.dataset.copy === 'exact' ? last.value : last.grouped); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'reset') setVals('10', '');
    else if (a === 'clearall') { IN.value = ''; IR.value = ''; full = false; run(); IN.focus(); }
    else if (a === 'clearh') { H = []; saveH(); drawH(); }
    else if (a === 'toggle') { full = !full; run(); }
    else if (a === 'export' && last) { try { var bl = new Blob([exportText(last)], { type: 'text/plain' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = 'factorial-' + last.n + '.txt'; document.body.appendChild(l); l.click(); document.body.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e2) { copy(exportText(last)); } }
  });
  IN.addEventListener('input', later); IR.addEventListener('input', later);
  [IN, IR].forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); full = false; run(); } }); });
  loadH(); drawH(); IN.value = '10'; IR.value = ''; run();
})();
