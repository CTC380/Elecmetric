/* Elecmetric Loan Amortization Calculator: page script for Mode 04 (Extra Payment & Early Payoff Optimizer). Inlined by tools/amort_extra_page.js after tools/amort_engine.js.
   The three schedules (original, Strategy A, Strategy B) and the target solver come from the shared engine (LoanAmort.optimize); the loan is checked against LoanAmort.solve. Nothing is sent anywhere. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, LA = window.LoanAmort, KEY = 'elecmetric.amort.extra.history', H = [], last = null, timer = 0, MAXL = 10, res = null;
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'], AUD: ['A$', 'en-AU'], CAD: ['C$', 'en-CA'] };
  var IDS = { amount: 'ns-amt', rate: 'ns-rate', years: 'ns-yrs', months: 'ns-mos', start: 'ns-start', cur: 'ns-cur', mx: 'ns-mx', su: 'ns-su', sk: 'ns-sk', yx: 'ns-yx', ym: 'ns-ym', bal: 'ns-bal', ty: 'ns-ty', tm: 'ns-tm' };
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

  function lumpRows() { var o = []; document.querySelectorAll('#ns-lumps .lump').forEach(function (r) { o.push({ y: r.querySelector('.ly').value, m: r.querySelector('.lm').value, amount: r.querySelector('.la').value }); }); return o; }
  function state() { var s = {}; Object.keys(IDS).forEach(function (k) { s[k] = $(IDS[k]).value; }); s.lumps = lumpRows(); return s; }
  function addLump(y, m, a, focus) {
    var rows = document.querySelectorAll('#ns-lumps .lump'); if (rows.length >= MAXL) { note('Up to ' + MAXL + ' one-time payments'); return; }
    var d = document.createElement('div'); d.className = 'lump';
    d.innerHTML = '<div class="ns-f"><label class="ns-l">Loan year</label><input class="ns-in ly" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="e.g. 3" value="' + esc(y || '') + '"></div><div class="ns-f"><label class="ns-l">Month of that year (1–12)</label><input class="ns-in lm" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="1" value="' + esc(m || '') + '"></div><div class="ns-f"><label class="ns-l">Amount</label><input class="ns-in la" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="e.g. 200000" value="' + esc(a || '') + '"></div><button type="button" class="btn2" data-act="rmlump" aria-label="Remove this one-time payment">Remove</button><p class="note lwhen" aria-live="polite"></p>';
    $('ns-lumps').appendChild(d); if (focus) d.querySelector('.ly').focus();
  }
  function lumpWhen() {
    var st = LA.parseDate($('ns-start').value);
    document.querySelectorAll('#ns-lumps .lump').forEach(function (r) {
      var y = r.querySelector('.ly').value.trim(), m = (r.querySelector('.lm').value.trim() || '1'), el = r.querySelector('.lwhen'), n;
      if (/^\d{1,3}$/.test(y) && /^\d{1,2}$/.test(m) && +y >= 1 && +m >= 1 && +m <= 12) { n = (+y - 1) * 12 + +m; el.textContent = 'Paid with payment ' + n + (st.ok ? ', due ' + LA.fmtDate(LA.addMonths(st, n)) : '') + '.'; } else el.textContent = '';
    });
  }
  function setState(s) {
    Object.keys(IDS).forEach(function (k) { if (s[k] !== undefined) $(IDS[k]).value = s[k]; });
    $('ns-lumps').innerHTML = ''; (s.lumps || []).slice(0, MAXL).forEach(function (l) { addLump(l.y, l.m, l.amount); });
  }
  function defaults() { var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 2; if (m > 12) { m = 1; y++; } return { amount: '5000000', rate: '8.5', years: '20', months: '0', start: y + '-' + String(m).padStart(2, '0') + '-01', cur: 'INR', mx: '5000', su: '', sk: 'amt', yx: '', ym: String(m), bal: '60', ty: '', tm: '', lumps: [] }; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && typeof x.s.amount === 'string' && typeof x.s.rate === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var hist = $('ns-hist'); if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(x.s)) return; H.unshift({ s: x.s, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(id, b) { var el = $(id); el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }
  function clearMarks() { Object.keys(IDS).forEach(function (k) { var el = $(IDS[k]); if (el && el.classList) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); } }); }

  function which(msg) { var t = msg.toLowerCase(); return /loan amount/.test(t) ? 'ns-amt' : /interest rate/.test(t) ? 'ns-rate' : /term in years|loan term/.test(t) ? 'ns-yrs' : /term in months|in months/.test(t) ? 'ns-mos' : /start date/.test(t) ? 'ns-start' : /yearly increase/.test(t) ? 'ns-su' : /month of the extra yearly/.test(t) ? 'ns-ym' : /extra monthly/.test(t) ? 'ns-mx' : /extra yearly/.test(t) ? 'ns-yx' : /payment number for the balance/.test(t) ? 'ns-bal' : /target in years|target loan/.test(t) ? 'ns-ty' : /target in months/.test(t) ? 'ns-tm' : ''; }
  function preview(s) { var a = s.amount.trim(), r = s.rate.trim(), y = s.years.trim() || '0', m = s.months.trim() || '0'; $('ns-q').textContent = (a ? '' : '?') + (a ? money(Math.round(parseFloat(a.replace(/[^0-9.]/g, '') || '0') * 100)).replace(/\.00$/, '') : '') + ' · ' + (r || '?') + ' % · ' + y + ' y ' + m + ' m'; }
  var CARDS = ['ns-schedcard', 'ns-inspcard', 'ns-chartcard', 'ns-tgtcard'];
  function hideCards(on, keep) { CARDS.forEach(function (id) { $(id).hidden = on && id !== keep; }); }
  function fail(r, s) {
    clearMarks(); var id = which(r.error || ''); if (id && !r.empty) mark(id, true);
    $('ns-err').textContent = r.empty ? (r.hint || '') : r.error; $('ns-err').classList.toggle('ns-hint', !!r.empty);
    $('ns-out').innerHTML = ''; $('ns-verify').innerHTML = ''; $('ns-steps').innerHTML = '<p class="note">Enter a loan amount, rate, term and start date to see the working.</p>'; last = null; res = null; hideCards(true); preview(s);
  }

  /* ---------- charts ---------- */
  function nice(v) { var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 4 ? 4 : m <= 8 ? 8 : 10) * p; }
  function balChart(r) {
    var W = 640, Hh = 260, L = 62, Rr = 14, T = 12, B = 42, pw = W - L - Rr, ph = Hh - T - B, N = r.n, ymax = nice(r.principal), s = '', k;
    var X = function (i) { return (L + pw * i / N).toFixed(1); }, Y = function (v) { return (T + ph * (1 - v / ymax)).toFixed(1); };
    [0, 0.25, 0.5, 0.75, 1].forEach(function (t) { var yy = T + ph * (1 - t); s += '<line class="gx" x1="' + L + '" y1="' + yy.toFixed(1) + '" x2="' + (L + pw) + '" y2="' + yy.toFixed(1) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + esc(short(Math.round(ymax * t))) + '</text>'; });
    var yrs = Math.max(1, Math.ceil(N / 12)), step = yrs <= 6 ? 1 : yrs <= 12 ? 2 : yrs <= 30 ? 5 : 10;
    for (k = 0; k <= yrs; k += step) s += '<text class="ax" x="' + X(Math.min(k * 12, N)) + '" y="' + (Hh - 24) + '" text-anchor="middle">' + k + '</text>';
    s += '<text class="ax" x="' + (L + pw / 2) + '" y="' + (Hh - 8) + '" text-anchor="middle">Years from the start</text>';
    function path(rows, cls) { var st = Math.max(1, Math.ceil(rows.length / 300)), d = 'M' + X(0) + ' ' + Y(r.principal), i; for (i = st; i < rows.length; i += st) d += ' L' + X(rows[i - 1].n) + ' ' + Y(rows[i - 1].close); d += ' L' + X(rows[rows.length - 1].n) + ' ' + Y(0); return '<path class="' + cls + '" d="' + d + '"/>'; }
    s += path(r.orig.rows, 'lo') + path(r.B.rows, 'lb') + path(r.A.rows, 'la');
    return '<svg class="amc" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Line chart of the outstanding balance over time for the original loan and the two strategies. Strategy A reaches zero first, Strategy B reaches zero on schedule, below the original line.">' + s + '</svg><p class="note"><span class="lg lo"></span> original &nbsp; <span class="lg la"></span> Strategy A: keep the instalment &nbsp; <span class="lg lb"></span> Strategy B: lower the instalment</p>';
  }
  function interestBars(r) {
    var mx = Math.max(r.orig.interest, 1), M = money, row = function (cls, name, v, sub) { return '<div class="ibar"><span class="ib-l">' + esc(name) + '</span><span class="ib-t"><span class="ib-f ' + cls + '" style="width:' + Math.max(0.5, v / mx * 100).toFixed(1) + '%"></span></span><span class="ib-v">' + esc(M(v)) + '</span>' + (sub ? '<span class="ib-s">' + esc(sub) + '</span>' : '') + '</div>'; };
    return row('lo', 'Original', r.orig.interest, '') + row('la', 'Strategy A', r.A.interest, 'saves ' + M(r.A.interestSaved)) + row('lb', 'Strategy B', r.B.interest, 'saves ' + M(r.B.interestSaved));
  }
  /* ---------- results ---------- */
  function compare(r) {
    var M = money, A = r.A, B = r.B, O = r.orig, bEmi = B.emiLog.length > 1 ? B.emiLog[1].emi : r.emi, bLast = B.lastScheduled, more = A.interestSaved - B.interestSaved, k = r.balanceAt;
    var balRow = k === 0 ? 'Balance at the start' : 'Outstanding balance after payment ' + k;
    var rows = [['Instalment after the first extra payment', M(r.emi), M(r.emi), M(bEmi)], ['Instalment near the end', M(r.emi), M(r.emi), M(bLast)], ['Final payment', M(O.lastInstalment), M(A.lastInstalment), M(B.lastInstalment)], ['Loan tenure', O.instalments + ' payments (' + O.tenureText + ')', A.instalments + ' payments (' + A.tenureText + ')', B.instalments + ' payments (' + B.tenureText + ')'], ['Total interest', M(O.interest), M(A.interest), M(B.interest)], ['Total paid, including extra', M(O.total), M(A.total + 0), M(B.total + 0)], ['Loan payoff date', O.payoffDate, A.payoffDate, B.payoffDate],
      ['Interest saved', '—', M(A.interestSaved), M(B.interestSaved)], ['Instalments saved', '—', A.monthsSaved + (A.monthsSaved === 1 ? ' instalment' : ' instalments'), B.monthsSaved + (B.monthsSaved === 1 ? ' instalment' : ' instalments')], ['Time saved', '—', A.timeSaved, B.timeSaved], ['Additional principal paid', '—', M(A.extraTotal), M(B.extraTotal)], [balRow + ' (revised outstanding balance)', M(O.balance), M(A.balance), M(B.balance)]];
    var head = '<div class="res"><div class="big"><span class="rbig">' + esc(M(A.interestSaved)) + '</span><span class="ns-flag">interest saved, Strategy A</span>' + cp(M(A.interestSaved), 'Copy the interest saved') + '</div><div class="sub">Loan ends ' + esc(A.timeSaved) + ' sooner, on ' + esc(A.payoffDate) + ' · Strategy B saves ' + esc(M(B.interestSaved)) + ' and lowers the instalment</div></div>';
    var why = '<p>' + esc(mn('Strategy A saves ' + M(Math.abs(more)) + (more >= 0 ? ' more' : ' less') + ' interest than Strategy B. Strategy B lowers the monthly instalment from ' + M(r.emi) + ' to ' + M(bLast) + ' by the end' + (B.instalments < r.n ? ' and still finishes ' + span(r.n - B.instalments) + ' early because the extra payments clear the balance' : ' and keeps the original ' + O.tenureText + ' term') + '.')) + '</p>';
    return head + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Result', 'Original loan', 'A: keep instalment, shorter loan', 'B: lower instalment, same term'], rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2], 'r') + td(x[3], 'r') + '</tr>'; }), 'wrapc') + why +
      '<h3 class="rh">Total interest</h3><div class="ibars">' + interestBars(r) + '</div>' +
      '<h3 class="rh">When is an extra payment credited, and what happens to future instalments?</h3><ul><li>' + esc(r.howCredited) + '</li><li><b>Strategy A</b> keeps the instalment at ' + esc(M(r.emi)) + '. The extra principal makes every later payment repay more principal and less interest, so the loan ends sooner.</li><li><b>Strategy B</b> recalculates the instalment over the months that remain after every extra payment' + (B.emiLog.length > 1 ? ', so it changes ' + (B.emiLog.length - 1) + (B.emiLog.length === 2 ? ' time' : ' times') + ' (from ' + esc(M(r.emi)) + ' to ' + esc(M(bLast)) + ')' : '') + ' and the loan still ends on schedule.</li></ul>';
  }
  function span(m) { return LA.span(m); }
  function original(r) {
    var M = money, O = r.orig;
    return '<div class="res"><div class="big"><span class="rbig">' + esc(M(r.emi)) + '</span><span class="ns-flag">per month</span></div><div class="sub">' + O.instalments + ' payments · Total interest ' + esc(M(O.interest)) + ' · Paid off ' + esc(O.payoffDate) + '</div></div><p class="note ns-hint">No extra payment entered yet. Add a monthly, yearly or one-time extra payment, or a yearly step-up, to compare the two strategies, or try an example. You can still use the target calculator below.</p>';
  }
  function yearlyTable(r) {
    var M = money; return table(['Loan year', 'Balance: original', 'Balance: A', 'Balance: B', 'Interest: original', 'Interest: A', 'Interest: B', 'Extra paid: A', 'Extra paid: B'], r.yearly.map(function (y) { return '<tr>' + td('Year ' + y.year) + td(M(y.origClose), 'r') + td(M(y.aClose), 'r') + td(M(y.bClose), 'r') + td(M(y.origInterest), 'r') + td(M(y.aInterest), 'r') + td(M(y.bInterest), 'r') + td(M(y.aExtra), 'r') + td(M(y.bExtra), 'r') + '</tr>'; }), 'ns-s ns-m') + '<p class="note">Balances are after the last payment of each loan year; a balance of zero means the loan has ended. Interest and extra payments are totals for that year.</p>';
  }
  function emiLogCard(r) {
    var M = money, lg = r.B.emiLog, show = lg.length > 14 ? lg.slice(0, 10).concat([null], lg.slice(-3)) : lg;
    var t = table(['From payment', 'Due date', 'Instalment'], show.map(function (x) { return x ? '<tr>' + td(String(x.n)) + td(x.date) + td(M(x.emi), 'r') + '</tr>' : '<tr><td colspan="3" class="note">… ' + (lg.length - 13) + ' more changes …</td></tr>'; }));
    var cut = lg.length > 1 ? 'Under Strategy B the instalment starts at ' + M(lg[0].emi) + ' and is recalculated after every payment that includes an extra amount: it takes ' + lg.length + ' different values, ending at ' + M(lg[lg.length - 1].emi) + '.' : 'No extra payment falls inside the loan, so the instalment never changes.';
    return '<p>' + esc(mn(cut)) + '</p>' + t + '<p class="note">Each new instalment is the balance after the extra payment, spread over the months that remain at the same interest rate: balance × r ÷ (1 − (1 + r)^−remaining months). Strategy A never changes the instalment, so it has no such table.</p>';
  }
  function targetCard(r) {
    var M = money, t = r.target, el = $('ns-target'); $('ns-ty').classList.toggle('bad', !!r.targetError); $('ns-tm').classList.toggle('bad', !!r.targetError); if (r.targetError) { el.innerHTML = '<p class="note ns-warn">' + esc(r.targetError) + '</p>'; return; } if (!t) { el.innerHTML = '<p class="note">Enter a target, for example 12 years, to find the extra monthly payment that clears the loan by then.</p>'; return; }
    if (t.status === 'beyond') el.innerHTML = '<p>' + flag('No extra needed', false) + ' The target of ' + esc(t.text) + ' is not shorter than the loan (' + esc(r.termText) + '), so the regular instalment already meets it.</p>';
    else if (t.status === 'already') el.innerHTML = '<p>' + flag('Already on track', false) + ' ' + esc(mn('Your yearly and one-time extra payments alone clear the loan within ' + t.text + ' (on ' + t.payoffDate + ', after ' + t.instalments + ' payments), so no extra monthly payment is needed.')) + '</p>';
    else el.innerHTML = '<div class="res"><div class="big"><span class="rbig">' + esc(M(t.monthly)) + '</span><span class="ns-flag">extra every month</span>' + cp(M(t.monthly), 'Copy the extra monthly payment') + '</div><div class="sub">to finish within ' + esc(t.text) + ' · ' + esc(t.payoffDate) + '</div></div><p>' + esc(mn('Paying ' + M(t.monthly) + ' extra every month on top of the instalment of ' + M(r.emi) + ' (Strategy A, with your other extra payments unchanged, and the monthly figure replacing any monthly extra entered above) clears the loan after ' + t.instalments + ' payments on ' + t.payoffDate + '. Total interest would be ' + M(t.interest) + ', saving ' + M(t.interestSaved) + ' and ' + t.timeSaved + '. This is the smallest monthly amount that meets the target, to the cent.')) + '</p>';
  }
  /* ---------- main ---------- */
  function render() {
    var s = state(), r = LA.optimize({ amount: s.amount, rate: s.rate, years: s.years, months: s.months, start: s.start, monthlyExtra: s.mx, stepUp: s.su, stepKind: s.sk, yearlyExtra: s.yx, yearlyMonth: s.ym, lumps: s.lumps.map(function (l) { return { y: l.y, m: l.m, amount: l.amount }; }), balanceAt: s.bal, targetYears: s.ty, targetMonths: s.tm, fmt: money });
    if (!r.ok) return fail(r, s);
    clearMarks(); $('ns-err').textContent = ''; $('ns-err').classList.remove('ns-hint'); preview(s); lumpWhen(); res = r;
    if (!r.hasExtras) {
      hideCards(true, 'ns-tgtcard'); $('ns-out').innerHTML = original(r) + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : ''); targetCard(r);
      $('ns-steps').innerHTML = '<ol class="steps">' + r.steps.slice(0, 2).map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>'; $('ns-verify').innerHTML = '<p class="note">The checks appear once an extra payment is entered.</p>'; last = null; return;
    }
    hideCards(false); $('ns-out').innerHTML = compare(r) + '<div class="ns-act">' + cp(r.summary, 'Copy the whole comparison', 'Copy comparison') + '</div>';
    $('ns-yearly').innerHTML = yearlyTable(r); $('ns-emilog').innerHTML = emiLogCard(r); $('ns-chart').innerHTML = '<h3 class="rh">Outstanding balance over time</h3>' + balChart(r); targetCard(r);
    $('ns-steps').innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    var ck = r.verify.slice(), ok = function (t, b) { ck.push([t, !!b]); };
    if (!(s.su && String(s.su).trim() && /[1-9]/.test(s.su))) { /* no step-up: Strategy A must equal the Mode 01 schedule exactly */
      var so = LA.solve({ amount: s.amount, rate: s.rate, years: s.years, months: s.months, start: s.start, monthlyExtra: s.mx, yearlyExtra: s.yx, yearlyMonth: s.ym, lumps: s.lumps.filter(function (l) { return String(l.y).trim() || String(l.amount).trim(); }).map(function (l) { return { n: String((parseInt(l.y, 10) - 1) * 12 + (parseInt(l.m, 10) || 1)), amount: l.amount }; }), balanceAt: '1' });
      if (so.ok) ok('Strategy A matches the Loan Amortization Calculator (Mode 01) for the same extra payments: ' + so.actual + ' payments, interest ' + money(so.totalInterest), so.actual === r.A.instalments && so.totalInterest === r.A.interest && so.payoffDate === r.A.payoffDate);
    }
    $('ns-verify').innerHTML = '<p>' + (ck.every(function (v) { return v[1]; }) ? flag('Verified', false) + ' Every check below agrees with the schedules.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + ck.map(function (v) { return '<li>' + (v[1] ? '✓ ' : '✗ ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    var st = state(); last = { s: st, e: r.sentence }; clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, text, type) { var b = new Blob([text], { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  function cmpCsv() {
    var c = function (v) { return (v / 100).toFixed(2); }, q = ['Loan year,Balance original,Balance A,Balance B,Interest original,Interest A,Interest B,Extra paid A,Extra paid B'];
    res.yearly.forEach(function (y) { q.push([y.year, c(y.origClose), c(y.aClose), c(y.bClose), c(y.origInterest), c(y.aInterest), c(y.bInterest), c(y.aExtra), c(y.bExtra)].join(',')); });
    return q.join('\r\n') + '\r\n';
  }
  var EX = {
    m5k: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '5000', su: '', yx: '', lumps: [] },
    yearly: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', su: '', yx: '100000', lumps: [] },
    lump: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', su: '', yx: '', lumps: [{ y: '3', m: '1', amount: '200000' }] },
    multi: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', su: '', yx: '', lumps: [{ y: '2', m: '1', amount: '100000' }, { y: '5', m: '1', amount: '200000' }] },
    step: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '5000', su: '1000', sk: 'amt', yx: '', lumps: [] },
    cnet: { amount: '200000', rate: '6', years: '15', months: '0', cur: 'USD', mx: '500', su: '', yx: '', lumps: [] },
    car: { amount: '800000', rate: '9.25', years: '5', months: '0', cur: 'INR', mx: '2000', su: '', yx: '', lumps: [] }
  };
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.s); render(); } return; }
    if (b.dataset.ex) { var d = defaults(), s = Object.assign({}, d, { ty: '', tm: '', bal: '60', sk: 'amt' }, EX[b.dataset.ex]); s.ym = d.ym; setState(s); render(); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'print') { window.print(); return; }
    if (a === 'csvcmp' && res && res.hasExtras) { download('extra-payment-comparison.csv', '﻿' + cmpCsv(), 'text/csv;charset=utf-8'); return; }
    if ((a === 'csvA' || a === 'csvB') && res && res.hasExtras) { download('schedule-strategy-' + a.slice(-1) + '.csv', '﻿' + LA.toCsv(res[a.slice(-1)].rows, true), 'text/csv;charset=utf-8'); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'addlump') { addLump('', '', '', true); return; }
    if (a === 'rmlump') { var row = b.closest('.lump'); if (row) row.parentNode.removeChild(row); render(); return; }
    if (a === 'clearall') { setState({ amount: '', rate: '', years: '', months: '', mx: '', su: '', yx: '', ty: '', tm: '', lumps: [] }); render(); $('ns-amt').focus(); return; }
    if (a === 'reset') { setState(defaults()); render(); $('ns-amt').focus(); }
  });
  $('ns').addEventListener('input', function (e) { if (e.target.matches('input')) render(); });
  $('ns').addEventListener('change', function (e) { if (e.target.matches('select')) render(); });
  $('ns').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.matches('input')) { clearTimeout(timer); render(); if (last) push(last); } });
  loadH(); drawH(); setState(defaults()); render();
})();
