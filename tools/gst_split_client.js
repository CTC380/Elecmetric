/* Elecmetric GST Calculator: page script for Mode 03 (CGST, SGST, UTGST & IGST). Inlined by tools/gst_split_page.js after gst_engine.js and gst_rates.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, G = GstEngine, X = $('ns-x'), CU = $('ns-c'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), hist = $('ns-hist'), KEY = 'elecmetric.gst.split.history';
  var H = [], last = null, timer = 0, rate = '18', kind = 'add', supply = 'intra';
  var LAB = { add: 'Taxable amount (\u20B9, before GST)', incl: 'GST-inclusive amount (\u20B9, final price)' }, DEF = { add: '10000', incl: '11800' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, w) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (w || 'Copy') + '</button>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && LAB[x.s.k] && typeof x.s.a === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(e, s) { if (H.length && H[0].e === e) return; H.unshift({ e: e, s: s }); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function curRate() { return (rate === 'custom' ? CU.value : rate).trim().replace(/%$/, ''); }
  function setRate(r) { rate = r; Array.prototype.forEach.call(document.querySelectorAll('[data-rate]'), function (b) { var on = b.dataset.rate === r; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }); $('ns-cw').hidden = r !== 'custom'; }
  function setSupply() { Array.prototype.forEach.call(document.querySelectorAll('[data-s]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.s === supply)); b.classList.toggle('on', b.dataset.s === supply); }); }
  function setKind() { Array.prototype.forEach.call(document.querySelectorAll('[data-k]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === kind)); b.classList.toggle('on', b.dataset.k === kind); }); $('ns-lx').textContent = LAB[kind]; X.placeholder = DEF[kind]; }
  function question() { var a = X.value.trim().replace(/^\u20B9\s*/, ''), r = curRate();
    var w = supply === 'inter' ? ' (inter-state)' : supply === 'ut' ? ' (within a union territory)' : ' (within a state)';
    return kind === 'add' ? 'What are the tax heads on ' + (a ? '\u20B9' + a : 'the amount') + ' plus ' + (r ? r + '%' : 'GST') + ' GST' + w + '?' : 'What are the taxable value and tax heads in ' + (a ? '\u20B9' + a : 'the amount') + ' including ' + (r ? r + '%' : 'GST') + ' GST' + w + '?'; }
  function mark(a, c) { X.classList.toggle('bad', a); X.setAttribute('aria-invalid', String(a)); CU.classList.toggle('bad', c); CU.setAttribute('aria-invalid', String(c)); }
  function run() { return G.calcSplit({ kind: kind, supply: supply, amount: X.value, rate: curRate() }); }
  function plain(r) {
    var L = [$('ns-q').textContent, r.sentence, '', 'Formula: ' + r.formula, '', 'Working:'];
    r.steps.forEach(function (s, i) { L.push((i + 1) + '. ' + s); });
    L.push('', 'Rounding: ' + (kind === 'add' ? 'total GST is rounded once to the nearest paisa, halves up.' : 'the taxable value is rounded to the nearest paisa, halves up, and total GST is the amount minus the taxable value.') + ' Within a state or union territory, CGST is half the total GST rounded down to the paisa and SGST or UTGST is the rest.', 'The GST rate and the type of supply are your choices; place of supply and classification are not checked.', 'Calculated exactly in the browser by Elecmetric (' + location.href.split('#')[0] + ').');
    return L.join('\n');
  }
  function fail(r) { var rt = /rate/i.test(r.error || ''); err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty); mark(!r.empty && !rt, !r.empty && rt); out.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the amount and rate to see the working.</p>'; $('ns-q').textContent = question(); }
  function render() {
    var r = run(); $('ns-q').textContent = question();
    if (!r.ok) return fail(r);
    mark(false, false); err.textContent = ''; err.classList.remove('ns-hint');
    var inc = kind === 'incl', heads = r.heads, rows = [];
    rows.push([inc ? 'GST-inclusive amount (entered)' : 'Taxable value (entered)', '\u20B9' + (inc ? r.inclusive : r.taxable), inc ? 'final price you entered' : 'amount before GST']);
    if (inc) rows.push(['Taxable value', '\u20B9' + r.taxable, r.exact ? 'exact' : 'exact value \u2248 \u20B9' + r.baseExact + ', rounded to the nearest paisa']);
    heads.forEach(function (h) { rows.push([h.name + ' (' + h.rate + '%)', '\u20B9' + h.amount, h.name === 'IGST' ? 'whole GST, inter-state' : (h.name === 'CGST' ? 'central tax, half of the GST' : (h.name === 'UTGST' ? 'union territory tax' : 'state tax') + (r.odd ? ', carries the extra paisa' : ', half of the GST'))]); });
    rows.push(['Total GST (' + r.rate + '%)', '\u20B9' + r.gst, heads.map(function (h) { return h.name; }).join(' + ')], ['Total including GST', '\u20B9' + r.total, 'taxable value + GST']);
    rows = rows.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td class="r">' + esc(x[1]) + '</td><td>' + esc(x[2]) + '</td></tr>'; });
    var flag = r.exact ? '<span class="ns-flag">exact</span>' : '<span class="ns-flag r">rounded</span>', hl = heads.map(function (h) { return h.name + ' \u20B9' + h.amount; }).join(' + ');
    out.innerHTML = '<div class="res"><div class="big">\u20B9' + esc(r.gst) + flag + cp(r.gst, 'Copy the total GST') + '</div><div class="sub">Total GST \u00B7 ' + esc(hl) + '</div></div>' +
      '<div class="pf"><div><span class="ns-l">Formula</span><div class="fp">' + esc(r.formula) + '</div></div><div><span class="ns-l">With your numbers</span><div class="fp">' + esc(hl) + ' = ' + esc(r.gst) + '</div></div></div>' +
      (r.odd ? '<p class="note ns-warn">The GST is an odd number of paise, so the two halves differ by one paisa. The state or union territory head carries the extra paisa.</p>' : '') +
      table(['Parameter', 'Result', 'Note'], rows) +
      '<div class="ns-act">' + cp(r.sentence, 'Copy the sentence', 'Copy sentence') + cp(plain(r), 'Copy the whole calculation with working', 'Copy with working') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '<li>Result: ' + esc(hl) + '; total GST \u20B9' + esc(r.gst) + '.</li></ol>';
    last = { e: r.sentence, s: { k: kind, sp: supply, a: X.value, r: rate, c: CU.value }, t: plain(r) };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last.e, last.s); }, 1500);
  }
  function apply(s) { if (!LAB[s.k]) return; kind = s.k; supply = s.sp === 'inter' || s.sp === 'ut' ? s.sp : 'intra'; X.value = s.a == null ? '' : s.a; CU.value = s.c || ''; setRate(s.r || '18'); setKind(); setSupply(); render(); }
  function saveTxt() { if (!last) return; var b = new Blob([last.t + '\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'gst-calculation.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); note('Saved gst-calculation.txt'); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.k) { kind = b.dataset.k; X.value = DEF[kind]; setKind(); render(); return; }
    if (b.dataset.s) { supply = b.dataset.s; setSupply(); render(); return; }
    if (b.dataset.rate) { setRate(b.dataset.rate); render(); if (b.dataset.rate === 'custom') CU.focus(); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) apply(x.s); return; }
    if (b.dataset.ex) { apply(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { X.value = DEF[kind]; CU.value = ''; setRate('18'); render(); X.focus(); }
  });
  [X, CU].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last.e, last.s); } }); });
  loadH(); drawH(); X.value = DEF.add; setRate('18'); setKind(); setSupply(); render();
})();
