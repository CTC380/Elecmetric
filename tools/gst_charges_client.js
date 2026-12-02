/* Elecmetric GST Calculator: page script for Mode 06 (Discount & Additional Charges). Inlined by tools/gst_charges_page.js after gst_engine.js and gst_rates.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, G = GstEngine, RT = GstRates, V = $('ns-v'), CU = $('ns-c'), D = $('ns-d'), DT = $('ns-dt'), list = $('ch-list'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), hist = $('ns-hist'), KEY = 'elecmetric.gst.charges.history';
  var H = [], last = null, timer = 0, rate = '18', treat = 'before', supply = 'intra', ro = false, MAXC = 10, seq = 0;
  var EXAMPLE = { v: '50000', r: '18', d: '5', dt: 'pct', t: 'before', rows: [{ label: 'Freight', amount: '1500', tax: 'yes', rate: 'same' }, { label: 'Packing', amount: '500', tax: 'yes', rate: 'same' }, { label: 'Reimbursement', amount: '300', tax: 'no', rate: 'same' }] };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, w) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (w || 'Copy') + '</button>'; }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function tr(cells, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '>' + cells.map(function (c, i) { return '<td' + (i && /^[\u20B9\-\u2212\d+]/.test(String(c)) ? ' class="r"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; }
  function opts(sel, same) { return (same ? '<option value="same"' + (sel === 'same' ? ' selected' : '') + '>Same as goods</option>' : '') + RT.presets.map(function (p) { return '<option value="' + p.rate + '"' + (p.rate === sel ? ' selected' : '') + '>' + esc(p.label) + '</option>'; }).join('') + '<option value="custom"' + (sel === 'custom' ? ' selected' : '') + '>Custom</option>'; }
  function rowHtml(r) {
    r = r || {}; var id = ++seq, known = r.rate === 'same' || r.rate == null || RT.presets.some(function (p) { return p.rate === r.rate; }), sel = r.rate == null ? 'same' : (known ? r.rate : 'custom');
    return '<div class="il" data-id="' + id + '"><div class="ns-f il-d"><label for="l' + id + '" class="ns-l">Charge</label><input id="l' + id + '" class="ns-in ch-label" type="text" list="ch-names" autocomplete="off" maxlength="40" value="' + esc(r.label || '') + '" placeholder="e.g. Freight"></div>' +
      '<div class="ns-f il-p"><label for="a' + id + '" class="ns-l">Amount (\u20B9)</label><input id="a' + id + '" class="ns-in ch-amt" type="text" inputmode="decimal" autocomplete="off" value="' + esc(r.amount || '') + '" placeholder="0.00"></div>' +
      '<div class="ns-f il-q"><label for="t' + id + '" class="ns-l">Treatment</label><select id="t' + id + '" class="ns-in ch-tax"><option value="yes"' + (r.tax === 'no' ? '' : ' selected') + '>Taxable</option><option value="no"' + (r.tax === 'no' ? ' selected' : '') + '>Not taxable</option></select></div>' +
      '<div class="ns-f il-r"><label for="g' + id + '" class="ns-l">GST rate</label><select id="g' + id + '" class="ns-in ch-rate">' + opts(sel, true) + '</select><input class="ns-in ch-cust" type="text" inputmode="decimal" autocomplete="off" aria-label="Custom GST rate in percent" placeholder="e.g. 12.5" value="' + (sel === 'custom' ? esc(r.rate || '') : '') + '"' + (sel === 'custom' ? '' : ' hidden') + '></div>' +
      '<button type="button" class="btn2 il-rm" data-rm="' + id + '" aria-label="Remove this charge">Remove</button></div>';
  }
  function setRows(rs) { list.innerHTML = rs.map(rowHtml).join(''); }
  function curRate() { return (rate === 'custom' ? CU.value : rate).trim().replace(/%$/, ''); }
  function collect() { return Array.prototype.map.call(list.querySelectorAll('.il'), function (el) { var q = function (c) { return el.querySelector(c); }, s = q('.ch-rate').value; return { label: q('.ch-label').value, amount: q('.ch-amt').value, taxable: q('.ch-tax').value === 'yes', rate: s === 'custom' ? q('.ch-cust').value.trim().replace(/%$/, '') : s }; }); }
  function snap() { return { v: V.value, r: rate, c: CU.value, d: D.value, dt: DT.value, t: treat, sp: supply, ro: ro, rows: collect().map(function (c) { return { label: c.label, amount: c.amount, tax: c.taxable ? 'yes' : 'no', rate: c.rate }; }) }; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && Array.isArray(x.s.rows) && typeof x.s.v === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Load again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(e, s) { if (H.length && H[0].e === e) return; H.unshift({ e: e, s: s }); H = H.slice(0, 10); saveH(); drawH(); }
  function setOpts() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-rate]'), function (b) { var on = b.dataset.rate === rate; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }); $('ns-cw').hidden = rate !== 'custom';
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === treat)); b.classList.toggle('on', b.dataset.t === treat); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-s]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.s === supply)); b.classList.toggle('on', b.dataset.s === supply); });
    var b = document.querySelector('[data-act="ro"]'); b.setAttribute('aria-pressed', String(ro)); b.classList.toggle('on', ro);
  }
  var SL = { intra: 'within a state (CGST + SGST)', ut: 'within a union territory (CGST + UTGST)', inter: 'inter-state (IGST)' };
  function intro() { return 'Discount ' + (treat === 'before' ? 'deducted before GST' : 'not deducted before GST') + '; supply ' + SL[supply] + (ro ? '; total rounded to the whole rupee' : ''); }
  function plain(r) {
    var L = ['GST discount and additional charges calculation', intro(), r.sentence, '', 'Working:']; r.steps.forEach(function (s) { L.push(s); });
    L.push('', 'GST rate-wise summary:'); r.groups.forEach(function (g) { L.push(g.rate + '%: taxable \u20B9' + g.taxable + ', ' + g.heads.map(function (h) { return h.name + ' \u20B9' + h.amount; }).join(' + ') + ' (GST \u20B9' + g.gst + ')'); });
    L.push('', 'Whether a discount or a charge forms part of the value of supply, and the rate that applies to a charge, depend on the GST valuation and composite or mixed supply rules. This calculation applies the treatment and rates you chose; it does not decide them.', 'Calculated exactly in the browser by Elecmetric (' + location.href.split('#')[0] + ').'); return L.join('\n');
  }
  function fail(r) {
    err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty); out.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the goods value and rate to see the working.</p>';
    var e = r.error || '', bad = function (el, on) { el.classList.toggle('bad', on); el.setAttribute('aria-invalid', String(on)); };
    bad(V, !r.empty && /Goods value/.test(e)); bad(CU, !r.empty && /^GST rate/.test(e)); bad(D, !r.empty && /^Discount/.test(e));
    var m = /^Charge (\d+)/.exec(e); Array.prototype.forEach.call(list.querySelectorAll('.il'), function (el, i) { el.classList.toggle('bad', !!m && +m[1] === i + 1); });
  }
  function render() {
    $('ns-q').textContent = intro(); Array.prototype.forEach.call(list.querySelectorAll('.il'), function (el) { el.classList.remove('bad'); });
    var r = G.calcCharges({ value: V.value, rate: curRate(), disc: D.value, discType: DT.value, treat: treat, supply: supply, roundOff: ro, charges: collect() });
    if (!r.ok) return fail(r); [V, CU, D].forEach(function (el) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); });
    err.textContent = ''; err.classList.remove('ns-hint'); var T = r.totals;
    var trows = [tr(['Goods value (before discount)', '\u20B9' + T.goods])]; if (T.discount !== '0.00') trows.push(tr([treat === 'before' ? 'Discount (deducted before GST)' : 'Discount (not deducted before GST)', '\u2212\u20B9' + T.discount]));
    trows.push(tr(['Taxable value', '\u20B9' + T.taxable])); r.heads.forEach(function (h) { trows.push(tr([h.name, '\u20B9' + h.amount])); }); trows.push(tr(['Total GST', '\u20B9' + T.gst]));
    if (T.nonTaxable !== '0.00') trows.push(tr(['Charges outside GST', '\u20B9' + T.nonTaxable])); trows.push(tr(['Invoice value', '\u20B9' + T.invoice]));
    if (treat === 'after' && T.discountAfter !== '0.00') trows.push(tr(['Less discount (not deducted before GST)', '\u2212\u20B9' + T.discountAfter]));
    trows.push(tr(['Total', '\u20B9' + T.total], ro ? '' : 't')); if (ro) trows.push(tr(['Round-off', (T.roundOff[0] === '-' ? '\u2212' : '+') + '\u20B9' + T.roundOff.replace('-', '')]), tr(['Amount payable', '\u20B9' + T.payable], 't'));
    var crow = r.comps.map(function (c) { return tr([c.label, '\u20B9' + c.amount, c.taxableFlag ? '\u20B9' + c.taxable : 'outside GST', c.rate === '\u2014' ? '\u2014' : c.rate + '%', '\u20B9' + c.gst, '\u20B9' + c.total]); });
    var grows = r.groups.map(function (g) { return tr([g.rate + '%', g.lines, '\u20B9' + g.taxable].concat(g.heads.map(function (h) { return '\u20B9' + h.amount; }), ['\u20B9' + g.gst])); }), big = ro ? T.payable : T.total;
    out.innerHTML = '<div class="res"><div class="big">\u20B9' + esc(big) + '</div><div class="sub">' + esc(ro ? 'Amount payable' : 'Total') + ' \u00B7 ' + esc(r.sentence) + '</div></div>' + (treat === 'after' && T.discountAfter !== '0.00' ? '<p class="note ns-warn">The discount is not deducted before GST, so GST is charged on the full goods value and the discount only reduces what is paid.</p>' : '') +
      '<h3>Totals</h3>' + table(['Item', 'Amount'], trows) + '<h3>Components</h3>' + table(['Component', 'Amount', 'Taxable value', 'GST rate', 'GST', 'Total'], crow) +
      '<h3>GST rate-wise summary</h3>' + table(['GST rate', 'Parts', 'Taxable'].concat(r.heads.map(function (h) { return h.name; }), ['Total GST']), grows) +
      '<div class="ns-act">' + cp(r.sentence, 'Copy the sentence', 'Copy sentence') + cp(plain(r), 'Copy the whole calculation with working', 'Copy with working') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    last = { e: r.sentence, s: snap(), t: plain(r) }; clearTimeout(timer); timer = setTimeout(function () { if (last) push(last.e, last.s); }, 2000);
  }
  function apply(s) { V.value = s.v == null ? '' : s.v; rate = s.r || '18'; CU.value = s.c || ''; D.value = s.d || ''; DT.value = s.dt === 'amt' ? 'amt' : 'pct'; treat = s.t === 'after' ? 'after' : 'before'; supply = s.sp === 'inter' || s.sp === 'ut' ? s.sp : 'intra'; ro = !!s.ro; setRows((s.rows || []).slice(0, MAXC)); setOpts(); render(); }
  function dl(name, text) { var b = new Blob([text], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); note('Saved ' + name); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.rate) { rate = b.dataset.rate; setOpts(); render(); if (rate === 'custom') CU.focus(); return; }
    if (b.dataset.t) { treat = b.dataset.t; setOpts(); render(); return; }
    if (b.dataset.s) { supply = b.dataset.s; setOpts(); render(); return; }
    if (b.dataset.rm) { var el = list.querySelector('.il[data-id="' + b.dataset.rm + '"]'); if (el) { el.parentNode.removeChild(el); render(); } return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) apply(x.s); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'ro') { ro = !ro; setOpts(); render(); }
    if (a === 'add') { if (list.querySelectorAll('.il').length >= MAXC) { note('You can add up to ' + MAXC + ' additional charges.'); return; } list.insertAdjacentHTML('beforeend', rowHtml({})); list.lastElementChild.querySelector('.ch-label').focus(); render(); }
    if (a === 'example') apply(Object.assign({ sp: 'intra', ro: false, c: '' }, EXAMPLE));
    if (a === 'reset') { apply({ v: '10000', r: '18', d: '', dt: 'pct', t: 'before', sp: 'intra', ro: false, rows: [] }); V.focus(); }
    if (a === 'print') window.print();
    if (a === 'save' && last) dl('gst-discount-charges-calculation.txt', last.t + '\n');
    if (a === 'clearh') { H = []; saveH(); drawH(); }
  });
  [V, CU, D].forEach(function (el) { el.addEventListener('input', render); }); DT.addEventListener('change', render);
  list.addEventListener('input', render); list.addEventListener('change', function (e) { if (e.target.classList.contains('ch-rate')) { var c = e.target.parentNode.querySelector('.ch-cust'); c.hidden = e.target.value !== 'custom'; if (!c.hidden) c.focus(); } render(); });
  loadH(); drawH(); apply(Object.assign({ sp: 'intra', ro: false, c: '' }, EXAMPLE));
})();
