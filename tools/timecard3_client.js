/* Elecmetric Time Card Calculator, Mode 03: Break & Shift Calculator. Page script, inlined by tools/timecard3_page.js after date_engine.js, timecard_engine.js and timecard3_engine.js.
   Calculates as you type. Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, TC = window.TC, T3 = window.TC3, DT = window.ElecDate, MAXSH = 6, MAXBR = 4, NDAY = 7, last = null, state = { days: [] }, i, j;
  var CUR = { inr: ['\u20b9', true, 'INR \u20b9'], usd: ['$', false, 'USD $'], eur: ['\u20ac', false, 'EUR \u20ac'], gbp: ['\u00a3', false, 'GBP \u00a3'], none: ['', false, 'No symbol'] };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function blankDay() { var d = { shifts: [], breaks: [] }, k; for (k = 0; k < MAXSH; k++) d.shifts.push({ in: '', out: '' }); for (k = 0; k < MAXBR; k++) d.breaks.push({ type: 'ul', min: '', label: '', paid: false }); return d; }
  function nsh() { return parseInt($('tc-nshifts').value, 10) || 1; }
  function nbr() { return parseInt($('tc-nbreaks').value, 10) || 1; }
  function parseISO(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null; if (DT.validate(+m[1], +m[2], +m[3])) return null; return DT.toDays(+m[1], +m[2], +m[3]); }
  function p2(n, w) { var s = String(n); while (s.length < (w || 2)) s = '0' + s; return s; }
  function iso(days) { var c = DT.fromDays(days); return p2(c.y, 4) + '-' + p2(c.m) + '-' + p2(c.d); }
  function dateStr(days) { var c = DT.fromDays(days), f = $('tc-datefmt').value; return f === 'iso' ? c.y + '-' + p2(c.m) + '-' + p2(c.d) : f === 'mdy' ? p2(c.m) + '/' + p2(c.d) + '/' + c.y : p2(c.d) + '/' + p2(c.m) + '/' + c.y; }
  function dayLabel(k) { var s = parseISO($('tc-start').value); if (s === null) return { name: 'Day ' + (k + 1), date: '' }; return { name: DT.WN[DT.weekday(s + k)], date: dateStr(s + k) }; }
  function clock(m) { return TC.fmtClock(m, $('tc-timefmt').value); }
  function hm(min) { return TC.fmtHM(min); }
  function money(c) { var cu = CUR[$('tc-cur').value]; return TC.fmtMoney(c, cu[0], cu[1]); }
  function copy(t) { var done = function () { $('tc-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function ph() { return $('tc-timefmt').value === '12' ? ['9:00 AM', '5:30 PM'] : ['09:00', '17:30']; }

  function buildDays() {
    var n = nsh(), nb = nbr(), h = '', p = ph(), k, s, b;
    for (k = 0; k < NDAY; k++) {
      var L = dayLabel(k), d = state.days[k];
      h += '<div class="tc-day tc3" data-i="' + k + '"><div class="tc-dl"><b id="tc-dn-' + k + '">' + esc(L.name) + '</b><span class="tc-dd" id="tc-dd-' + k + '">' + esc(L.date) + '</span></div><div class="tc-shs">';
      for (s = 0; s < n; s++) {
        h += '<div class="tc-sh"><span class="tc-shl">Shift ' + (s + 1) + '</span><label class="sr-only" for="tc-in-' + k + '-' + s + '">' + esc(L.name) + ' shift ' + (s + 1) + ' clock-in</label><input class="ns-in tc-t" id="tc-in-' + k + '-' + s + '" data-k="' + k + '" data-s="' + s + '" data-f="in" type="text" autocomplete="off" spellcheck="false" placeholder="' + p[0] + '" value="' + esc(d.shifts[s].in) + '">' +
          '<span class="tc-to">to</span><label class="sr-only" for="tc-out-' + k + '-' + s + '">' + esc(L.name) + ' shift ' + (s + 1) + ' clock-out</label><input class="ns-in tc-t" id="tc-out-' + k + '-' + s + '" data-k="' + k + '" data-s="' + s + '" data-f="out" type="text" autocomplete="off" spellcheck="false" placeholder="' + p[1] + '" value="' + esc(d.shifts[s].out) + '"></div>';
      }
      h += '</div><div class="tc-nt"><span class="ns-l">Net hours</span><b class="tc-nv" id="tc-nv-' + k + '">0:00</b></div><div class="tc-brs">';
      for (b = 0; b < nb; b++) {
        var br = d.breaks[b], opts = T3.ORDER.map(function (id) { return '<option value="' + id + '"' + (br.type === id ? ' selected' : '') + '>' + esc(T3.TYPES[id].label) + '</option>'; }).join('');
        h += '<div class="tc-br"><span class="tc-shl">Break ' + (b + 1) + '</span><label class="sr-only" for="tc-bt-' + k + '-' + b + '">' + esc(L.name) + ' break ' + (b + 1) + ' type</label><select class="ns-sel tc-bt" id="tc-bt-' + k + '-' + b + '" data-k="' + k + '" data-b="' + b + '" data-f="type">' + opts + '</select>' +
          '<label class="sr-only" for="tc-bm-' + k + '-' + b + '">' + esc(L.name) + ' break ' + (b + 1) + ' minutes</label><input class="ns-in tc-t tc-bm" id="tc-bm-' + k + '-' + b + '" data-k="' + k + '" data-b="' + b + '" data-f="min" type="text" inputmode="numeric" autocomplete="off" placeholder="min" value="' + esc(br.min) + '">' +
          '<span class="tc-cu" id="tc-cu-' + k + '-' + b + '"' + (br.type === 'cu' ? '' : ' hidden') + '><label class="sr-only" for="tc-bl-' + k + '-' + b + '">Custom break label</label><input class="ns-in tc-t tc-bl" id="tc-bl-' + k + '-' + b + '" data-k="' + k + '" data-b="' + b + '" data-f="label" type="text" maxlength="30" autocomplete="off" placeholder="Label" value="' + esc(br.label) + '">' +
          '<label class="sr-only" for="tc-bp-' + k + '-' + b + '">Custom break treatment</label><select class="ns-sel tc-bp" id="tc-bp-' + k + '-' + b + '" data-k="' + k + '" data-b="' + b + '" data-f="paid"><option value="u"' + (br.paid ? '' : ' selected') + '>Unpaid</option><option value="p"' + (br.paid ? ' selected' : '') + '>Paid</option></select></span></div>';
      }
      h += '</div><div class="tc-dm" id="tc-dm-' + k + '" role="status"></div></div>';
    }
    $('tc-days').innerHTML = h;
  }
  function input() {
    var n = nsh(), nb = nbr(), days = [], k, s, b;
    for (k = 0; k < NDAY; k++) { var d = { shifts: [], breaks: [] }; for (s = 0; s < n; s++) d.shifts.push({ in: state.days[k].shifts[s].in, out: state.days[k].shifts[s].out }); for (b = 0; b < nb; b++) d.breaks.push(state.days[k].breaks[b]); days.push(d); }
    return { days: days, roundStep: parseInt($('tc-round').value, 10) || 0, roundMode: $('tc-rmode').value, method: $('tc-method').value, daily: $('tc-daily').value, weekly: $('tc-weekly').value, mult: $('tc-mult').value, rate: $('tc-rate').value };
  }
  function shiftTimes(d) { return d.shifts.map(function (s) { return clock(s.rin) + '\u2013' + clock(s.rout) + (s.nextDay ? ' (+1)' : ''); }).join(', '); }
  function render() {
    var inp = input(), W = T3.computeWeek3(inp), T = W.totals, k, s, rows = [], srows = [], steps = [], start = parseISO($('tc-start').value), method = inp.method, cu = CUR[$('tc-cur').value];
    var msgs = W.errors.slice(); if (start === null) msgs.push('Choose the week starting date to put dates on the days. The hours are calculated either way.'); $('tc-msg').textContent = msgs.join(' ');
    for (k = 0; k < NDAY; k++) {
      var d = W.days[k], L = dayLabel(k), el = $('tc-dm-' + k), parts = [], lab = L.name + (L.date ? ' ' + L.date : '');
      $('tc-nv-' + k).textContent = d.status === 'ok' || d.status === 'partial' ? hm(d.net) : (d.status === 'error' ? 'Error' : (d.status === 'incomplete' ? 'Incomplete' : '0:00'));
      d.errors.forEach(function (e) { parts.push('<span class="tc-e">' + esc(e) + '</span>'); }); d.warnings.forEach(function (e) { parts.push('<span class="tc-w">' + esc(e) + '</span>'); }); el.innerHTML = parts.join(' ');
      var row = $('tc-days').children[k]; if (row) { row.classList.toggle('bad', d.status === 'error'); row.classList.toggle('inc', d.status === 'incomplete' || d.status === 'partial'); }
      if (d.status === 'ok' || d.status === 'partial') {
        rows.push([lab, hm(d.elapsed), hm(d.brkPaid), hm(d.brkDeducted), hm(d.net), hm(d.reg), hm(d.ot), TC.decHours(d.net)]);
        d.shifts.forEach(function (sh, si) { srows.push([lab, 'Shift ' + (sh.i + 1), clock(sh.rin), clock(sh.rout) + (sh.nextDay ? ' (+1)' : ''), hm(sh.elapsed)]); });
        var st = L.name + ': ' + d.shifts.map(function (sh) { return clock(sh.rin) + ' to ' + clock(sh.rout) + (sh.nextDay ? ' next day' : '') + ' = ' + hm(sh.elapsed); }).join(' + ');
        if (d.shifts.length > 1) st += ' = ' + hm(d.elapsed) + ' on the clock'; if (d.brkDeducted) st += ' \u2212 ' + hm(d.brkDeducted) + ' unpaid (' + d.breaks.filter(function (b) { return !b.paid; }).map(function (b) { return b.label + ' ' + hm(b.min); }).join(', ') + ')';
        st += ' = ' + hm(d.net) + ' net (' + TC.decHours(d.net) + ' h)'; if (d.brkPaid) st += '. Paid breaks ' + hm(d.brkPaid) + ' (' + d.breaks.filter(function (b) { return b.paid; }).map(function (b) { return b.label + ' ' + hm(b.min); }).join(', ') + ') are not deducted'; steps.push(st);
      } else if (d.status === 'error') rows.push([lab, '\u2014', '\u2014', '\u2014', 'Error', '\u2014', '\u2014', '\u2014']); else if (d.status === 'incomplete') rows.push([lab, 'incomplete', '\u2014', '\u2014', 'Incomplete', '\u2014', '\u2014', '\u2014']); else rows.push([lab, '', '', '', '', '', '', '']);
    }
    var big = [];
    big.push('<div class="sa-tile main"><div class="sa-v">' + hm(T.net) + ' h</div><div class="sa-k">Net paid hours, ' + TC.decHours(T.net) + ' in decimal hours</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.elapsed) + '</div><div class="sa-k">On the clock, before breaks</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.brkDeducted) + '</div><div class="sa-k">Unpaid breaks deducted</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.brkPaid) + '</div><div class="sa-k">Paid breaks (kept in paid time)</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.reg) + '</div><div class="sa-k">Regular hours (' + TC.decHours(T.reg) + ')</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.ot) + '</div><div class="sa-k">Overtime hours (' + TC.decHours(T.ot) + ')</div></div>');
    if (W.pay) big.push('<div class="sa-tile main"><div class="sa-v">' + esc(money(W.pay.totalCents)) + '</div><div class="sa-k">Estimated gross pay: regular ' + esc(money(W.pay.regCents)) + ' + overtime ' + esc(money(W.pay.otCents)) + '</div></div>');
    $('tc-head').innerHTML = '<div class="tc-rh"><b>Weekly time card with breaks</b>' + (start !== null ? ' \u00b7 ' + esc(dateStr(start)) + ' to ' + esc(dateStr(start + NDAY - 1)) : '') + ($('tc-company').value.trim() ? '<br>' + esc($('tc-company').value.trim()) : '') +
      ($('tc-name').value.trim() || $('tc-eid').value.trim() ? '<br>Employee: ' + esc($('tc-name').value.trim()) + ($('tc-eid').value.trim() ? ' (ID ' + esc($('tc-eid').value.trim()) + ')' : '') : '') + ($('tc-notes').value.trim() ? '<br>Remarks: ' + esc($('tc-notes').value.trim()) : '') + '</div>';
    var issues = T.errorDays + T.incompleteDays;
    $('tc-out').innerHTML = '<div class="sa-tiles">' + big.join('') + '</div>' + (issues ? '<p class="en-warn"><b>' + issues + ' day' + (issues > 1 ? 's' : '') + ' need' + (issues > 1 ? '' : 's') + ' attention.</b> A day with an error or a missing time is not guessed: it is left out of the totals until you fix it.</p>' : '');
    var tw = function (label, head, body, cls) { return '<h3>' + label + '</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + label + '"><table><thead><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>'; };
    var cell = function (r, from) { return '<tr>' + r.map(function (c, ix) { return '<td' + (ix >= from ? ' class="n"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; };
    var btr = W.byType.filter(function (b) { return b.min > 0; }).map(function (b) { return cell([b.label, b.paid ? 'Paid, kept in paid time' : 'Unpaid, deducted', hm(b.min)], 2); });
    $('tc-bytype').innerHTML = tw('Breaks by type', ['Break', 'Treatment', 'Total'], btr.length ? btr.join('') + '<tr class="cu"><td><b>Total breaks</b></td><td></td><td class="n"><b>' + hm(T.brkPaid + T.brkDeducted) + '</b></td></tr>' : '<tr><td colspan="3">No breaks entered.</td></tr>');
    $('tc-shifts').innerHTML = tw('Shifts', ['Day', 'Shift', 'Clock-in', 'Clock-out', 'Duration'], srows.length ? srows.map(function (r) { return cell(r, 4); }).join('') + '<tr class="cu"><td><b>Total on the clock</b></td><td></td><td></td><td></td><td class="n"><b>' + hm(T.elapsed) + '</b></td></tr>' : '<tr><td colspan="5">No shifts entered.</td></tr>');
    $('tc-table').innerHTML = tw('Day by day', ['Day', 'On clock', 'Paid breaks', 'Unpaid breaks', 'Net', 'Regular', 'Overtime', 'Decimal'], rows.map(function (r) { return cell(r, 1); }).join('') + '<tr class="cu"><td><b>Total</b></td><td class="n"><b>' + hm(T.elapsed) + '</b></td><td class="n"><b>' + hm(T.brkPaid) + '</b></td><td class="n"><b>' + hm(T.brkDeducted) + '</b></td><td class="n"><b>' + hm(T.net) + '</b></td><td class="n"><b>' + hm(T.reg) + '</b></td><td class="n"><b>' + hm(T.ot) + '</b></td><td class="n"><b>' + TC.decHours(T.net) + '</b></td></tr>');
    var th = { d: TC.parseHoursToMin(inp.daily), w: TC.parseHoursToMin(inp.weekly) }, S = steps.slice();
    S.push('H_net = H_elapsed \u2212 B_unpaid: ' + hm(T.elapsed) + ' \u2212 ' + hm(T.brkDeducted) + ' = ' + hm(T.net) + ' = ' + T.net + ' minutes \u00f7 60 = ' + TC.decHours(T.net) + ' decimal hours');
    S.push(method === 'none' ? 'No overtime rule: all hours are regular.' : method === 'daily' ? 'Daily rule: minutes beyond ' + hm(th.d.min || 0) + ' in a day are overtime.' : method === 'weekly' ? 'Weekly rule: minutes beyond ' + hm(th.w.min || 0) + ' in the week are overtime.' : 'Combined rule: minutes beyond the daily threshold are overtime first; the weekly threshold is then tested on the remaining regular minutes only, so no minute is counted twice.');
    S.push('Regular ' + hm(T.reg) + ' + overtime ' + hm(T.ot) + ' = ' + hm(T.reg + T.ot) + (T.reg + T.ot === T.net ? ' (equals the net hours)' : ''));
    if (W.pay) { var r = inp.rate.trim(), m = (inp.mult || '').trim() || '1.5'; S.push('Regular pay = ' + hm(T.reg) + ' h \u00d7 ' + cu[0] + r + ' = ' + money(W.pay.regCents)); S.push('Overtime pay = ' + hm(T.ot) + ' h \u00d7 ' + cu[0] + r + ' \u00d7 ' + m + ' = ' + money(W.pay.otCents)); S.push('Estimated gross pay = ' + money(W.pay.totalCents) + ' (before tax and deductions)'); }
    $('tc-steps').innerHTML = '<ol class="steps">' + S.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    last = { W: W, rows: rows, inp: inp, start: start }; $('tc-note2').textContent = 'Net paid hours ' + hm(T.net);
  }
  function report() {
    if (!last) return ''; var T = last.W.totals, L = ['Elecmetric Weekly Time Card with breaks'];
    if (last.start !== null) L.push('Week: ' + dateStr(last.start) + ' to ' + dateStr(last.start + NDAY - 1));
    if ($('tc-company').value.trim()) L.push($('tc-company').value.trim());
    if ($('tc-name').value.trim() || $('tc-eid').value.trim()) L.push('Employee: ' + $('tc-name').value.trim() + ($('tc-eid').value.trim() ? ' (ID ' + $('tc-eid').value.trim() + ')' : ''));
    L.push(''); last.W.days.forEach(function (d, k) { var lb = dayLabel(k), x = lb.name + (lb.date ? ' ' + lb.date : ''); if (d.status === 'ok' || d.status === 'partial') L.push(x + '  ' + shiftTimes(d) + '  | on clock ' + hm(d.elapsed) + ' | unpaid breaks ' + hm(d.brkDeducted) + ' | paid breaks ' + hm(d.brkPaid) + ' | net ' + hm(d.net) + ' | regular ' + hm(d.reg) + ' | overtime ' + hm(d.ot)); else if (d.status === 'error') L.push(x + '  error, not counted'); else if (d.status === 'incomplete') L.push(x + '  incomplete, not counted'); });
    L.push('', 'Breaks by type:'); last.W.byType.forEach(function (b) { if (b.min) L.push('  ' + b.label + ' (' + (b.paid ? 'paid' : 'unpaid') + '): ' + hm(b.min)); });
    L.push('', 'Net paid hours: ' + hm(T.net) + ' (' + TC.decHours(T.net) + ' decimal)', 'On the clock: ' + hm(T.elapsed) + '   Unpaid breaks deducted: ' + hm(T.brkDeducted) + '   Paid breaks: ' + hm(T.brkPaid), 'Regular: ' + hm(T.reg) + '   Overtime: ' + hm(T.ot));
    if (last.W.pay) L.push('Estimated gross pay: ' + money(last.W.pay.totalCents) + ' (regular ' + money(last.W.pay.regCents) + ', overtime ' + money(last.W.pay.otCents) + ')');
    if ($('tc-notes').value.trim()) L.push('Remarks: ' + $('tc-notes').value.trim());
    L.push('', 'An estimate from the times entered, before tax and deductions. Calculated at elecmetric.com'); return L.join('\n');
  }
  function setAll(rate, cur, method, daily, weekly, mult) { $('tc-rate').value = rate; $('tc-cur').value = cur; $('tc-method').value = method; $('tc-daily').value = daily; $('tc-weekly').value = weekly; $('tc-mult').value = mult; }
  function clearAll() { state.days = []; for (i = 0; i < NDAY; i++) state.days.push(blankDay()); }
  function example() {
    clearAll(); for (i = 0; i < 5; i++) { state.days[i].shifts[0] = { in: '09:00', out: '18:00' }; var b = state.days[i].breaks; b[0] = { type: 'ul', min: '30', label: '', paid: false }; b[1] = { type: 'pr', min: '15', label: '', paid: false }; b[2] = { type: 'pr', min: '15', label: '', paid: false }; }
    state.days[5].shifts[0] = { in: '08:00', out: '12:00' }; state.days[5].shifts[1] = { in: '14:00', out: '18:00' };
    $('tc-nshifts').value = '2'; $('tc-nbreaks').value = '3'; $('tc-round').value = '0'; setAll('500', 'inr', 'weekly', '', '40', '1.5'); buildDays(); render();
  }
  function init() {
    var t = new Date(), td = DT.toDays(t.getFullYear(), t.getMonth() + 1, t.getDate()); $('tc-start').value = iso(td - ((DT.weekday(td) + 6) % 7));
    $('tc-nshifts').innerHTML = [1, 2, 3, 4, 5, 6].map(function (n) { return '<option value="' + n + '">' + n + (n === 1 ? ' shift per day' : ' shifts per day') + '</option>'; }).join('');
    $('tc-nbreaks').innerHTML = [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '">' + n + (n === 1 ? ' break per day' : ' breaks per day') + '</option>'; }).join('');
    $('tc-cur').innerHTML = Object.keys(CUR).map(function (k) { return '<option value="' + k + '">' + CUR[k][2] + '</option>'; }).join('');
    example();
    $('tc-days').addEventListener('input', function (e) {
      var x = e.target, k = +x.getAttribute('data-k'); if (isNaN(k)) return; var f = x.getAttribute('data-f'), bi = x.getAttribute('data-b');
      if (bi !== null) { var br = state.days[k].breaks[+bi]; if (f === 'paid') br.paid = x.value === 'p'; else br[f] = x.value; if (f === 'type') { var c = $('tc-cu-' + k + '-' + bi); if (c) c.hidden = x.value !== 'cu'; } }
      else state.days[k].shifts[+x.getAttribute('data-s')][f] = x.value;
      render();
    });
    $('tc-start').addEventListener('input', function () { for (var k = 0; k < NDAY; k++) { var L = dayLabel(k); $('tc-dn-' + k).textContent = L.name; $('tc-dd-' + k).textContent = L.date; } render(); });
    $('tc-datefmt').addEventListener('change', function () { for (var k = 0; k < NDAY; k++) $('tc-dd-' + k).textContent = dayLabel(k).date; render(); });
    ['tc-timefmt', 'tc-nshifts', 'tc-nbreaks'].forEach(function (id) { $(id).addEventListener('change', function () { buildDays(); render(); }); });
    ['tc-round', 'tc-rmode', 'tc-method', 'tc-cur'].forEach(function (id) { $(id).addEventListener('change', render); });
    ['tc-rate', 'tc-daily', 'tc-weekly', 'tc-mult', 'tc-name', 'tc-eid', 'tc-company', 'tc-notes'].forEach(function (id) { $(id).addEventListener('input', render); });
    $('ns').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return; var a = b.getAttribute('data-act');
      if (a === 'example') example();
      else if (a === 'reset') { clearAll(); setAll('', 'inr', 'weekly', '', '40', '1.5'); $('tc-nshifts').value = '1'; $('tc-nbreaks').value = '1'; buildDays(); render(); }
      else if (a === 'down') { for (i = 1; i < NDAY; i++) { for (j = 0; j < MAXSH; j++) state.days[i].shifts[j] = { in: state.days[0].shifts[j].in, out: state.days[0].shifts[j].out }; for (j = 0; j < MAXBR; j++) { var s0 = state.days[0].breaks[j]; state.days[i].breaks[j] = { type: s0.type, min: s0.min, label: s0.label, paid: s0.paid }; } } buildDays(); render(); }
      else if (a === 'copy') copy(report()); else if (a === 'print') window.print();
    });
  }
  init();
})();
