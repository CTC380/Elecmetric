/* Elecmetric Scientific Notation Calculator: page script for Mode 03 (Engineering Notation Converter). Inlined by tools/sn_eng_page.js after SciNotation and SciEng. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SciEng, V = $('nu-v'), U = $('nu-unit'), G = $('nu-sig'), TG = $('nu-target'), RG = $('nu-range'), out = $('nu-out'), lad = $('nu-ladder'), stp = $('nu-steps'), ver = $('nu-verify'), hist = $('nu-hist'), KEY = 'elecmetric.engnotation.history', H = [], last = null, timer = 0, focusEl = V;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[\s(=:])-(?=[\d.])/g, '$1\u2212').replace(/\^-(\d)/g, '^\u2212$1'); }
  function fmt(t) { return esc(mn(t)).replace(/10\^(\u2212?\d+)/g, '10<sup>$1</sup>'); }
  function note(t) { $('nu-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">Copy</button>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && ['v', 'u', 'g', 'tg', 't'].every(function (k) { return typeof x[k] === 'string'; }); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten conversions appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.t) + '">' + esc(mn(x.t)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && H[0].v === x.v && H[0].u === x.u && H[0].g === x.g && H[0].tg === x.tg) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(el, msg) { el.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', String(!!msg)); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function read() { return S.run({ v: V.value, unit: U.value, sig: G.value, target: TG.value, range: RG.value }); }
  function fail(r) {
    var e = r.errors || {}; mark(V, e.v); mark(U, e.unit);
    $('nu-err').textContent = r.empty ? '' : r.error; out.innerHTML = ''; lad.innerHTML = '<p class="note">Enter a number to see it in every prefix.</p>'; ver.innerHTML = ''; last = null;
    stp.innerHTML = '<p class="note">Enter a number to see the working.</p>'; $('nu-eq').textContent = '';
  }
  function csv(r) { var q = function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }; return ['Item,Value'].concat(r.rows.filter(function (x) { return x.copy !== null; }).map(function (x) { return q(x.label) + ',' + q(x.copy); })).concat(['Prefix,Symbol,Power of ten,Value'].concat(r.ladder.map(function (x) { return q(x.name) + ',' + q(x.sym) + ',' + x.exp + ',' + q(x.textFull); }))).join('\n') + '\n'; }
  function render() {
    var r = read();
    if (!r.ok) return fail(r);
    mark(V, ''); mark(U, ''); $('nu-err').textContent = '';
    $('nu-eq').innerHTML = r.typedPrefix !== 0 ? fmt('Read as ' + r.rows[2].text + '.') : '';
    var rows = r.rows.map(function (x) {
      var val = x.text === null ? '<span class="note">not available</span>' : fmt(x.text) + (x.key === 'decimal' && x.grouped ? '<small>' + esc(x.grouped) + '</small>' : '');
      var extra = x.text === null ? (x.note ? flag(x.note.length > 60 ? 'no prefix' : x.note, true) : '') : (x.key === 'prefix' && x.name ? flag(x.name, false) : x.key === 'engineering' ? flag('exponent multiple of 3', false) : '');
      return '<tr' + (x.key === 'engineering' ? ' class="cu"' : '') + '><td>' + esc(x.label) + '</td><td class="r">' + val + (x.text === null ? '' : cp(x.copy, 'Copy ' + x.label)) + '</td><td>' + extra + '</td></tr>';
    });
    out.innerHTML = '<div class="res"><div class="big"><div class="qroot">' + fmt(r.headline) + '</div></div><div class="sub">' + (r.prefixText ? fmt(r.prefixText) + (r.prefixName ? ' \u00b7 ' + esc(r.prefixName) : '') : 'no SI prefix at this size') + '</div></div>' +
      r.notes.map(function (t) { return '<p class="note">' + fmt(t) + '</p>'; }).join('') + table(['Representation', 'Result', ''], rows) +
      '<div class="ns-act">' + cp(r.summary, 'Copy every representation').replace('>Copy<', '>Copy all<') + '<button type="button" class="btn2" data-dl="txt">Save .txt</button><button type="button" class="btn2" data-dl="csv">Save .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    lad.innerHTML = r.zero ? '<p class="note">Zero is 0 in every prefix.</p>' : table(['Prefix', 'Symbol', 'Power', 'Value'], r.ladder.map(function (x) { return '<tr' + (x.eng ? ' class="cu"' : '') + '><td>' + esc(x.name) + '</td><td>' + esc(x.sym || '\u2013') + '</td><td>' + fmt('10^' + x.exp) + '</td><td class="r">' + fmt(x.textFull) + (x.eng ? ' ' + flag('engineering', false) : '') + '</td></tr>'; }));
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + fmt(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + esc(v.text) + ' ' + (v.ok ? '\u2713' : '\u2717') + '</li>'; }).join('') + '</ul>';
    last = { v: V.value.trim(), u: U.value.trim(), g: G.value, tg: TG.value, t: (V.value.trim() + (U.value.trim() ? ' ' + U.value.trim() : '')) + ' \u2192 ' + r.headlineCopy, text: r.summary, csv: csv(r) };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, type, text) { var bl = new Blob([text], { type: type }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); }
  function setAll(x) { V.value = x.v; U.value = x.u || ''; G.value = x.g || 'full'; TG.value = x.tg || 'auto'; render(); }
  function insert(t) { var el = focusEl, s = el.selectionStart, e = el.selectionEnd; if (s === null || s === undefined) el.value += t; else { el.value = el.value.slice(0, s) + t + el.value.slice(e); el.selectionStart = el.selectionEnd = s + t.length; } render(); el.focus(); }
  [V, U].forEach(function (el) { el.addEventListener('focus', function () { focusEl = el; }); });
  $('nu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x); return; }
    if (b.dataset.ex) { setAll(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.key) { if (b.dataset.key === 'back') { focusEl.value = focusEl.value.slice(0, -1); render(); focusEl.focus(); } else insert(b.dataset.key); return; }
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('engineering-notation.txt', 'text/plain', last.text + '\n'); else download('engineering-notation.csv', 'text/csv', last.csv); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { V.value = V.defaultValue; U.value = ''; G.value = 'full'; TG.value = 'auto'; RG.value = 'common'; render(); V.focus(); }
  });
  [V, U].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  [G, TG, RG].forEach(function (el) { el.addEventListener('change', render); });
  loadH(); drawH(); render();
})();
