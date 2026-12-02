/* Elecmetric Scientific Notation Calculator: page script for Mode 04 (Significant Figures & Numerical Precision). Inlined by tools/sn_sig_page.js after SciNotation and SciSig. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SciSig, V = $('nu-v'), NI = $('nu-n'), MD = $('nu-mode'), ME = $('nu-method'), TR = $('nu-trail'), out = $('nu-out'), dig = $('nu-digits'), cmp = $('nu-compare'), mth = $('nu-methods'), stp = $('nu-steps'), ver = $('nu-verify'), hist = $('nu-hist'), KEY = 'elecmetric.sigfigs.history', H = [], last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[\s(=:])-(?=[\d.])/g, '$1\u2212').replace(/\^-(\d)/g, '^\u2212$1'); }
  function fmt(t) { return esc(mn(t)).replace(/10\^(\u2212?\d+)/g, '10<sup>$1</sup>'); }
  function note(t) { $('nu-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">Copy</button>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && ['v', 'n', 'm', 'e', 'r', 't'].every(function (k) { return typeof x[k] === 'string'; }); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten roundings appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.t) + '">' + esc(mn(x.t)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && ['v', 'n', 'm', 'e', 'r'].every(function (k) { return H[0][k] === x[k]; })) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(el, msg) { el.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', String(!!msg)); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function layout() { var dp = MD.value === 'dp'; $('nu-nl').textContent = dp ? 'Decimal places (negative rounds to tens, hundreds)' : 'Significant figures'; NI.min = dp ? '-100' : '1'; }
  function read() { return S.run({ v: V.value, mode: MD.value, n: NI.value, method: ME.value, trail: TR.value }); }
  function fail(r) {
    var e = r.errors || {}; mark(V, e.v); mark(NI, e.n);
    $('nu-err').textContent = r.empty ? '' : r.error; out.innerHTML = ''; dig.innerHTML = cmp.innerHTML = mth.innerHTML = ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter a number to see the working.</p>'; $('nu-eq').textContent = '';
  }
  function csv(r) { var q = function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }; return ['Item,Value'].concat(r.rows.filter(function (x) { return x.copy !== null; }).map(function (x) { return q(x.label) + ',' + q(x.copy); })).concat([q('Rounding error') + ',' + q(r.rounding.abs), q('Relative error') + ',' + q(r.rounding.rel), '', 'Significant figures,Rounded value,Absolute error,Relative error'].concat(r.compare.map(function (c) { return c.sig + ',' + q(c.decimal) + ',' + q(c.abs) + ',' + q(c.rel); }))).join('\n') + '\n'; }
  var CL = { sig: ['sig', 'significant'], lead: ['lead', 'not significant (leading zero)'], trail: ['trail', 'significant (trailing zero after the decimal point)'], amb: ['amb', 'trailing zero of a whole number: ambiguous'], zero: ['lead', 'zero'] };
  function digitsHtml(r) {
    var a = r.analysis, pt = a.digits.length ? '' : '';
    if (!a.digits.length) return '';
    var html = '', ip = 0;
    a.digits.forEach(function (d, i) { var cls = d.cls === 'amb' && r.trail === 'yes' ? 'sig' : d.cls; html += '<span class="dg dg-' + cls + '" title="' + esc(CL[d.cls][1]) + '">' + esc(d.c) + '</span>'; });
    var legend = '<p class="note dgl"><span class="dg dg-sig">1</span> significant <span class="dg dg-lead">0</span> leading zero (never significant) <span class="dg dg-trail">0</span> trailing zero after a decimal point (significant) <span class="dg dg-amb">0</span> trailing zero of a whole number (ambiguous)</p>';
    var info = a.zero ? 'Zero has no significant digits to count.' : 'Significant figures as typed: <b>' + (r.trail === 'yes' ? a.sigCountYes : a.sigCount) + '</b>' + (a.ambiguous ? ' <span class="note">(' + (r.trail === 'yes' ? 'trailing zeros counted by your setting' : 'trailing zeros not counted; ' + a.sigCountYes + ' if they are') + ')</span>' : '') + '. The last significant digit is in the 10<sup>' + esc(mn(String(a.lastPlace))) + '</sup> place, so the number is known to about \u00b1 ' + (a.zero ? '' : '5 \u00d7 10<sup>' + esc(mn(String(a.lastPlace - 1))) + '</sup>') + '.';
    return '<div class="dgs" aria-label="Digits of the number as typed, classified">' + html + '</div>' + legend + '<p>' + info + '</p>';
  }
  function render() {
    layout();
    var r = read();
    if (!r.ok) return fail(r);
    mark(V, ''); mark(NI, ''); $('nu-err').textContent = '';
    $('nu-eq').textContent = '';
    var rows = r.rows.map(function (x) {
      var val = x.text === null ? '<span class="note">not available</span>' : fmt(x.text);
      return '<tr' + (x.key === 'scientific' ? ' class="cu"' : '') + '><td>' + esc(x.label) + '</td><td class="r">' + val + (x.text === null ? '' : cp(x.copy, 'Copy ' + x.label)) + '</td><td>' + (x.key === 'exact' ? flag('held internally', false) : '') + '</td></tr>';
    });
    var f = r.facts;
    out.innerHTML = '<div class="res"><div class="big"><div class="qroot">' + fmt(r.headline) + '</div></div><div class="sub">' + (r.mode === 'sig' ? esc(r.n + ' significant figure' + (r.n === 1 ? '' : 's')) : esc(r.n + ' decimal place' + (Math.abs(r.n) === 1 ? '' : 's'))) + ' \u00b7 ' + esc(r.methodName) + '</div></div>' +
      r.notes.map(function (t) { return '<p class="note">' + fmt(t) + '</p>'; }).join('') + table(['Representation', 'Result', ''], rows) +
      '<div class="ns-facts"><span>Figures in the result: <b>' + f.sigFigsInResult + '</b></span><span>Decimal places: <b>' + f.decimalPlacesInResult + '</b></span><span>Last digit: <b>10<sup>' + esc(mn(String(f.unitOfLastDigit))) + '</sup>' + (f.unitName ? ' (' + esc(f.unitName) + ')' : '') + '</b></span></div>' +
      '<div class="pbox"><h3>Display versus internal precision</h3><p>The calculator keeps the exact value (' + fmt(r.rows[5].text) + ') and only the displayed result is rounded. The rounding error is <b>' + fmt(r.rounding.abs) + '</b>, a relative error of <b>' + fmt(r.rounding.rel) + '</b> (' + fmt(r.rounding.pct) + ' %). Round once, at the end: rounding at each step adds the errors.</p></div>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result').replace('>Copy<', '>Copy all<') + '<button type="button" class="btn2" data-dl="txt">Save .txt</button><button type="button" class="btn2" data-dl="csv">Save .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    dig.innerHTML = digitsHtml(r);
    cmp.innerHTML = r.zero ? '<p class="note">Zero is exact at every precision.</p>' : table(['Significant figures', 'Rounded value', 'Scientific notation', 'Absolute error', 'Relative error'], r.compare.map(function (c) { return '<tr' + (c.selected ? ' class="cu"' : '') + '><td>' + c.sig + (c.exact ? ' ' + flag('exact', false) : '') + '</td><td class="r">' + esc(c.decimal) + '</td><td>' + fmt(c.sci) + '</td><td>' + fmt(c.abs) + '</td><td>' + fmt(c.rel) + '</td></tr>'; }));
    mth.innerHTML = table(['Method', 'Result', 'Rule'], r.methods.map(function (m) { return '<tr' + (m.selected ? ' class="cu"' : '') + '><td>' + esc(m.name) + (m.selected ? ' ' + flag('chosen', false) : '') + '</td><td class="r">' + esc(mn(m.text)) + (!m.same ? ' ' + flag('differs', true) : '') + '</td><td>' + esc(m.note) + '</td></tr>'; }));
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + fmt(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + esc(v.text) + ' ' + (v.ok ? '\u2713' : '\u2717') + '</li>'; }).join('') + '</ul>';
    last = { v: V.value.trim(), n: NI.value, m: MD.value, e: ME.value, r: TR.value, t: V.value.trim() + ' \u2192 ' + r.headlineCopy + ' (' + (r.mode === 'sig' ? r.n + ' sf' : r.n + ' dp') + ')', text: r.summary, csv: csv(r) };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, type, text) { var bl = new Blob([text], { type: type }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); }
  function setAll(x) { V.value = x.v; NI.value = x.n; MD.value = x.m || 'sig'; ME.value = x.e || 'half-away'; TR.value = x.r || 'no'; render(); }
  function insert(t) { var s = V.selectionStart, e = V.selectionEnd; if (s === null || s === undefined) V.value += t; else { V.value = V.value.slice(0, s) + t + V.value.slice(e); V.selectionStart = V.selectionEnd = s + t.length; } render(); V.focus(); }
  $('nu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x); return; }
    if (b.dataset.ex) { setAll(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.key) { if (b.dataset.key === 'back') { V.value = V.value.slice(0, -1); render(); V.focus(); } else insert(b.dataset.key); return; }
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('significant-figures.txt', 'text/plain', last.text + '\n'); else download('significant-figures.csv', 'text/csv', last.csv); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { V.value = V.defaultValue; NI.value = NI.defaultValue; MD.value = 'sig'; ME.value = 'half-away'; TR.value = 'no'; render(); V.focus(); }
  });
  [V, NI].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  [MD, ME, TR].forEach(function (el) { el.addEventListener('change', render); });
  loadH(); drawH(); render();
})();
