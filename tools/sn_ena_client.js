/* Elecmetric Scientific Notation Calculator: page script for Mode 05 (Engineering Numerical Analysis). Inlined by tools/sn_ena_page.js after SciNotation, SciArith, SciEng and SciEna. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SciEna, TAB = $('nu-tab'), V = $('nu-v'), U = $('nu-unit'), Q = $('nu-quantity'), G = $('nu-sig'), FN = $('nu-fn'), IN = [$('nu-in1'), $('nu-in2'), $('nu-in3')], FG = $('nu-fsig'), out = $('nu-out'), lad = $('nu-ladder'), stp = $('nu-steps'), ver = $('nu-verify'), hist = $('nu-hist'), KEY = 'elecmetric.engnumanalysis.history', H = [], last = null, timer = 0, focusEl = V;
  var FNS = {}; S.FN.forEach(function (f) { FNS[f.id] = f; });
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[\s(=:\[])-(?=[\d.])/g, '$1\u2212').replace(/\^-(\d)/g, '^\u2212$1'); }
  function fmt(t) { return esc(mn(t)).replace(/10\^(\u2212?\d+)/g, '10<sup>$1</sup>'); }
  function note(t) { $('nu-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">Copy</button>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.t === 'string' && x.s && typeof x.s === 'object'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten results appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.t) + '">' + esc(mn(x.t)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(x.s)) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(el, msg) { if (!el) return; el.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', String(!!msg)); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function layout() {
    var calc = TAB.value === 'calc'; $('nu-pa').hidden = calc; $('nu-pc').hidden = !calc;
    if (calc) {
      var f = FNS[FN.value]; $('nu-formula').innerHTML = fmt(f.formula + ' \u2192 ' + f.out[1]);
      IN.forEach(function (el, i) { var inp = f.inputs[i], box = $('nu-ib' + (i + 1)); box.hidden = !inp; if (inp) { $('nu-l' + (i + 1)).textContent = inp[1] + ' (' + ({ voltage: 'V', current: 'A', resistance: '\u03a9', power: 'W', time: 's', capacitance: 'F', inductance: 'H', frequency: 'Hz', distance: 'm' }[inp[2]]) + ')'; } });
    }
  }
  function read() {
    if (TAB.value === 'calc') { var f = FNS[FN.value], vals = {}; f.inputs.forEach(function (inp, i) { vals[inp[0]] = IN[i].value; }); return S.calculate({ fn: FN.value, values: vals, sig: FG.value }); }
    return S.analyse({ v: V.value, unit: U.value, quantity: Q.value, sig: G.value });
  }
  function state() { return TAB.value === 'calc' ? { tab: 'calc', fn: FN.value, in1: IN[0].value, in2: IN[1].value, in3: IN[2].value, sig: FG.value } : { tab: 'analysis', v: V.value, unit: U.value, quantity: Q.value, sig: G.value }; }
  function fail(r) {
    var e = r.errors || {}; mark(V, e.v); mark(U, e.unit || e.quantity);
    var f = FNS[FN.value]; IN.forEach(function (el, i) { mark(el, f && f.inputs[i] && (e[f.inputs[i][0]] || (e.calc && i === 0) ) ? 1 : 0); });
    $('nu-err').textContent = r.empty ? '' : r.error; out.innerHTML = ''; lad.innerHTML = '<p class="note">Enter a quantity to see it in every unit of its kind.</p>'; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter values to see the working.</p>'; $('nu-eq').textContent = '';
  }
  function csv(r) { var q = function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }; return ['Item,Value'].concat(r.rows.filter(function (x) { return x.copy !== null; }).map(function (x) { return q(x.label) + ',' + q(x.copy); })).concat(r.ladder.length ? ['', 'Unit,Value,Exact'].concat(r.ladder.map(function (l) { return q(l.unit) + ',' + q(l.sci) + ',' + (l.exact ? 'yes' : 'rounded'); })) : []).join('\n') + '\n'; }
  function render() {
    layout();
    var r = read();
    if (!r.ok) return fail(r);
    mark(V, ''); mark(U, ''); IN.forEach(function (el) { mark(el, ''); }); $('nu-err').textContent = '';
    $('nu-eq').innerHTML = r.part === 'calc' ? fmt(r.name + ': ' + r.formula) : (r.quantityName ? esc(r.quantityName) : '');
    var rows = r.rows.map(function (x) {
      var val = x.text === null ? '<span class="note">not available</span>' : fmt(x.text) + (x.key === 'decimal' && x.grouped ? '<small>' + esc(x.grouped) + '</small>' : '');
      var extra = x.text === null ? (x.note ? flag(x.note.length > 60 ? 'no prefix' : x.note, true) : '') : (x.key === 'prefix' && x.name ? flag(x.name, false) : x.key === 'engineering' ? flag('exponent multiple of 3', false) : '');
      return '<tr' + (x.key === 'engineering' ? ' class="cu"' : '') + '><td>' + esc(x.label) + '</td><td class="r">' + val + (x.text === null ? '' : cp(x.copy, 'Copy ' + x.label)) + '</td><td>' + extra + '</td></tr>';
    });
    out.innerHTML = '<div class="res"><div class="big"><div class="qroot">' + fmt(r.headline) + '</div></div><div class="sub">' + (r.prefixText ? fmt(r.prefixText) : '') + (r.part === 'calc' ? ' \u00b7 ' + (r.exact ? 'exact' : 'rounded') : '') + '</div></div>' +
      r.notes.map(function (t) { return '<p class="note">' + fmt(t) + '</p>'; }).join('') + table(['Representation', 'Result', ''], rows) +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result').replace('>Copy<', '>Copy all<') + '<button type="button" class="btn2" data-dl="txt">Save .txt</button><button type="button" class="btn2" data-dl="csv">Save .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    lad.innerHTML = r.ladder.length ? '<p class="note">' + esc(r.quantityName) + ' in every common unit. Rows from 1 to 999 are marked as readable.</p>' + table(['Unit', 'Value', ''], r.ladder.map(function (l) { return '<tr' + (l.readable ? ' class="cu"' : '') + '><td>' + esc(l.unit) + '</td><td class="r">' + fmt(l.text) + '</td><td>' + (l.readable ? flag('1\u2013999', false) : '') + (l.exact ? '' : ' ' + flag('rounded', true)) + '</td></tr>'; })) : '<p class="note">No unit ladder: ' + (TAB.value === 'calc' ? 'this result has no ladder.' : 'give a unit of a known quantity (\u03a9, F, H, Hz, W, J, Wh, A, C, Ah, V, s, V/m) or choose a quantity.') + '</p>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + fmt(s) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + esc(v.text) + ' ' + (v.ok ? '\u2713' : '\u2717') + '</li>'; }).join('') + '</ul>';
    var st = state(), label = r.part === 'calc' ? r.formula + ' \u2192 ' + r.headlineCopy : V.value.trim() + (U.value.trim() ? ' ' + U.value.trim() : '') + ' \u2192 ' + r.headlineCopy;
    last = { s: st, t: label, text: r.summary, csv: csv(r) };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, type, text) { var bl = new Blob([text], { type: type }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); }
  function setAll(s) {
    TAB.value = s.tab === 'calc' ? 'calc' : 'analysis';
    if (s.tab === 'calc') { FN.value = s.fn; IN[0].value = s.in1 || ''; IN[1].value = s.in2 || ''; IN[2].value = s.in3 || ''; FG.value = s.sig || 'auto'; }
    else { V.value = s.v || ''; U.value = s.unit || ''; Q.value = s.quantity || 'auto'; G.value = s.sig || 'full'; }
    render();
  }
  function insert(t) { var el = focusEl, s = el.selectionStart, e = el.selectionEnd; if (s === null || s === undefined) el.value += t; else { el.value = el.value.slice(0, s) + t + el.value.slice(e); el.selectionStart = el.selectionEnd = s + t.length; } render(); el.focus(); }
  [V, U].concat(IN).forEach(function (el) { el.addEventListener('focus', function () { focusEl = el; }); });
  $('nu').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x.s); return; }
    if (b.dataset.ex) { setAll(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.key) { if (b.dataset.key === 'back') { focusEl.value = focusEl.value.slice(0, -1); render(); focusEl.focus(); } else insert(b.dataset.key); return; }
    if (b.dataset.dl && last) { if (b.dataset.dl === 'txt') download('engineering-numerical-analysis.txt', 'text/plain', last.text + '\n'); else download('engineering-numerical-analysis.csv', 'text/csv', last.csv); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { V.value = V.defaultValue; U.value = ''; Q.value = 'auto'; G.value = 'full'; FN.value = 'ohm-v'; IN[0].value = IN[0].defaultValue; IN[1].value = IN[1].defaultValue; IN[2].value = ''; FG.value = 'auto'; render(); }
  });
  [V, U].concat(IN).forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  [TAB, Q, G, FN, FG].forEach(function (el) { el.addEventListener('change', function () { if (el === FN) { var f = FNS[FN.value]; var d = DEFAULTS[FN.value]; IN.forEach(function (i, k) { i.value = d && d[k] ? d[k] : ''; i.placeholder = 'e.g. ' + (d && d[k] ? d[k] : '1'); }); } render(); }); });
  var DEFAULTS = JSON.parse($('nu-defaults').textContent);
  loadH(); drawH(); render();
})();
