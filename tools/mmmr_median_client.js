/* Elecmetric Mean, Median, Mode & Range Calculator: page script for Mode 02 (Median Calculator). Inlined by tools/mmmr_mean_page.js after the Mmmr engine. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, M = window.Mmmr, V = $('nu-v'), D = $('nu-dp'), out = $('nu-out'), stp = $('nu-steps'), ver = $('nu-verify'), dvt = $('nu-dev'), hist = $('nu-hist'), KEY = 'elecmetric.mmmr.median.history', H = [], last = null, timer = 0;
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
  function push(x) { if (H.length && H[0].v === x.v && H[0].g === x.g) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(el, msg) { el.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', String(!!msg)); }
  function table(head, rows, cls) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t' + (cls ? ' ' + cls : '') + '"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function warn(list) { $('nu-warn').innerHTML = (list || []).map(function (t) { return '<p class="note">' + esc(t) + '</p>'; }).join(''); }
  function fail(r) {
    mark(V, !r.empty); $('nu-err').textContent = r.empty ? '' : r.error; warn(r.notices);
    out.innerHTML = ''; ver.innerHTML = ''; dvt.innerHTML = '<p class="note">Enter numbers to see them sorted.</p>'; last = null;
    stp.innerHTML = '<p class="note">Enter numbers to see the working.</p>'; $('nu-eq').textContent = '';
  }
  function render() {
    var r = M.runMedian(V.value, { dp: D.value });
    if (!r.ok) return fail(r);
    mark(V, ''); $('nu-err').textContent = ''; warn(r.notices);
    $('nu-eq').textContent = r.count + (r.count === 1 ? ' value' : ' values') + ' read (' + (r.even ? 'even' : 'odd') + ' count).';
    var md = r.median, big = '<div class="qroot">' + esc(mn('Median = ' + md.text)) + '</div>', sub = [];
    if (r.even) sub.push('average of the middle values ' + r.mids.join(' and '));
    else sub.push('the middle value, position ' + r.lo + ' of ' + r.count);
    if (r.fraction) sub.push('exact value ' + r.fraction);
    if (md.rounded) sub.push(r.dp === 'auto' ? 'rounded to 6 decimal places' : 'rounded to ' + r.dp + ' decimal place' + (+r.dp === 1 ? '' : 's'));
    if (md.grouped) sub.push(md.grouped);
    var rows = r.rows.map(function (x) { return '<tr' + (x.key === 'median' ? ' class="cu"' : '') + '><td>' + esc(x.label) + '</td><td class="r">' + esc(mn(x.text)) + cp(x.copy, 'Copy ' + x.label) + '</td><td>' + (x.key === 'median' ? flag(r.even ? 'average of 2 middle values' : 'middle value', false) : '') + '</td></tr>'; });
    var ex = '';
    if (r.extreme) {
      var e = r.extreme, line = function (lab, v, ch) { return '<tr><td>' + esc(lab) + '</td><td class="r">' + esc(mn(v)) + '</td><td>' + (ch ? esc(mn(ch)) : '') + '</td></tr>'; };
      ex = '<h3>Effect of extreme values</h3>' + table(['Case', 'Median', 'Change'], [line('All ' + r.count + ' values', md.text, ''), line('Without the largest (' + e.withoutMax.removed + ')', e.withoutMax.f.text, e.withoutMax.change), line('Without the smallest (' + e.withoutMin.removed + ')', e.withoutMin.f.text, e.withoutMin.change), line('Mean, for comparison', e.mean.f.text, '')], 'ns-ex') +
        '<p class="note">' + (e.unchanged ? 'Removing either extreme value leaves the median unchanged.' : 'Removing an extreme value moves the median only to the neighbouring middle values.') + ' The median depends on the middle of the sorted list, not on how far the extremes are.</p>';
    }
    out.innerHTML = '<div class="res"><div class="big">' + big + '</div><div class="sub">' + esc(sub.join(' \u00b7 ')) + '</div></div>' + (r.single ? '<p class="note">With one value the median is that value.</p>' : '') + table(['Parameter', 'Result', ''], rows) + ex +
      '<div class="ns-act">' + cp(r.summary, 'Copy the results').replace('>Copy<', '>Copy results<') + '<button type="button" class="btn2" data-dl="txt">Save .txt</button><button type="button" class="btn2" data-dl="csv">Save .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (t) { return '<li>' + esc(mn(t)) + '</li>'; }).join('') + '</ol>';
    dvt.innerHTML = '<p class="note">The values in ascending order, with the middle value' + (r.even ? 's' : '') + ' marked.' + (r.sortedCapped ? ' Showing positions ' + r.sortedFrom + ' to ' + r.sortedTo + ' of ' + r.count + ', around the middle.' : '') + '</p><ol class="sorted" start="' + r.sortedFrom + '">' + r.sorted.map(function (d) { return '<li class="sv' + (d.mid ? ' mid' : '') + '"' + (d.mid ? ' aria-label="middle value ' + esc(mn(d.t)) + '"' : '') + '><span class="sp">' + d.pos + '</span>' + esc(mn(d.t)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check below disagrees; do not use this result.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + esc(v.text) + ' ' + (v.ok ? '\u2713' : '\u2717') + '</li>'; }).join('') + '</ul>';
    var firstLine = V.value.trim().replace(/\s+/g, ' '), lab = (firstLine.length > 28 ? firstLine.slice(0, 28) + '\u2026' : firstLine) + ' \u2192 ' + md.text;
    last = { v: V.value, g: D.value, t: lab, text: r.summary, csv: r.csv };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, type, text) { var bl = new Blob([text], { type: type }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); }
  function setAll(x) { V.value = x.v; D.value = x.g || 'auto'; render(); }
  $('nu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x); return; }
    if (b.dataset.ex) { setAll(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('median.txt', 'text/plain', last.text + '\n'); else download('median.csv', 'text/csv', last.csv); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { V.value = V.defaultValue; D.value = 'auto'; render(); V.focus(); }
  });
  V.addEventListener('input', render); V.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { clearTimeout(timer); render(); if (last) push(last); } });
  D.addEventListener('change', render);
  loadH(); drawH(); render();
})();
