/* Elecmetric Log Calculator: page script for Mode 05 (Engineering Logarithmic Calculator). Inlined by tools/eng_log_page.js after the EngLog engine.
   Four tabs share one result area: decibels, power and voltage levels, first-order filters, gain and loss chain. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, E = window.EngLog, U = E.UNITS, DP = $('nu-sig'), out = $('nu-out'), stp = $('nu-steps'), ver = $('nu-verify'), hist = $('nu-hist'), eqEl = $('nu-eq'), errEl = $('nu-err'), plotEl = $('nu-plot');
  var KEY = 'elecmetric.englog.history', H = [], last = null, timer = 0, tab = 'db', ORDER = ['db', 'level', 'filter', 'chain'];
  var MAP = {
    db: { kind: 'nu-dk', known: 'nu-dn', v1: 'nu-v1', v2: 'nu-v2', ratio: 'nu-ratio', db: 'nu-db', z1: 'nu-z1', z2: 'nu-z2' },
    level: { kind: 'nu-lk', unit: 'nu-lu', value: 'nu-lv', z: 'nu-lz' },
    filter: { ftype: 'nu-fty', resp: 'nu-fre', r: 'nu-fR', ru: 'nu-fRu', c: 'nu-fC', cu: 'nu-fCu', l: 'nu-fL', lu: 'nu-fLu', fc: 'nu-fF', fcu: 'nu-fFu', f: 'nu-ff', fu: 'nu-ffu' },
    chain: { unit: 'nu-cu', value: 'nu-cv', stages: 'nu-cs' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return E.mn(s); }
  function note(t) { $('nu-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function table(head, rows, cls) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function mark(id, msg) { var el = $(id); if (!el) return; el.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', String(!!msg)); }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && MAP[x.m] && x.f && typeof x.f === 'object' && typeof x.t === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.t) + '">' + esc(mn(x.t)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function push(x) { if (H.length && H[0].m === x.m && same(H[0].f, x.f)) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function fieldsOf(m) { var o = {}; Object.keys(MAP[m]).forEach(function (k) { o[k] = $(MAP[m][k]).value; }); return o; }
  function vals() { var o = fieldsOf(tab); o.mode = tab; o.sig = +DP.value; return o; }

  /* what each tab shows */
  function fillUnits() {
    var kind = $('nu-lk').value, T = kind === 'voltage' ? U.VU : U.PU, cur = $('nu-lu').value, keys = Object.keys(T);
    $('nu-lu').innerHTML = keys.map(function (k) { return '<option value="' + k + '">' + esc(T[k][0]) + '</option>'; }).join('');
    $('nu-lu').value = keys.indexOf(cur) >= 0 ? cur : (kind === 'voltage' ? 'dBuV' : 'dBm');
  }
  function show(id, on) { var el = $(id); if (el) el.hidden = !on; }
  function drawFields() {
    var k = $('nu-dk').value, kn = $('nu-dn').value, q = k === 'power' ? ['P', 'W'] : k === 'voltage' ? ['V', 'V'] : ['I', 'A'];
    $('nu-l-v1').textContent = 'Input ' + q[0] + '\u2081 (' + q[1] + ')'; $('nu-l-v2').textContent = 'Output ' + q[0] + '\u2082 (' + q[1] + ')'; $('nu-l-ratio').textContent = 'Ratio ' + q[0] + '\u2082 / ' + q[0] + '\u2081 (output \u00f7 input)';
    show('nu-f-v1', kn === 'values'); show('nu-f-v2', kn === 'values'); show('nu-f-ratio', kn === 'ratio'); show('nu-f-db', kn === 'db'); show('nu-f-z1', k !== 'power'); show('nu-f-z2', k !== 'power'); show('nu-z-note', k !== 'power');
    var ft = $('nu-fty').value; show('nu-f-R', ft !== 'fc'); show('nu-f-C', ft === 'rc'); show('nu-f-L', ft === 'rl'); show('nu-f-F', ft === 'fc');
    var lk = $('nu-lk').value; $('nu-lz-note').textContent = lk === 'power' ? 'The impedance links power to voltage. It does not change the dBm or dBW.' : 'The impedance links voltage to power. It does not change the dBV or dB\u00b5V.';
  }
  function setTab(t) {
    tab = t;
    ORDER.forEach(function (k) { var on = k === t; $('nu-tab-' + k).setAttribute('aria-selected', String(on)); $('nu-tab-' + k).tabIndex = on ? 0 : -1; $('nu-p-' + k).hidden = !on; });
    drawFields();
  }

  /* Bode charts: gain in dB and phase in degrees against frequency (log scale) */
  function bode(r) {
    if (!r.plot) { plotEl.innerHTML = ''; return; }
    var W = 640, Hh = 250, L = 58, R = 16, T = 14, B = 34, pw = W - L - R, ph = Hh - T - B, P = r.plot, x0 = Math.log10(P[0].f), x1 = Math.log10(P[P.length - 1].f);
    function chart(title, key, y0, y1, ticks, unit, op) {
      var X = function (f) { return L + (Math.log10(f) - x0) / (x1 - x0) * pw; }, Y = function (v) { return T + (y1 - Math.max(y0, Math.min(y1, v))) / (y1 - y0) * ph; }, s = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(title) + '" style="width:100%;height:auto;max-width:720px;display:block"><rect x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '" fill="none" stroke="currentColor" stroke-opacity=".35"/>';
      ticks.forEach(function (t) { var y = Y(t); s += '<line x1="' + L + '" x2="' + (L + pw) + '" y1="' + y + '" y2="' + y + '" stroke="currentColor" stroke-opacity=".12"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="currentColor">' + mn(t) + '</text>'; });
      for (var d = Math.ceil(x0 - 1e-9); d <= x1 + 1e-9; d++) { var xx = L + (d - x0) / (x1 - x0) * pw, f = Math.pow(10, d); s += '<line y1="' + T + '" y2="' + (T + ph) + '" x1="' + xx + '" x2="' + xx + '" stroke="currentColor" stroke-opacity=".12"/><text x="' + xx + '" y="' + (Hh - 16) + '" text-anchor="middle" font-size="11" fill="currentColor">' + esc(E.fmt(f, 3)) + '</text>'; }
      s += '<text x="' + (L + pw / 2) + '" y="' + (Hh - 2) + '" text-anchor="middle" font-size="11" fill="currentColor">Frequency (Hz, log scale)</text><text transform="translate(12 ' + (T + ph / 2) + ') rotate(-90)" text-anchor="middle" font-size="11" fill="currentColor">' + unit + '</text>';
      s += '<polyline fill="none" stroke="var(--gold, #c9a84c)" stroke-width="2.2" points="' + P.map(function (p) { return X(p.f).toFixed(1) + ',' + Y(p[key]).toFixed(1); }).join(' ') + '"/>';
      s += '<line x1="' + X(r.fc) + '" x2="' + X(r.fc) + '" y1="' + T + '" y2="' + (T + ph) + '" stroke="currentColor" stroke-dasharray="4 3" stroke-opacity=".6"/>';
      if (op.f >= P[0].f && op.f <= P[P.length - 1].f) s += '<circle cx="' + X(op.f) + '" cy="' + Y(op[key]) + '" r="5" fill="var(--num, #0a7)" stroke="#fff" stroke-width="1.5"/>';
      return s + '</svg>';
    }
    var o = E.point(r.hp, r.x), opt = { f: r.fc * r.x, db: o.db, phase: o.phase };
    plotEl.innerHTML = '<h3>Bode plot</h3><p class="note">The dashed line is the cutoff frequency; the dot is your operating frequency. The scale runs from fc/100 to 100\u00d7fc.</p>' + chart('Gain in decibels against frequency', 'db', -60, 3, [0, -10, -20, -30, -40, -50, -60], 'Gain (dB)', opt) + chart('Phase in degrees against frequency', 'phase', r.hp ? 0 : -90, r.hp ? 90 : 0, r.hp ? [0, 30, 45, 60, 90] : [0, -30, -45, -60, -90], 'Phase (\u00b0)', opt);
  }

  function fail(r) {
    var e = r.errors || {}, map = MAP[tab];
    Object.keys(map).forEach(function (k) { mark(map[k], e[k]); });
    errEl.textContent = r.empty ? '' : (r.error || '');
    eqEl.textContent = ''; out.innerHTML = ''; ver.innerHTML = ''; plotEl.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter values to see the working.</p>';
  }
  function render() {
    var v = vals(), r = E.run(v);
    if (!r.ok) return fail(r);
    Object.keys(MAP[tab]).forEach(function (k) { mark(MAP[tab][k], ''); }); errEl.textContent = ''; eqEl.textContent = mn(tab === 'level' && r.kind === 'power' && $('nu-lu').value === 'dBW' ? 'dBW = 10 \u00d7 log\u2081\u2080(P / 1 W)' : r.eq);
    var rows = r.rows.map(function (x) { return '<tr><td>' + esc(mn(x[0])) + '</td><td class="r">' + esc(mn(x[1])) + '</td><td>' + (x[2] ? flag(mn(x[2]), false) : '') + '</td></tr>'; });
    var hd = r.headline;
    if (tab === 'level' && r.kind === 'power' && $('nu-lu').value === 'dBW') { var pp = hd[1].split(' \u00b7 '); hd = [pp[0], hd[0] + (pp[1] ? ' \u00b7 ' + pp[1] : '')]; }
    var html = '<div class="res"><div class="big"><div class="qroot">' + esc(mn(hd[0])) + '</div></div><div class="sub">' + esc(mn(hd[1])) + ' \u00b7 ' + esc(mn(r.label)) + '</div></div>' + table(['Quantity', 'Result', ''], rows);
    r.tables.forEach(function (t) { html += '<h3>' + esc(t.title) + '</h3>' + table(t.head, t.rows.map(function (x) { return '<tr>' + x.map(function (c, i) { return '<td' + (i ? ' class="r"' : '') + '>' + esc(mn(c)) + '</td>'; }).join('') + '</tr>'; })); });
    html += '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    out.innerHTML = html; bode(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (x) { return '<li>' + esc(mn(x.text)) + ' ' + (x.ok ? '\u2713' : '\u2717') + '</li>'; }).join('') + '</ul>';
    last = { m: tab, f: fieldsOf(tab), t: r.label + ' \u2192 ' + r.headline[0], text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function setAll(m, f) {
    var cur = tab; setTab(m);
    if (m === 'level') { $('nu-lk').value = f.kind || 'power'; fillUnits(); }
    Object.keys(MAP[m]).forEach(function (k) { var el = $(MAP[m][k]); if (f[k] !== undefined) el.value = f[k]; });
    drawFields(); render();
  }
  $('nu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.tab) { setTab(b.dataset.tab); render(); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x.m, x.f); return; }
    if (b.dataset.ex) { var ex = JSON.parse(b.dataset.ex); setAll(ex.m, ex.f); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save' && last) { var bl = new Blob([last.text + '\n\nCalculated with Elecmetric Log Calculator, Mode 05 (Engineering Logarithmic)\n'], { type: 'text/plain' }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = 'engineering-log-result.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { Object.keys(MAP[tab]).forEach(function (k) { var el = $(MAP[tab][k]); el.value = el.defaultValue; if (el.tagName === 'SELECT') el.selectedIndex = Math.max(0, [].map.call(el.options, function (o) { return o.defaultSelected; }).indexOf(true)); }); DP.value = '6'; if (tab === 'level') fillUnits(); drawFields(); render(); }
  });
  $('nu-tabs').addEventListener('keydown', function (ev) {
    var i = ORDER.indexOf(tab);
    if (ev.key === 'ArrowRight') i = (i + 1) % ORDER.length; else if (ev.key === 'ArrowLeft') i = (ORDER.length + i - 1) % ORDER.length; else return;
    ev.preventDefault(); setTab(ORDER[i]); $('nu-tab-' + ORDER[i]).focus(); render();
  });
  ORDER.forEach(function (m) { Object.keys(MAP[m]).forEach(function (k) {
    var id = MAP[m][k], el = $(id); if (!el) return;
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { if (id === 'nu-lk') fillUnits(); drawFields(); render(); });
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && el.tagName !== 'TEXTAREA') { clearTimeout(timer); render(); if (last) push(last); } });
  }); });
  DP.addEventListener('change', render);
  fillUnits(); loadH(); drawH();
  /* a focused entry page (tools/db_pages.js) opens on one tab with its own starting values */
  if (window.NU_PRESET && MAP[window.NU_PRESET.m]) setAll(window.NU_PRESET.m, window.NU_PRESET.f); else { setTab('db'); render(); }
})();
