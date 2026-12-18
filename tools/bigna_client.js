/* Elecmetric Big Number Calculator: page script for Mode 05 (Numerical Analysis). Inlined by tools/bigna_page.js after tools/bigdec_engine.js and tools/bigna_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, G = window.BIGD, N5 = window.BIGA, A = $('ns-a'), B = $('ns-b'), U = $('ns-unit'), SG = $('ns-sig'), MD = $('ns-mode'), BT = $('ns-bits'), GR = $('ns-group'), opsBox = $('ns-ops'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.bigna.history';
  var H = [], last = null, timer = 0, op = 'analyse', DEF = { a: '4700000', b: '', unit: '\u03a9', op: 'analyse' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d.])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.a === 'string' && typeof x.b === 'string' && typeof x.unit === 'string' && typeof x.op === 'string' && typeof x.e === 'string' && N5.OPS[x.op]; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten analyses appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function key(x) { return [x.op, x.a, x.b, x.unit, x.sig, x.m, x.bits].join('|'); }
  function snap() { return { a: last.a, b: last.b, unit: last.unit, op: last.op, sig: last.sig, m: last.m, bits: last.bits, e: last.e }; }
  function push(x) { if (H.length && key(H[0]) === key(x)) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function sep() { return GR.value === 'comma' ? ',' : GR.value === 'space' ? '\u202f' : ''; }
  function shown(s) { var p = sep(); return mn(p && /^-?\d+(\.\d*)?$/.test(s) ? G.group(s, p) : s); }
  function short(s) { s = String(s); return s.length > 30 ? s.slice(0, 14) + '\u2026' + s.slice(-12) : s; }
  function bigBox(label, val, flags, copyLabel, copyVal) {
    var long = val.replace(/[-.]/g, '').length > 28;
    return '<div class="res"><p class="eh">' + esc(label) + ' ' + flags + '</p><div class="bigbox' + (long ? ' lg' : '') + '" tabindex="0" role="region" aria-label="' + esc(label) + ', scrollable">' + esc(shown(val)) + '</div>' + cp(copyVal || val, copyLabel || 'Copy', 'Copy') + '</div>';
  }
  function setOp(o, silent) {
    op = o; Array.prototype.forEach.call(opsBox.querySelectorAll('button'), function (b) { var on = b.dataset.op === op; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); });
    $('ns-bwrap').hidden = op !== 'compare'; $('ns-bitswrap').hidden = op !== 'repr'; $('ns-unitwrap').hidden = op === 'repr'; $('ns-sigwrap').hidden = op === 'repr'; $('ns-modewrap').hidden = op === 'repr';
    if (!silent) render();
  }
  function preview() {
    var a = A.value.trim() || 'A', b = B.value.trim() || 'B', u = U.value.trim();
    $('ns-q').textContent = mn(op === 'analyse' ? 'Analyse ' + short(a) + (u ? ' ' + u : '') : op === 'repr' ? 'Binary, hex and floating point of ' + short(a) : 'Compare ' + short(a) + ' and ' + short(b));
  }
  function mark(el, on) { el.classList.toggle('bad', on); el.setAttribute('aria-invalid', String(on)); }
  function fail(r) {
    var e = r.error || '', bad = !r.empty;
    mark(A, bad && /Number A/.test(e)); mark(B, bad && /Number B/.test(e)); mark(U, bad && /unit/i.test(e)); mark(SG, bad && /Significant/.test(e)); mark(BT, bad && /Fraction bits/.test(e));
    err.textContent = e; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter a number to see the working.</p>'; preview();
  }
  function workHtml(r) {
    return r.steps.map(function (s) {
      var h = '<h3 class="rh">' + esc(s.title) + '</h3>' + s.lines.map(function (l) { return '<p class="note" style="margin:4px 0">' + esc(mn(l)) + '</p>'; }).join('');
      if (s.table) h += table(s.table.head, s.table.rows.map(function (rw) { return '<tr>' + rw.map(function (c, i) { return td(c, i === 0 ? '' : 'r'); }).join('') + '</tr>'; }));
      return h;
    }).join('');
  }
  function render() {
    var r = N5.solve({ a: A.value, b: B.value, unit: U.value, op: op, sig: SG.value, mode: MD.value, bits: BT.value });
    if (!r.ok) return fail(r);
    [A, B, U, SG, BT].forEach(function (el) { mark(el, false); }); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var html = '', fl = (r.flags || []).map(function (f) { return flag(f.t, f.hot); }).join(' ');
    html += bigBox(r.mainLabel, r.result, fl, 'Copy the result', r.result);
    if (op === 'analyse' && U.value.trim()) html += '<p class="note"><b>Units stay separate from the number.</b> The unit \u201c' + esc(U.value.trim()) + '\u201d is shown next to the number and never changes it. The number alone does not say what is being measured.</p>';
    if (op === 'repr' && r.extra && r.extra.double && !r.extra.double.exact && r.extra.double.kind === 'finite') html += '<p class="note">This decimal cannot be stored exactly in binary floating point. The stored value and the error are in the table. This calculator itself keeps the exact decimal.</p>';
    html += '<p class="sub" style="font:500 14px var(--mono);color:var(--muted);overflow-wrap:anywhere">' + esc(mn(r.sentence)) + '</p>';
    if (r.notes.length) html += '<p class="note">' + r.notes.map(esc).join(' ') + '</p>';
    html += table(['Quantity', 'Value', 'Note'], r.rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; }));
    html += '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="csv">Save as .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    out.innerHTML = html; stp.innerHTML = workHtml(r);
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { a: A.value.trim(), b: B.value.trim(), unit: U.value.trim(), op: op, sig: SG.value, m: MD.value, bits: BT.value.trim(), e: r.sentence, text: r.summary, csv: r.csv };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(snap()); }, 1500);
  }
  function dl(name, type, text) { var b = new Blob([text], { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function setAll(a, b, unit, o, sig, m, bits) { A.value = a; B.value = b || ''; U.value = unit || ''; if (sig) SG.value = sig; if (m && G.MODES[m]) MD.value = m; if (bits !== undefined && bits !== '') BT.value = bits; setOp(o, true); render(); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.op) { setOp(b.dataset.op); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x.a, x.b, x.unit, x.op, x.sig, x.m, x.bits); return; }
    if (b.dataset.ex) { var p = b.dataset.ex.split('|'); setAll(p[0], p[2], p[3], p[1]); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save' && last) { dl('big-number-analysis.txt', 'text/plain;charset=utf-8', last.text + '\n\nCalculated exactly in the browser by Elecmetric Numerical Analysis Calculator (' + location.href.split('#')[0] + ').\n'); return; }
    if (b.dataset.act === 'csv' && last) { dl('big-number-analysis.csv', 'text/csv;charset=utf-8', last.csv + '\r\n'); return; }
    if (b.dataset.act === 'swap') { var t = A.value; A.value = B.value; B.value = t; render(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { A.value = ''; B.value = ''; U.value = ''; render(); A.focus(); return; }
    if (b.dataset.act === 'reset') { SG.value = '10'; MD.value = 'half-up'; BT.value = '32'; GR.value = 'comma'; setAll(DEF.a, DEF.b, DEF.unit, DEF.op); A.focus(); }
  });
  [A, B, U, BT].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); clearTimeout(timer); render(); if (last) push(snap()); } }); });
  [SG, MD, GR].forEach(function (el) { el.addEventListener('change', render); });
  loadH(); drawH(); A.value = DEF.a; U.value = DEF.unit; BT.value = '32'; setOp(DEF.op, true); render();
})();
