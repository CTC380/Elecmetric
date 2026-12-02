/* Elecmetric Loan Amortization Calculator: page script for Mode 01 (Universal Loan Amortization). Inlined by tools/amort_page.js after tools/amort_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, LA = window.LoanAmort, KEY = 'elecmetric.amort.universal.history', H = [], last = null, timer = 0, MAXL = 10;
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'], AUD: ['A$', 'en-AU'], CAD: ['C$', 'en-CA'] };
  var IDS = { amount: 'ns-amt', rate: 'ns-rate', years: 'ns-yrs', months: 'ns-mos', start: 'ns-start', cur: 'ns-cur', mx: 'ns-mx', yx: 'ns-yx', ym: 'ns-ym', bal: 'ns-bal' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=\d)/g, '$1−'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function money(c) { // cents (Number or BigInt) -> "₹50,00,000.00"
    var cc = CUR[$('ns-cur').value] || CUR.INR, b = BigInt(c), neg = b < 0n, a = neg ? -b : b, w = a / 100n, f = (a % 100n).toString().padStart(2, '0'), ws;
    try { ws = new Intl.NumberFormat(cc[1]).format(w); } catch (e) { ws = w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    return (neg ? '-' : '') + cc[0] + ws + '.' + f;
  }
  function table(head, rows, cls) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t' + (cls ? ' ' + cls : '') + '"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function lumpRows() { var o = []; document.querySelectorAll('#ns-lumps .lump').forEach(function (r) { o.push({ n: r.querySelector('.ln').value, amount: r.querySelector('.la').value }); }); return o; }
  function state() { var s = {}; Object.keys(IDS).forEach(function (k) { s[k] = $(IDS[k]).value; }); s.lumps = lumpRows(); return s; }
  function addLump(n, a, focus) {
    var rows = document.querySelectorAll('#ns-lumps .lump'); if (rows.length >= MAXL) { note('Up to ' + MAXL + ' one-time payments'); return; }
    var d = document.createElement('div'); d.className = 'lump';
    d.innerHTML = '<div class="ns-f"><label class="ns-l">Payment number</label><input class="ns-in ln" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="e.g. 36" value="' + esc(n || '') + '"></div><div class="ns-f"><label class="ns-l">Amount</label><input class="ns-in la" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="e.g. 200000" value="' + esc(a || '') + '"></div><button type="button" class="btn2" data-act="rmlump" aria-label="Remove this one-time payment">Remove</button>';
    $('ns-lumps').appendChild(d); if (focus) d.querySelector('.ln').focus();
  }
  function setState(s) {
    Object.keys(IDS).forEach(function (k) { if (s[k] !== undefined) $(IDS[k]).value = s[k]; });
    $('ns-lumps').innerHTML = ''; (s.lumps || []).slice(0, MAXL).forEach(function (l) { addLump(l.n, l.amount); });
  }
  function defaults() { var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 2; if (m > 12) { m = 1; y++; } return { amount: '5000000', rate: '8.5', years: '20', months: '0', start: y + '-' + String(m).padStart(2, '0') + '-01', cur: 'INR', mx: '', yx: '', ym: String(m), bal: '60', lumps: [] }; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && typeof x.s.amount === 'string' && typeof x.s.rate === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var hist = $('ns-hist'); if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(x.s)) return; H.unshift({ s: x.s, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(id, b) { var el = $(id); el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }
  function clearMarks() { Object.keys(IDS).forEach(function (k) { if ($(IDS[k]).classList) { $(IDS[k]).classList.remove('bad'); $(IDS[k]).setAttribute('aria-invalid', 'false'); } }); }
  function which(msg) { var t = msg.toLowerCase(); return /loan amount/.test(t) ? 'ns-amt' : /interest rate/.test(t) ? 'ns-rate' : /term in years|loan term/.test(t) ? 'ns-yrs' : /in months/.test(t) ? 'ns-mos' : /start date/.test(t) ? 'ns-start' : /extra monthly/.test(t) ? 'ns-mx' : /extra yearly/.test(t) ? 'ns-yx' : /month of the extra yearly/.test(t) ? 'ns-ym' : /payment number for the balance/.test(t) ? 'ns-bal' : ''; }
  function preview(s) { var a = s.amount.trim(), r = s.rate.trim(), y = s.years.trim() || '0', m = s.months.trim() || '0'; $('ns-q').textContent = (a ? '' : '?') + (a ? money(Math.round(parseFloat(a.replace(/[^0-9.]/g, '') || '0') * 100)).replace(/\.00$/, '') : '') + ' · ' + (r || '?') + ' % · ' + y + ' y ' + m + ' m'; }
  function fail(r, s) {
    clearMarks(); var id = which(r.error || ''); if (id && !r.empty) mark(id, true);
    $('ns-err').textContent = r.empty ? (r.hint || '') : r.error; $('ns-err').classList.toggle('ns-hint', !!r.empty);
    $('ns-out').innerHTML = ''; $('ns-verify').innerHTML = ''; $('ns-steps').innerHTML = '<p class="note">Enter a loan amount, rate, term and start date to see the working.</p>'; last = null; preview(s);
  }
  function chart(r) {
    var W = 640, Hh = 230, L = 62, R = 14, T = 12, B = 34, pw = W - L - R, ph = Hh - T - B, P0 = r.principal, nmax = r.scheduled;
    function pts(rowsArr) { var out = [[0, P0]], step = Math.max(1, Math.ceil(rowsArr.length / 120)); rowsArr.forEach(function (x, i) { if ((i + 1) % step === 0 || i === rowsArr.length - 1) out.push([x.n, x.close]); }); return out; }
    function path(a) { return a.map(function (p, i) { return (i ? 'L' : 'M') + (L + pw * p[0] / nmax).toFixed(1) + ' ' + (T + ph * (1 - p[1] / P0)).toFixed(1); }).join(' '); }
    var ticks = [0, 0.25, 0.5, 0.75, 1], g = ticks.map(function (t) { var y = T + ph * (1 - t); return '<line class="gx" x1="' + L + '" y1="' + y.toFixed(1) + '" x2="' + (W - R) + '" y2="' + y.toFixed(1) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end">' + esc(short(Math.round(P0 * t))) + '</text>'; }).join('');
    var yrs = Math.max(1, Math.round(nmax / 12)), xs = [], k, step = yrs <= 6 ? 1 : yrs <= 12 ? 2 : yrs <= 30 ? 5 : 10; for (k = 0; k <= yrs; k += step) xs.push(k);
    var xl = xs.map(function (v) { var x = L + pw * Math.min(v * 12, nmax) / nmax; return '<text class="ax" x="' + x.toFixed(1) + '" y="' + (Hh - 12) + '" text-anchor="middle">' + v + '</text>'; }).join('');
    var o = path(pts(r.origRows)), w = r.hasExtras ? path(pts(r.rows)) : '';
    return '<h3 class="rh">Outstanding balance over the loan</h3><svg class="amc" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Line chart of the outstanding balance falling from ' + esc(money(P0)) + ' to zero over ' + esc(r.termText) + (r.hasExtras ? ', with and without extra payments' : '') + '">' + g + '<path class="l0' + (r.hasExtras ? ' dash' : '') + '" d="' + o + '"/>' + (w ? '<path class="l1" d="' + w + '"/>' : '') + xl + '<text class="ax" x="' + (L + pw / 2) + '" y="' + (Hh - 0) + '" text-anchor="middle">Years from the start</text></svg>' +
      '<p class="note">' + (r.hasExtras ? '<span class="lg l1"></span> with extra payments &nbsp; <span class="lg l0"></span> as scheduled, no extra payments' : '<span class="lg l0"></span> outstanding balance') + '</p>';
  }
  function short(c) { var v = c / 100, a = Math.abs(v), cc = $('ns-cur').value; if (cc === 'INR') return a >= 1e7 ? +(v / 1e7).toFixed(2) + ' Cr' : a >= 1e5 ? +(v / 1e5).toFixed(2) + ' L' : a >= 1e3 ? +(v / 1e3).toFixed(1) + ' k' : String(+v.toFixed(0)); return a >= 1e9 ? +(v / 1e9).toFixed(2) + ' B' : a >= 1e6 ? +(v / 1e6).toFixed(2) + ' M' : a >= 1e3 ? +(v / 1e3).toFixed(1) + ' k' : String(+v.toFixed(0)); }
  function render() {
    var s = state(); s.fmt = money; var r = LA.solve({ amount: s.amount, rate: s.rate, years: s.years, months: s.months, start: s.start, monthlyExtra: s.mx, yearlyExtra: s.yx, yearlyMonth: s.ym, lumps: s.lumps, balanceAt: s.bal, fmt: money });
    if (!r.ok) return fail(r, s);
    clearMarks(); $('ns-err').textContent = ''; $('ns-err').classList.remove('ns-hint'); preview(s);
    var ex = r.hasExtras, M = money, pT = r.totalPrincipal, iT = r.totalInterest, tot = r.totalPaid, pp = Math.round(pT / tot * 1000) / 10, ip = Math.round((100 - pp) * 10) / 10;
    var head = '<div class="res"><div class="big"><span class="rbig">' + esc(M(r.emi)) + '</span><span class="ns-flag">per month</span>' + cp(M(r.emi), 'Copy the monthly instalment') + '</div><div class="sub">Total interest ' + esc(M(iT)) + ' · Total paid ' + esc(M(tot)) + ' · Paid off ' + esc(r.payoffDate) + '</div></div>';
    var rows = [['Regular monthly payment', M(r.emi), 'Instalment of principal and interest, the same every month'], ['Scheduled instalments', r.scheduled + ' (' + r.termText + ')', 'First payment ' + r.firstDate + ', one month after the start date']];
    if (ex) rows.push(['Actual instalments', r.actual + ' (' + r.actualText + ')', 'After extra payments']);
    rows.push(['Total amount paid', M(tot), 'Principal ' + M(pT) + ' plus interest ' + M(iT)], ['Total principal repaid', M(pT), 'Equals the loan amount'], ['Total interest paid', M(iT), (Math.round(iT / pT * 1000) / 10) + ' % of the principal'], ['Final payment and payoff date', r.payoffDate, 'Payment ' + r.finalIndex], ['Final instalment', M(r.finalInstalment), 'Adjusted to clear the balance exactly'], ['Remaining principal after the final payment', M(r.remaining), 'Zero: no residual and no overpayment']);
    var adv = '';
    if (ex) adv = '<h3 class="rh">Effect of the extra payments</h3>' + table(['Result', 'Without extra', 'With extra payments'], [
      '<tr>' + td('Monthly payment') + td(M(r.orig.emi), 'r') + td(M(r.emi), 'r') + '</tr>', '<tr>' + td('Instalments') + td(String(r.orig.instalments), 'r') + td(String(r.actual), 'r') + '</tr>', '<tr>' + td('Total interest') + td(M(r.orig.interest), 'r') + td(M(iT), 'r') + '</tr>', '<tr>' + td('Total paid') + td(M(r.orig.total), 'r') + td(M(tot), 'r') + '</tr>', '<tr>' + td('Loan payoff date') + td(r.orig.end, 'r') + td(r.payoffDate, 'r') + '</tr>', '<tr class="cu">' + td('Extra principal paid') + td('—', 'r') + td(M(r.extraTotal), 'r') + '</tr>', '<tr class="cu">' + td('Interest saved') + td('—', 'r') + td(M(r.interestSaved), 'r') + '</tr>', '<tr class="cu">' + td('Time saved') + td('—', 'r') + td(r.timeSaved + ' (' + r.monthsSaved + (r.monthsSaved === 1 ? ' instalment' : ' instalments') + ')', 'r') + '</tr>']);
    var bar = '<h3 class="rh">Where the money goes</h3><div class="rbar" role="img" aria-label="Principal ' + pp + ' percent, interest ' + ip + ' percent of everything paid"><div class="rseg c0" style="flex:' + pp + '">' + (pp >= 12 ? pp + ' %' : '') + '</div><div class="rseg c1" style="flex:' + ip + '">' + (ip >= 12 ? ip + ' %' : '') + '</div></div><p class="note"><b>Principal</b> ' + esc(M(pT)) + ' (' + pp + ' %) &nbsp; <b>Interest</b> ' + esc(M(iT)) + ' (' + ip + ' %)</p>';
    var sel = r.sel, selTxt = sel.n === 0 ? 'Before the first payment, on the start date.' : sel.beyond ? 'The loan is already repaid before payment ' + sel.n + '; the figures are those at the payoff date.' : 'After payment ' + sel.n + ', ' + sel.date + '.';
    var selT = '<h3 class="rh">Outstanding balance at a chosen payment</h3>' + table(['Quantity', 'Result'], ['<tr>' + td('Balance still owed') + td(M(sel.balance), 'r') + '</tr>', '<tr>' + td('Interest paid so far') + td(M(sel.cumInterest), 'r') + '</tr>', '<tr>' + td('Principal repaid so far') + td(M(sel.cumPrincipal), 'r') + '</tr>']) + '<p class="note">' + esc(selTxt) + '</p>';
    var first = r.rows.slice(0, 12), sched = '<h3 class="rh">First ' + first.length + ' payments</h3>' + table(['No.', 'Date', 'Opening balance', 'Instalment', 'Extra', 'Interest', 'Principal', 'Closing balance'], first.map(function (x) { return '<tr>' + td(String(x.n)) + td(x.date) + td(M(x.open), 'r') + td(M(x.regular), 'r') + td(M(x.extra), 'r') + td(M(x.interest), 'r') + td(M(x.principal), 'r') + td(M(x.close), 'r') + '</tr>'; }), 'ns-s') + '<p class="note">The full table of all ' + r.actual + ' payments, with search, a one-payment breakdown and CSV download, is in <a href="../monthly-amortization-schedule/">Mode 02 (Monthly Schedule)</a>.</p>';
    $('ns-out').innerHTML = head + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) + adv + bar + chart(r) + selT + sched + '<p class="note">' + esc(r.notes[0]) + '</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    $('ns-steps').innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    $('ns-verify').innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '✓ ' : '✗ ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    var st = state(); last = { s: st, e: r.sentence, text: r.summary }; clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated in the browser by Elecmetric Loan Amortization Calculator, Mode 01 (' + location.href.split('#')[0] + ').\nAssumptions: fixed rate, equal monthly instalments, interest at one twelfth of the annual rate on the opening balance, rounded to the cent. A lender’s schedule can differ.\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'loan-amortization.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  var EX = { home: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', yx: '', lumps: [] }, home5k: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '5000', yx: '', lumps: [] }, lump: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', yx: '100000', lumps: [{ n: '36', amount: '200000' }] }, cnet: { amount: '200000', rate: '6', years: '15', months: '0', cur: 'USD', mx: '', yx: '', lumps: [] }, car: { amount: '800000', rate: '9.25', years: '5', months: '0', cur: 'INR', mx: '', yx: '', lumps: [] }, zero: { amount: '120000', rate: '0', years: '2', months: '6', cur: 'USD', mx: '', yx: '', lumps: [] }, short: { amount: '25000', rate: '14', years: '0', months: '18', cur: 'GBP', mx: '500', yx: '', lumps: [] } };
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.s); render(); } return; }
    if (b.dataset.ex) { var d = defaults(), s = Object.assign({}, d, EX[b.dataset.ex]); s.ym = d.ym; setState(s); render(); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'addlump') { addLump('', '', true); return; }
    if (b.dataset.act === 'rmlump') { var row = b.closest('.lump'); if (row) row.parentNode.removeChild(row); render(); return; }
    if (b.dataset.act === 'clearall') { setState({ amount: '', rate: '', years: '', months: '', mx: '', yx: '', lumps: [] }); render(); $('ns-amt').focus(); return; }
    if (b.dataset.act === 'reset') { setState(defaults()); render(); $('ns-amt').focus(); }
  });
  $('ns').addEventListener('input', function (e) { if (e.target.matches('input')) render(); });
  $('ns').addEventListener('change', function (e) { if (e.target.matches('select')) render(); });
  $('ns').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.matches('input')) { clearTimeout(timer); render(); if (last) push(last); } });
  loadH(); drawH(); setState(defaults()); render();
})();
