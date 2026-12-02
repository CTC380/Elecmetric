/* Elecmetric Loan Amortization Calculator: page script for Mode 05 (Loan Scenario Comparison). Inlined by tools/amort_scen_page.js after tools/amort_engine.js.
   Every scenario is a full schedule from the shared engine (LoanAmort.compare, which runs LoanAmort.solve for each one); this script only reads the inputs and draws the results. Nothing is sent anywhere. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, LA = window.LoanAmort, KEY = 'elecmetric.amort.scen.history', H = [], last = null, timer = 0, MAXS = 6, MINS = 2, res = null, metric = 'balance', yr = 0;
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'], AUD: ['A$', 'en-AU'], CAD: ['C$', 'en-CA'] };
  var IDS = { amount: 'ns-amt', start: 'ns-start', cur: 'ns-cur', bal: 'ns-bal', base: 'ns-base' };
  var DASH = ['', '8 4', '2 4', '10 3 2 3', '5 5', '1 3'];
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
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function nm(i) { return String.fromCharCode(65 + i); }

  /* ---------- scenario rows ---------- */
  function scnRows() { return document.querySelectorAll('#ns-scn .scn'); }
  function readScn() { var o = []; scnRows().forEach(function (r) { var g = function (c) { return r.querySelector('.' + c).value; }; o.push({ rate: g('sr'), years: g('sy'), months: g('sm'), monthlyExtra: g('sx'), yearlyExtra: g('sw'), lumpYear: g('sl'), lumpAmount: g('sa') }); }); return o; }
  function state() { var s = {}; Object.keys(IDS).forEach(function (k) { s[k] = $(IDS[k]).value; }); s.scen = readScn(); return s; }
  function inp(c, lab, ph, v, mode) { return '<div class="ns-f"><label class="ns-l">' + lab + '</label><input class="ns-in ' + c + '" type="text" inputmode="' + (mode || 'decimal') + '" autocomplete="off" spellcheck="false" placeholder="' + esc(ph) + '" value="' + esc(v || '') + '"></div>'; }
  function addScn(z, focus) {
    var n = scnRows().length; if (n >= MAXS) { note('Up to ' + MAXS + ' scenarios'); return; }
    z = z || {}; var d = document.createElement('div'); d.className = 'scn'; d.setAttribute('role', 'group');
    d.innerHTML = '<div class="scn-h"><b class="scn-n"></b><button type="button" class="btn2" data-act="rmscn">Remove</button></div><div class="rgrid g4">' + inp('sr', 'Interest rate (% a year)', '8.5', z.rate) + inp('sy', 'Term: years', '20', z.years, 'numeric') + inp('sm', 'and months', '0', z.months, 'numeric') + inp('sx', 'Extra every month', 'none', z.monthlyExtra) + '</div><div class="rgrid g3">' + inp('sw', 'Extra every year', 'none', z.yearlyExtra) + inp('sl', 'One-time payment in loan year', 'none', z.lumpYear, 'numeric') + inp('sa', 'One-time amount', 'none', z.lumpAmount) + '</div>';
    $('ns-scn').appendChild(d); label(); if (focus) d.querySelector('.sr').focus();
  }
  function label() {
    var rows = scnRows(), sel = $('ns-base'), cur = sel.value || '0';
    rows.forEach(function (r, i) { r.querySelector('.scn-n').textContent = 'Scenario ' + nm(i); r.setAttribute('aria-label', 'Scenario ' + nm(i)); r.querySelector('[data-act=rmscn]').disabled = rows.length <= MINS; r.setAttribute('data-i', i); });
    sel.innerHTML = Array.prototype.map.call(rows, function (r, i) { return '<option value="' + i + '">Scenario ' + nm(i) + '</option>'; }).join(''); sel.value = +cur < rows.length ? cur : '0';
    $('ns-add').disabled = rows.length >= MAXS;
  }
  function setState(s) {
    ['amount', 'start', 'cur', 'bal'].forEach(function (k) { if (s[k] !== undefined) $(IDS[k]).value = s[k]; });
    $('ns-scn').innerHTML = ''; (s.scen || []).slice(0, MAXS).forEach(function (z) { addScn(z); }); while (scnRows().length < MINS) addScn({}); label(); if (s.base !== undefined && +s.base < scnRows().length) $('ns-base').value = String(s.base);
  }
  var SPEC = [{ rate: '8.5', years: '20', months: '0' }, { rate: '8.5', years: '20', months: '0', monthlyExtra: '5000' }, { rate: '8.5', years: '15', months: '0' }, { rate: '8', years: '20', months: '0', monthlyExtra: '5000' }];
  function defaults() { var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 2; if (m > 12) { m = 1; y++; } return { amount: '5000000', start: y + '-' + String(m).padStart(2, '0') + '-01', cur: 'INR', bal: '60', base: '0', scen: SPEC }; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.e === 'string' && x.s && typeof x.s.amount === 'string' && Array.isArray(x.s.scen); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var hist = $('ns-hist'); if (!H.length) { hist.innerHTML = '<p class="note">Your last ten comparisons appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(x.s)) return; H.unshift({ s: x.s, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function clearMarks() { document.querySelectorAll('#ns .ns-in.bad,#ns .ns-sel.bad').forEach(function (el) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); }); }
  function mark(el, b) { if (!el) return; el.classList.toggle('bad', b); el.setAttribute('aria-invalid', String(b)); }
  function whichShared(msg) { var t = msg.toLowerCase(); return /loan amount/.test(t) ? 'ns-amt' : /start date/.test(t) ? 'ns-start' : /payment number for the balance|balance/.test(t) ? 'ns-bal' : ''; }
  function whichScn(msg) { var t = msg.toLowerCase(); return /interest rate/.test(t) ? 'sr' : /term in years|loan term|term/.test(t) && /year/.test(t) ? 'sy' : /in months/.test(t) ? 'sm' : /extra monthly|monthly/.test(t) ? 'sx' : /yearly/.test(t) ? 'sw' : /one-time.*(year|loan year)|loan year/.test(t) ? 'sl' : /one-time|amount/.test(t) ? 'sa' : /term/.test(t) ? 'sy' : ''; }
  function preview(s) { var a = s.amount.trim(); $('ns-q').textContent = (a ? money(Math.round(parseFloat(a.replace(/[^0-9.]/g, '') || '0') * 100)).replace(/\.00$/, '') : '?') + ' · ' + s.scen.length + ' scenarios'; }
  var CARDS = ['ns-tblcard', 'ns-chartcard', 'ns-yrcard'];
  function hideCards(on) { CARDS.forEach(function (id) { $(id).hidden = on; }); }
  function fail(r, s) {
    clearMarks(); $('ns-err').textContent = r.empty ? (r.hint || '') : r.error; $('ns-err').classList.toggle('ns-hint', !!r.empty);
    if (!r.empty) { if (r.scenario !== undefined) { var row = scnRows()[r.scenario], c = whichScn(r.error); if (row) { var el = c ? row.querySelector('.' + c) : null; mark(el, true); } } else if (r.balance) mark($('ns-bal'), true); else mark($(whichShared(r.error)), true); }
    $('ns-out').innerHTML = ''; $('ns-verify').innerHTML = ''; $('ns-steps').innerHTML = '<p class="note">Enter a loan amount, a start date and at least two scenarios to see the working.</p>'; last = null; res = null; hideCards(true); preview(s);
  }

  /* ---------- comparison table ---------- */
  function savingText(it) { return it.monthsVsBase === 0 && it.interestVsBase === 0 ? 'None' : it.interestVsBase >= 0 ? money(it.interestVsBase) + ' saved' : money(-it.interestVsBase) + ' more'; }
  function timeText(it) { return it.monthsVsBase === 0 ? 'Same' : it.timeVsBase + (it.monthsVsBase > 0 ? ' sooner' : ' later'); }
  function table(r) {
    var S = r.scenarios, b = r.best, hi = function (key, i) { return b[key].indexOf(i) >= 0 && S.length > 1 && b[key].length < S.length ? ' best' : ''; };
    var row = function (lab, fn, key) { return '<tr><th scope="row">' + esc(lab) + '</th>' + S.map(function (it, i) { return '<td class="r' + (key ? hi(key, i) : '') + '">' + esc(mn(fn(it, i))) + '</td>'; }).join('') + '</tr>'; };
    var head = '<tr><th scope="col">Scenario</th>' + S.map(function (it, i) { return '<th scope="col">' + it.name + (i === r.baseline ? ' <span class="ns-flag">baseline</span>' : '') + '</th>'; }).join('') + '</tr>';
    var body = [row('Interest rate', function (it) { return it.rate + ' %'; }), row('Loan term', function (it) { return it.termText; }), row('Extra payments', function (it) { return it.extrasText; }),
      row('Monthly instalment (EMI)', function (it) { return money(it.emi); }, 'instalment'), row('Monthly outgo with the extra', function (it) { return money(it.outgo); }, 'outgo'),
      row('Total interest', function (it) { return money(it.totalInterest); }, 'interest'), row('Total repayment', function (it) { return money(it.totalPaid); }), row('Interest as % of the loan', function (it) { return it.interestPct + ' %'; }),
      row('Repayment duration', function (it) { return it.actualText; }, 'duration'), row('Loan payoff date', function (it) { return it.payoffDate; }),
      row('Outstanding balance after payment ' + r.balanceAt, function (it) { return it.balanceBeyond ? money(0) + ' (already repaid)' : money(it.balance); }), row('Interest paid up to payment ' + r.balanceAt, function (it) { return money(it.interestToDate); }),
      row('Interest saving vs scenario ' + r.baselineName, function (it, i) { return i === r.baseline ? '—' : savingText(it); }), row('Time saved vs scenario ' + r.baselineName, function (it, i) { return i === r.baseline ? '—' : timeText(it); })].join('');
    return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: scenario comparison"><table class="ns-t cmp"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div><p class="note">Highlighted cells are the best value in their row (lowest interest, shortest duration, lowest instalment). “Monthly outgo” is the instalment plus the extra monthly payment. A yearly extra or one-time payment is not part of it; those are in the total interest and duration.</p>';
  }

  /* ---------- chart ---------- */
  var METRICS = { balance: ['Outstanding balance at the end of each loan year', 'balance', 0], cumInterest: ['Interest paid so far (cumulative)', 'cumInterest', 0], cumPrincipal: ['Principal repaid so far (cumulative)', 'cumPrincipal', 0], interest: ['Interest paid in each loan year', 'interest', 1], principal: ['Principal repaid in each loan year (including extra payments)', 'principal', 1] };
  function nice(v) { var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 4 ? 4 : m <= 8 ? 8 : 10) * p; }
  function val(r, i, k) { var M = METRICS[metric], a = r.series[i][M[1]]; return M[2] ? a[k - 1] : a[k]; }
  function plot(r) {
    var W = 640, Hh = 280, L = 62, Rr = 14, T = 12, B = 42, pw = W - L - Rr, ph = Hh - T - B, Y = r.years, M = METRICS[metric], per = M[2], k0 = per ? 1 : 0, mx = 0, S = r.scenarios;
    S.forEach(function (it, i) { for (var k = k0; k <= Y; k++) mx = Math.max(mx, val(r, i, k)); }); var top = nice(mx || 1), x = function (k) { return L + (Y === k0 ? 0 : (k - k0) / (Y - k0) * pw); }, y = function (v) { return T + ph - v / top * ph; }, g = '';
    for (var t = 0; t <= 4; t++) { var v = top * t / 4; g += '<line class="gx" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + esc(short(v)) + '</text>'; }
    var step = Y <= 12 ? 1 : Y <= 24 ? 2 : Y <= 40 ? 5 : 10; for (var k = k0; k <= Y; k++) if ((k - k0) % step === 0 || k === Y) g += '<text class="ax" x="' + x(k) + '" y="' + (Hh - 22) + '" text-anchor="middle">' + k + '</text>';
    g += '<text class="ax" x="' + (L + pw / 2) + '" y="' + (Hh - 5) + '" text-anchor="middle">Loan year</text>';
    var lines = S.map(function (it, i) { var d = ''; for (var k = k0; k <= Y; k++) d += (d ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(val(r, i, k)).toFixed(1); return '<path class="sl s' + i + '" d="' + d + '"' + (DASH[i] ? ' stroke-dasharray="' + DASH[i] + '"' : '') + '/>'; }).join('');
    var cur = Math.min(Math.max(yr, k0), Y), cx = x(cur), dots = S.map(function (it, i) { return '<circle class="sd s' + i + '" cx="' + cx.toFixed(1) + '" cy="' + y(val(r, i, cur)).toFixed(1) + '" r="4"/>'; }).join('');
    var alt = M[0] + ': ' + S.map(function (it, i) { return 'scenario ' + it.name + ' ends at ' + money(val(r, i, Y)); }).join(', ');
    var rd = '<div class="rdout" aria-live="polite"><b>' + (per ? 'In loan year ' : 'At the end of loan year ') + cur + ':</b> ' + S.map(function (it, i) { return '<span class="lgi">' + it.name + ' ' + esc(mn(money(val(r, i, cur)))) + '</span>'; }).join(' · ') + '</div>';
    return '<svg class="amc" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(alt) + '">' + g + '<line class="cur" x1="' + cx.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y1="' + T + '" y2="' + (T + ph) + '"/>' + lines + dots + '</svg>' + rd;
  }
  function chart(r) {
    var M = METRICS[metric], k0 = M[2] ? 1 : 0, cur = Math.min(Math.max(yr, k0), r.years), leg = '<p class="lgd">' + r.scenarios.map(function (it, i) { return '<span class="lgi"><svg width="30" height="10" aria-hidden="true"><line class="sl s' + i + '" x1="0" x2="30" y1="5" y2="5"' + (DASH[i] ? ' stroke-dasharray="' + DASH[i] + '"' : '') + '/></svg> Scenario ' + it.name + '</span>'; }).join(' ') + '</p>';
    return '<div class="mrow"><label class="ns-l" for="ns-metric">Show</label><select id="ns-metric" class="ns-sel">' + Object.keys(METRICS).map(function (k) { return '<option value="' + k + '"' + (k === metric ? ' selected' : '') + '>' + esc(METRICS[k][0]) + '</option>'; }).join('') + '</select></div>' + leg + '<div id="ns-cv">' + plot(r) + '</div>' +
      '<div class="mrow"><label class="ns-l" for="ns-yr">Loan year</label><input id="ns-yr" type="range" min="' + k0 + '" max="' + r.years + '" step="1" value="' + cur + '" class="rng"></div>';
  }
  function yearTable(r) {
    var S = r.scenarios, rows = [], hd = ['Loan year'], k, i; S.forEach(function (it) { hd.push(it.name + ': balance'); hd.push(it.name + ': interest'); });
    for (k = 1; k <= r.years; k++) { var c = ['<td>' + k + '</td>']; for (i = 0; i < S.length; i++) { c.push('<td class="r">' + esc(mn(money(r.series[i].balance[k]))) + '</td>'); c.push('<td class="r">' + esc(mn(money(r.series[i].interest[k - 1]))) + '</td>'); } rows.push('<tr>' + c.join('') + '</tr>'); }
    return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: year by year"><table class="ns-t"><thead><tr>' + hd.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function working(r) {
    return '<ol class="steps">' + r.scenarios.map(function (it) {
      var mr = (parseFloat(it.rate) / 12), r1 = it.rows[0];
      return '<li>Scenario ' + it.name + ': the monthly rate is ' + esc(it.rate) + ' ÷ 12 = ' + +mr.toFixed(6) + ' %. For ' + it.n + ' payments the instalment is ' + esc(money(it.emi)) + '. Interest in the first month is ' + esc(money(r.principal)) + ' × ' + +mr.toFixed(6) + ' % = ' + esc(money(r1.interest)) + ', so ' + esc(money(r1.principal + r1.extra)) + ' of the first payment reduces the balance to ' + esc(money(r1.close)) + '. Over the whole loan: ' + esc(money(it.totalInterest)) + ' interest, ' + esc(money(it.totalPaid)) + ' paid in all, ' + esc(it.actualText) + '.</li>';
    }).join('') + '<li>Saving against scenario ' + r.baselineName + ' = its total interest minus the scenario’s total interest; the time saved is the difference in the number of payments.</li></ol>';
  }
  function render() {
    var s = state(), r; preview(s); clearMarks();
    r = LA.compare({ amount: s.amount, start: s.start, balanceAt: s.bal, baseline: s.base, scenarios: s.scen, fmt: money });
    if (!r.ok) { fail(r, s); return; }
    res = r; $('ns-err').textContent = r.warnings.join(' '); $('ns-err').classList.remove('ns-hint'); hideCards(false);
    yr = Math.min(yr, r.years); if (yr < (METRICS[metric][2] ? 1 : 0)) yr = METRICS[metric][2] ? 1 : 0;
    $('ns-out').innerHTML = '<p class="big">' + esc(mn(r.headline)) + '</p><div class="ns-act">' + cp(r.summary, 'Copy the whole comparison', 'Copy comparison') + '</div>';
    $('ns-table').innerHTML = table(r); $('ns-chart').innerHTML = chart(r); $('ns-yearly').innerHTML = yearTable(r); $('ns-steps').innerHTML = working(r);
    var ck = r.verify.slice(); ck.push(['Scenario ' + r.baselineName + ' is the baseline, so its saving against itself is zero', r.scenarios[r.baseline].interestVsBase === 0 && r.scenarios[r.baseline].monthsVsBase === 0]);
    $('ns-verify').innerHTML = '<p>' + (r.verifyOk && ck[ck.length - 1][1] ? flag('Verified', false) + ' Every check below agrees with the schedules.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + ck.map(function (v) { return '<li>' + (v[1] ? '✓ ' : '✗ ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { s: s, e: r.sentence || r.headline }; clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function download(name, text, type) { var b = new Blob([text], { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  function csv() {
    var c = function (v) { return (v / 100).toFixed(2); }, q = function (t) { return '"' + String(t).replace(/"/g, '""') + '"'; }, S = res.scenarios, o = [];
    o.push(['Measure'].concat(S.map(function (it) { return 'Scenario ' + it.name; })).join(','));
    [['Interest rate (% a year)', function (it) { return it.rate; }], ['Term (payments)', function (it) { return it.n; }], ['Extra payments', function (it) { return q(it.extrasText); }], ['Monthly instalment', function (it) { return c(it.emi); }], ['Monthly outgo with extra', function (it) { return c(it.outgo); }], ['Total interest', function (it) { return c(it.totalInterest); }], ['Total repayment', function (it) { return c(it.totalPaid); }], ['Extra principal paid', function (it) { return c(it.extraTotal); }], ['Payments made', function (it) { return it.actual; }], ['Payoff date', function (it) { return it.payoffISO; }], ['Balance after payment ' + res.balanceAt, function (it) { return it.balanceBeyond ? '0.00' : c(it.balance); }], ['Interest saved vs scenario ' + res.baselineName, function (it) { return c(it.interestVsBase); }], ['Payments saved vs scenario ' + res.baselineName, function (it) { return it.monthsVsBase; }]].forEach(function (m) { o.push([q(m[0])].concat(S.map(m[1])).join(',')); });
    o.push(''); o.push(['Loan year'].concat(S.map(function (it) { return 'Balance ' + it.name; }), S.map(function (it) { return 'Interest ' + it.name; })).join(','));
    for (var k = 1; k <= res.years; k++) o.push([k].concat(S.map(function (z, i) { return c(res.series[i].balance[k]); }), S.map(function (z, i) { return c(res.series[i].interest[k - 1]); })).join(','));
    return o.join('\r\n') + '\r\n';
  }
  var EX = {
    spec: defaults,
    extra: function () { var d = defaults(); d.scen = [{ rate: '8.5', years: '20', months: '0' }, { rate: '8.5', years: '20', months: '0', monthlyExtra: '2000' }, { rate: '8.5', years: '20', months: '0', monthlyExtra: '5000' }, { rate: '8.5', years: '20', months: '0', monthlyExtra: '10000' }]; return d; },
    rate: function () { var d = defaults(); d.scen = [{ rate: '8', years: '20', months: '0' }, { rate: '8.5', years: '20', months: '0' }, { rate: '9', years: '20', months: '0' }, { rate: '9.5', years: '20', months: '0' }]; return d; },
    term: function () { var d = defaults(); d.scen = [{ rate: '8.5', years: '10', months: '0' }, { rate: '8.5', years: '15', months: '0' }, { rate: '8.5', years: '20', months: '0' }, { rate: '8.5', years: '25', months: '0' }]; return d; },
    lump: function () { var d = defaults(); d.scen = [{ rate: '8.5', years: '20', months: '0' }, { rate: '8.5', years: '20', months: '0', lumpYear: '2', lumpAmount: '200000' }, { rate: '8.5', years: '20', months: '0', lumpYear: '8', lumpAmount: '200000' }]; return d; },
    usd: function () { return { amount: '300000', start: defaults().start, cur: 'USD', bal: '60', base: '0', scen: [{ rate: '6.5', years: '30', months: '0' }, { rate: '6', years: '15', months: '0' }, { rate: '6.5', years: '30', months: '0', monthlyExtra: '300' }] }; }
  };
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.s); render(); } return; }
    if (b.dataset.ex) { setState(EX[b.dataset.ex]()); render(); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'print') { window.print(); return; }
    if (a === 'csv' && res) { download('loan-scenario-comparison.csv', '﻿' + csv(), 'text/csv;charset=utf-8'); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'addscn') { var rows = readScn(), p = rows.length ? rows[rows.length - 1] : {}; addScn({ rate: p.rate, years: p.years, months: p.months }, true); render(); return; }
    if (a === 'rmscn') { var row = b.closest('.scn'); if (row && scnRows().length > MINS) { row.parentNode.removeChild(row); label(); render(); } return; }
    if (a === 'clearall') { setState({ amount: '', start: $('ns-start').value, bal: '', scen: [{}, {}] }); render(); $('ns-amt').focus(); return; }
    if (a === 'reset') { setState(defaults()); render(); $('ns-amt').focus(); }
  });
  $('ns').addEventListener('input', function (e) { if (e.target.id === 'ns-yr') { yr = +e.target.value; if (res) $('ns-cv').innerHTML = plot(res); return; } if (e.target.matches('input')) render(); });
  $('ns').addEventListener('change', function (e) { if (e.target.id === 'ns-metric') { metric = e.target.value; yr = Math.max(yr, METRICS[metric][2] ? 1 : 0); if (res) { $('ns-chart').innerHTML = chart(res); $('ns-metric').focus(); } return; } if (e.target.matches('select')) render(); });
  $('ns').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.matches('input')) { clearTimeout(timer); render(); if (last) push(last); } });
  loadH(); drawH(); setState(defaults()); yr = 5; render();
})();
