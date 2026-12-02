/* Elecmetric Root Calculator: page script for Mode 05 (Engineering Root Calculator). Inlined by tools/engroot_page.js after the Quad, NthRoot, RadSimp and EngRoot engines. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, E = window.EngRoot, PL = $('ns-pl'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.root.engineering.history';
  var H = [], last = null, timer = 0, tool = 'impedance';
  var DEFS = { impedance: { 'ns-z-r': '30', 'ns-z-x': '40', 'ns-z-u': 'Ω' }, rms: { 'ns-m-dir': 'peak', 'ns-m-v': '325', 'ns-m-u': 'V' }, vec2: { 'ns-v-x': '3', 'ns-v-y': '4', 'ns-v-z': '', 'ns-v-u': '' }, vec3: { 'ns-v-x': '1', 'ns-v-y': '2', 'ns-v-z': '2', 'ns-v-u': '' }, gm: { 'ns-g-list': '2 4 8', 'ns-g-u': '' }, power: { 'ns-p-find': 'current', 'ns-p-p': '100', 'ns-p-r': '25' }, volume: { 'ns-c-v': '27', 'ns-c-u': 'm' }, stdev: { 'ns-s-kind': 'population', 'ns-s-list': '2 4 4 4 5 5 7 9', 'ns-s-u': '' } };
  var FIELDS = { impedance: ['ns-z-r', 'ns-z-x', 'ns-z-u'], rms: ['ns-m-dir', 'ns-m-v', 'ns-m-u'], vec2: ['ns-v-x', 'ns-v-y', 'ns-v-u'], vec3: ['ns-v-x', 'ns-v-y', 'ns-v-z', 'ns-v-u'], gm: ['ns-g-list', 'ns-g-u'], power: ['ns-p-find', 'ns-p-p', 'ns-p-r'], volume: ['ns-c-v', 'ns-c-u'], stdev: ['ns-s-kind', 'ns-s-list', 'ns-s-u'] };
  var GROUP = { impedance: 'z', rms: 'm', vec2: 'v', vec3: 'v', gm: 'g', power: 'p', volume: 'c', stdev: 's' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d∛√(⁰¹²³⁴⁵⁶⁷⁸⁹])/g, '$1−'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function vals() { var o = {}; FIELDS[tool].forEach(function (id) { o[id] = $(id).value; }); return o; }
  function setVals(o) { FIELDS[tool].forEach(function (id) { if (o[id] !== undefined) $(id).value = o[id]; }); }
  function input() {
    var v = vals(), o = { tool: tool, places: PL.value };
    if (tool === 'impedance') { o.r = v['ns-z-r']; o.x = v['ns-z-x']; o.unit = v['ns-z-u']; }
    else if (tool === 'rms') { o.dir = v['ns-m-dir']; o[v['ns-m-dir'] === 'rms' ? 'rms' : 'peak'] = v['ns-m-v']; o.unit = v['ns-m-u']; }
    else if (tool === 'power') { o.find = v['ns-p-find']; o.p = v['ns-p-p']; o.r = v['ns-p-r']; }
    else if (tool === 'volume') { o.v = v['ns-c-v']; o.unit = v['ns-c-u']; }
    else if (tool === 'stdev') { o.kind = v['ns-s-kind']; o.list = v['ns-s-list']; o.unit = v['ns-s-u']; }
    else if (tool === 'gm') { o.list = v['ns-g-list']; o.unit = v['ns-g-u']; }
    else { o.x = v['ns-v-x']; o.y = v['ns-v-y']; if (tool === 'vec3') o.z = v['ns-v-z']; o.unit = v['ns-v-u']; }
    return o;
  }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.t === 'string' && FIELDS[x.t] && x.v && typeof x.v === 'object' && typeof x.p === 'string' && typeof x.e === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { var s = JSON.stringify([x.t, x.v, x.p]); if (H.length && JSON.stringify([H[0].t, H[0].v, H[0].p]) === s) return; H.unshift({ t: x.t, v: x.v, p: x.p, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function showTool(t) {
    tool = t; document.querySelectorAll('#ns [data-tool]').forEach(function (b) { var on = b.dataset.tool === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    document.querySelectorAll('#ns [data-for]').forEach(function (g) { g.hidden = g.dataset.for !== GROUP[t]; });
    $('ns-v-zwrap').hidden = t !== 'vec3'; $('ns-formula').textContent = { impedance: 'Z = √(R² + X²)', rms: 'V_rms = V_peak / √2', vec2: '|V| = √(Vx² + Vy²)', vec3: '|V| = √(Vx² + Vy² + Vz²)', gm: 'GM = ⁿ√(x₁ × x₂ × … × xₙ)', power: $('ns-p-find').value === 'voltage' ? 'V = √(P × R)' : 'I = √(P / R)', volume: 'a = ∛V', stdev: $('ns-s-kind').value === 'sample' ? 's = √(Σ(x − mean)² / (n − 1))' : 'σ = √(Σ(x − mean)² / n)' }[t];
  }
  function fail(r) {
    err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    document.querySelectorAll('#ns .ns-in').forEach(function (i) { i.classList.remove('bad'); i.setAttribute('aria-invalid', 'false'); });
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the values to see the working.</p>';
  }
  function render() {
    var r = E.solve(input());
    if (!r.ok) return fail(r);
    err.textContent = ''; err.classList.remove('ns-hint');
    var head = r.name + ' = ' + r.valueText, rows = r.rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(head)) + '</span>' + flag(r.perfect ? 'exact' : 'irrational', false) + cp(r.valueText, 'Copy the exact result') + '</div>' + (r.decimalExact ? '' : '<div class="sub">Decimal ' + esc(mn(r.valueSub)) + ' ' + cp(r.decimal, 'Copy the decimal', 'Copy decimal') + '</div>') + '</div>';
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Value', 'Note'], rows) + '<p class="note">' + esc(r.notes[0]) + '</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '✓ ' : '✗ ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { t: tool, v: vals(), p: PL.value, e: r.sentence, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated exactly in the browser by Elecmetric Root Calculator, Mode 05 (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'engineering-root.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.tool) { showTool(b.dataset.tool); setVals(DEFS[tool]); render(); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { showTool(x.t); setVals(x.v); PL.value = x.p; render(); } return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { setVals(DEFS[tool]); PL.value = '8'; render(); return; }
    if (b.dataset.act === 'clearall') { FIELDS[tool].forEach(function (id) { if (id !== 'ns-m-dir' && id !== 'ns-p-find' && id !== 'ns-s-kind') $(id).value = ''; }); render(); }
  });
  $('ns').addEventListener('input', function (e) { if (e.target.closest('.ns-in')) render(); });
  $('ns').addEventListener('change', function (e) { if (e.target.id === 'ns-pl' || e.target.id === 'ns-m-dir' || e.target.id === 'ns-p-find' || e.target.id === 'ns-s-kind') { showTool(tool); render(); } });
  $('ns').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { clearTimeout(timer); render(); if (last) push(last); } });
  loadH(); drawH(); showTool('impedance'); setVals(DEFS.impedance); render();
})();
