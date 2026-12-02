/* Elecmetric Loan Amortization Calculator: page script for Mode 06 (Reports & Export). Inlined by tools/amort_report_page.js after tools/amort_engine.js and tools/amort_report.js.
   The report is built once (LoanReport.build) from LoanAmort schedules; the preview, PDF, Excel and CSV files all read that same model. Files are created in the browser; nothing is sent anywhere. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, LA = window.LoanAmort, LR = window.LoanReport, KEY = 'elecmetric.amort.report.history', H = [], last = null, timer = 0, MAXL = 10, model = null;
  var IDS = { amount: 'ns-amt', rate: 'ns-rate', years: 'ns-yrs', months: 'ns-mos', start: 'ns-start', cur: 'ns-cur', mx: 'ns-mx', yx: 'ns-yx', ym: 'ns-ym', ref: 'ns-ref', cr: 'ns-cr', cy: 'ns-cy', cm: 'ns-cm' }, INC = ['annual', 'monthly', 'chart', 'extra', 'cmp'];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=\d)/g, '$1−'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function lumpRows() { var o = []; document.querySelectorAll('#ns-lumps .lump').forEach(function (r) { o.push({ y: r.querySelector('.ly').value, m: r.querySelector('.lm').value, amount: r.querySelector('.la').value }); }); return o; }
  function state() { var s = {}; Object.keys(IDS).forEach(function (k) { s[k] = $(IDS[k]).value; }); s.lumps = lumpRows(); s.inc = {}; INC.forEach(function (k) { s.inc[k] = $('ns-i-' + k).checked; }); return s; }
  function addLump(y, m, a, focus) {
    if (document.querySelectorAll('#ns-lumps .lump').length >= MAXL) { note('Up to ' + MAXL + ' one-time payments'); return; }
    var d = document.createElement('div'); d.className = 'lump';
    d.innerHTML = '<div class="ns-f"><label class="ns-l">Loan year</label><input class="ns-in ly" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="e.g. 3" value="' + esc(y || '') + '"></div><div class="ns-f"><label class="ns-l">Month of that year (1–12)</label><input class="ns-in lm" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="1" value="' + esc(m || '') + '"></div><div class="ns-f"><label class="ns-l">Amount</label><input class="ns-in la" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="e.g. 200000" value="' + esc(a || '') + '"></div><button type="button" class="btn2" data-act="rmlump" aria-label="Remove this one-time payment">Remove</button>';
    $('ns-lumps').appendChild(d); if (focus) d.querySelector('.ly').focus();
  }
  function setState(s) { Object.keys(IDS).forEach(function (k) { if (s[k] !== undefined) $(IDS[k]).value = s[k]; }); INC.forEach(function (k) { if (s.inc && s.inc[k] !== undefined) $('ns-i-' + k).checked = !!s.inc[k]; }); $('ns-lumps').innerHTML = ''; (s.lumps || []).slice(0, MAXL).forEach(function (l) { addLump(l.y, l.m, l.amount); }); }
  function defaults() { var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 2; if (m > 12) { m = 1; y++; } return { amount: '5000000', rate: '8.5', years: '20', months: '0', start: y + '-' + String(m).padStart(2, '0') + '-01', cur: 'INR', mx: '5000', yx: '', ym: String(m), ref: '', cr: '', cy: '', cm: '', lumps: [], inc: { annual: true, monthly: true, chart: true, extra: true, cmp: true } }; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && typeof x.s.amount === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() { var h = $('ns-hist'); if (!H.length) { h.innerHTML = '<p class="note">Your last ten reports appear here. They are kept only in this browser.</p>'; return; } h.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>'; }
  function push(x) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(x.s)) return; H.unshift({ s: x.s, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(id, b) { var el = $(id); if (!el) return; el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }
  function clearMarks() { Object.keys(IDS).forEach(function (k) { mark(IDS[k], false); }); }
  function which(msg) { var t = msg.toLowerCase(), c = /^comparison loan/.test(t); return /loan amount/.test(t) ? 'ns-amt' : /interest rate/.test(t) ? (c ? 'ns-cr' : 'ns-rate') : /term in years|loan term/.test(t) ? (c ? 'ns-cy' : 'ns-yrs') : /in months/.test(t) ? (c ? 'ns-cm' : 'ns-mos') : /start date/.test(t) ? 'ns-start' : /extra monthly/.test(t) ? 'ns-mx' : /extra yearly/.test(t) ? 'ns-yx' : ''; }
  function input(s, ascii) {
    return { amount: s.amount, rate: s.rate, years: s.years, months: s.months, start: s.start, cur: s.cur, monthlyExtra: s.mx, yearlyExtra: s.yx, yearlyMonth: s.ym, reference: s.ref, ascii: !!ascii, include: s.inc,
      lumps: s.lumps.filter(function (l) { return String(l.y).trim() || String(l.amount).trim(); }).map(function (l) { return { n: String((parseInt(l.y, 10) - 1) * 12 + (parseInt(l.m, 10) || 1)), amount: l.amount }; }), cmp: { rate: s.cr, years: s.cy, months: s.cm } };
  }
  function cell(c, f) { return esc(mn(LR.cellText(c, f))); }
  function chartSvg(sec, f) {
    var ch = sec.chart, W = 640, Hh = 260, L = 70, Rr = 14, T = 12, B = 40, pw = W - L - Rr, ph = Hh - T - B, mx = 0, Y = ch.years.length - 1, g = '';
    ch.series.forEach(function (s) { s.values.forEach(function (v) { if (v > mx) mx = v; }); }); var p = Math.pow(10, Math.floor(Math.log10(mx / 100 || 1))), top = (Math.ceil(mx / 100 / p) * p * 100) || 100, x = function (k) { return L + (Y ? k / Y * pw : 0); }, y = function (v) { return T + ph - v / top * ph; };
    for (var t = 0; t <= 4; t++) { var v = top * t / 4; g += '<line class="gx" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + esc(f(v).replace(/\.00$/, '')) + '</text>'; }
    var step = Math.max(1, Math.ceil(Y / 10)); for (var k = 0; k <= Y; k += step) g += '<text class="ax" x="' + x(k) + '" y="' + (Hh - 20) + '" text-anchor="middle">' + ch.years[k] + '</text>'; g += '<text class="ax" x="' + (L + pw / 2) + '" y="' + (Hh - 4) + '" text-anchor="middle">Loan year</text>';
    var lines = ch.series.map(function (s, i) { var d = ''; s.values.forEach(function (v, q) { d += (q ? 'L' : 'M') + x(q).toFixed(1) + ' ' + y(v).toFixed(1); }); return '<path class="sl s' + i + '" d="' + d + '"' + (i ? ' stroke-dasharray="8 4"' : '') + '/>'; }).join('');
    var leg = '<p class="lgd">' + ch.series.map(function (s, i) { return '<span class="lgi"><svg width="30" height="10" aria-hidden="true"><line class="sl s' + i + '" x1="0" x2="30" y1="5" y2="5"' + (i ? ' stroke-dasharray="8 4"' : '') + '/></svg> ' + esc(s.name) + '</span>'; }).join(' ') + '</p>';
    return leg + '<svg class="amc" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(sec.title + ': ' + ch.series.map(function (s) { return s.name + ' falls from ' + f(s.values[0]) + ' to ' + f(s.values[s.values.length - 1]); }).join('; ')) + '">' + g + lines + '</svg>';
  }
  function preview(m) {
    var f = m.fmt;
    return '<div id="ns-report"><h2 class="rep-t">' + esc(m.title) + '</h2><p class="note">Calculation date: ' + esc(m.date) + '</p>' + m.sections.map(function (sec) {
      var h = '<h3 class="rh">' + esc(sec.title) + '</h3>';
      if (sec.kv) return h + '<table class="ns-t kvt"><tbody>' + sec.kv.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + cell(r[1], f) + '</td></tr>'; }).join('') + '</tbody></table>';
      if (sec.chart) return h + chartSvg(sec, f);
      if (sec.head) return h + '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(sec.title) + '"><table class="ns-t ns-m"><thead><tr>' + sec.head.map(function (x) { return '<th scope="col">' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + sec.rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i && typeof c !== 'string' || (i && c && /\d/.test(c) && sec.id !== 'monthly') ? ' class="r"' : '') + '>' + cell(c, f) + '</td>'; }).join('') + '</tr>'; }).join('') + (sec.total ? '<tr class="tot">' + sec.total.map(function (c, i) { return '<td' + (i ? ' class="r"' : '') + '>' + cell(c, f) + '</td>'; }).join('') + '</tr>' : '') + '</tbody></table></div>' + (sec.notes || []).map(function (t) { return '<p class="note">' + esc(mn(t)) + '</p>'; }).join('');
      return h + '<ul class="vl">' + sec.text.map(function (t) { return '<li>' + esc(mn(t)) + '</li>'; }).join('') + '</ul>';
    }).join('') + '</div>';
  }
  function render() {
    var s = state(), m; clearMarks();
    $('ns-q').textContent = (s.amount.trim() || '?') + ' · ' + (s.rate.trim() || '?') + ' % · ' + (s.years.trim() || '0') + ' y ' + (s.months.trim() || '0') + ' m';
    m = LR.build(input(s, false));
    if (!m.ok) { var id = which(m.error || ''); if (id && !m.empty) mark(id, true); $('ns-err').textContent = m.empty ? (m.hint || '') : m.error; $('ns-err').classList.toggle('ns-hint', !!m.empty); $('ns-out').innerHTML = ''; $('ns-repcard').hidden = true; $('ns-verify').innerHTML = ''; model = null; last = null; setBtns(false); return; }
    model = m; $('ns-err').textContent = (m.solved.warnings || []).join(' '); $('ns-err').classList.remove('ns-hint'); $('ns-repcard').hidden = false; setBtns(true);
    var r = m.solved; $('ns-out').innerHTML = '<p class="big">' + esc(mn(r.sentence || r.summary.split('\n')[0])) + '</p>';
    $('ns-report-host').innerHTML = preview(m);
    $('ns-verify').innerHTML = '<p>' + (m.verifyOk ? flag('Verified', false) + ' Every loan check agrees with the schedules used in the report.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '✓ ' : '✗ ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { s: s, e: r.sentence || 'Loan report' }; clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function setBtns(on) { document.querySelectorAll('[data-dl]').forEach(function (b) { b.disabled = !on; }); }
  function download(name, data, type) { var b = new Blob([data], { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  function fname(ext) { var d = new Date(); return 'loan-amortization-report-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.' + ext; }
  var EX = {
    home: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '5000', yx: '', cr: '', cy: '', cm: '', lumps: [] },
    plain: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', yx: '', cr: '', cy: '', cm: '', lumps: [] },
    lump: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', yx: '', cr: '', cy: '', cm: '', lumps: [{ y: '3', m: '1', amount: '200000' }] },
    cmp: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', yx: '', cr: '8', cy: '15', cm: '', lumps: [] },
    usd: { amount: '300000', rate: '6.5', years: '30', months: '0', cur: 'USD', mx: '200', yx: '', cr: '6', cy: '15', cm: '', lumps: [] }
  };
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.s); render(); } return; }
    if (b.dataset.ex) { var d = defaults(), s = Object.assign({}, d, EX[b.dataset.ex]); setState(s); render(); return; }
    var dl = b.dataset.dl;
    if (dl && model) {
      try {
        if (dl === 'pdf') { var pm = LR.build(input(state(), true)); download(fname('pdf'), LR.pdf(pm), 'application/pdf'); note('PDF downloaded'); }
        else if (dl === 'xlsx') { download(fname('xlsx'), LR.xlsx(LR.build(input(state(), false))), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); note('Excel file downloaded'); }
        else if (dl === 'csv') { download('loan-monthly-schedule.csv', LR.csv(model), 'text/csv;charset=utf-8'); note('CSV downloaded'); }
        else if (dl === 'csva') { download('loan-annual-summary.csv', LR.csvAnnual(model), 'text/csv;charset=utf-8'); note('CSV downloaded'); }
        else if (dl === 'print') window.print();
        else if (dl === 'copy') copy(model.solved.summary);
      } catch (err) { $('ns-err').textContent = 'Could not create the file: ' + err.message; }
      return;
    }
    var a = b.dataset.act; if (!a) return;
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'addlump') { addLump('', '', '', true); return; }
    if (a === 'rmlump') { var row = b.closest('.lump'); if (row) row.parentNode.removeChild(row); render(); return; }
    if (a === 'clearall') { setState({ amount: '', rate: '', years: '', months: '', mx: '', yx: '', cr: '', cy: '', cm: '', ref: '', lumps: [] }); render(); $('ns-amt').focus(); return; }
    if (a === 'reset') { setState(defaults()); render(); $('ns-amt').focus(); }
  });
  $('ns').addEventListener('input', function (e) { if (e.target.matches('input[type=text],input[type=date]')) render(); });
  $('ns').addEventListener('change', function (e) { if (e.target.matches('select,input[type=checkbox]')) render(); });
  $('ns').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.matches('input')) { clearTimeout(timer); render(); if (last) push(last); } });
  loadH(); drawH(); setState(defaults()); render();
})();
