/* Elecmetric Mean, Median, Mode & Range Calculator: page script for Mode 05 (Four-Measure Analysis). Inlined by tools/mmmr_mean_page.js after the Mmmr engine. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, M = window.Mmmr, V = $('nu-v'), D = $('nu-dp'), out = $('nu-out'), stp = $('nu-steps'), ver = $('nu-verify'), dvt = $('nu-dev'), hist = $('nu-hist'), AD = $('nu-add'), RM = $('nu-rem'), IO = $('nu-impout'), lastImp = null, KEY = 'elecmetric.mmmr.all.history', H = [], last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[\s(=:|])-(?=[\d.])/g, '$1\u2212'); }
  function sci(t) { return esc(mn(t)).replace(/10\^(\u2212?\d+)/g, '10<sup>$1</sup>').replace(/ x /g, ' \u00d7 '); }
  function note(t) { $('nu-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">Copy</button>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.v === 'string' && typeof x.g === 'string' && typeof x.t === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten datasets appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.t) + '">' + esc(mn(x.t)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && H[0].v === x.v && H[0].g === x.g && (H[0].a || '') === (x.a || '') && (H[0].r || '') === (x.r || '')) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(el, msg) { el.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', String(!!msg)); }
  function table(head, rows, cls) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t' + (cls ? ' ' + cls : '') + '"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function warn(list) { $('nu-warn').innerHTML = (list || []).map(function (t) { return '<p class="note">' + esc(t) + '</p>'; }).join(''); }
  function fail(r) {
    IO.innerHTML = ''; $('nu-imperr').textContent = ''; lastImp = null;
    mark(V, !r.empty); $('nu-err').textContent = r.empty ? '' : r.error; warn(r.notices);
    out.innerHTML = ''; ver.innerHTML = ''; dvt.innerHTML = '<p class="note">Enter numbers to see the frequency table.</p>'; last = null;
    stp.innerHTML = '<p class="note">Enter numbers to see the working.</p>'; $('nu-eq').textContent = '';
  }
  function tile(l, v, sub, copyText) { return '<div class="tile"><span class="tl">' + esc(l) + '</span><b>' + esc(mn(v)) + '</b><small>' + esc(mn(sub)) + '</small>' + cp(copyText, 'Copy ' + l) + '</div>'; }
  function signed(t) { return esc(mn(t)); }
  function renderImpact() {
    if (!last) { IO.innerHTML = ''; return; }
    var r = M.runImpact(V.value, AD.value, RM.value, { dp: D.value });
    mark(AD, ''); mark(RM, '');
    if (!r.ok) { $('nu-imperr').textContent = r.error; if (r.field === 'add') mark(AD, r.error); if (r.field === 'remove') mark(RM, r.error); IO.innerHTML = ''; lastImp = null; return; }
    $('nu-imperr').textContent = '';
    lastImp = r;
    if (r.noChange) { IO.innerHTML = '<p class="note">Add or remove an observation above to compare. A good first test is a value far larger than the rest.</p>'; return; }
    var rows = r.rows.map(function (x) { return '<tr><td>' + esc(x.label) + '</td><td class="r">' + esc(mn(x.before.text)) + '</td><td class="r">' + esc(mn(x.after.text)) + '</td><td>' + (x.change ? (x.same ? '<span class="ns-flag">' + esc(x.change) + '</span>' : '<span class="ns-flag r">' + esc(mn(x.change)) + '</span>') : '') + '</td></tr>'; });
    var bars = r.rows.filter(function (x) { return x.wb !== undefined; }).map(function (x) {
      return '<div class="cmp" aria-hidden="true"><div class="cl">' + esc(x.label) + '</div><div class="cb"><span class="tk"><span class="bar o" style="width:' + x.wb + '%"></span></span><i>' + esc(mn(x.before.text)) + '</i></div><div class="cb"><span class="tk"><span class="bar n" style="width:' + x.wa + '%"></span></span><i>' + esc(mn(x.after.text)) + '</i></div></div>';
    }).join('');
    IO.innerHTML = '<p class="note">' + r.n0 + ' original values; ' + r.n1 + ' with your changes' + (r.added.length ? '; added ' + esc(mn(r.added.join(', '))) : '') + (r.removed.length ? '; removed ' + esc(mn(r.removed.join(', '))) : '') + '.</p>' +
      table(['Parameter', 'Original', 'With changes', 'Change'], rows, 'ns-ex') +
      '<p><b>' + esc(r.sentence) + '</b></p>' + (r.note ? '<p class="note">' + esc(r.note) + '</p>' : '') +
      '<div class="cmpw" role="img" aria-label="Bar chart: each measure before and after, scaled to the larger of the two values. The table above gives the numbers."><div class="lg"><span class="bar o"></span> Original <span class="bar n"></span> With changes</div>' + bars + '</div><p class="note">Each pair of bars is scaled to the larger of its two values, so the bars show how far each measure moved rather than its size. Percentage changes are shown for the mean, median and range only.</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the comparison').replace('>Copy<', '>Copy comparison<') + '<button type="button" class="btn2" data-dl="impcsv">Save comparison .csv</button></div>';
  }
  function render() {
    var r = M.runAll(V.value, { dp: D.value });
    if (!r.ok) return fail(r);
    mark(V, ''); $('nu-err').textContent = ''; warn(r.notices);
    $('nu-eq').textContent = r.count + (r.count === 1 ? ' observation' : ' observations') + '.';
    var me = r.mean, md = r.median, rg = r.range;
    var tiles = '<div class="tiles">' + tile('Mean', me.mean.text, me.fraction ? 'exactly ' + me.fraction : 'sum \u00f7 count', me.mean.text) +
      tile('Median', md.median.text, md.even ? 'average of ' + md.mids[0] + ' and ' + md.mids[1] : 'middle value', md.median.text) +
      tile('Mode', r.cls === 'none' ? 'none' : r.modeText, r.clsText + (r.cls === 'none' ? '' : ', frequency ' + r.maxFreq), r.cls === 'none' ? 'none' : r.modeText) +
      tile('Range', rg.range.text, rg.max.text + ' \u2212 ' + rg.min.text, rg.range.text) + '</div>';
    var info = table(['Parameter', 'Result'], r.rows.map(function (x) { return '<tr><td>' + esc(x.label) + '</td><td class="r">' + esc(mn(x.text)) + cp(x.text, 'Copy ' + x.label) + '</td></tr>'; }).concat(['<tr><td>Sorted data</td><td class="r sl">' + (r.sortedLine !== null ? esc(mn(r.sortedLine)) : esc(mn(r.sorted.filter(function (d) { return !d.gap; }).map(function (d) { return d.t; }).join(', ')))) + (r.sortedCapped ? '<small>the 20 smallest and 20 largest of ' + r.count + ' values</small>' : '') + '</td></tr>']));
    out.innerHTML = tiles + '<h3>Additional information</h3>' + info +
      '<div class="ns-act">' + cp(r.summary, 'Copy the results').replace('>Copy<', '>Copy results<') + '<button type="button" class="btn2" data-dl="txt">Save .txt</button><button type="button" class="btn2" data-dl="csv">Save .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (t) { return '<li>' + esc(mn(t)) + '</li>'; }).join('') + '</ol><p class="note">Each measure has its own page with the full working: Mean, Median, Mode and Range.</p>';
    dvt.innerHTML = table(['Value', 'Frequency', '', 'Percent', 'Cumulative'], r.table.map(function (x) { return '<tr' + (x.isMode ? ' class="cu"' : '') + '><td class="r">' + esc(mn(x.t)) + (x.isMode ? ' ' + flag('mode', false) : '') + '</td><td class="r">' + x.count + '</td><td class="bw"><span class="bar" style="width:' + Math.max(2, Math.round(x.count / r.maxFreq * 100)) + '%"></span></td><td class="r">' + x.pct + '%</td><td class="r">' + x.cumPct + '%</td></tr>'; }), 'ns-ft') + (r.tableCapped ? '<p class="note">The first 200 of ' + r.tableTotal + ' rows are shown, and in the CSV.</p>' : '');
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the results.' : flag('Check failed', true) + ' A check below disagrees; do not use these results.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + esc(v.text) + ' ' + (v.ok ? '\u2713' : '\u2717') + '</li>'; }).join('') + '</ul>';
    var firstLine = V.value.trim().replace(/\s+/g, ' '), lab = (firstLine.length > 28 ? firstLine.slice(0, 28) + '\u2026' : firstLine) + ' \u2192 ' + me.mean.text;
    last = { v: V.value, g: D.value, t: lab, text: r.summary, csv: r.csv, a: AD.value, r: RM.value };
    renderImpact();
    clearTimeout(timer); timer = setTimeout(function () { if (last) { last.a = AD.value; last.r = RM.value; push(last); } }, 1500);
  }
  function download(name, type, text) { var bl = new Blob([text], { type: type }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); }
  function setAll(x) { V.value = x.v; D.value = x.g || 'auto'; AD.value = x.a || ''; RM.value = x.r || ''; render(); }
  $('nu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x); return; }
    if (b.dataset.ex) { setAll(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.dl === 'impcsv' && lastImp) { download('impact-comparison.csv', 'text/csv', lastImp.csv); return; }
    if (b.dataset.act === 'tenx') { var t = M.tenTimesMax(V.value); if (t !== null) { AD.value = t; renderImpact(); } return; }
    if (b.dataset.act === 'impclear') { AD.value = ''; RM.value = ''; renderImpact(); return; }
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('mean-median-mode-range.txt', 'text/plain', last.text + '\n'); else download('mean-median-mode-range.csv', 'text/csv', last.csv); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { V.value = V.defaultValue; D.value = 'auto'; AD.value = ''; RM.value = ''; render(); V.focus(); }
  });
  V.addEventListener('input', render); V.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { clearTimeout(timer); render(); if (last) push(last); } });
  D.addEventListener('change', render); AD.addEventListener('input', renderImpact); RM.addEventListener('input', renderImpact);
  loadH(); drawH(); render();
})();
