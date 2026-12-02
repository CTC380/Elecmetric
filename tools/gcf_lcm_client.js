/* Elecmetric GCF Calculator: page script for Mode 05 (GCF, LCM & Engineering Ratio Analysis). Inlined by tools/gcf_lcm_page.js after tools/gcf_lcm_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, G = window.GLR, IN = $('ns-in'), MS = $('ns-method'), rowsBox = $('ns-rows'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.gcf.lcm.history';
  var H = [], last = null, timer = 0, DEF = '12, 18';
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
  function preview() { var tk = tok(); $('ns-q').textContent = tk.length ? 'GCF(' + tk.map(short).join(', ') + ') by the Euclidean algorithm' : 'GCF, LCM and lowest-terms ratio of two or more whole numbers'; }
  function fail(r) {
    IN.classList.toggle('bad', !r.empty); IN.setAttribute('aria-invalid', String(!r.empty));
    err.textContent = r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter two or more whole numbers to see the working.</p>'; preview();
  }
  var CTX = {
    general: { ratio: 'Lowest-terms ratio', unit: 'Each number fits into the LCM this many times', note: '' },
    turns: { ratio: 'Turns ratio, primary : secondary', unit: 'Turns multiples that line up at the LCM', note: 'This only reduces the integer turns ratio to lowest terms. It does not replace the transformer\u2019s rated voltages, currents, polarity, impedance or performance, which must come from its data sheet.' },
    inst: { ratio: 'Ratio, primary : secondary', unit: 'Secondary multiples that line up at the LCM', note: 'This only reduces the integer CT or PT ratio. A real instrument transformer is chosen by rated primary and secondary, burden, accuracy class and insulation level from its data sheet.' },
    gear: { ratio: 'Tooth ratio, gear A : gear B', unit: 'Turns of each gear before the same teeth meet again', note: 'The LCM is the number of teeth that pass the mesh before the same two teeth meet again. A shared factor (GCF above 1) means the same pairs of teeth meet more often and wear is less evenly spread.' },
    cycles: { ratio: 'Cycle ratio', unit: 'Repeats of each cycle in one common period', note: 'The LCM is the shortest time after which all the cycles start together again (in the same unit as the numbers entered). The last column is how many times each cycle repeats in that period.' }
  };
  function tdh(h, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + h + '</td>'; }
  function workHtml(r, ctx) {
    var c = CTX[ctx] || CTX.general, h = '';
    h += '<h3 class="rh">Step 1. GCF and LCM</h3><p class="eh">GCF = <b>' + esc(short(r.gcf)) + '</b>, LCM = <b>' + esc(short(r.lcm)) + '</b></p>';
    if (r.identity) h += table(['Check', 'Value'], [['GCF \u00d7 LCM', r.identity.gcf + ' \u00d7 ' + r.identity.lcm + ' = ' + r.identity.gl], ['|a \u00d7 b|', r.identity.product], ['Equal?', r.identity.holds ? 'yes' : 'no']].map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + '</tr>'; })) + '<p class="note">For exactly two numbers, GCF \u00d7 LCM equals the product of the numbers. This does not hold for three or more.</p>';
    h += '<h3 class="rh">Step 2. ' + esc(c.ratio) + '</h3><p class="eh">' + esc(mn(r.entered.map(short).join(' : '))) + '  =  <b>' + esc(mn(r.ratio.terms.map(short).join(' : '))) + '</b></p>';
    if (r.fraction) h += '<p class="note">As a fraction: ' + esc(mn(r.entered[0])) + ' / ' + esc(mn(r.entered[1])) + ' = <b>' + esc(mn(r.fraction[0])) + ' / ' + esc(r.fraction[1]) + '</b>.</p>';
    if (r.repeats) h += '<h3 class="rh">Step 3. ' + esc(c.unit) + '</h3>' + table(['Number', 'LCM \u00f7 number'], r.repeats.map(function (x) { return '<tr>' + td(short(x[0])) + td(short(x[1]), 'r') + '</tr>'; }));
    if (r.scaling) h += '<h3 class="rh">Common integer scaling factors</h3><ul class="fh">' + r.scaling.factors.map(function (d) { return '<li><span class="chipb">' + d + '</span></li>'; }).join('') + '</ul><p class="note">' + r.scaling.count + ' factor' + (r.scaling.count === 1 ? '' : 's') + (r.scaling.truncated ? ' (first 200 shown)' : '') + '. Dividing every number by any one of them leaves whole numbers; the GCF gives the lowest terms.</p>';
    if (c.note) h += '<p class="note ns-warn">' + esc(c.note) + '</p>';
    return h;
  }
  function render() {
    var r = G.solve({ text: IN.value }), ctx = MS.value;
    if (!r.ok) return fail(r);
    IN.classList.remove('bad'); IN.setAttribute('aria-invalid', 'false'); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var good = r.status !== 'undefined', rows = r.rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.valueText)) + '</span>' + flag(!good ? 'undefined' : r.coprime ? 'relatively prime' : 'ratio ' + short(r.ratio.text), !good) + (good ? cp(r.gcf, 'Copy the GCF', 'Copy GCF') + cp(r.lcm, 'Copy the LCM', 'Copy LCM') : '') + '</div><div class="sub">' + esc(mn(r.sentence)) + '</div></div>';
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + (r.notes.length ? '<p class="note">' + r.notes.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows) +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="csv">Download CSV</button><button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = good ? workHtml(r, ctx) + '<h3 class="rh">In words</h3><ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>' : '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { r: IN.value.trim(), e: r.sentence.length > 80 ? 'GCF = ' + r.gcf + ' (' + r.entered.length + ' numbers)' : r.sentence, text: r.summary, res: r };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, mime, body) { var b = new Blob([body], { type: mime }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function saveTxt() { if (last) download('gcf-lcm-ratio-result.txt', 'text/plain;charset=utf-8', last.text + '\n\nCalculated exactly in the browser by Elecmetric GCF Calculator, GCF, LCM and Ratio Analysis mode (' + location.href.split('#')[0] + ').\n'); }
  function saveCsv() {
    if (!last || last.res.status === 'undefined') return;
    var r = last.res, rows = [['Quantity', 'Result', 'Note']].concat(r.rows);
    if (r.repeats) { rows.push([]); rows.push(['Number', 'LCM / number']); r.repeats.forEach(function (x) { rows.push(x); }); }
    download('gcf-lcm-ratio.csv', 'text/csv;charset=utf-8', '\ufeff' + rows.map(function (a) { return a.map(function (c) { c = String(c); return /^[=+\-@]/.test(c) && !/^-?\d+$/.test(c) ? "'" + c : c; }).map(function (c) { return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n'));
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
    if (b.dataset.act === 'reset') { MS.value = 'general'; setText(DEF); IN.focus(); }
  });
  IN.addEventListener('input', function () { buildRows(); render(); });
  IN.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); clearTimeout(timer); render(); if (last) push(last); } });
  rowsBox.addEventListener('input', function (ev) { if (ev.target.classList.contains('nbox')) { syncText(); render(); } });
  MS.addEventListener('change', render);
  loadH(); drawH(); IN.value = DEF; buildRows(); render();
})();
