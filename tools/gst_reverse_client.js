/* Elecmetric GST Calculator: page script for Mode 04 (Reverse GST). Inlined by tools/gst_reverse_page.js after gst_engine.js and gst_rates.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, G = GstEngine, RT = GstRates, X = $('ns-x'), Y = $('ns-y'), CU = $('ns-c'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), hist = $('ns-hist'), KEY = 'elecmetric.gst.reverse.history';
  var H = [], last = null, timer = 0, rate = '18', given = 'incl_rate', PRE = RT.presets.map(function (p) { return p.rate; });
  var CASE = {
    incl_rate: { a: 'GST-inclusive amount (\u20B9, final price)', rate: true, da: '11800' },
    gst_rate: { a: 'GST amount (\u20B9)', rate: true, da: '1800' },
    tax_gst: { a: 'Taxable value (\u20B9, before GST)', b: 'GST amount (\u20B9)', da: '10000', db: '1800' },
    incl_gst: { a: 'GST-inclusive amount (\u20B9)', b: 'GST amount (\u20B9)', da: '11800', db: '1800' },
    tax_incl: { a: 'Taxable value (\u20B9, before GST)', b: 'GST-inclusive amount (\u20B9)', da: '10000', db: '11800' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, w) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (w || 'Copy') + '</button>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && CASE[x.s.g] && typeof x.s.a === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(e, s) { if (H.length && H[0].e === e) return; H.unshift({ e: e, s: s }); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function curRate() { return (rate === 'custom' ? CU.value : rate).trim().replace(/%$/, ''); }
  function setRate(r) { rate = r; Array.prototype.forEach.call(document.querySelectorAll('[data-rate]'), function (b) { var on = b.dataset.rate === r; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }); $('ns-cw').hidden = !CASE[given].rate || r !== 'custom'; }
  function setGiven() {
    var c = CASE[given]; Array.prototype.forEach.call(document.querySelectorAll('[data-g]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.g === given)); b.classList.toggle('on', b.dataset.g === given); });
    $('ns-lx').textContent = c.a; X.placeholder = c.da; $('ns-yw').hidden = !!c.rate; if (!c.rate) { $('ns-ly').textContent = c.b; Y.placeholder = c.db; } $('ns-rw').hidden = !c.rate; setRate(rate);
  }
  function question() { var a = X.value.trim().replace(/^\u20B9\s*/, ''), b = Y.value.trim().replace(/^\u20B9\s*/, ''), r = curRate(), A = a ? '\u20B9' + a : 'the amount', B = b ? '\u20B9' + b : 'the second amount', R = r ? r + '%' : 'GST';
    return { incl_rate: 'What is the price before GST if ' + A + ' includes ' + R + ' GST?', gst_rate: 'What is the taxable value if the GST is ' + A + ' at ' + R + '?', tax_gst: 'What GST rate gives ' + B + ' of GST on ' + A + '?', incl_gst: 'What are the taxable value and GST rate if ' + A + ' includes ' + B + ' of GST?', tax_incl: 'What GST rate turns ' + A + ' into ' + B + '?' }[given]; }
  function mark(a, b, c) { X.classList.toggle('bad', a); X.setAttribute('aria-invalid', String(a)); Y.classList.toggle('bad', b); Y.setAttribute('aria-invalid', String(b)); CU.classList.toggle('bad', c); CU.setAttribute('aria-invalid', String(c)); }
  function run() { return G.calcReverse({ given: given, a: X.value, b: CASE[given].rate ? curRate() : Y.value, presets: PRE }); }
  function plain(r) {
    var L = [$('ns-q').textContent, r.sentence, '', 'Formula: ' + r.formula, '', 'Working:'];
    r.steps.forEach(function (s, i) { L.push((i + 1) + '. ' + s); });
    L.push('', 'GST is rounded to the nearest paisa, halves up, so a rate worked out from rounded amounts is exact for those amounts but can be one of several close rates.', 'Rates and classification are not checked against any notification.', 'Calculated exactly in the browser by Elecmetric (' + location.href.split('#')[0] + ').');
    return L.join('\n');
  }
  function fail(r) { var e = r.error || '', rt = /rate/i.test(e) && CASE[given].rate, bb = !CASE[given].rate && /second|GST amount|inclusive/i.test(e) && !/Taxable/.test(e); err.textContent = r.empty ? (r.hint || '') : e; err.classList.toggle('ns-hint', !!r.empty); mark(!r.empty && !rt && !bb, !r.empty && bb, !r.empty && rt); out.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the amounts to see the working.</p>'; $('ns-q').textContent = question(); }
  function render() {
    var r = run(); $('ns-q').textContent = question();
    if (!r.ok) return fail(r);
    mark(false, false, false); err.textContent = ''; err.classList.remove('ns-hint');
    var findsRate = given === 'tax_gst' || given === 'tax_incl', big = findsRate ? (r.rateExact ? '' : '\u2248 ') + r.rate + '%' : '\u20B9' + r.taxable, bigLab = findsRate ? 'GST rate' : 'Taxable value (before GST)';
    var rn = CASE[given].rate ? (rate === 'custom' ? 'your own rate' : 'preset rate') : (r.matches && r.matches.length ? 'matches the ' + r.matches.join('%, ') + '% preset' : (r.rateExact ? 'no preset rate gives exactly this GST' : 'no preset rate gives exactly this GST; value rounded to 6 decimals'));
    var rows = [['Taxable value', '\u20B9' + r.taxable, given === 'gst_rate' && !r.exact ? 'rounded to the nearest paisa' : 'amount before GST'], ['GST amount', '\u20B9' + r.gst, ''], ['Total including GST', '\u20B9' + r.total, 'taxable value + GST'], ['GST rate', (r.rateExact || CASE[given].rate ? '' : '\u2248 ') + r.rate + '%', rn]];
    if (r.range) rows.push(['Possible taxable values', '\u20B9' + r.range.lo + ' to \u20B9' + r.range.hi, 'every value in this range gives this GST after rounding to the paisa']);
    rows = rows.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td class="r">' + esc(x[1]) + '</td><td>' + esc(x[2]) + '</td></tr>'; });
    var flag = (findsRate ? r.rateExact : r.exact) ? '<span class="ns-flag">exact</span>' : '<span class="ns-flag r">rounded</span>';
    out.innerHTML = '<div class="res"><div class="big">' + esc(big) + flag + cp(big.replace(/^\u2248 /, '').replace(/^\u20B9/, ''), 'Copy the result') + '</div><div class="sub">' + esc(bigLab) + ' \u00B7 ' + esc(r.sentence) + '</div></div>' +
      '<div class="pf"><div><span class="ns-l">Formula</span><div class="fp">' + esc(r.formula) + '</div></div></div>' +
      (r.range ? '<p class="note ns-warn">GST is rounded to the paisa, so more than one taxable value gives this GST. The value shown is the central one.</p>' : '') +
      table(['Parameter', 'Result', 'Note'], rows) +
      '<div class="ns-act">' + cp(r.sentence, 'Copy the sentence', 'Copy sentence') + cp(plain(r), 'Copy the whole calculation with working', 'Copy with working') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '<li>Result: ' + esc(big) + ' (' + esc(bigLab.toLowerCase()) + ').</li></ol>';
    last = { e: r.sentence, s: { g: given, a: X.value, b: Y.value, r: rate, c: CU.value }, t: plain(r) };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last.e, last.s); }, 1500);
  }
  function apply(s) { if (!CASE[s.g]) return; given = s.g; X.value = s.a == null ? '' : s.a; Y.value = s.b == null ? '' : s.b; CU.value = s.c || ''; rate = s.r || '18'; setGiven(); render(); }
  function defaults() { X.value = CASE[given].da; Y.value = CASE[given].db || ''; }
  function saveTxt() { if (!last) return; var b = new Blob([last.t + '\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'reverse-gst-calculation.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); note('Saved reverse-gst-calculation.txt'); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.g) { given = b.dataset.g; defaults(); setGiven(); render(); return; }
    if (b.dataset.rate) { setRate(b.dataset.rate); render(); if (b.dataset.rate === 'custom') CU.focus(); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) apply(x.s); return; }
    if (b.dataset.ex) { apply(JSON.parse(b.dataset.ex)); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { defaults(); CU.value = ''; rate = '18'; setGiven(); render(); X.focus(); }
  });
  [X, Y, CU].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last.e, last.s); } }); });
  loadH(); drawH(); defaults(); setGiven(); render();
})();
