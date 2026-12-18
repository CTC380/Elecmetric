/* Elecmetric Mean, Median, Mode & Range Calculator: page script for Mode 03 (Mode Calculator). Inlined by tools/mmmr_mean_page.js after the Mmmr engine. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, M = window.Mmmr, V = $('nu-v'), D = $('nu-ty'), IC = $('nu-ic'), SO = $('nu-so'), out = $('nu-out'), stp = $('nu-steps'), ver = $('nu-verify'), dvt = $('nu-dev'), hist = $('nu-hist'), KEY = 'elecmetric.mmmr.mode.history', H = [], last = null, timer = 0;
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
    out.innerHTML = ''; ver.innerHTML = ''; dvt.innerHTML = '<p class="note">Enter data to see the frequency table.</p>'; last = null;
    stp.innerHTML = '<p class="note">Enter numbers to see the working.</p>'; $('nu-eq').textContent = '';
  }
  function opts() { return { type: D.value, ignoreCase: IC.checked, sort: SO.value }; }
  function gstr() { return D.value + '|' + (IC.checked ? '1' : '0') + '|' + SO.value; }
  function sync() { var c = D.value === 'cat'; $('nu-icw').hidden = !c; $('nu-hint').textContent = c ? 'Type or paste categories, separated by commas, semicolons or new lines. Spaces inside a category are kept, so open circuit is one category.' : 'Type or paste numbers, separated by commas, spaces, tabs or new lines. A column copied from Excel works as it is.'; V.placeholder = c ? 'e.g. open circuit, short circuit, open circuit' : 'e.g. 2, 3, 3, 4, 5'; }
  function render() {
    sync(); var r = M.runMode(V.value, opts());
    if (!r.ok) return fail(r);
    mark(V, ''); $('nu-err').textContent = ''; warn(r.notices);
    var u = r.type === 'cat' ? 'categor' : 'value'; $('nu-eq').textContent = r.count + (r.count === 1 ? ' observation' : ' observations') + ', ' + r.distinct + ' distinct ' + (r.type === 'cat' ? (r.distinct === 1 ? 'category' : 'categories') : (r.distinct === 1 ? 'value' : 'values')) + '.';
    var big = '<div class="qroot">' + esc(mn(r.headline)) + '</div>', sub = [r.clsText];
    if (r.cls !== 'none') sub.push('frequency ' + r.maxFreq + ' of ' + r.count + ' (' + r.maxPct + '%)' + (r.modes.length > 1 ? ' each' : ''));
    var rows = r.modes.length ? r.modes.map(function (m) { return '<tr class="cu"><td>' + (r.modes.length > 1 ? 'Mode' : 'Mode') + '</td><td class="r">' + esc(mn(m.t)) + cp(m.t, 'Copy ' + m.t) + '</td><td>' + esc(m.count + ' times, ' + m.pct + '%') + '</td></tr>'; }) : ['<tr><td>Mode</td><td class="r">none</td><td>' + flag('every value occurs once', false) + '</td></tr>'];
    rows.push('<tr><td>Observations</td><td class="r">' + r.count + '</td><td></td></tr><tr><td>Distinct</td><td class="r">' + r.distinct + '</td><td></td></tr><tr><td>Classification</td><td colspan="2">' + esc(r.clsText) + '</td></tr>');
    var tb = '<h3>Frequency table</h3>' + table([r.type === 'cat' ? 'Category' : 'Value', 'Frequency', '', 'Percent', 'Cumulative'], r.table.map(function (x) { return '<tr' + (x.isMode ? ' class="cu"' : '') + '><td class="r">' + esc(mn(x.t)) + (x.isMode ? ' ' + flag('mode', false) : '') + '</td><td class="r">' + x.count + '</td><td class="bw"><span class="bar" style="width:' + Math.max(2, Math.round(x.count / r.maxFreq * 100)) + '%"></span></td><td class="r">' + x.pct + '%</td><td class="r">' + x.cumPct + '%</td></tr>'; }), 'ns-ft') + (r.tableCapped ? '<p class="note">The first 200 of ' + r.tableTotal + ' rows are shown, and in the CSV.</p>' : '');
    out.innerHTML = '<div class="res"><div class="big">' + big + '</div><div class="sub">' + esc(sub.join(' \u00b7 ')) + '</div></div>' + (r.single ? '<p class="note">With one observation, that value is the mode.</p>' : '') + table(['Parameter', 'Result', ''], rows) + tb +
      '<div class="ns-act">' + cp(r.summary, 'Copy the results').replace('>Copy<', '>Copy results<') + '<button type="button" class="btn2" data-dl="txt">Save .txt</button><button type="button" class="btn2" data-dl="csv">Save .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (t) { return '<li>' + esc(mn(t)) + '</li>'; }).join('') + '</ol>';
    dvt.innerHTML = '<p class="note">The mode is a count of repeats, not a calculation on the values, so it is the one measure that also works for categories such as fault types. Numeric values are compared exactly and nothing is rounded.</p>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check below disagrees; do not use this result.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + esc(v.text) + ' ' + (v.ok ? '\u2713' : '\u2717') + '</li>'; }).join('') + '</ul>';
    var firstLine = V.value.trim().replace(/\s+/g, ' '), lab = (firstLine.length > 28 ? firstLine.slice(0, 28) + '\u2026' : firstLine) + ' \u2192 ' + r.headline.replace(/^Modes? = /, '');
    last = { v: V.value, g: gstr(), t: lab, text: r.summary, csv: r.csv };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, type, text) { var bl = new Blob([text], { type: type }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); }
  function setAll(x) { var g = String(x.g || 'num|1|value').split('|'); V.value = x.v; D.value = g[0] === 'cat' ? 'cat' : 'num'; IC.checked = g[1] !== '0'; SO.value = g[2] === 'freq' ? 'freq' : 'value'; render(); }
  $('nu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x); return; }
    if (b.dataset.ex) { setAll(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('mode.txt', 'text/plain', last.text + '\n'); else download('mode.csv', 'text/csv', last.csv); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { V.value = V.defaultValue; D.value = 'num'; IC.checked = true; SO.value = 'value'; render(); V.focus(); }
  });
  V.addEventListener('input', render); V.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { clearTimeout(timer); render(); if (last) push(last); } });
  D.addEventListener('change', function () { render(); }); IC.addEventListener('change', render); SO.addEventListener('change', render);
  loadH(); drawH(); render();
})();
