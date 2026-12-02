/* Elecmetric GST Calculator: page script for Mode 05 (Multi-item GST Invoice). Inlined by tools/gst_invoice_page.js after gst_engine.js and gst_rates.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, G = GstEngine, RT = GstRates, list = $('il-list'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), hist = $('ns-hist'), KEY = 'elecmetric.gst.invoice.history';
  var H = [], last = null, timer = 0, mode = 'excl', supply = 'intra', ro = false, MAXL = 50, seq = 0;
  var EXAMPLE = [{ desc: 'LED panel light', hsn: '9405', qty: '10', price: '450', disc: '5', dt: 'pct', rate: '18' }, { desc: 'Copper cable (m)', hsn: '8544', qty: '2.5', price: '1234.5678', disc: '100', dt: 'amt', rate: '18' }, { desc: 'Hand tool set', hsn: '8205', qty: '3', price: '99.99', disc: '', dt: 'pct', rate: '5' }];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, w) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (w || 'Copy') + '</button>'; }
  function table(head, rows, right) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function tr(cells, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '>' + cells.map(function (c, i) { return '<td' + (i && /^[\u20B9\-\u2212\d]/.test(String(c)) ? ' class="r"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; }
  function rateOpts(sel) { return RT.presets.map(function (p) { return '<option value="' + p.rate + '"' + (p.rate === sel ? ' selected' : '') + '>' + esc(p.label) + '</option>'; }).join('') + '<option value="custom"' + (sel === 'custom' ? ' selected' : '') + '>Custom</option>'; }
  function rowHtml(r) {
    r = r || {}; var id = ++seq, known = RT.presets.some(function (p) { return p.rate === r.rate; }), sel = r.rate == null ? '18' : (known ? r.rate : 'custom');
    return '<div class="il" data-id="' + id + '"><div class="ns-f il-d"><label for="d' + id + '" class="ns-l">Item</label><input id="d' + id + '" class="ns-in il-desc" type="text" autocomplete="off" maxlength="60" value="' + esc(r.desc || '') + '" placeholder="Description (optional)"></div>' +
      '<div class="ns-f il-h"><label for="h' + id + '" class="ns-l">HSN/SAC</label><input id="h' + id + '" class="ns-in il-hsn" type="text" inputmode="numeric" autocomplete="off" maxlength="8" value="' + esc(r.hsn || '') + '" placeholder="optional"></div>' +
      '<div class="ns-f il-q"><label for="q' + id + '" class="ns-l">Qty</label><input id="q' + id + '" class="ns-in il-qty" type="text" inputmode="decimal" autocomplete="off" value="' + esc(r.qty || '') + '" placeholder="1"></div>' +
      '<div class="ns-f il-p"><label for="p' + id + '" class="ns-l">Unit price (\u20B9)</label><input id="p' + id + '" class="ns-in il-price" type="text" inputmode="decimal" autocomplete="off" value="' + esc(r.price || '') + '" placeholder="0.00"></div>' +
      '<div class="ns-f il-x"><label for="x' + id + '" class="ns-l">Discount</label><div class="il-dd"><input id="x' + id + '" class="ns-in il-disc" type="text" inputmode="decimal" autocomplete="off" value="' + esc(r.disc || '') + '" placeholder="0"><select class="ns-in il-dt" aria-label="Discount type"><option value="pct"' + (r.dt === 'amt' ? '' : ' selected') + '>%</option><option value="amt"' + (r.dt === 'amt' ? ' selected' : '') + '>\u20B9</option></select></div></div>' +
      '<div class="ns-f il-r"><label for="r' + id + '" class="ns-l">GST rate</label><select id="r' + id + '" class="ns-in il-rate">' + rateOpts(sel) + '</select><input class="ns-in il-cust" type="text" inputmode="decimal" autocomplete="off" aria-label="Custom GST rate in percent" placeholder="e.g. 12.5" value="' + (sel === 'custom' ? esc(r.rate || '') : '') + '"' + (sel === 'custom' ? '' : ' hidden') + '></div>' +
      '<button type="button" class="btn2 il-rm" data-rm="' + id + '" aria-label="Remove this line">Remove</button></div>';
  }
  function setRows(rs) { list.innerHTML = rs.map(rowHtml).join(''); }
  function collect() { return Array.prototype.map.call(list.querySelectorAll('.il'), function (el) { var q = function (c) { return el.querySelector(c); }, sel = q('.il-rate').value; return { desc: q('.il-desc').value, hsn: q('.il-hsn').value, qty: q('.il-qty').value, price: q('.il-price').value, disc: q('.il-disc').value, discType: q('.il-dt').value, rate: sel === 'custom' ? q('.il-cust').value.trim().replace(/%$/, '') : sel }; }); }
  function snapshot() { return collect().map(function (l) { return { desc: l.desc, hsn: l.hsn, qty: l.qty, price: l.price, disc: l.disc, dt: l.discType, rate: l.rate }; }); }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && Array.isArray(x.s.rows); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten invoices appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Load again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(e, s) { if (H.length && H[0].e === e) return; H.unshift({ e: e, s: s }); H = H.slice(0, 10); saveH(); drawH(); }
  function setOpts() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-m]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === mode)); b.classList.toggle('on', b.dataset.m === mode); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-s]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.s === supply)); b.classList.toggle('on', b.dataset.s === supply); });
    var b = document.querySelector('[data-act="ro"]'); b.setAttribute('aria-pressed', String(ro)); b.classList.toggle('on', ro);
  }
  function csvCell(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function csv(r) {
    var rows = [['Line', 'Description', 'HSN/SAC', 'Quantity', 'Unit price', mode === 'incl' ? 'Line amount (incl. GST)' : 'Line amount', 'Discount', 'Taxable value', 'GST rate %', 'GST', 'Line total']];
    r.lines.forEach(function (l) { rows.push([l.n, l.desc, l.hsn, l.qty, l.price, l.gross, l.discount, l.taxable, l.rate, l.gst, l.total]); });
    rows.push([], ['', 'Total', '', '', '', r.totals.gross, r.totals.discount, r.totals.taxable, '', r.totals.gst, r.totals.total]);
    r.heads.forEach(function (h) { rows.push(['', h.name, '', '', '', '', '', '', '', h.amount, '']); }); if (ro) rows.push(['', 'Round-off', '', '', '', '', '', '', '', '', r.totals.roundOff], ['', 'Amount payable', '', '', '', '', '', '', '', '', r.totals.payable]);
    return rows.map(function (x) { return x.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  var SL = { intra: 'within a state (CGST + SGST)', ut: 'within a union territory (CGST + UTGST)', inter: 'inter-state (IGST)' };
  function intro() { return 'Prices ' + (mode === 'incl' ? 'include' : 'exclude') + ' GST; supply ' + SL[supply] + (ro ? '; total rounded to the whole rupee' : ''); }
  function plain(r) {
    var L = ['GST invoice calculation', intro(), r.sentence, '', 'Working:']; r.steps.forEach(function (s) { L.push(s); });
    L.push('', 'GST rate-wise summary:'); r.groups.forEach(function (g) { L.push(g.rate + '%: taxable \u20B9' + g.taxable + ', ' + g.heads.map(function (h) { return h.name + ' \u20B9' + h.amount; }).join(' + ') + ' (GST \u20B9' + g.gst + ')'); });
    L.push('', 'Each line is rounded to the paisa, half up. Tax heads are split on each rate group total. Rates, HSN/SAC codes and place of supply are your inputs and are not checked.', 'Calculated exactly in the browser by Elecmetric (' + location.href.split('#')[0] + ').'); return L.join('\n');
  }
  function fail(r) {
    err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty); out.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter at least one item to see the working.</p>';
    Array.prototype.forEach.call(list.querySelectorAll('.il'), function (el) { el.classList.remove('bad'); }); var m = /^Line (\d+)/.exec(r.error || ''), rows = list.querySelectorAll('.il');
    if (m) { var k = +m[1] - 1; if (rows[k]) rows[k].classList.add('bad'); }
  }
  function render() {
    $('ns-q').textContent = intro(); Array.prototype.forEach.call(list.querySelectorAll('.il'), function (el) { el.classList.remove('bad'); });
    var r = G.calcInvoice({ lines: collect(), mode: mode, supply: supply, roundOff: ro }); if (!r.ok) return fail(r);
    err.textContent = ''; err.classList.remove('ns-hint'); var T = r.totals, inc = mode === 'incl';
    var lrows = r.lines.map(function (l) { return tr([l.n, (l.desc || '\u2014') + (l.hsn ? ' (' + l.hsn + ')' : ''), l.qty + ' \u00D7 ' + l.price, l.discountText ? '\u2212\u20B9' + l.discount : '\u2014', '\u20B9' + l.taxable, l.rate + '%', '\u20B9' + l.gst, '\u20B9' + l.total]); });
    var grows = r.groups.map(function (g) { return tr([g.rate + '%', g.lines, '\u20B9' + g.taxable].concat(g.heads.map(function (h) { return '\u20B9' + h.amount; }), ['\u20B9' + g.gst])); });
    var trows = [tr([inc ? 'Line amounts (GST included)' : 'Subtotal (before discount)', '\u20B9' + T.gross]), tr(['Discount', '\u2212\u20B9' + T.discount]), tr(['Taxable value', '\u20B9' + T.taxable])].concat(r.heads.map(function (h) { return tr([h.name, '\u20B9' + h.amount]); }), [tr(['Total GST', '\u20B9' + T.gst]), tr(['Total including GST', '\u20B9' + T.total], ro ? '' : 't')]);
    if (ro) trows.push(tr(['Round-off', (T.roundOff[0] === '-' ? '\u2212' : '+') + '\u20B9' + T.roundOff.replace('-', '')]), tr(['Amount payable', '\u20B9' + T.payable], 't'));
    var big = ro ? T.payable : T.total;
    out.innerHTML = '<div class="res"><div class="big">\u20B9' + esc(big) + '</div><div class="sub">' + esc(ro ? 'Amount payable' : 'Total including GST') + ' \u00B7 ' + esc(r.sentence) + '</div></div>' +
      '<h3>Totals</h3>' + table(['Item', 'Amount'], trows) + '<h3>Lines</h3>' + table(['#', 'Item (HSN/SAC)', 'Qty \u00D7 price', 'Discount', 'Taxable', 'GST rate', 'GST', 'Total'], lrows) +
      '<h3>GST rate-wise summary</h3>' + table(['GST rate', 'Lines', 'Taxable'].concat(r.heads.map(function (h) { return h.name; }), ['Total GST']), grows) +
      '<div class="ns-act">' + cp(r.sentence, 'Copy the sentence', 'Copy sentence') + cp(plain(r), 'Copy the whole calculation with working', 'Copy with working') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="csv">Save as .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    last = { e: r.sentence, s: { rows: snapshot(), m: mode, sp: supply, ro: ro }, t: plain(r), c: csv(r) };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last.e, last.s); }, 2000);
  }
  function dl(name, text, type) { var b = new Blob([text], { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); note('Saved ' + name); }
  function apply(s) { mode = s.m === 'incl' ? 'incl' : 'excl'; supply = s.sp === 'inter' || s.sp === 'ut' ? s.sp : 'intra'; ro = !!s.ro; setRows(s.rows.slice(0, MAXL)); setOpts(); render(); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.m) { mode = b.dataset.m; setOpts(); render(); return; }
    if (b.dataset.s) { supply = b.dataset.s; setOpts(); render(); return; }
    if (b.dataset.rm) { var el = list.querySelector('.il[data-id="' + b.dataset.rm + '"]'); if (el && list.querySelectorAll('.il').length > 1) { el.parentNode.removeChild(el); render(); } else if (el) { setRows([{}]); render(); } return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) apply(x.s); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'ro') { ro = !ro; setOpts(); render(); }
    if (a === 'add') { if (list.querySelectorAll('.il').length >= MAXL) { note('An invoice can have up to ' + MAXL + ' lines.'); return; } list.insertAdjacentHTML('beforeend', rowHtml({})); var f = list.lastElementChild.querySelector('.il-desc'); f.focus(); render(); }
    if (a === 'clear') { setRows([{}]); render(); list.querySelector('.il-desc').focus(); }
    if (a === 'example') { mode = 'excl'; supply = 'intra'; ro = true; setRows(EXAMPLE); setOpts(); render(); }
    if (a === 'print') window.print();
    if (a === 'save' && last) dl('gst-invoice-calculation.txt', last.t + '\n', 'text/plain;charset=utf-8');
    if (a === 'csv' && last) dl('gst-invoice-calculation.csv', '\uFEFF' + last.c, 'text/csv;charset=utf-8');
    if (a === 'clearh') { H = []; saveH(); drawH(); }
  });
  list.addEventListener('input', function (e) { render(); });
  list.addEventListener('change', function (e) { if (e.target.classList.contains('il-rate')) { var c = e.target.parentNode.querySelector('.il-cust'); c.hidden = e.target.value !== 'custom'; if (!c.hidden) c.focus(); } render(); });
  loadH(); drawH(); apply({ rows: EXAMPLE, m: 'excl', sp: 'intra', ro: true });
})();
