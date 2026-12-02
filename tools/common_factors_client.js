/* Elecmetric GCF Calculator: page script for Mode 04 (Common Factors Finder). Inlined by tools/common_factors_page.js after tools/common_factors_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, G = window.CFF, IN = $('ns-in'), MS = $('ns-method'), rowsBox = $('ns-rows'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.gcf.common.history';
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
  function preview() { var tk = tok(); $('ns-q').textContent = tk.length ? 'GCF(' + tk.map(short).join(', ') + ') by the Euclidean algorithm' : 'Common factors of two or more whole numbers'; }
  function fail(r) {
    IN.classList.toggle('bad', !r.empty); IN.setAttribute('aria-invalid', String(!r.empty));
    err.textContent = r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter two or more whole numbers to see the working.</p>'; preview();
  }
  var CAP = 120;
  function chips(list, common) { var set = {}; (common || []).forEach(function (d) { set[d] = 1; }); var shown = list.slice(0, CAP); return shown.map(function (d) { return set[d] ? '<b class="cf">' + d + '</b>' : String(d); }).join(', ') + (list.length > CAP ? ', \u2026 (' + (list.length - CAP) + ' more)' : ''); }
  function tdh(h, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + h + '</td>'; }
  function workHtml(r, view) {
    var h = '', cm = r.common ? r.common.factors : [];
    h += '<h3 class="rh">Step 1. Factors of each number</h3>';
    h += table(['Number', 'Factors', 'Prime factors'], r.numbers.map(function (x) {
      if (x.zero) return '<tr>' + td('0') + td('every integer divides 0, so 0 is skipped') + td('') + '</tr>';
      if (!x.listed) return '<tr>' + td(short(x.value)) + td('above 10^12, not listed in full') + td('') + '</tr>';
      return '<tr>' + td(x.value) + tdh(chips(x.factors, cm) + ' <span class="note">(' + x.count + ')</span>', 'r') + tdh(x.primes.length ? x.primes.map(function (p) { return p[0] + (p[1] > 1 ? '<sup>' + p[1] + '</sup>' : ''); }).join(' \u00d7 ') : '1') + '</tr>';
    }));
    if (r.common) h += '<p class="note">Bold factors appear in every list. A 0 in the input does not limit the list.</p>';
    h += '<h3 class="rh">Step 2. Factors found in every number</h3>';
    if (r.common) h += '<ul class="fh">' + cm.slice(0, 400).map(function (d) { return '<li><span class="chipb">' + d + '</span></li>'; }).join('') + '</ul><p class="note">' + r.common.count + ' common factor' + (r.common.count === 1 ? '' : 's') + (cm.length > 400 ? ' (first 400 shown)' : '') + '. The common factors are exactly the factors of the GCF.</p>';
    else h += '<p class="note">The GCF is above 10^12, so the common factors are not written out.</p>';
    h += '<h3 class="rh">Step 3. The greatest common factor</h3><p class="eh">GCF = <b>' + esc(short(r.gcf)) + '</b>' + (r.common && r.common.primes.length ? ' = ' + r.common.primes.map(function (p) { return p[0] + (p[1] > 1 ? '<sup>' + p[1] + '</sup>' : ''); }).join(' \u00d7 ') : '') + '</p>';
    if (view === 'pairs') {
      h += '<h3 class="rh">Factor pairs</h3><p class="note">Each pair multiplies to the number. Only pairs up to the square root are listed; reverse each pair for the rest.</p>';
      r.numbers.forEach(function (x) { if (!x.listed) return; var cs = {}; cm.forEach(function (d) { cs[d] = 1; }); h += '<p class="eh">' + esc(x.value) + '</p>' + table(['Pair', 'Product', 'Common?'], x.pairs.slice(0, CAP).map(function (p) { return '<tr>' + td(p[0] + ' \u00d7 ' + p[1]) + td(x.value) + td((cs[p[0]] && cs[p[1]]) ? 'both common' : (cs[p[0]] || cs[p[1]]) ? 'one common' : '') + '</tr>'; })); });
    }
    if (view === 'matrix' && r.common) {
      var cols = r.abs.map(function (v) { return short(v); }), rows = cm.slice(0, 40).map(function (d) { return '<tr>' + td(String(d)) + r.abs.map(function (v) { var q = BigInt(v) / BigInt(d); return td(v === '0' ? '0 \u00f7 ' + d + ' = 0' : short(v) + ' \u00f7 ' + d + ' = ' + short(String(q))); }).join('') + '</tr>'; });
      h += '<h3 class="rh">Divisibility check</h3><p class="note">Each common factor divides every number with no remainder.' + (cm.length > 40 ? ' The first 40 factors are shown.' : '') + '</p>' + table(['Factor'].concat(cols.map(function (c) { return 'Number ' + c; })), rows);
    }
    return h;
  }
  function render() {
    var r = G.solve({ text: IN.value }), view = MS.value;
    if (!r.ok) return fail(r);
    IN.classList.remove('bad'); IN.setAttribute('aria-invalid', 'false'); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var good = r.status !== 'undefined', rows = r.rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.valueText)) + '</span>' + flag(!good ? 'undefined' : r.coprime ? 'relatively prime' : (r.common ? r.common.count + ' common factors' : 'GCF found'), !good) + (good ? cp(r.gcf, 'Copy the GCF') : '') + '</div><div class="sub">' + esc(mn(r.sentence)) + '</div></div>';
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + (r.notes.length ? '<p class="note">' + r.notes.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows) +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + (r.common ? cp(r.common.factors.join(', '), 'Copy the common factors', 'Copy common factors') : '') + '<button type="button" class="btn2" data-act="csv">Download CSV</button><button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = good ? workHtml(r, view) + '<h3 class="rh">In words</h3><ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>' : '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { r: IN.value.trim(), e: r.sentence.length > 90 ? 'GCF = ' + r.gcf + ' (' + r.entered.length + ' numbers)' : r.sentence, text: r.summary, res: r };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, mime, body) { var b = new Blob([body], { type: mime }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function saveTxt() { if (last) download('gcf-common-factors-result.txt', 'text/plain;charset=utf-8', last.text + '\n\nCalculated exactly in the browser by Elecmetric GCF Calculator, Common Factors Finder mode (' + location.href.split('#')[0] + ').\n'); }
  function saveCsv() {
    if (!last || !last.res.common) return;
    var r = last.res, rows = [['Quantity', 'Result', 'Note']].concat(r.rows), cs = {}; r.common.factors.forEach(function (d) { cs[d] = 1; });
    rows.push([]); rows.push(['Number'].concat(['Factor', 'Common to all']));
    r.numbers.forEach(function (x) { if (x.listed) x.factors.forEach(function (d) { rows.push([x.value, d, cs[d] ? 'yes' : 'no']); }); });
    download('gcf-common-factors.csv', 'text/csv;charset=utf-8', '\ufeff' + rows.map(function (a) { return a.map(function (c) { c = String(c); return /^[=+\-@]/.test(c) && !/^-?\d+$/.test(c) ? "'" + c : c; }).map(function (c) { return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n'));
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
    if (b.dataset.act === 'reset') { MS.value = 'lists'; setText(DEF); IN.focus(); }
  });
  IN.addEventListener('input', function () { buildRows(); render(); });
  IN.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); clearTimeout(timer); render(); if (last) push(last); } });
  rowsBox.addEventListener('input', function (ev) { if (ev.target.classList.contains('nbox')) { syncText(); render(); } });
  MS.addEventListener('change', render);
  loadH(); drawH(); IN.value = DEF; buildRows(); render();
})();
