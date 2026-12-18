/* Elecmetric Time Card Calculator, Mode 01: Weekly Time Card. Page script, inlined by tools/timecard_page.js after tools/date_engine.js and tools/timecard_engine.js.
   Calculates as you type. Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, TC = window.TC, DT = window.ElecDate, MAXSH = 4, NDAY = 7, last = null;
  var CUR = { inr: ['\u20b9', true, 'INR \u20b9'], usd: ['$', false, 'USD $'], eur: ['\u20ac', false, 'EUR \u20ac'], gbp: ['\u00a3', false, 'GBP \u00a3'], none: ['', false, 'No symbol'] };
  var state = { days: [] }, i, j;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function blankDay() { var d = { shifts: [], brk: '' }, k; for (k = 0; k < MAXSH; k++) d.shifts.push({ in: '', out: '' }); return d; }
  function nsh() { return parseInt($('tc-nshifts').value, 10) || 1; }
  function parseISO(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null; if (DT.validate(+m[1], +m[2], +m[3])) return null; return DT.toDays(+m[1], +m[2], +m[3]); }
  function iso(days) { var c = DT.fromDays(days), p = function (n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }; return p(c.y, 4) + '-' + p(c.m, 2) + '-' + p(c.d, 2); }
  function dateStr(days) {
    var c = DT.fromDays(days), p = function (n) { return (n < 10 ? '0' : '') + n; }, f = $('tc-datefmt').value;
    return f === 'iso' ? c.y + '-' + p(c.m) + '-' + p(c.d) : f === 'mdy' ? p(c.m) + '/' + p(c.d) + '/' + c.y : p(c.d) + '/' + p(c.m) + '/' + c.y;
  }
  function dayLabel(k) { var s = parseISO($('tc-start').value); if (s === null) return { name: 'Day ' + (k + 1), date: '' }; var d = s + k; return { name: DT.WN[DT.weekday(d)], date: dateStr(d) }; }
  function clock(m) { return TC.fmtClock(m, $('tc-timefmt').value); }
  function hm(min) { return TC.fmtHM(min); }
  function money(c) { var cu = CUR[$('tc-cur').value]; return TC.fmtMoney(c, cu[0], cu[1]); }
  function copy(t) { var done = function () { $('tc-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function ph() { return $('tc-timefmt').value === '12' ? ['9:00 AM', '5:30 PM'] : ['09:00', '17:30']; }

  function buildDays() {
    var n = nsh(), h = '', p = ph(), k, s;
    for (k = 0; k < NDAY; k++) {
      var L = dayLabel(k);
      h += '<div class="tc-day" data-i="' + k + '"><div class="tc-dl"><b id="tc-dn-' + k + '">' + esc(L.name) + '</b><span class="tc-dd" id="tc-dd-' + k + '">' + esc(L.date) + '</span></div><div class="tc-shs">';
      for (s = 0; s < n; s++) {
        h += '<div class="tc-sh"><span class="tc-shl">' + (n > 1 ? 'Shift ' + (s + 1) : 'Clock') + '</span>' +
          '<label class="sr-only" for="tc-in-' + k + '-' + s + '">' + esc(L.name) + ' shift ' + (s + 1) + ' clock-in</label><input class="ns-in tc-t" id="tc-in-' + k + '-' + s + '" data-k="' + k + '" data-s="' + s + '" data-f="in" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="' + p[0] + '" value="' + esc(state.days[k].shifts[s].in) + '">' +
          '<span class="tc-to">to</span>' +
          '<label class="sr-only" for="tc-out-' + k + '-' + s + '">' + esc(L.name) + ' shift ' + (s + 1) + ' clock-out</label><input class="ns-in tc-t" id="tc-out-' + k + '-' + s + '" data-k="' + k + '" data-s="' + s + '" data-f="out" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="' + p[1] + '" value="' + esc(state.days[k].shifts[s].out) + '"></div>';
      }
      h += '</div><div class="tc-bk"><label class="ns-l" for="tc-brk-' + k + '">Break (min)</label><input class="ns-in tc-t" id="tc-brk-' + k + '" data-k="' + k + '" data-f="brk" type="text" inputmode="numeric" autocomplete="off" placeholder="0" value="' + esc(state.days[k].brk) + '"></div>' +
        '<div class="tc-nt"><span class="ns-l">Net hours</span><b class="tc-nv" id="tc-nv-' + k + '">0:00</b></div><div class="tc-dm" id="tc-dm-' + k + '" role="status"></div></div>';
    }
    $('tc-days').innerHTML = h;
  }
  function relabel() { for (var k = 0; k < NDAY; k++) { var L = dayLabel(k); $('tc-dn-' + k).textContent = L.name; $('tc-dd-' + k).textContent = L.date; } }
  function input() {
    var n = nsh(), days = [], k, s;
    for (k = 0; k < NDAY; k++) { var d = { shifts: [], brk: state.days[k].brk }; for (s = 0; s < n; s++) d.shifts.push({ in: state.days[k].shifts[s].in, out: state.days[k].shifts[s].out }); days.push(d); }
    var step = parseInt($('tc-round').value, 10) || 0;
    return { days: days, breaksPaid: $('tc-breaktype').value === 'paid', roundStep: step, roundMode: $('tc-rmode').value, method: $('tc-method').value, daily: $('tc-daily').value, weekly: $('tc-weekly').value, mult: $('tc-mult').value, rate: $('tc-rate').value };
  }
  function timesText(d) {
    var out = [], k; for (k = 0; k < d.shifts.length; k++) { var s = d.shifts[k]; out.push(clock(s.rin) + '\u2013' + clock(s.rout) + (s.nextDay ? ' (+1)' : '')); } return out.join(', ');
  }
  function render() {
    var inp = input(), W = TC.computeWeek(inp), T = W.totals, k, rows = [], msgs = [], steps = [], rounding = inp.roundStep > 1, cu = CUR[$('tc-cur').value];
    var start = parseISO($('tc-start').value), method = inp.method, th = W.thresholds;
    for (k = 0; k < NDAY; k++) {
      var d = W.days[k], L = dayLabel(k), el = $('tc-dm-' + k), parts = [];
      $('tc-nv-' + k).textContent = d.status === 'ok' || d.status === 'partial' ? hm(d.net) : (d.status === 'error' ? 'Error' : (d.status === 'incomplete' ? 'Incomplete' : '0:00'));
      d.errors.forEach(function (e) { parts.push('<span class="tc-e">' + esc(e) + '</span>'); }); d.warnings.forEach(function (e) { parts.push('<span class="tc-w">' + esc(e) + '</span>'); });
      el.innerHTML = parts.join(' ');
      var row = $('tc-days').children[k]; if (row) { row.classList.toggle('bad', d.status === 'error'); row.classList.toggle('inc', d.status === 'incomplete' || d.status === 'partial'); }
      var lab = L.name + (L.date ? ' ' + L.date : '');
      if (d.status === 'ok' || d.status === 'partial') {
        rows.push([lab, timesText(d), hm(d.elapsed), d.brk ? (inp.breaksPaid ? hm(d.brk) + ' (paid)' : hm(d.brk)) : '0:00', hm(d.net), hm(d.reg), hm(d.ot), TC.decHours(d.net)]);
        var st = L.name + ': ' + d.shifts.map(function (s) { return clock(s.rin) + ' to ' + clock(s.rout) + (s.nextDay ? ' next day' : '') + ' = ' + hm(s.elapsed); }).join(' + ');
        if (d.shifts.length > 1) st += ' = ' + hm(d.elapsed); if (d.brkDeducted) st += ' \u2212 ' + hm(d.brkDeducted) + ' break'; st += ' = ' + hm(d.net) + ' net (' + TC.decHours(d.net) + ' h)'; steps.push(st);
      } else if (d.status === 'error') rows.push([lab, '\u2014', '\u2014', '\u2014', 'Error', '\u2014', '\u2014', '\u2014']);
      else if (d.status === 'incomplete') rows.push([lab, 'incomplete', '\u2014', '\u2014', 'Incomplete', '\u2014', '\u2014', '\u2014']);
      else rows.push([lab, '\u2014', '', '', '', '', '', '']);
    }
    W.errors.forEach(function (e) { msgs.push(e); });
    if (start === null) msgs.push('Choose the week starting date to put dates on the days. The hours are calculated either way.');
    $('tc-msg').textContent = msgs.join(' ');
    var big = [];
    big.push('<div class="sa-tile main"><div class="sa-v">' + hm(T.net) + ' h</div><div class="sa-k">Net paid hours, ' + TC.decHours(T.net) + ' in decimal hours</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.reg) + '</div><div class="sa-k">Regular hours (' + TC.decHours(T.reg) + ')</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.ot) + '</div><div class="sa-k">Overtime hours (' + TC.decHours(T.ot) + ')</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.elapsed) + '</div><div class="sa-k">On the clock, before breaks</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(inp.breaksPaid ? T.brkPaid : T.brkDeducted) + '</div><div class="sa-k">' + (inp.breaksPaid ? 'Paid breaks (not deducted)' : 'Unpaid breaks deducted') + '</div></div>');
    if (W.pay) big.push('<div class="sa-tile main"><div class="sa-v">' + esc(money(W.pay.totalCents)) + '</div><div class="sa-k">Estimated gross pay: regular ' + esc(money(W.pay.regCents)) + ' + overtime ' + esc(money(W.pay.otCents)) + '</div></div>');
    var head = '<div class="tc-rh"><b>Weekly time card</b>' + (start !== null ? ' \u00b7 ' + esc(dateStr(start)) + ' to ' + esc(dateStr(start + NDAY - 1)) : '') +
      ($('tc-company').value.trim() ? '<br>' + esc($('tc-company').value.trim()) : '') + ($('tc-name').value.trim() || $('tc-eid').value.trim() ? '<br>Employee: ' + esc($('tc-name').value.trim()) + ($('tc-eid').value.trim() ? ' (ID ' + esc($('tc-eid').value.trim()) + ')' : '') : '') + ($('tc-notes').value.trim() ? '<br>Remarks: ' + esc($('tc-notes').value.trim()) : '') + '</div>';
    $('tc-head').innerHTML = head;
    var issues = T.errorDays + T.incompleteDays, note = '';
    if (issues) note = '<p class="en-warn"><b>' + issues + ' day' + (issues > 1 ? 's' : '') + ' need' + (issues > 1 ? '' : 's') + ' attention.</b> A day with an error or a missing time is not guessed: it is left out of the totals until you fix it.</p>';
    $('tc-out').innerHTML = '<div class="sa-tiles">' + big.join('') + '</div>' + note;
    var hd = ['Day', 'Times' + (rounding ? ' (rounded)' : ''), 'On clock', 'Break', 'Net', 'Regular', 'Overtime', 'Decimal'];
    $('tc-table').innerHTML = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the week day by day"><table><thead><tr>' + hd.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, ix) { return '<td' + (ix > 1 ? ' class="n"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '<tr class="cu"><td><b>Total</b></td><td></td><td class="n"><b>' + hm(T.elapsed) + '</b></td><td class="n"><b>' + hm(inp.breaksPaid ? T.brkPaid : T.brkDeducted) + '</b></td><td class="n"><b>' + hm(T.net) + '</b></td><td class="n"><b>' + hm(T.reg) + '</b></td><td class="n"><b>' + hm(T.ot) + '</b></td><td class="n"><b>' + TC.decHours(T.net) + '</b></td></tr></tbody></table></div>';
    /* working */
    var S = steps.slice();
    S.push('Total net = ' + hm(T.net) + ' = ' + T.net + ' minutes \u00f7 60 = ' + TC.decHours(T.net) + ' decimal hours');
    var rule = method === 'none' ? 'No overtime rule: all ' + hm(T.net) + ' is regular.' : method === 'daily' ? 'Daily rule: minutes beyond ' + hm(th.daily || 0) + ' in a day are overtime.' : method === 'weekly' ? 'Weekly rule: minutes beyond ' + hm(th.weekly || 0) + ' in the week are overtime.' : 'Combined rule: minutes beyond the daily threshold' + (th.daily !== null ? ' (' + hm(th.daily) + ')' : '') + ' are overtime first; the weekly threshold' + (th.weekly !== null ? ' (' + hm(th.weekly) + ')' : '') + ' is then tested on the remaining regular minutes only, so no minute is counted twice.';
    S.push(rule); S.push('Regular ' + hm(T.reg) + ' + overtime ' + hm(T.ot) + ' = ' + hm(T.reg + T.ot) + (T.reg + T.ot === T.net ? ' (equals the net hours)' : ''));
    if (W.pay) { var r = inp.rate.trim(), m = (inp.mult || '').trim() || '1.5'; S.push('Regular pay = ' + hm(T.reg) + ' h \u00d7 ' + cu[0] + r + ' = ' + money(W.pay.regCents)); S.push('Overtime pay = ' + hm(T.ot) + ' h \u00d7 ' + cu[0] + r + ' \u00d7 ' + m + ' = ' + money(W.pay.otCents)); S.push('Estimated gross pay = ' + money(W.pay.totalCents) + ' (before tax and deductions; rounded to the nearest 0.01 from exact minutes)'); }
    $('tc-steps').innerHTML = '<ol class="steps">' + S.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    last = { head: head, rows: rows, T: T, W: W, inp: inp, start: start };
    $('tc-note2').textContent = 'Net paid hours ' + hm(T.net);
  }
  function report() {
    if (!last) return ''; var T = last.T, L = ['Elecmetric Weekly Time Card'], inp = last.inp;
    if (last.start !== null) L.push('Week: ' + dateStr(last.start) + ' to ' + dateStr(last.start + NDAY - 1));
    if ($('tc-company').value.trim()) L.push($('tc-company').value.trim());
    if ($('tc-name').value.trim() || $('tc-eid').value.trim()) L.push('Employee: ' + $('tc-name').value.trim() + ($('tc-eid').value.trim() ? ' (ID ' + $('tc-eid').value.trim() + ')' : ''));
    L.push('');
    last.rows.forEach(function (r) { L.push(r[0] + '  ' + r[1] + (r[4] ? '  | on clock ' + r[2] + ' | break ' + r[3] + ' | net ' + r[4] + ' | regular ' + r[5] + ' | overtime ' + r[6] : '')); });
    L.push('', 'Net paid hours: ' + hm(T.net) + ' (' + TC.decHours(T.net) + ' decimal)', 'Regular: ' + hm(T.reg) + '   Overtime: ' + hm(T.ot), 'On the clock: ' + hm(T.elapsed) + '   ' + (inp.breaksPaid ? 'Paid breaks: ' + hm(T.brkPaid) : 'Unpaid breaks: ' + hm(T.brkDeducted)));
    if (last.W.pay) L.push('Estimated gross pay: ' + money(last.W.pay.totalCents) + ' (regular ' + money(last.W.pay.regCents) + ', overtime ' + money(last.W.pay.otCents) + ')');
    if ($('tc-notes').value.trim()) L.push('Remarks: ' + $('tc-notes').value.trim());
    L.push('', 'An estimate from the times entered, before tax and deductions. Calculated at elecmetric.com'); return L.join('\n');
  }
  function setAll(rate, cur, method, daily, weekly, mult) { $('tc-rate').value = rate; $('tc-cur').value = cur; $('tc-method').value = method; $('tc-daily').value = daily; $('tc-weekly').value = weekly; $('tc-mult').value = mult; }
  function clearTimes() { state.days = []; for (i = 0; i < NDAY; i++) state.days.push(blankDay()); }
  function example() {
    clearTimes(); for (i = 0; i < 5; i++) { state.days[i].shifts[0] = { in: '09:00', out: '18:00' }; state.days[i].brk = '60'; } state.days[5].shifts[0] = { in: '09:00', out: '13:00' };
    $('tc-nshifts').value = '1'; $('tc-breaktype').value = 'unpaid'; $('tc-round').value = '0'; setAll('500', 'inr', 'weekly', '', '40', '1.5'); buildDays(); render();
  }
  function init() {
    clearTimes();
    var today = new Date(), td = DT.toDays(today.getFullYear(), today.getMonth() + 1, today.getDate()), back = (DT.weekday(td) + 6) % 7;
    $('tc-start').value = iso(td - back);
    $('tc-nshifts').innerHTML = [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '">' + n + (n === 1 ? ' shift per day' : ' shifts per day') + '</option>'; }).join('');
    $('tc-cur').innerHTML = Object.keys(CUR).map(function (k) { return '<option value="' + k + '">' + CUR[k][2] + '</option>'; }).join('');
    example();
    $('tc-days').addEventListener('input', function (e) {
      var t = e.target, k = +t.getAttribute('data-k'); if (isNaN(k)) return; var f = t.getAttribute('data-f');
      if (f === 'brk') state.days[k].brk = t.value; else state.days[k].shifts[+t.getAttribute('data-s')][f] = t.value; render();
    });
    $('tc-start').addEventListener('input', function () { relabel(); render(); });
    ['tc-datefmt'].forEach(function (id) { $(id).addEventListener('change', function () { relabel(); render(); }); });
    ['tc-timefmt', 'tc-nshifts'].forEach(function (id) { $(id).addEventListener('change', function () { buildDays(); render(); }); });
    ['tc-breaktype', 'tc-round', 'tc-rmode', 'tc-method', 'tc-cur'].forEach(function (id) { $(id).addEventListener('change', render); });
    ['tc-rate', 'tc-daily', 'tc-weekly', 'tc-mult', 'tc-name', 'tc-eid', 'tc-company', 'tc-notes'].forEach(function (id) { $(id).addEventListener('input', render); });
    $('ns').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return; var a = b.getAttribute('data-act');
      if (a === 'example') example();
      else if (a === 'reset') { clearTimes(); setAll('', 'inr', 'weekly', '', '40', '1.5'); $('tc-nshifts').value = '1'; buildDays(); render(); }
      else if (a === 'down') { for (i = 1; i < NDAY; i++) { for (j = 0; j < MAXSH; j++) state.days[i].shifts[j] = { in: state.days[0].shifts[j].in, out: state.days[0].shifts[j].out }; state.days[i].brk = state.days[0].brk; } buildDays(); render(); }
      else if (a === 'copy') copy(report());
      else if (a === 'print') window.print();
    });
  }
  init();
})();
