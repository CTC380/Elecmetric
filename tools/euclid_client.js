/* Elecmetric GCF Calculator: page script for Mode 03 (Euclidean Algorithm). Inlined by tools/euclid_page.js after tools/euclid_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, G = window.EUC, IN = $('ns-in'), MS = $('ns-method'), rowsBox = $('ns-rows'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.gcf.euclid.history';
  var H = [], last = null, timer = 0, DEF = '48, 18';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=\d)/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.r === 'string' && typeof x.e === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && H[0].r === x.r) return; H.unshift({ r: x.r, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function short(s) { s = String(s); return s.length > 30 ? s.slice(0, 14) + '\u2026' + s.slice(-12) : s; }
  function tok() { return G.tokens(IN.value); }
  function buildRows(cur) {
    cur = (cur || tok()).slice(0, G.MAX_TERMS); while (cur.length < 2) cur.push('');
    rowsBox.innerHTML = cur.map(function (v, i) { return '<div class="nrow"><label class="sr-only" for="ns-n' + i + '">Number ' + (i + 1) + '</label><input id="ns-n' + i + '" class="ns-in nbox" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" data-i="' + i + '" value="' + esc(v) + '" placeholder="n' + (i + 1) + '"><button type="button" class="btn2 nrm" data-rm="' + i + '" aria-label="Remove number ' + (i + 1) + '"' + (cur.length <= 2 ? ' disabled' : '') + '>\u2212</button></div>'; }).join('') + '<button type="button" class="btn2" data-act="add"' + (cur.length >= G.MAX_TERMS ? ' disabled' : '') + '>+ Add number</button>';
  }
  function rowVals() { return Array.prototype.map.call(rowsBox.querySelectorAll('input'), function (i) { return i.value.trim(); }); }
  function syncText() { IN.value = rowVals().filter(function (v) { return v !== ''; }).join(', '); }
  function preview() { var tk = tok(); $('ns-q').textContent = tk.length ? 'GCF(' + tk.map(short).join(', ') + ') by the Euclidean algorithm' : 'GCF of two or more whole numbers by the Euclidean algorithm'; }
  function fail(r) {
    IN.classList.toggle('bad', !r.empty); IN.setAttribute('aria-invalid', String(!r.empty));
    err.textContent = r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter two or more whole numbers to see the working.</p>'; preview();
  }
  function workHtml(r, view) {
    var h = '';
    if (view !== 'ext') {
      h += '<h3 class="rh">Division steps</h3><p class="note">Divide the larger number by the smaller, keep the remainder, and repeat with (divisor, remainder) until the remainder is 0. The last non-zero remainder is the GCF, because GCF(a, b) = GCF(b, a mod b).</p>';
      r.stages.forEach(function (s) {
        h += '<p class="eh">' + esc(mn(s.label)) + ' = <b>' + esc(s.result) + '</b>' + (s.swapped ? ' <span class="note">(larger number placed first)</span>' : '') + '</p>';
        h += s.zeroCase ? '<p class="note">One number is 0, so the GCF is the other number.</p>' : table(['Step', 'Dividend a', 'Divisor b', 'Quotient q', 'Remainder r', 'a = b \u00d7 q + r'], s.rows.map(function (x, k) { return '<tr>' + td(String(k + 1)) + td(x[0], 'r') + td(x[1], 'r') + td(x[2], 'r') + td(x[3], 'r') + td(x[0] + ' = ' + x[1] + ' \u00d7 ' + x[2] + ' + ' + x[3]) + '</tr>'; }));
      });
    }
    if (view !== 'div') {
      h += '<h3 class="rh">Extended Euclidean algorithm (B\u00e9zout coefficients)</h3><p class="eh">' + esc(mn(r.bezout.identity.length > 300 ? 'Coefficients: ' + r.bezout.coef.join(', ') : r.bezout.identity)) + '</p>';
      if (r.ext) h += table(['i', 'Quotient', 'Remainder r', 'x', 'y'], r.ext.table.map(function (x) { return '<tr>' + td(x[0]) + td(x[1]) + td(x[2], 'r') + td(x[3]) + td(x[4]) + '</tr>'; })) + '<p class="note">Every row satisfies x \u00d7 a + y \u00d7 b = r. The row of the last non-zero remainder gives the GCF and its coefficients x and y. Coefficients are not unique; any valid pair gives the same GCF.</p>';
      else h += '<p class="note">For more than two numbers the coefficients are chained: the first two numbers are combined, then that result with the next number, and so on. A valid set is not unique.</p>';
    }
    return h;
  }
  function render() {
    var r = G.solve({ text: IN.value }), view = MS.value;
    if (!r.ok) return fail(r);
    IN.classList.remove('bad'); IN.setAttribute('aria-invalid', 'false'); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var good = r.status !== 'undefined', rows = r.rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.valueText)) + '</span>' + flag(!good ? 'undefined' : r.coprime ? 'relatively prime' : 'Euclid', !good) + (good ? cp(r.gcf, 'Copy the GCF') : '') + '</div><div class="sub">' + esc(mn(r.sentence)) + '</div></div>';
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + (r.notes.length ? '<p class="note">' + r.notes.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows) +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="csv">Download CSV</button><button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = good ? workHtml(r, view) + '<h3 class="rh">In words</h3><ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>' : '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { r: IN.value.trim(), e: r.sentence, text: r.summary, res: r };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, mime, body) { var b = new Blob([body], { type: mime }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function saveTxt() { if (last) download('gcf-euclidean-result.txt', 'text/plain;charset=utf-8', last.text + '\n\nCalculated exactly in the browser by Elecmetric GCF Calculator, Euclidean Algorithm mode (' + location.href.split('#')[0] + ').\n'); }
  function saveCsv() {
    if (!last || last.res.status === 'undefined') return;
    var r = last.res, rows = [['Quantity', 'Result', 'Note']].concat(r.rows);
    r.stages.forEach(function (s) { rows.push([]); rows.push([s.label + ' = ' + s.result]); if (!s.zeroCase) { rows.push(['Step', 'a', 'b', 'q', 'r']); s.rows.forEach(function (x, k) { rows.push([k + 1, x[0], x[1], x[2], x[3]]); }); } });
    download('gcf-euclidean-steps.csv', 'text/csv;charset=utf-8', '\ufeff' + rows.map(function (a) { return a.map(function (c) { c = String(c); return /^[=+\-@]/.test(c) && !/^-?\d+$/.test(c) ? "'" + c : c; }).map(function (c) { return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n'));
  }
  function setText(t) { IN.value = t; buildRows(); render(); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setText(x.r); return; }
    if (b.dataset.ex) { setText(b.dataset.ex); return; }
    if (b.dataset.rm !== undefined) { var v = rowVals(); v.splice(+b.dataset.rm, 1); IN.value = v.filter(function (q) { return q !== ''; }).join(', '); buildRows(v); render(); return; }
    if (b.dataset.act === 'add') { var w = rowVals(); w.push(''); buildRows(w); var ins = rowsBox.querySelectorAll('input'); ins[ins.length - 1].focus(); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'csv') { saveCsv(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { setText(''); IN.focus(); return; }
    if (b.dataset.act === 'reset') { MS.value = 'both'; setText(DEF); IN.focus(); }
  });
  IN.addEventListener('input', function () { buildRows(); render(); });
  IN.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); clearTimeout(timer); render(); if (last) push(last); } });
  rowsBox.addEventListener('input', function (ev) { if (ev.target.classList.contains('nbox')) { syncText(); render(); } });
  MS.addEventListener('change', render);
  loadH(); drawH(); IN.value = DEF; buildRows(); render();
})();
