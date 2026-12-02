/* Elecmetric Scientific Notation Calculator: page script for Mode 02 (Scientific Arithmetic). Inlined by tools/sn_arith_page.js after the SciNotation and SciArith engines. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SciArith, A = $('nu-a'), B = $('nu-b'), OP = $('nu-op'), G = $('nu-sig'), out = $('nu-out'), stp = $('nu-steps'), ver = $('nu-verify'), hist = $('nu-hist'), KEY = 'elecmetric.sciarith.history', H = [], last = null, timer = 0;
  var ARITY = {}; S.OPS.forEach(function (o) { ARITY[o[0]] = o[3]; });
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[\s(=:])-(?=[\d.])/g, '$1\u2212').replace(/\^-(\d)/g, '^\u2212$1'); }
  function fmt(t) { return esc(mn(t)).replace(/10\^(\u2212?\d+)/g, '10<sup>$1</sup>'); }
  function note(t) { $('nu-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">Copy</button>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && ['a', 'b', 'o', 'g', 't'].every(function (k) { return typeof x[k] === 'string'; }) && ARITY[x.o]; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.t) + '">' + esc(mn(x.t)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && H[0].a === x.a && H[0].b === x.b && H[0].o === x.o && H[0].g === x.g) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(el, msg) { el.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', String(!!msg)); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function layout() {
    var o = OP.value, ar = ARITY[o];
    $('nu-bf').hidden = ar === 1;
    $('nu-bl').textContent = o === 'pow' ? 'Exponent n (whole number)' : 'Number B';
    B.placeholder = o === 'pow' ? 'e.g. 3' : 'e.g. 3e2';
    $('nu-al').textContent = ar === 1 || o === 'pow' ? 'Number A' : 'Number A';
  }
  function read() { return S.run({ op: OP.value, a: A.value, b: B.value, sig: G.value }); }
  function fail(r) {
    var e = r.errors || {}; mark(A, e.a); mark(B, e.b);
    $('nu-err').textContent = r.empty ? '' : r.error; out.innerHTML = ''; ver.innerHTML = ''; last = null;
    stp.innerHTML = '<p class="note">Enter the numbers to see the working.</p>'; $('nu-eq').textContent = '';
  }
  function csv(r) { var q = function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }; return ['Item,Value', q('Expression') + ',' + q(r.expression), q('Exact') + ',' + q(r.exact ? 'yes' : 'no, rounded')].concat(r.rows.filter(function (x) { return x.copy !== null; }).map(function (x) { return q(x.label) + ',' + q(x.copy); })).join('\n') + '\n'; }
  function render() {
    layout();
    var r = read();
    if (!r.ok) return fail(r);
    mark(A, ''); mark(B, ''); $('nu-err').textContent = '';
    $('nu-eq').innerHTML = fmt(r.expression + ' =');
    var rows = r.rows.map(function (x) {
      var val = x.text === null ? '<span class="note">not available</span>' : fmt(x.text) + (x.key === 'decimal' && x.grouped ? '<small>' + esc(x.grouped) + '</small>' : '');
      var extra = x.text === null ? (x.note ? flag(x.note.length > 60 ? 'out of range' : x.note, true) : '') : (x.key === 'prefix' && x.name ? flag(x.name, false) : '');
      return '<tr' + (x.key === 'scientific' ? ' class="cu"' : '') + '><td>' + esc(x.label) + '</td><td class="r">' + val + (x.text === null ? '' : cp(x.copy, 'Copy ' + x.label)) + '</td><td>' + extra + '</td></tr>';
    });
    out.innerHTML = '<div class="res"><div class="big"><div class="qroot">' + fmt(r.headline) + '</div></div><div class="sub">' + (r.exact ? flag('Exact', false) + ' no digits were lost' : flag('Rounded', true) + ' shown to ' + (r.sig === 'auto' ? '15' : esc(r.sig)) + ' significant figures') + '</div></div>' +
      r.notes.map(function (t) { return '<p class="note">' + fmt(t) + '</p>'; }).join('') + table(['Representation', 'Result', ''], rows) +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result').replace('>Copy<', '>Copy all<') + '<button type="button" class="btn2" data-act="chain">Use result as A</button><button type="button" class="btn2" data-dl="txt">Save .txt</button><button type="button" class="btn2" data-dl="csv">Save .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + fmt(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + esc(v.text) + ' ' + (v.ok ? '\u2713' : '\u2717') + '</li>'; }).join('') + '</ul>';
    var sc = r.rows[1].copy, chain = r.value.sign === 0 ? '0' : (r.value.sign < 0 ? '-' : '') + r.value.digits.charAt(0) + (r.value.digits.length > 1 ? '.' + r.value.digits.slice(1) : '') + 'e' + r.value.exp10;
    last = { a: A.value.trim(), b: B.value.trim(), o: OP.value, g: G.value, t: r.expression + ' = ' + r.headlineCopy, text: r.summary, csv: csv(r), chain: chain };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, type, text) { var bl = new Blob([text], { type: type }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); }
  function setAll(x) { A.value = x.a; B.value = x.b || ''; OP.value = x.o; G.value = x.g || 'auto'; render(); }
  var focusEl = A;
  [A, B].forEach(function (el) { el.addEventListener('focus', function () { focusEl = el; }); });
  function insert(t) { var el = focusEl.hidden || focusEl.offsetParent === null ? A : focusEl, s = el.selectionStart, e = el.selectionEnd; if (s === null || s === undefined) el.value += t; else { el.value = el.value.slice(0, s) + t + el.value.slice(e); el.selectionStart = el.selectionEnd = s + t.length; } render(); el.focus(); }
  $('nu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x); return; }
    if (b.dataset.ex) { setAll(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.key) { if (b.dataset.key === 'back') { var el = focusEl.offsetParent === null ? A : focusEl; el.value = el.value.slice(0, -1); render(); el.focus(); } else insert(b.dataset.key); return; }
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('scientific-arithmetic.txt', 'text/plain', last.text + '\n'); else download('scientific-arithmetic.csv', 'text/csv', last.csv); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'chain' && last) { A.value = last.chain; render(); A.focus(); return; }
    if (b.dataset.act === 'swap') { var t = A.value; A.value = B.value; B.value = t; render(); return; }
    if (b.dataset.act === 'reset') { A.value = A.defaultValue; B.value = B.defaultValue; OP.value = 'add'; G.value = 'auto'; render(); A.focus(); }
  });
  [A, B].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  OP.addEventListener('change', render); G.addEventListener('change', render);
  loadH(); drawH(); render();
})();
