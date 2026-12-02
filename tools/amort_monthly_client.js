/* Elecmetric Loan Amortization Calculator: page script for Mode 02 (Detailed Monthly Amortization Schedule). Inlined by tools/amort_monthly_page.js after tools/amort_engine.js.
   The schedule, search, one-payment breakdown and CSV all come from the shared engine (LoanAmort.solve, searchRows, monthDetail, toCsv). Nothing is sent anywhere. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, LA = window.LoanAmort, KEY = 'elecmetric.amort.monthly.history', H = [], last = null, timer = 0, MAXL = 10, res = null, pg = 0, sel = 1, printAll = false, shown = [];
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'], AUD: ['A$', 'en-AU'], CAD: ['C$', 'en-CA'] };
  var IDS = { amount: 'ns-amt', rate: 'ns-rate', years: 'ns-yrs', months: 'ns-mos', start: 'ns-start', cur: 'ns-cur', mx: 'ns-mx', yx: 'ns-yx', ym: 'ns-ym', bal: 'ns-bal' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=\d)/g, '$1−'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function money(c) {
    var cc = CUR[$('ns-cur').value] || CUR.INR, b = typeof c === 'bigint' ? c : BigInt(Math.round(c)), neg = b < 0n, a = neg ? -b : b, w = a / 100n, f = (a % 100n).toString().padStart(2, '0'), ws;
    try { ws = new Intl.NumberFormat(cc[1]).format(w); } catch (e) { ws = w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    return (neg ? '-' : '') + cc[0] + ws + '.' + f;
  }
  function short(c) { var v = c / 100, a = Math.abs(v), cc = $('ns-cur').value; if (cc === 'INR') return a >= 1e7 ? +(v / 1e7).toFixed(2) + ' Cr' : a >= 1e5 ? +(v / 1e5).toFixed(2) + ' L' : a >= 1e3 ? +(v / 1e3).toFixed(1) + ' k' : String(+v.toFixed(0)); return a >= 1e9 ? +(v / 1e9).toFixed(2) + ' B' : a >= 1e6 ? +(v / 1e6).toFixed(2) + ' M' : a >= 1e3 ? +(v / 1e3).toFixed(1) + ' k' : String(+v.toFixed(0)); }
  function table(head, rows, cls) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t' + (cls ? ' ' + cls : '') + '"><thead><tr>' + head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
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
  function defaults() { var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 2; if (m > 12) { m = 1; y++; } return { amount: '5000000', rate: '8.5', years: '20', months: '0', start: y + '-' + String(m).padStart(2, '0') + '-01', cur: 'INR', mx: '', yx: '', ym: String(m), bal: '1', lumps: [] }; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && typeof x.s.amount === 'string' && typeof x.s.rate === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var hist = $('ns-hist'); if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(x.s)) return; H.unshift({ s: x.s, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(id, b) { var el = $(id); el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }
  function clearMarks() { Object.keys(IDS).forEach(function (k) { var el = $(IDS[k]); if (el && el.classList) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); } }); }
  function which(msg) { var t = msg.toLowerCase(); return /loan amount/.test(t) ? 'ns-amt' : /interest rate/.test(t) ? 'ns-rate' : /term in years|loan term/.test(t) ? 'ns-yrs' : /in months/.test(t) ? 'ns-mos' : /start date/.test(t) ? 'ns-start' : /extra monthly/.test(t) ? 'ns-mx' : /extra yearly/.test(t) ? 'ns-yx' : /month of the extra yearly/.test(t) ? 'ns-ym' : ''; }
  function preview(s) { var a = s.amount.trim(), r = s.rate.trim(), y = s.years.trim() || '0', m = s.months.trim() || '0'; $('ns-q').textContent = (a ? '' : '?') + (a ? money(Math.round(parseFloat(a.replace(/[^0-9.]/g, '') || '0') * 100)).replace(/\.00$/, '') : '') + ' · ' + (r || '?') + ' % · ' + y + ' y ' + m + ' m'; }
  function hideSchedule(on) { ['ns-schedcard', 'ns-inspcard', 'ns-chartcard'].forEach(function (id) { $(id).hidden = on; }); }
  function fail(r, s) {
    clearMarks(); var id = which(r.error || ''); if (id && !r.empty) mark(id, true);
    $('ns-err').textContent = r.empty ? (r.hint || '') : r.error; $('ns-err').classList.toggle('ns-hint', !!r.empty);
    $('ns-out').innerHTML = ''; $('ns-verify').innerHTML = ''; $('ns-steps').innerHTML = '<p class="note">Enter a loan amount, rate, term and start date to see the working.</p>'; last = null; res = null; hideSchedule(true); preview(s);
  }
  /* ---------- chart: what each payment is made of (bars; payments are grouped when there are more than 150) ---------- */
  function chart(r) {
    var W = 640, Hh = 240, L = 62, Rr = 14, T = 12, B = 40, pw = W - L - Rr, ph = Hh - T - B, rows = r.rows, nmax = rows.length, grp = Math.max(1, Math.ceil(nmax / 150)), bars = [], i, j, k, g, ymax = 1;
    for (i = 0; i < nmax; i += grp) { g = rows.slice(i, i + grp); var si = 0, sp = 0; g.forEach(function (x) { si += x.interest; sp += x.principal + x.extra; }); bars.push({ i: si / g.length, p: sp / g.length }); }
    bars.forEach(function (b) { if (b.i + b.p > ymax) ymax = b.i + b.p; }); (function () { var pw10 = Math.pow(10, Math.floor(Math.log10(ymax))), m = ymax / pw10; ymax = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 4 ? 4 : m <= 8 ? 8 : 10) * pw10; })();
    var bw = pw / bars.length, y = function (v) { return (T + ph * (1 - v / ymax)).toFixed(1); }, s = '';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (t) { var yy = T + ph * (1 - t); s += '<line class="gx" x1="' + L + '" y1="' + yy.toFixed(1) + '" x2="' + (W - Rr) + '" y2="' + yy.toFixed(1) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + esc(short(Math.round(ymax * t))) + '</text>'; });
    bars.forEach(function (b, n) { var x = L + n * bw, w = Math.max(0.6, bw - (bw > 3 ? 0.6 : 0)); s += '<rect class="bp" x="' + x.toFixed(2) + '" y="' + y(b.p) + '" width="' + w.toFixed(2) + '" height="' + (ph * b.p / ymax).toFixed(1) + '"/><rect class="bi" x="' + x.toFixed(2) + '" y="' + y(b.p + b.i) + '" width="' + w.toFixed(2) + '" height="' + (ph * b.i / ymax).toFixed(1) + '"/>'; });
    var yrs = Math.max(1, Math.ceil(nmax / 12)), step = yrs <= 6 ? 1 : yrs <= 12 ? 2 : yrs <= 30 ? 5 : 10;
    for (k = 0; k <= yrs; k += step) { j = L + pw * Math.min(k * 12, nmax) / nmax; s += '<text class="ax" x="' + j.toFixed(1) + '" y="' + (Hh - 22) + '" text-anchor="middle">' + k + '</text>'; }
    s += '<text class="ax" x="' + (L + pw / 2) + '" y="' + (Hh - 6) + '" text-anchor="middle">Years from the start</text>';
    return '<svg class="amc" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Stacked bar chart of each monthly payment: interest on top, principal below. Interest is largest in the first payments and shrinks; principal grows.">' + s + '</svg>' +
      '<p class="note"><span class="lg bp"></span> principal (instalment part plus any extra) &nbsp; <span class="lg bi"></span> interest' + (grp > 1 ? ' &nbsp; Each bar is the average of ' + grp + ' consecutive payments.' : ' &nbsp; One bar per payment.') + '</p>';
  }
  /* ---------- summary ---------- */
  function summary(r) {
    var M = money, ex = r.hasExtras, rows = [['Regular monthly payment', M(r.emi), 'Instalment of principal and interest, the same every month'], ['Payments in the schedule', r.actual + (ex ? ' of ' + r.scheduled + ' scheduled' : '') + ' (' + r.actualText + ')', 'First payment ' + r.firstDate], ['Total interest', M(r.totalInterest), (Math.round(r.totalInterest / r.principal * 1000) / 10) + ' % of the principal'], ['Total paid', M(r.totalPaid), 'Principal ' + M(r.principal) + ' plus interest ' + M(r.totalInterest)], ['Final payment', r.payoffDate, 'Payment ' + r.finalIndex + ' of ' + M(r.finalInstalment) + ', adjusted to clear the balance']];
    if (ex) rows.push(['Interest saved by the extra payments', M(r.interestSaved), r.timeSaved + ' sooner (' + r.monthsSaved + (r.monthsSaved === 1 ? ' payment' : ' payments') + ')']);
    return '<div class="res"><div class="big"><span class="rbig">' + esc(M(r.emi)) + '</span><span class="ns-flag">per month</span>' + cp(M(r.emi), 'Copy the monthly instalment') + '</div><div class="sub">' + r.actual + ' payments below · Total interest ' + esc(M(r.totalInterest)) + ' · Paid off ' + esc(r.payoffDate) + '</div></div>' +
      (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) + '<p class="note">' + esc(r.notes[0]) + '</p>';
  }
  /* ---------- schedule table ---------- */
  function yearOptions(r) {
    var sel0 = $('ns-yr').value, o = '<option value="">All loan years</option>', seen = {};
    r.rows.forEach(function (x) { if (!seen[x.yr]) { seen[x.yr] = { a: x }; } seen[x.yr].b = x; });
    Object.keys(seen).forEach(function (k) { var a = seen[k].a, b = seen[k].b; o += '<option value="' + k + '">Loan year ' + k + ' (payments ' + a.n + '–' + b.n + ')</option>'; });
    $('ns-yr').innerHTML = o; if (seen[sel0]) $('ns-yr').value = sel0;
  }
  function filtered() {
    var rows = res.rows, yv = $('ns-yr').value, sr; if (yv) rows = rows.filter(function (x) { return x.yr === +yv; });
    sr = LA.searchRows(rows, $('ns-find').value); if (!sr.ok) return { ok: false, error: sr.error, rows: [] };
    var hasQ = !!$('ns-find').value.trim(); return { ok: true, rows: sr.rows, label: yv ? (hasQ ? sr.label + ', loan year ' + yv : 'loan year ' + yv) : sr.label, filtered: !!yv || hasQ };
  }
  function drawTable() {
    if (!res) return; var f = filtered(), rows = f.rows, M = money, psv = $('ns-ps').value, ps = printAll || psv === 'all' ? Math.max(1, rows.length) : +psv, pages = Math.max(1, Math.ceil(rows.length / ps)), a, b, view, tot = { r: 0, e: 0, i: 0, p: 0 };
    if (pg >= pages) pg = pages - 1; if (pg < 0) pg = 0; a = pg * ps; b = Math.min(rows.length, a + ps); view = rows.slice(a, b); shown = rows;
    $('ns-fmsg').textContent = f.ok ? '' : f.error; $('ns-fmsg').classList.toggle('ns-warn', !f.ok);
    rows.forEach(function (x) { tot.r += x.regular; tot.e += x.extra; tot.i += x.interest; tot.p += x.principal; });
    var body = view.map(function (x) {
      return '<tr class="' + (x.n === sel ? 'sel ' : '') + (x.extra > 0 ? 'ex ' : '') + (x.n % 12 === 1 ? 'yr' : '') + '"><td class="pn"><button type="button" class="pnb" data-pick="' + x.n + '" aria-label="Inspect payment ' + x.n + '">' + x.n + '</button></td>' + td(x.date) + td(M(x.open), 'r') + td(M(x.regular), 'r') + td(M(x.extra), 'r') + td(M(x.interest), 'r') + td(M(x.principal), 'r') + td(M(x.close), 'r') + td(M(x.cumInterest), 'r') + td(M(x.cumPrincipal), 'r') + '</tr>';
    });
    if (rows.length) body.push('<tr class="tot"><td>Total</td><td>' + rows.length + (rows.length === 1 ? ' payment' : ' payments') + '</td><td></td>' + td(M(tot.r), 'r') + td(M(tot.e), 'r') + td(M(tot.i), 'r') + td(M(tot.p), 'r') + '<td></td><td></td><td></td></tr>');
    $('ns-tab').innerHTML = rows.length ? table(['No.', 'Date', 'Opening balance', 'Instalment', 'Extra payment', 'Interest', 'Principal', 'Closing balance', 'Cumulative interest', 'Cumulative principal'], body, 'ns-s ns-m') : (f.ok ? '<p class="note">No payment matches. ' + (f.filtered ? 'Clear the search or choose another loan year.' : '') + '</p>' : '');
    var info = rows.length ? 'Showing ' + (a + 1) + '–' + b + ' of ' + rows.length + (f.filtered ? ' matching payments (' + esc(f.label) + ')' : ' payments') + (res.hasExtras ? '. Rows with an extra payment are shaded.' : '.') : '';
    $('ns-pager').innerHTML = (rows.length ? '<p class="note" style="margin:6px 0">' + info + '</p>' : '') + (pages > 1 && !printAll ? '<div class="ns-act"><button type="button" class="btn2" data-act="pfirst"' + (pg === 0 ? ' disabled' : '') + '>« First</button><button type="button" class="btn2" data-act="pprev"' + (pg === 0 ? ' disabled' : '') + '>‹ Previous</button><span class="note" style="margin:0 6px">Page ' + (pg + 1) + ' of ' + pages + '</span><button type="button" class="btn2" data-act="pnext"' + (pg >= pages - 1 ? ' disabled' : '') + '>Next ›</button><button type="button" class="btn2" data-act="plast"' + (pg >= pages - 1 ? ' disabled' : '') + '>Last »</button></div>' : '');
    $('ns-csvb').textContent = f.filtered ? 'Download CSV (' + rows.length + ' shown)' : 'Download CSV (all ' + rows.length + ')'; $('ns-csvb').disabled = !rows.length; $('ns-tsvb').disabled = !rows.length;
  }
  /* ---------- one payment ---------- */
  function drawDetail() {
    if (!res) return; var v = $('ns-bal').value.trim(), n = sel, msg = '';
    if (v === '') { n = 1; } else if (!/^\d+$/.test(v) || +v < 1 || +v > res.actual) { msg = 'Enter a payment number from 1 to ' + res.actual + '.'; n = sel; } else n = +v;
    sel = n; $('ns-balmsg').textContent = msg; $('ns-bal').classList.toggle('bad', !!msg); $('ns-bal').setAttribute('aria-invalid', String(!!msg));
    var d = LA.monthDetail(res, n), x = d.row, M = money, f = res.rows[0], fs = LA.monthDetail(res, 1);
    var tbl = table(['Quantity', 'Amount'], [['Payment number and date', n + ' of ' + res.actual + ', ' + x.date], ['Opening balance', M(x.open)], ['Regular instalment', M(x.regular)], ['of which interest', M(x.interest)], ['of which principal', M(x.principal)], ['Extra payment (all to principal)', M(x.extra)], ['Total reducing the loan this month', M(d.principalAll)], ['Closing balance', M(x.close) + ' (' + d.balancePct + ' % of the loan)'], ['Interest paid so far', M(x.cumInterest)], ['Principal repaid so far', M(x.cumPrincipal)]].map(function (q) { return '<tr>' + td(q[0]) + td(q[1], 'r') + '</tr>'; }));
    var bar = '<div class="rbar" role="img" aria-label="Of everything paid in payment ' + n + ': interest ' + d.interestPct + ' percent, principal ' + (Math.round((d.principalPct) * 10) / 10) + ' percent' + (x.extra ? ', extra ' + d.extraPct + ' percent' : '') + '"><div class="rseg c1" style="flex:' + Math.max(d.interestPct, 0.0001) + '">' + (d.interestPct >= 12 ? d.interestPct + ' %' : '') + '</div><div class="rseg c0" style="flex:' + Math.max(d.principalPct, 0.0001) + '">' + (d.principalPct >= 12 ? d.principalPct + ' %' : '') + '</div>' + (x.extra ? '<div class="rseg c2" style="flex:' + d.extraPct + '">' + (d.extraPct >= 12 ? d.extraPct + ' %' : '') + '</div>' : '') + '</div>';
    var txt = 'Of the ' + M(d.total) + ' paid in payment ' + n + ' (' + x.date + '), ' + M(x.interest) + ' (' + d.interestPct + ' %) is interest and ' + M(d.principalAll) + ' (' + (Math.round((100 - d.interestPct) * 10) / 10) + ' %) reduces the loan' + (x.extra ? ', including an extra ' + M(x.extra) : '') + '. ' + (n === 1 ? 'This is the first payment, so interest is charged on the full loan.' : 'In payment 1 the interest share was ' + fs.interestPct + ' %, so ' + (d.interestPct < fs.interestPct ? 'it has fallen by ' + (Math.round((fs.interestPct - d.interestPct) * 10) / 10) + ' percentage points as the balance has fallen.' : 'it has not fallen.'));
    $('ns-insp').innerHTML = tbl + '<p class="pbl">Share of this payment: <span class="lg bi"></span> interest <span class="lg bp"></span> principal' + (x.extra ? ' <span class="lg bx"></span> extra' : '') + '</p>' + bar + '<p>' + esc(mn(txt)) + '</p><div class="ns-act"><button type="button" class="btn2" data-act="iprev"' + (n <= 1 ? ' disabled' : '') + '>‹ Previous payment</button><button type="button" class="btn2" data-act="inext"' + (n >= res.actual ? ' disabled' : '') + '>Next payment ›</button>' + cp(txt, 'Copy this payment breakdown', 'Copy breakdown') + '</div>';
    void f;
  }
  /* ---------- main ---------- */
  function render() {
    var s = state(), r = LA.solve({ amount: s.amount, rate: s.rate, years: s.years, months: s.months, start: s.start, monthlyExtra: s.mx, yearlyExtra: s.yx, yearlyMonth: s.ym, lumps: s.lumps, fmt: money });
    if (!r.ok) return fail(r, s);
    clearMarks(); $('ns-err').textContent = ''; $('ns-err').classList.remove('ns-hint'); preview(s); res = r; hideSchedule(false); yearOptions(r); if (sel > r.actual) sel = r.actual;
    $('ns-out').innerHTML = summary(r) + '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '</div>';
    drawTable(); drawDetail(); $('ns-chart').innerHTML = chart(r);
    $('ns-steps').innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    var ck = r.verify.slice(), ok = function (t, b) { ck.push([t, !!b]); }, rows = r.rows, sI = 0, sR = 0, sE = 0, i;
    rows.forEach(function (x) { sI += x.interest; sR += x.regular; sE += x.extra; });
    ok('Table totals: instalments ' + money(sR) + ' + extra ' + money(sE) + ' = total paid ' + money(r.totalPaid), sR + sE === r.totalPaid);
    ok('Table interest column adds up to the total interest ' + money(r.totalInterest) + ', and the last cumulative interest agrees', sI === r.totalInterest && rows[rows.length - 1].cumInterest === r.totalInterest);
    var chain = true; for (i = 1; i < rows.length; i++) if (rows[i].open !== rows[i - 1].close) { chain = false; break; }
    ok('Each payment’s opening balance is the previous payment’s closing balance, and the first opens at the loan amount', chain && rows[0].open === r.principal);
    var inc = true; for (i = 1; i < rows.length; i++) if (!(rows[i].iso > rows[i - 1].iso)) { inc = false; break; }
    ok('Payment dates run forward one month at a time with no repeats', inc);
    ok('The last cumulative principal (including extra) equals the loan amount ' + money(r.principal), rows[rows.length - 1].cumPrincipal === r.principal);
    var allOk = ck.every(function (v) { return v[1]; });
    $('ns-verify').innerHTML = '<p>' + (allOk ? flag('Verified', false) + ' Every check below agrees with the schedule.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + ck.map(function (v) { return '<li>' + (v[1] ? '✓ ' : '✗ ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    var st = state(); last = { s: st, e: r.sentence }; clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, text, type) { var b = new Blob([text], { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  function csvText() { var f = filtered(); return '﻿' + LA.toCsv(f.rows, true); }
  function pickRow(n) { sel = n; $('ns-bal').value = String(n); drawDetail(); drawTable(); var c = $('ns-inspcard'); if (c && c.scrollIntoView) { try { c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} } }
  var EX = { home: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', yx: '', lumps: [] }, home5k: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '5000', yx: '', lumps: [] }, lump: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', yx: '100000', lumps: [{ n: '36', amount: '200000' }] }, cnet: { amount: '200000', rate: '6', years: '15', months: '0', cur: 'USD', mx: '', yx: '', lumps: [] }, car: { amount: '800000', rate: '9.25', years: '5', months: '0', cur: 'INR', mx: '', yx: '', lumps: [] }, zero: { amount: '120000', rate: '0', years: '2', months: '6', cur: 'USD', mx: '', yx: '', lumps: [] }, short: { amount: '25000', rate: '14', years: '0', months: '18', cur: 'GBP', mx: '500', yx: '', lumps: [] } };
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.pick) { pickRow(+b.dataset.pick); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.s); sel = +(x.s.bal || 1) || 1; pg = 0; render(); } return; }
    if (b.dataset.ex) { var d = defaults(), s = Object.assign({}, d, EX[b.dataset.ex]); s.ym = d.ym; setState(s); sel = 1; pg = 0; $('ns-find').value = ''; render(); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'print') { printAll = true; drawTable(); window.print(); setTimeout(function () { printAll = false; drawTable(); }, 400); return; }
    if (a === 'csv') { download('monthly-amortization-schedule.csv', csvText(), 'text/csv;charset=utf-8'); return; }
    if (a === 'tsv') { copy(LA.toCsv(shown, true).replace(/,/g, '\t')); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'addlump') { addLump('', '', true); return; }
    if (a === 'rmlump') { var row = b.closest('.lump'); if (row) row.parentNode.removeChild(row); render(); return; }
    if (a === 'clearall') { setState({ amount: '', rate: '', years: '', months: '', mx: '', yx: '', lumps: [] }); render(); $('ns-amt').focus(); return; }
    if (a === 'reset') { setState(defaults()); sel = 1; pg = 0; $('ns-find').value = ''; $('ns-yr').value = ''; render(); $('ns-amt').focus(); return; }
    if (a === 'pfirst') pg = 0; else if (a === 'pprev') pg--; else if (a === 'pnext') pg++; else if (a === 'plast') pg = 1e9;
    if (a === 'pfirst' || a === 'pprev' || a === 'pnext' || a === 'plast') { drawTable(); return; }
    if (a === 'iprev' || a === 'inext') { pickRow(sel + (a === 'inext' ? 1 : -1)); return; }
    if (a === 'cfind') { $('ns-find').value = ''; $('ns-yr').value = ''; pg = 0; drawTable(); $('ns-find').focus(); }
  });
  $('ns').addEventListener('input', function (e) {
    var t = e.target; if (!t.matches('input')) return;
    if (t.id === 'ns-find') { pg = 0; drawTable(); return; }
    if (t.id === 'ns-bal') { drawDetail(); drawTable(); clearTimeout(timer); return; }
    render();
  });
  $('ns').addEventListener('change', function (e) {
    var t = e.target; if (!t.matches('select')) return;
    if (t.id === 'ns-yr' || t.id === 'ns-ps') { pg = 0; drawTable(); return; }
    render();
  });
  $('ns').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.matches('input') && ev.target.id !== 'ns-find' && ev.target.id !== 'ns-bal') { clearTimeout(timer); render(); if (last) push(last); } });
  loadH(); drawH(); setState(defaults()); render();
})();
