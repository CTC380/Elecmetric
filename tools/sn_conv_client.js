/* Elecmetric Scientific Notation Calculator: page script for Mode 01 (Scientific Notation Converter). Inlined by tools/sn_conv_page.js after the SciNotation engine. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SciNotation, V = $('nu-v'), U = $('nu-unit'), G = $('nu-sig'), out = $('nu-out'), stp = $('nu-steps'), ver = $('nu-verify'), hist = $('nu-hist'), KEY = 'elecmetric.scinotation.history', H = [], last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[\s(=:])-(?=[\d.])/g, '$1\u2212').replace(/\^-(\d)/g, '^\u2212$1'); }
  /* a text with 10^n written with a superscript: 1.5 x 10^6 becomes 1.5 x 10<sup>6</sup> */
  function fmt(t) { return esc(mn(t)).replace(/10\^(\u2212?\d+)/g, '10<sup>$1</sup>'); }
  function note(t) { $('nu-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">Copy</button>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.v === 'string' && typeof x.u === 'string' && typeof x.g === 'string' && typeof x.t === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten conversions appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.t) + '">' + esc(mn(x.t)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && H[0].v === x.v && H[0].u === x.u && H[0].g === x.g) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(el, msg) { el.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', String(!!msg)); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function read() { return S.run({ v: V.value, unit: U.value, sig: G.value }); }
  function fail(r) {
    var e = r.errors || {}; mark(V, e.v); mark(U, e.unit);
    $('nu-err').textContent = r.empty ? '' : r.error; out.innerHTML = ''; ver.innerHTML = ''; last = null;
    stp.innerHTML = '<p class="note">Enter a number to see the working.</p>'; $('nu-eq').textContent = '';
  }
  function csv(r) {
    var q = function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; };
    return ['Representation,Result'].concat(r.rows.filter(function (x) { return x.copy !== null; }).map(function (x) { return q(x.label) + ',' + q(x.copy); })).join('\n') + '\n';
  }
  function render() {
    var r = read();
    if (!r.ok) return fail(r);
    mark(V, ''); mark(U, ''); $('nu-err').textContent = '';
    $('nu-eq').textContent = 'Read as a ' + r.kindText + '.';
    var rows = r.rows.map(function (x) {
      var val = x.text === null ? '<span class="note">not available</span>' : fmt(x.text) + (x.key === 'decimal' && x.grouped ? '<small>' + esc(x.grouped) + '</small>' : '');
      var extra = x.text === null ? (x.note ? flag(x.note.length > 60 ? 'out of range' : x.note, true) : '') : (x.key === 'prefix' && x.name ? flag(x.name, false) : x.key === 'engineering' ? flag('exponent multiple of 3', false) : '');
      return '<tr' + (x.key === 'scientific' ? ' class="cu"' : '') + '><td>' + esc(x.label) + '</td><td class="r">' + val + (x.text === null ? '' : cp(x.copy, 'Copy ' + x.label)) + '</td><td>' + extra + '</td></tr>';
    });
    var big = '<div class="qroot">' + fmt(r.headline) + '</div>';
    out.innerHTML = '<div class="res"><div class="big">' + big + '</div><div class="sub">' + esc(r.rounded ? 'Rounded to ' + r.sig + ' significant figures' : r.sig === 'full' ? 'Full precision (exact)' : r.sig + ' significant figures') + '</div></div>' +
      (r.notes.length ? r.notes.map(function (t) { return '<p class="note">' + fmt(t) + '</p>'; }).join('') : '') +
      table(['Representation', 'Result', ''], rows) +
      '<div class="ns-facts"><span>Significant figures typed: <b>' + (r.facts.zero ? '0' : (r.facts.ambiguousSig ? esc(String(r.facts.sigTyped)) + ' (trailing zeros ambiguous)' : esc(String(r.facts.sigTyped)))) + '</b></span><span>Order of magnitude: <b>' + (r.facts.zero ? 'none (zero)' : '10<sup>' + esc(mn(String(r.facts.orderOfMagnitude))) + '</sup>') + '</b></span></div>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy every representation').replace('>Copy<', '>Copy all<') + '<button type="button" class="btn2" data-dl="txt">Save .txt</button><button type="button" class="btn2" data-dl="csv">Save .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + fmt(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + esc(v.text) + ' ' + (v.ok ? '\u2713' : '\u2717') + '</li>'; }).join('') + '</ul>';
    last = { v: V.value.trim(), u: U.value.trim(), g: G.value, t: V.value.trim() + (U.value.trim() ? ' ' + U.value.trim() : '') + ' \u2192 ' + r.headlineCopy, text: r.summary, csv: csv(r), json: JSON.stringify({ input: V.value.trim(), unit: r.unit, significantFigures: r.sig, scientific: r.rows[1].copy, eNotation: r.rows[2].copy, engineering: r.rows[3].copy, decimal: r.rows[0].copy, siPrefix: r.rows[4].copy, source: 'Elecmetric Scientific Notation Calculator, Mode 01' }, null, 2) };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, type, text) { var bl = new Blob([text], { type: type }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); }
  function setAll(x) { V.value = x.v; U.value = x.u || ''; G.value = x.g || 'full'; render(); }
  function insert(t) { var s = V.selectionStart, e = V.selectionEnd; if (s === null || s === undefined) { V.value += t; } else { V.value = V.value.slice(0, s) + t + V.value.slice(e); V.selectionStart = V.selectionEnd = s + t.length; } render(); V.focus(); }
  $('nu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x); return; }
    if (b.dataset.ex) { setAll(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.key) { if (b.dataset.key === 'back') { V.value = V.value.slice(0, -1); render(); V.focus(); } else insert(b.dataset.key); return; }
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('scientific-notation.txt', 'text/plain', last.text + '\n'); else download('scientific-notation.csv', 'text/csv', last.csv); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { V.value = V.defaultValue; U.value = ''; G.value = 'full'; render(); V.focus(); }
  });
  [V, U].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  G.addEventListener('change', render);
  loadH(); drawH(); render();
})();
