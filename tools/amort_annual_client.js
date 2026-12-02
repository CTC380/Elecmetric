/* Elecmetric Loan Amortization Calculator: page script for Mode 03 (Annual Amortization Summary). Inlined by tools/amort_annual_page.js after tools/amort_engine.js.
   The monthly rows come from the shared engine (LoanAmort.solve); the annual rows are sums of them (LoanAmort.annualBy, toAnnualCsv). Nothing is sent anywhere. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, LA = window.LoanAmort, KEY = 'elecmetric.amort.annual.history', H = [], last = null, timer = 0, MAXL = 10, res = null, grp = [], sel = 1, printAll = false;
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

  /* ---------- charts ---------- */
  function nice(v) { var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 4 ? 4 : m <= 8 ? 8 : 10) * p; }
  function frame(W, Hh, L, T, ph, pw, ymax, n, labels) {
    var s = '';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (t) { var yy = T + ph * (1 - t); s += '<line class="gx" x1="' + L + '" y1="' + yy.toFixed(1) + '" x2="' + (L + pw) + '" y2="' + yy.toFixed(1) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + esc(short(Math.round(ymax * t))) + '</text>'; });
    var step = Math.max(1, Math.ceil(n / 10)); labels.forEach(function (lb, i) { if (i % step === 0) s += '<text class="ax" x="' + (L + pw * (i + 0.5) / n).toFixed(1) + '" y="' + (Hh - 20) + '" text-anchor="middle">' + esc(lb) + '</text>'; });
    return s;
  }
  function charts() {
    var W = 640, Hh = 250, L = 62, Rr = 14, T = 12, B = 44, pw = W - L - Rr, ph = Hh - T - B, n = grp.length, ymax = 1, bw = pw / n, s, i, yv, labels = grp.map(function (a) { return $('ns-basis').value === 'loan' ? String(a.key) : a.label.replace('FY ', ''); });
    grp.forEach(function (a) { if (a.paid > ymax) ymax = a.paid; }); ymax = nice(ymax);
    s = frame(W, Hh, L, T, ph, pw, ymax, n, labels); yv = function (v) { return (T + ph * (1 - v / ymax)).toFixed(1); };
    grp.forEach(function (a, k) { var x = L + k * bw + bw * 0.12, w = Math.max(1, bw * 0.76), base = 0; [['bp', a.principal], ['bx', a.extra], ['bi', a.interest]].forEach(function (q) { if (q[1] > 0) s += '<rect class="' + q[0] + '" x="' + x.toFixed(2) + '" y="' + yv(base + q[1]) + '" width="' + w.toFixed(2) + '" height="' + (ph * q[1] / ymax).toFixed(1) + '"><title>' + esc(a.label + ': ' + money(q[1])) + '</title></rect>'; base += q[1]; }); });
    var c1 = '<h3 class="rh">Paid each year: interest and principal</h3><svg class="amc" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Stacked bars of what is paid each period: principal at the bottom, any extra payment above it, interest on top. Interest shrinks and principal grows over the loan.">' + s + '<text class="ax" x="' + (L + pw / 2) + '" y="' + (Hh - 4) + '" text-anchor="middle">' + ($('ns-basis').value === 'loan' ? 'Loan year' : $('ns-basis').value === 'cal' ? 'Calendar year' : 'Financial year (starting year)') + '</text></svg><p class="note"><span class="lg bp"></span> principal (instalments) &nbsp; ' + (res.hasExtras ? '<span class="lg bx"></span> extra principal &nbsp; ' : '') + '<span class="lg bi"></span> interest</p>';
    var P0 = res.principal, pts = [[0, P0]].concat(grp.map(function (a, k) { return [k + 1, a.close]; })), s2 = frame(W, Hh, L, T, ph, pw, nice(P0), n, labels), ym2 = nice(P0);
    var d = pts.map(function (q, k) { return (k ? 'L' : 'M') + (L + pw * q[0] / n).toFixed(1) + ' ' + (T + ph * (1 - q[1] / ym2)).toFixed(1); }).join(' ');
    var area = d + ' L' + (L + pw) + ' ' + (T + ph) + ' L' + L + ' ' + (T + ph) + ' Z';
    var c2 = '<h3 class="rh">Outstanding balance at the end of each period</h3><svg class="amc" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Line chart of the balance at each period end falling from ' + esc(money(P0)) + ' to zero">' + s2.replace(/text-anchor="middle">([^<]*)<\/text>/g, 'text-anchor="middle">$1</text>') + '<path class="ar" d="' + area + '"/><path class="l1" d="' + d + '"/></svg><p class="note"><span class="lg lb"></span> balance after the last payment of each period (the line starts at the loan amount)</p>';
    $('ns-chart').innerHTML = c1 + c2;
  }
  /* ---------- summary ---------- */
  function summary(r) {
    var M = money, ex = r.hasExtras, hi = grp.reduce(function (b, a) { return a.interest > b.interest ? a : b; }, grp[0]), cross = grp.find(function (a) { return a.reduced > a.interest; });
    var rows = [['Total interest', M(r.totalInterest), (Math.round(r.totalInterest / r.principal * 1000) / 10) + ' % of the principal'], ['Total principal repaid', M(r.principal), 'Instalments ' + M(r.principal - r.extraTotal) + (ex ? ' plus extra ' + M(r.extraTotal) : '')], ['Total paid', M(r.totalPaid), r.actual + ' payments over ' + r.actualText], ['Year with the most interest', hi.label, M(hi.interest) + ' paid in ' + hi.months + (hi.months === 1 ? ' payment' : ' payments')], ['First year principal exceeds interest', cross ? cross.label : '—', cross ? 'Principal ' + M(cross.reduced) + ' against interest ' + M(cross.interest) : 'Interest is larger in every period'], ['Average paid per year', M(Math.round(r.totalPaid / (r.actual / 12))), 'Total paid ÷ ' + (Math.round(r.actual / 12 * 100) / 100) + ' years']];
    if (ex) rows.push(['Interest saved by the extra payments', M(r.interestSaved), r.timeSaved + ' sooner']);
    return '<div class="res"><div class="big"><span class="rbig">' + esc(M(r.totalInterest)) + '</span><span class="ns-flag">total interest</span>' + cp(M(r.totalInterest), 'Copy the total interest') + '</div><div class="sub">' + grp.length + (grp.length === 1 ? ' period' : ' periods') + ' below · Instalment ' + esc(M(r.emi)) + ' a month · Paid off ' + esc(r.payoffDate) + '</div></div>' +
      (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) + '<p class="note">' + esc(r.notes[0]) + '</p>';
  }
  /* ---------- annual table ---------- */
  function drawTable() {
    if (!res) return; var M = money, t = { p: 0, e: 0, i: 0, a: 0, m: 0 };
    var body = grp.map(function (a, k) { t.p += a.principal; t.e += a.extra; t.i += a.interest; t.a += a.paid; t.m += a.months;
      return '<tr class="' + (k + 1 === sel ? 'sel' : '') + '"><td class="pn"><button type="button" class="pnb wide" data-pick="' + (k + 1) + '" aria-label="Inspect ' + esc(a.label) + '">' + esc(a.label) + '</button></td>' + td(a.first === a.last ? String(a.first) : a.first + '–' + a.last) + td(M(a.open), 'r') + td(M(a.principal), 'r') + td(M(a.extra), 'r') + td(M(a.interest), 'r') + td(M(a.paid), 'r') + td(M(a.close), 'r') + td(M(a.cumInterest), 'r') + td(M(a.cumPrincipal), 'r') + '</tr>'; });
    body.push('<tr class="tot"><td>Total</td>' + td(t.m + ' payments') + '<td></td>' + td(M(t.p), 'r') + td(M(t.e), 'r') + td(M(t.i), 'r') + td(M(t.a), 'r') + '<td></td><td></td><td></td></tr>');
    $('ns-tab').innerHTML = table(['Period', 'Payments', 'Opening balance', 'Principal', 'Extra principal', 'Interest', 'Total paid', 'Closing balance', 'Cumulative interest', 'Cumulative principal'], body, 'ns-s ns-m');
    var b = $('ns-basis').value, why = b === 'loan' ? 'Loan year 1 is payments 1 to 12, counted from the start date.' : b === 'cal' ? 'The first and last calendar years can hold fewer than 12 payments.' : 'Indian financial years run April to March. The first and last can hold fewer than 12 payments.';
    $('ns-pager').innerHTML = '<p class="note" style="margin:6px 0">' + esc(why) + ' Principal is the part of the instalments that reduces the loan; extra principal is shown separately. Click a period to see its payments.</p>';
  }
  /* ---------- one period ---------- */
  function drawDetail() {
    if (!res) return; var v = $('ns-bal').value.trim(), n = sel, msg = '';
    if (v === '') n = 1; else if (!/^\d+$/.test(v) || +v < 1 || +v > grp.length) { msg = 'Enter a period number from 1 to ' + grp.length + '.'; n = sel; } else n = +v;
    sel = n; $('ns-balmsg').textContent = msg; $('ns-bal').classList.toggle('bad', !!msg); $('ns-bal').setAttribute('aria-invalid', String(!!msg));
    var a = grp[n - 1], M = money, tot = a.paid, pc = function (q) { return tot ? Math.round(q / tot * 1000) / 10 : 0; }, ip = pc(a.interest), pp = pc(a.principal), xp = pc(a.extra), months = res.rows.slice(a.first - 1, a.last);
    var chk = months.reduce(function (s, x) { return s + x.interest; }, 0) === a.interest && months.reduce(function (s, x) { return s + x.principal; }, 0) === a.principal && months.reduce(function (s, x) { return s + x.extra; }, 0) === a.extra && months[months.length - 1].close === a.close;
    var q = table(['Quantity', 'Amount'], [['Period', a.label + ': payments ' + a.first + ' to ' + a.last + ' (' + a.months + '), ' + a.firstDate + ' to ' + a.lastDate], ['Opening balance', M(a.open)], ['Principal from the instalments', M(a.principal)], ['Extra principal', M(a.extra)], ['Interest', M(a.interest)], ['Total paid', M(a.paid)], ['Closing balance', M(a.close) + ' (' + (res.principal ? Math.round(a.close / res.principal * 1000) / 10 : 0) + ' % of the loan)'], ['Cumulative interest', M(a.cumInterest)], ['Cumulative principal', M(a.cumPrincipal)]].map(function (z) { return '<tr>' + td(z[0]) + td(z[1], 'r') + '</tr>'; }));
    var bar = '<div class="rbar" role="img" aria-label="Of everything paid in ' + esc(a.label) + ': interest ' + ip + ' percent, principal ' + pp + ' percent' + (a.extra ? ', extra ' + xp + ' percent' : '') + '"><div class="rseg c1" style="flex:' + Math.max(ip, 0.0001) + '">' + (ip >= 12 ? ip + ' %' : '') + '</div><div class="rseg c0" style="flex:' + Math.max(pp, 0.0001) + '">' + (pp >= 12 ? pp + ' %' : '') + '</div>' + (a.extra ? '<div class="rseg c2" style="flex:' + xp + '">' + (xp >= 12 ? xp + ' %' : '') + '</div>' : '') + '</div>';
    var txt = 'In ' + a.label + ' you pay ' + M(a.paid) + ': ' + M(a.interest) + ' (' + ip + ' %) is interest and ' + M(a.reduced) + ' (' + Math.round((100 - ip) * 10) / 10 + ' %) reduces the loan. The balance falls from ' + M(a.open) + ' to ' + M(a.close) + '.';
    var mt = table(['No.', 'Date', 'Instalment', 'Extra', 'Interest', 'Principal', 'Closing balance'], months.map(function (x) { return '<tr' + (x.extra > 0 ? ' class="ex"' : '') + '>' + td(String(x.n)) + td(x.date) + td(M(x.regular), 'r') + td(M(x.extra), 'r') + td(M(x.interest), 'r') + td(M(x.principal), 'r') + td(M(x.close), 'r') + '</tr>'; }), 'ns-s');
    $('ns-insp').innerHTML = q + '<p class="pbl">Share of what is paid: <span class="lg bi"></span> interest <span class="lg bp"></span> principal' + (a.extra ? ' <span class="lg bx"></span> extra' : '') + '</p>' + bar + '<p>' + esc(mn(txt)) + '</p><p class="note">' + (chk ? flag('Reconciled', false) + ' These figures are the exact sum of the ' + a.months + ' monthly payments below.' : flag('Mismatch', true) + ' The monthly rows do not add up to this period.') + '</p><h3 class="rh">The ' + a.months + ' monthly payments in ' + esc(a.label) + '</h3>' + mt + '<div class="ns-act"><button type="button" class="btn2" data-act="iprev"' + (n <= 1 ? ' disabled' : '') + '>‹ Previous period</button><button type="button" class="btn2" data-act="inext"' + (n >= grp.length ? ' disabled' : '') + '>Next period ›</button>' + cp(txt, 'Copy this period summary', 'Copy summary') + '</div>';
  }
  /* ---------- main ---------- */
  function render() {
    var s = state(), r = LA.solve({ amount: s.amount, rate: s.rate, years: s.years, months: s.months, start: s.start, monthlyExtra: s.mx, yearlyExtra: s.yx, yearlyMonth: s.ym, lumps: s.lumps, fmt: money });
    if (!r.ok) return fail(r, s);
    clearMarks(); $('ns-err').textContent = ''; $('ns-err').classList.remove('ns-hint'); preview(s); res = r; grp = LA.annualBy(r.rows, $('ns-basis').value); hideSchedule(false); if (sel > grp.length) sel = grp.length;
    $('ns-out').innerHTML = summary(r) + '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '</div>';
    drawTable(); drawDetail(); charts();
    $('ns-steps').innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '<li>' + esc(mn('The annual table adds the monthly rows of each period: principal, extra principal and interest are summed, the opening balance is the first payment’s opening balance and the closing balance is the last payment’s closing balance. Nothing is calculated separately, so the annual and monthly tables always agree.')) + '</li></ol>';
    var ck = r.verify.slice(), ok = function (t, b) { ck.push([t, !!b]); }, t = { p: 0, e: 0, i: 0, a: 0, m: 0 }, i;
    grp.forEach(function (a) { t.p += a.principal; t.e += a.extra; t.i += a.interest; t.a += a.paid; t.m += a.months; });
    ok('The ' + grp.length + ' periods contain all ' + r.actual + ' payments, none twice', t.m === r.actual && grp[0].first === 1 && grp[grp.length - 1].last === r.actual && grp.every(function (a, k) { return !k || a.first === grp[k - 1].last + 1; }));
    ok('Annual interest adds up to the total interest ' + money(r.totalInterest), t.i === r.totalInterest);
    ok('Annual principal ' + money(t.p) + ' plus extra ' + money(t.e) + ' equals the loan amount ' + money(r.principal), t.p + t.e === r.principal);
    ok('Annual totals paid add up to the total paid ' + money(r.totalPaid), t.a === r.totalPaid);
    var chain = grp[0].open === r.principal; for (i = 1; i < grp.length; i++) if (grp[i].open !== grp[i - 1].close) { chain = false; break; }
    ok('Each period opens at the previous period’s closing balance, the first at the loan amount', chain);
    ok('The last period closes at exactly zero, with cumulative principal equal to the loan', grp[grp.length - 1].close === 0 && grp[grp.length - 1].cumPrincipal === r.principal && grp[grp.length - 1].cumInterest === r.totalInterest);
    $('ns-verify').innerHTML = '<p>' + (ck.every(function (v) { return v[1]; }) ? flag('Verified', false) + ' Every check below agrees with the annual table.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + ck.map(function (v) { return '<li>' + (v[1] ? '✓ ' : '✗ ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    var st = state(); st.basis = $('ns-basis').value; last = { s: st, e: r.sentence }; clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, text, type) { var b = new Blob([text], { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  function pickRow(n) { sel = n; $('ns-bal').value = String(n); drawDetail(); drawTable(); var c = $('ns-inspcard'); if (c && c.scrollIntoView) { try { c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} } }
  var EX = { home: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', yx: '', lumps: [] }, home5k: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '5000', yx: '', lumps: [] }, lump: { amount: '5000000', rate: '8.5', years: '20', months: '0', cur: 'INR', mx: '', yx: '100000', lumps: [{ n: '36', amount: '200000' }] }, cnet: { amount: '200000', rate: '6', years: '15', months: '0', cur: 'USD', mx: '', yx: '', lumps: [] }, car: { amount: '800000', rate: '9.25', years: '5', months: '0', cur: 'INR', mx: '', yx: '', lumps: [] }, zero: { amount: '120000', rate: '0', years: '2', months: '6', cur: 'USD', mx: '', yx: '', lumps: [] }, short: { amount: '25000', rate: '14', years: '0', months: '18', cur: 'GBP', mx: '500', yx: '', lumps: [] } };
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.pick) { pickRow(+b.dataset.pick); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.s); if (x.s.basis) $('ns-basis').value = x.s.basis; sel = +(x.s.bal || 1) || 1; render(); } return; }
    if (b.dataset.ex) { var d = defaults(), s = Object.assign({}, d, EX[b.dataset.ex]); s.ym = d.ym; setState(s); sel = 1; render(); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'print') { window.print(); return; }
    if (a === 'csv') { download('annual-amortization-summary.csv', '﻿' + LA.toAnnualCsv(grp, true), 'text/csv;charset=utf-8'); return; }
    if (a === 'tsv') { copy(LA.toAnnualCsv(grp, true).replace(/,/g, '\t')); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'addlump') { addLump('', '', true); return; }
    if (a === 'rmlump') { var row = b.closest('.lump'); if (row) row.parentNode.removeChild(row); render(); return; }
    if (a === 'clearall') { setState({ amount: '', rate: '', years: '', months: '', mx: '', yx: '', lumps: [] }); render(); $('ns-amt').focus(); return; }
    if (a === 'reset') { setState(defaults()); sel = 1; $('ns-basis').value = 'loan'; render(); $('ns-amt').focus(); return; }
    if (a === 'iprev' || a === 'inext') pickRow(sel + (a === 'inext' ? 1 : -1));
  });
  $('ns').addEventListener('input', function (e) {
    var t = e.target; if (!t.matches('input')) return;
    if (t.id === 'ns-bal') { drawDetail(); drawTable(); return; }
    render();
  });
  $('ns').addEventListener('change', function (e) { var t = e.target; if (!t.matches('select')) return; if (t.id === 'ns-basis') sel = 1, $('ns-bal').value = '1'; render(); });
  $('ns').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.matches('input') && ev.target.id !== 'ns-bal') { clearTimeout(timer); render(); if (last) push(last); } });
  loadH(); drawH(); setState(defaults()); render();
})();
