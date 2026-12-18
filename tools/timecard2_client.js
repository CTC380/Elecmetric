/* Elecmetric Time Card Calculator, Mode 02: Biweekly & Custom Period Timesheet. Page script, inlined by tools/timecard2_page.js after date_engine.js, timecard_engine.js and timecard2_engine.js.
   Calculates as you type. Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, TC = window.TC, T2 = window.TC2, DT = window.ElecDate, MAXSH = 4, last = null, range = null, store = {};
  var CUR = { inr: ['\u20b9', true, 'INR \u20b9'], usd: ['$', false, 'USD $'], eur: ['\u20ac', false, 'EUR \u20ac'], gbp: ['\u00a3', false, 'GBP \u00a3'], none: ['', false, 'No symbol'] };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function blankDay() { var d = { shifts: [], brk: '' }, k; for (k = 0; k < MAXSH; k++) d.shifts.push({ in: '', out: '' }); return d; }
  function get(dn) { if (!store[dn]) store[dn] = blankDay(); return store[dn]; }
  function nsh() { return parseInt($('tc-nshifts').value, 10) || 1; }
  function parseISO(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null; if (DT.validate(+m[1], +m[2], +m[3])) return null; return DT.toDays(+m[1], +m[2], +m[3]); }
  function p2(n, w) { var s = String(n); while (s.length < (w || 2)) s = '0' + s; return s; }
  function iso(days) { var c = DT.fromDays(days); return p2(c.y, 4) + '-' + p2(c.m) + '-' + p2(c.d); }
  function dateStr(days) { var c = DT.fromDays(days), f = $('tc-datefmt').value; return f === 'iso' ? c.y + '-' + p2(c.m) + '-' + p2(c.d) : f === 'mdy' ? p2(c.m) + '/' + p2(c.d) + '/' + c.y : p2(c.d) + '/' + p2(c.m) + '/' + c.y; }
  function wdn(days) { return DT.WN[DT.weekday(days)]; }
  function clock(m) { return TC.fmtClock(m, $('tc-timefmt').value); }
  function hm(min) { return TC.fmtHM(min); }
  function money(c) { var cu = CUR[$('tc-cur').value]; return TC.fmtMoney(c, cu[0], cu[1]); }
  function copy(t) { var done = function () { $('tc-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function ph() { return $('tc-timefmt').value === '12' ? ['9:00 AM', '5:30 PM'] : ['09:00', '17:30']; }
  function getRange() { var s = parseISO($('tc-start').value), e = parseISO($('tc-end').value); $('tc-endbox').hidden = $('tc-ptype').value !== 'custom'; return T2.periodRange($('tc-ptype').value, s === null ? NaN : s, e === null ? NaN : e); }

  function buildDays() {
    var h = '', n = nsh(), p = ph(), k, s, i;
    range = getRange();
    if (!range.ok) { $('tc-days').innerHTML = ''; return; }
    var gr = T2.workweeks(range.start, range.n, parseInt($('tc-wkstart').value, 10)), gi = 0;
    for (k = 0; k < range.n; k++) {
      var dn = range.start + k, d = get(dn);
      if (gi < gr.length && gr[gi].from === k) { var g = gr[gi]; h += '<h3 class="tc-wkh" id="tc-wh-' + gi + '">Workweek ' + (gi + 1) + ': ' + esc(dateStr(range.start + g.from)) + ' to ' + esc(dateStr(range.start + g.from + g.count - 1)) + (g.partial ? ' <span class="tc-w">(' + g.count + ' day' + (g.count > 1 ? 's' : '') + ' in this period)</span>' : '') + '</h3>'; gi++; }
      h += '<div class="tc-day" data-i="' + k + '"><div class="tc-dl"><b>' + esc(wdn(dn)) + '</b><span class="tc-dd">' + esc(dateStr(dn)) + '</span></div><div class="tc-shs">';
      for (s = 0; s < n; s++) {
        h += '<div class="tc-sh"><span class="tc-shl">' + (n > 1 ? 'Shift ' + (s + 1) : 'Clock') + '</span>' +
          '<label class="sr-only" for="tc-in-' + k + '-' + s + '">' + esc(wdn(dn) + ' ' + dateStr(dn)) + ' shift ' + (s + 1) + ' clock-in</label><input class="ns-in tc-t" id="tc-in-' + k + '-' + s + '" data-k="' + k + '" data-s="' + s + '" data-f="in" type="text" autocomplete="off" spellcheck="false" placeholder="' + p[0] + '" value="' + esc(d.shifts[s].in) + '">' +
          '<span class="tc-to">to</span><label class="sr-only" for="tc-out-' + k + '-' + s + '">' + esc(wdn(dn) + ' ' + dateStr(dn)) + ' shift ' + (s + 1) + ' clock-out</label><input class="ns-in tc-t" id="tc-out-' + k + '-' + s + '" data-k="' + k + '" data-s="' + s + '" data-f="out" type="text" autocomplete="off" spellcheck="false" placeholder="' + p[1] + '" value="' + esc(d.shifts[s].out) + '"></div>';
      }
      h += '</div><div class="tc-bk"><label class="ns-l" for="tc-brk-' + k + '">Break (min)</label><input class="ns-in tc-t" id="tc-brk-' + k + '" data-k="' + k + '" data-f="brk" type="text" inputmode="numeric" autocomplete="off" placeholder="0" value="' + esc(d.brk) + '"></div>' +
        '<div class="tc-nt"><span class="ns-l">Net hours</span><b class="tc-nv" id="tc-nv-' + k + '">0:00</b></div><div class="tc-dm" id="tc-dm-' + k + '" role="status"></div></div>';
    }
    $('tc-days').innerHTML = h;
  }
  function input() {
    var n = nsh(), days = [], k, s;
    for (k = 0; k < range.n; k++) { var d = get(range.start + k), x = { shifts: [], brk: d.brk }; for (s = 0; s < n; s++) x.shifts.push({ in: d.shifts[s].in, out: d.shifts[s].out }); days.push(x); }
    return { start: range.start, days: days, wkStart: parseInt($('tc-wkstart').value, 10), breaksPaid: $('tc-breaktype').value === 'paid', roundStep: parseInt($('tc-round').value, 10) || 0, roundMode: $('tc-rmode').value, method: $('tc-method').value, daily: $('tc-daily').value, weekly: $('tc-weekly').value, mult: $('tc-mult').value, rate: $('tc-rate').value };
  }
  function timesText(d) { return d.shifts.map(function (s) { return clock(s.rin) + '\u2013' + clock(s.rout) + (s.nextDay ? ' (+1)' : ''); }).join(', '); }
  function render() {
    if (!range || !range.ok) {
      $('tc-msg').textContent = range ? range.error : ''; $('tc-head').innerHTML = ''; $('tc-out').innerHTML = ''; $('tc-weeks').innerHTML = ''; $('tc-table').innerHTML = ''; $('tc-steps').innerHTML = ''; last = null; return;
    }
    var inp = input(), P = T2.computePeriod(inp), T = P.totals, k, rows = [], steps = [], cu = CUR[$('tc-cur').value], th = P.errors.length ? null : null, method = inp.method;
    $('tc-msg').textContent = P.errors.join(' ');
    for (k = 0; k < range.n; k++) {
      var d = P.days[k], dn = range.start + k, el = $('tc-dm-' + k), parts = [];
      $('tc-nv-' + k).textContent = d.status === 'ok' || d.status === 'partial' ? hm(d.net) : (d.status === 'error' ? 'Error' : (d.status === 'incomplete' ? 'Incomplete' : '0:00'));
      d.errors.forEach(function (e) { parts.push('<span class="tc-e">' + esc(e) + '</span>'); }); d.warnings.forEach(function (e) { parts.push('<span class="tc-w">' + esc(e) + '</span>'); }); el.innerHTML = parts.join(' ');
      var row = $('tc-days').querySelectorAll('.tc-day')[k]; if (row) { row.classList.toggle('bad', d.status === 'error'); row.classList.toggle('inc', d.status === 'incomplete' || d.status === 'partial'); }
      var lab = wdn(dn) + ' ' + dateStr(dn);
      if (d.status === 'ok' || d.status === 'partial') rows.push([lab, timesText(d), hm(d.elapsed), d.brk ? (inp.breaksPaid ? hm(d.brk) + ' (paid)' : hm(d.brk)) : '0:00', hm(d.net), hm(d.reg), hm(d.ot), TC.decHours(d.net)]);
      else if (d.status === 'error') rows.push([lab, '\u2014', '\u2014', '\u2014', 'Error', '\u2014', '\u2014', '\u2014']); else if (d.status === 'incomplete') rows.push([lab, 'incomplete', '\u2014', '\u2014', 'Incomplete', '\u2014', '\u2014', '\u2014']); else rows.push([lab, '\u2014', '', '', '', '', '', '']);
    }
    var big = [];
    big.push('<div class="sa-tile main"><div class="sa-v">' + hm(T.net) + ' h</div><div class="sa-k">Net paid hours for the period, ' + TC.decHours(T.net) + ' in decimal hours</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.reg) + '</div><div class="sa-k">Regular hours (' + TC.decHours(T.reg) + ')</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.ot) + '</div><div class="sa-k">Overtime hours (' + TC.decHours(T.ot) + ')</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.elapsed) + '</div><div class="sa-k">On the clock, before breaks</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(inp.breaksPaid ? T.brkPaid : T.brkDeducted) + '</div><div class="sa-k">' + (inp.breaksPaid ? 'Paid breaks (not deducted)' : 'Unpaid breaks deducted') + '</div></div>');
    if (P.pay) big.push('<div class="sa-tile main"><div class="sa-v">' + esc(money(P.pay.totalCents)) + '</div><div class="sa-k">Estimated gross pay: regular ' + esc(money(P.pay.regCents)) + ' + overtime ' + esc(money(P.pay.otCents)) + '</div></div>');
    $('tc-head').innerHTML = '<div class="tc-rh"><b>' + esc(T2.TYPES[$('tc-ptype').value].replace(/ \(.*$/, '')) + ' timesheet</b> \u00b7 ' + esc(dateStr(range.start)) + ' to ' + esc(dateStr(range.end)) + ' (' + range.n + ' day' + (range.n > 1 ? 's' : '') + ')' +
      ($('tc-company').value.trim() ? '<br>' + esc($('tc-company').value.trim()) : '') + ($('tc-name').value.trim() || $('tc-eid').value.trim() ? '<br>Employee: ' + esc($('tc-name').value.trim()) + ($('tc-eid').value.trim() ? ' (ID ' + esc($('tc-eid').value.trim()) + ')' : '') : '') + ($('tc-notes').value.trim() ? '<br>Remarks: ' + esc($('tc-notes').value.trim()) : '') + '</div>';
    var issues = T.errorDays + T.incompleteDays;
    $('tc-out').innerHTML = '<div class="sa-tiles">' + big.join('') + '</div>' + (issues ? '<p class="en-warn"><b>' + issues + ' day' + (issues > 1 ? 's' : '') + ' need' + (issues > 1 ? '' : 's') + ' attention.</b> A day with an error or a missing time is not guessed: it is left out of the totals until you fix it.</p>' : '');
    /* workweek summary and comparison */
    var wrows = P.groups.map(function (g, gi) { var t = g.totals; return ['Workweek ' + (gi + 1) + (g.partial ? ' (' + g.count + ' days)' : ''), dateStr(range.start + g.from) + ' \u2013 ' + dateStr(range.start + g.from + g.count - 1), hm(t.net), hm(t.reg), hm(t.ot), P.pay ? money(P.pay.perWeek[gi].totalCents) : '\u2014']; });
    var wk = '<h3>Workweek by workweek</h3><p class="note">Weekly overtime is worked out inside each workweek (7 days starting on ' + esc(DT.WN[inp.wkStart]) + '), not across the whole pay period.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: workweek summary"><table><thead><tr><th>Workweek</th><th>Dates</th><th>Net</th><th>Regular</th><th>Overtime</th><th>Pay</th></tr></thead><tbody>' +
      wrows.map(function (r) { return '<tr>' + r.map(function (c, ix) { return '<td' + (ix > 1 ? ' class="n"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '<tr class="cu"><td><b>Period total</b></td><td></td><td class="n"><b>' + hm(T.net) + '</b></td><td class="n"><b>' + hm(T.reg) + '</b></td><td class="n"><b>' + hm(T.ot) + '</b></td><td class="n"><b>' + (P.pay ? esc(money(P.pay.totalCents)) : '\u2014') + '</b></td></tr></tbody></table></div>';
    if (P.groups.length >= 2) { var a = P.groups[0].totals.net, b = P.groups[1].totals.net, df = b - a; wk += '<p class="note"><b>Compare the first two workweeks.</b> Workweek 1: ' + hm(a) + ' net. Workweek 2: ' + hm(b) + ' net. ' + (df === 0 ? 'The same.' : 'Workweek 2 is ' + hm(Math.abs(df)) + ' ' + (df > 0 ? 'more' : 'less') + ' than workweek 1.') + (P.groups[0].partial || P.groups[1].partial ? ' A partial workweek holds fewer than 7 days, so compare it with care.' : '') + '</p>'; }
    $('tc-weeks').innerHTML = wk;
    var hd = ['Day', 'Times' + (inp.roundStep > 1 ? ' (rounded)' : ''), 'On clock', 'Break', 'Net', 'Regular', 'Overtime', 'Decimal'];
    $('tc-table').innerHTML = '<h3>Day by day</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the period day by day"><table><thead><tr>' + hd.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, ix) { return '<td' + (ix > 1 ? ' class="n"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    /* working */
    var S = [], dT = TC.parseHoursToMin(inp.daily), wT = TC.parseHoursToMin(inp.weekly);
    P.groups.forEach(function (g, gi) { S.push('Workweek ' + (gi + 1) + ' (' + dateStr(range.start + g.from) + ' to ' + dateStr(range.start + g.from + g.count - 1) + '): net ' + hm(g.totals.net) + ' = ' + hm(g.totals.reg) + ' regular + ' + hm(g.totals.ot) + ' overtime'); });
    S.push('Period net = ' + hm(T.net) + ' = ' + T.net + ' minutes \u00f7 60 = ' + TC.decHours(T.net) + ' decimal hours');
    S.push(method === 'none' ? 'No overtime rule: all hours are regular.' : method === 'daily' ? 'Daily rule: minutes beyond ' + hm(dT.min || 0) + ' in a day are overtime.' : method === 'weekly' ? 'Weekly rule: in each workweek, minutes beyond ' + hm(wT.min || 0) + ' are overtime.' : 'Combined rule: minutes beyond the daily threshold are overtime first; the weekly threshold is then tested on the remaining regular minutes of each workweek, so no minute is counted twice.');
    var pw = P.groups.filter(function (g) { return g.partial; }).length; if (pw && method !== 'none' && method !== 'daily') S.push('Note: ' + pw + ' workweek' + (pw > 1 ? 's are' : ' is') + ' only partly inside this period, so its weekly overtime counts only the days shown. Hours worked in the same workweek outside this period are not known here.');
    if (P.pay) { var r = inp.rate.trim(), m = (inp.mult || '').trim() || '1.5'; S.push('Regular pay = ' + hm(T.reg) + ' h \u00d7 ' + cu[0] + r + ' = ' + money(P.pay.regCents)); S.push('Overtime pay = ' + hm(T.ot) + ' h \u00d7 ' + cu[0] + r + ' \u00d7 ' + m + ' = ' + money(P.pay.otCents)); S.push('Estimated gross pay = ' + money(P.pay.totalCents) + ' (before tax and deductions)'); }
    $('tc-steps').innerHTML = '<ol class="steps">' + S.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    last = { P: P, rows: rows, wrows: wrows, inp: inp };
    $('tc-note2').textContent = 'Net paid hours ' + hm(T.net);
  }
  function report(weeksOnly) {
    if (!last) return ''; var T = last.P.totals, P = last.P, L = [];
    if (weeksOnly) { L.push(['Workweek', 'Dates', 'Net', 'Regular', 'Overtime', 'Pay'].join('\t')); last.wrows.forEach(function (r) { L.push(r.join('\t')); }); L.push(['Period total', '', hm(T.net), hm(T.reg), hm(T.ot), P.pay ? money(P.pay.totalCents) : ''].join('\t')); return L.join('\n'); }
    L.push('Elecmetric Timesheet: ' + dateStr(range.start) + ' to ' + dateStr(range.end) + ' (' + range.n + ' days)');
    if ($('tc-company').value.trim()) L.push($('tc-company').value.trim());
    if ($('tc-name').value.trim() || $('tc-eid').value.trim()) L.push('Employee: ' + $('tc-name').value.trim() + ($('tc-eid').value.trim() ? ' (ID ' + $('tc-eid').value.trim() + ')' : ''));
    L.push(''); last.rows.forEach(function (r) { L.push(r[0] + '  ' + r[1] + (r[4] ? '  | on clock ' + r[2] + ' | break ' + r[3] + ' | net ' + r[4] + ' | regular ' + r[5] + ' | overtime ' + r[6] : '')); });
    L.push('', 'By workweek:'); last.wrows.forEach(function (r) { L.push('  ' + r[0] + ' ' + r[1] + ': net ' + r[2] + ', regular ' + r[3] + ', overtime ' + r[4] + (r[5] !== '\u2014' ? ', pay ' + r[5] : '')); });
    L.push('', 'Net paid hours: ' + hm(T.net) + ' (' + TC.decHours(T.net) + ' decimal)', 'Regular: ' + hm(T.reg) + '   Overtime: ' + hm(T.ot));
    if (P.pay) L.push('Estimated gross pay: ' + money(P.pay.totalCents) + ' (regular ' + money(P.pay.regCents) + ', overtime ' + money(P.pay.otCents) + ')');
    if ($('tc-notes').value.trim()) L.push('Remarks: ' + $('tc-notes').value.trim());
    L.push('', 'An estimate from the times entered, before tax and deductions. Calculated at elecmetric.com'); return L.join('\n');
  }
  function setAll(rate, cur, method, daily, weekly, mult) { $('tc-rate').value = rate; $('tc-cur').value = cur; $('tc-method').value = method; $('tc-daily').value = daily; $('tc-weekly').value = weekly; $('tc-mult').value = mult; }
  function refresh() { buildDays(); render(); }
  function example() {
    store = {}; var s = parseISO($('tc-start').value), i; $('tc-ptype').value = 'biweekly'; $('tc-wkstart').value = '1';
    if (s === null) { var t = new Date(), td = DT.toDays(t.getFullYear(), t.getMonth() + 1, t.getDate()); s = td - ((DT.weekday(td) + 6) % 7); }
    s = s - ((DT.weekday(s) + 6) % 7); $('tc-start').value = iso(s);
    for (i = 0; i < 5; i++) { get(s + i).shifts[0] = { in: '09:00', out: '18:00' }; get(s + i).brk = '60'; } get(s + 5).shifts[0] = { in: '09:00', out: '13:00' };
    for (i = 7; i < 12; i++) { get(s + i).shifts[0] = { in: '09:00', out: '17:00' }; get(s + i).brk = '30'; }
    $('tc-nshifts').value = '1'; $('tc-breaktype').value = 'unpaid'; $('tc-round').value = '0'; setAll('500', 'inr', 'weekly', '', '40', '1.5'); refresh();
  }
  function init() {
    var today = new Date(), td = DT.toDays(today.getFullYear(), today.getMonth() + 1, today.getDate());
    $('tc-start').value = iso(td - ((DT.weekday(td) + 6) % 7)); $('tc-end').value = iso(td - ((DT.weekday(td) + 6) % 7) + 20);
    $('tc-ptype').innerHTML = Object.keys(T2.TYPES).map(function (k) { return '<option value="' + k + '">' + T2.TYPES[k] + '</option>'; }).join('');
    $('tc-wkstart').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<option value="' + d + '">' + DT.WN[d] + '</option>'; }).join('');
    $('tc-nshifts').innerHTML = [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '">' + n + (n === 1 ? ' shift per day' : ' shifts per day') + '</option>'; }).join('');
    $('tc-cur').innerHTML = Object.keys(CUR).map(function (k) { return '<option value="' + k + '">' + CUR[k][2] + '</option>'; }).join('');
    example();
    $('tc-days').addEventListener('input', function (e) {
      var t = e.target, k = +t.getAttribute('data-k'); if (isNaN(k) || !range || !range.ok) return; var f = t.getAttribute('data-f'), d = get(range.start + k);
      if (f === 'brk') d.brk = t.value; else d.shifts[+t.getAttribute('data-s')][f] = t.value; render();
    });
    ['tc-ptype', 'tc-start', 'tc-end', 'tc-wkstart', 'tc-datefmt', 'tc-timefmt', 'tc-nshifts'].forEach(function (id) { $(id).addEventListener(id === 'tc-start' || id === 'tc-end' ? 'input' : 'change', refresh); });
    ['tc-breaktype', 'tc-round', 'tc-rmode', 'tc-method', 'tc-cur'].forEach(function (id) { $(id).addEventListener('change', render); });
    ['tc-rate', 'tc-daily', 'tc-weekly', 'tc-mult', 'tc-name', 'tc-eid', 'tc-company', 'tc-notes'].forEach(function (id) { $(id).addEventListener('input', render); });
    $('ns').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return; var a = b.getAttribute('data-act'), i, j;
      if (a === 'example') example();
      else if (a === 'reset') { store = {}; setAll('', 'inr', 'weekly', '', '40', '1.5'); $('tc-nshifts').value = '1'; refresh(); }
      else if (a === 'down' && range && range.ok) { var f = get(range.start); for (i = 1; i < range.n; i++) { var d = get(range.start + i); for (j = 0; j < MAXSH; j++) d.shifts[j] = { in: f.shifts[j].in, out: f.shifts[j].out }; d.brk = f.brk; } refresh(); }
      else if (a === 'repeat' && range && range.ok) { for (i = 7; i < range.n; i++) { var src = get(range.start + i - 7), dst = get(range.start + i); for (j = 0; j < MAXSH; j++) dst.shifts[j] = { in: src.shifts[j].in, out: src.shifts[j].out }; dst.brk = src.brk; } refresh(); }
      else if (a === 'copy') copy(report(false)); else if (a === 'copyweeks') copy(report(true)); else if (a === 'print') window.print();
    });
  }
  init();
})();
