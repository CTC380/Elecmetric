/* Elecmetric Time Card Calculator, Mode 05: Salary & Pay Calculator. Page script, inlined by tools/timecard5_page.js after date_engine.js, timecard_engine.js, timecard2_engine.js and timecard5_engine.js.
   An estimate from the numbers you type. It is not payroll and does not calculate tax. Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, TC = window.TC, T2 = window.TC2, T5 = window.TC5, DT = window.ElecDate, last = null, NADJ = T5.MAXADJ;
  var CUR = { inr: ['\u20b9', true, 'INR \u20b9'], usd: ['$', false, 'USD $'], eur: ['\u20ac', false, 'EUR \u20ac'], gbp: ['\u00a3', false, 'GBP \u00a3'], none: ['', false, 'No symbol'] };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function parseISO(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null; if (DT.validate(+m[1], +m[2], +m[3])) return null; return DT.toDays(+m[1], +m[2], +m[3]); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function dateStr(days) { var c = DT.fromDays(days), f = $('tc-datefmt').value; return f === 'iso' ? c.y + '-' + p2(c.m) + '-' + p2(c.d) : f === 'mdy' ? p2(c.m) + '/' + p2(c.d) + '/' + c.y : p2(c.d) + '/' + p2(c.m) + '/' + c.y; }
  function money(c) { var cu = CUR[$('tc-cur').value]; return TC.fmtMoney(c, cu[0], cu[1]); }
  function hm(min) { return TC.fmtHM(min); }
  function copy(t) { var done = function () { $('tc-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function adjRows() { var out = [], k; for (k = 0; k < NADJ; k++) out.push({ label: $('tc-al-' + k).value, kind: $('tc-ak-' + k).value, how: $('tc-ah-' + k).value, value: $('tc-av-' + k).value }); return out; }
  function input() { return { rate: $('tc-rate').value, reg: $('tc-reg').value, ot: $('tc-ot').value, dt: $('tc-dt').value, mult: $('tc-mult').value, dtMult: $('tc-dtmult').value, period: $('tc-period').value, days: $('tc-daysw').value, adj: adjRows() }; }
  function table(head, body, cls) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>'; }
  function tr(cells, num, bold) { return '<tr' + (bold ? ' class="cu"' : '') + '>' + cells.map(function (c, i) { var t = esc(c); return '<td' + (num.indexOf(i) >= 0 ? ' class="n"' : '') + '>' + (bold ? '<b>' + t + '</b>' : t) + '</td>'; }).join('') + '</tr>'; }

  function salary() {
    var a = $('tc-sal-amt').value.trim(), h = $('tc-sal-hpw').value.trim(), o = $('tc-sal-out');
    if (a === '' && h === '') { o.innerHTML = ''; return; }
    var r = T5.deriveRate({ amount: a, per: $('tc-sal-per').value, hpw: h, wpy: $('tc-sal-wpy').value });
    if (!r.ok) { o.innerHTML = '<span class="tc-e">' + esc(r.errors.join(' ')) + '</span>'; return; }
    var cu = CUR[$('tc-cur').value][0]; o.innerHTML = 'Hourly rate: <b>' + esc(cu + r.text) + '</b> <button type="button" class="btn2" data-act="userate" data-rate="' + esc(r.text) + '">Use as the hourly rate</button>';
  }
  function render() {
    var inp = input(), R = T5.computePay(inp), cu = CUR[$('tc-cur').value][0], per = T5.PERIODS[inp.period];
    var s = parseISO($('tc-start').value), pr = s === null ? null : T2.periodRange(inp.period, s);
    ['tc-head', 'tc-out', 'tc-parts', 'tc-equiv', 'tc-adjout', 'tc-steps'].forEach(function (id) { $(id).innerHTML = ''; });
    $('tc-msg').textContent = R.errors.length ? R.errors.join(' ') : R.warnings.join(' '); last = null;
    if (R.errors.length) { $('tc-note2').textContent = ''; return; }
    var m1 = (inp.mult || '').trim() || '1.5', m2 = (inp.dtMult || '').trim() || '2', rate = inp.rate.trim(), big = [];
    big.push('<div class="sa-tile main"><div class="sa-v">' + esc(money(R.grossCents)) + '</div><div class="sa-k">Estimated gross pay for the ' + esc(per.label.replace(/ \(.*$/, '').toLowerCase()) + ' pay period</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + esc(money(R.regCents)) + '</div><div class="sa-k">Regular pay</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + esc(money(R.otCents)) + '</div><div class="sa-k">Overtime pay</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + esc(money(R.dtCents)) + '</div><div class="sa-k">Double-time pay</div></div>');
    if (R.adj.length) big.push('<div class="sa-tile main"><div class="sa-v">' + esc(money(R.netCents)) + '</div><div class="sa-k">Net after the deductions and additions you entered</div></div>');
    if (R.avgPerHourCents !== null) big.push('<div class="sa-tile"><div class="sa-v">' + esc(money(R.avgPerHourCents)) + '</div><div class="sa-k">Average gross per hour worked (' + hm(R.totalMin) + ' h)</div></div>');
    $('tc-head').innerHTML = '<div class="tc-rh"><b>Pay estimate</b> \u00b7 ' + esc(per.label) + (pr && pr.ok ? ' \u00b7 ' + esc(dateStr(pr.start)) + ' to ' + esc(dateStr(pr.end)) : '') + ($('tc-company').value.trim() ? '<br>' + esc($('tc-company').value.trim()) : '') +
      ($('tc-name').value.trim() || $('tc-eid').value.trim() ? '<br>Employee: ' + esc($('tc-name').value.trim()) + ($('tc-eid').value.trim() ? ' (ID ' + esc($('tc-eid').value.trim()) + ')' : '') : '') + ($('tc-notes').value.trim() ? '<br>Remarks: ' + esc($('tc-notes').value.trim()) : '') + '</div>';
    $('tc-out').innerHTML = '<div class="sa-tiles">' + big.join('') + '</div>';
    $('tc-parts').innerHTML = '<h3>How the gross pay is built</h3>' + table(['Part', 'Hours', 'Rate', 'Amount'],
      tr(['Regular', hm(R.mins.reg) + ' (' + TC.decHours(R.mins.reg) + ')', cu + rate, money(R.regCents)], [1, 2, 3]) + tr(['Overtime', hm(R.mins.ot) + ' (' + TC.decHours(R.mins.ot) + ')', cu + rate + ' \u00d7 ' + m1, money(R.otCents)], [1, 2, 3]) +
      tr(['Double-time', hm(R.mins.dt) + ' (' + TC.decHours(R.mins.dt) + ')', cu + rate + ' \u00d7 ' + m2, money(R.dtCents)], [1, 2, 3]) + tr(['Gross pay', hm(R.totalMin), '', money(R.grossCents)], [1, 2, 3], true));
    var eq = R.equivalents, rows = '';
    if (eq.daily !== null) rows += tr(['Per day worked (average)', money(eq.daily), 'Gross \u00f7 ' + inp.days.trim() + ' days worked'], [1]);
    rows += tr(['Per week', money(eq.weekly), 'Yearly total \u00f7 52'], [1]) + tr(['Per month', money(eq.monthly), 'Yearly total \u00f7 12'], [1]) + tr(['Per year', money(eq.annual), 'Gross \u00d7 ' + R.perYear + ' ' + per.label.replace(/ \(.*$/, '').toLowerCase() + ' pay periods'], [1]);
    $('tc-equiv').innerHTML = '<h3>Equivalent earnings (estimates)</h3>' + table(['Period', 'Estimate', 'How'], rows) + '<p class="note">These assume the same gross pay in every ' + esc(per.label.replace(/ \(.*$/, '').toLowerCase()) + ' pay period all year (' + R.perYear + ' periods, 52 weeks). Real earnings change with the hours worked.</p>';
    if (R.adj.length) $('tc-adjout').innerHTML = '<h3>Deductions and additions you entered</h3>' + table(['Item', 'Type', 'Basis', 'Amount'], R.adj.map(function (a) { return tr([a.label, a.kind === 'ded' ? 'Deduction' : 'Addition', a.how === 'pct' ? a.value + '% of gross' : 'Fixed amount', (a.kind === 'ded' ? '\u2212' : '+') + money(a.cents)], [3]); }).join('') + tr(['Net pay', '', 'Gross \u2212 deductions + additions', money(R.netCents)], [3], true)) + '<p class="note">Elecmetric does not calculate tax or statutory deductions. These are only the amounts and percentages you typed.</p>';
    var S = ['Regular pay = ' + hm(R.mins.reg) + ' h \u00d7 ' + cu + rate + ' = ' + money(R.regCents), 'Overtime pay = ' + hm(R.mins.ot) + ' h \u00d7 ' + cu + rate + ' \u00d7 ' + m1 + ' = ' + money(R.otCents), 'Double-time pay = ' + hm(R.mins.dt) + ' h \u00d7 ' + cu + rate + ' \u00d7 ' + m2 + ' = ' + money(R.dtCents),
      'Gross pay = ' + money(R.regCents) + ' + ' + money(R.otCents) + ' + ' + money(R.dtCents) + ' = ' + money(R.grossCents) + ' (each part is rounded once to 0.01, half up, from exact minutes)'];
    S.push('Yearly equivalent = ' + money(R.grossCents) + ' \u00d7 ' + R.perYear + ' = ' + money(eq.annual) + '; weekly = yearly \u00f7 52 = ' + money(eq.weekly) + '; monthly = yearly \u00f7 12 = ' + money(eq.monthly));
    R.adj.forEach(function (a) { S.push(a.label + ': ' + (a.how === 'pct' ? a.value + '% \u00d7 ' + money(R.grossCents) + ' = ' : '') + money(a.cents) + (a.kind === 'ded' ? ' deducted' : ' added')); });
    if (R.adj.length) S.push('Net = ' + money(R.grossCents) + ' \u2212 ' + money(R.dedCents) + ' + ' + money(R.addCents) + ' = ' + money(R.netCents));
    $('tc-steps').innerHTML = '<ol class="steps">' + S.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    last = { R: R, inp: inp, pr: pr }; $('tc-note2').textContent = 'Gross pay ' + money(R.grossCents);
  }
  function report() {
    if (!last) return ''; var R = last.R, eq = R.equivalents, per = T5.PERIODS[last.inp.period], L = ['Elecmetric Pay Estimate: ' + per.label + (last.pr && last.pr.ok ? ', ' + dateStr(last.pr.start) + ' to ' + dateStr(last.pr.end) : '')];
    if ($('tc-company').value.trim()) L.push($('tc-company').value.trim()); if ($('tc-name').value.trim() || $('tc-eid').value.trim()) L.push('Employee: ' + $('tc-name').value.trim() + ($('tc-eid').value.trim() ? ' (ID ' + $('tc-eid').value.trim() + ')' : ''));
    L.push('', 'Hourly rate: ' + last.inp.rate.trim(), 'Regular ' + hm(R.mins.reg) + ' h: ' + money(R.regCents), 'Overtime ' + hm(R.mins.ot) + ' h (x' + ((last.inp.mult || '').trim() || '1.5') + '): ' + money(R.otCents), 'Double-time ' + hm(R.mins.dt) + ' h (x' + ((last.inp.dtMult || '').trim() || '2') + '): ' + money(R.dtCents), 'Gross pay: ' + money(R.grossCents));
    R.adj.forEach(function (a) { L.push((a.kind === 'ded' ? '  less ' : '  plus ') + a.label + (a.how === 'pct' ? ' (' + a.value + '%)' : '') + ': ' + money(a.cents)); }); if (R.adj.length) L.push('Net pay: ' + money(R.netCents));
    L.push('', 'Estimates: ' + (eq.daily !== null ? 'per day ' + money(eq.daily) + ', ' : '') + 'per week ' + money(eq.weekly) + ', per month ' + money(eq.monthly) + ', per year ' + money(eq.annual));
    if ($('tc-notes').value.trim()) L.push('Remarks: ' + $('tc-notes').value.trim());
    L.push('', 'An estimate from the figures entered. Not payroll or a tax calculation. Calculated at elecmetric.com'); return L.join('\n');
  }
  function set(o) { ['rate', 'reg', 'ot', 'dt', 'mult', 'dtmult', 'daysw'].forEach(function (k) { $('tc-' + k).value = o[k] === undefined ? '' : o[k]; }); $('tc-period').value = o.period || 'weekly'; $('tc-cur').value = 'inr'; var k; for (k = 0; k < NADJ; k++) { var a = (o.adj || [])[k] || { label: '', kind: 'ded', how: 'amt', value: '' }; $('tc-al-' + k).value = a.label; $('tc-ak-' + k).value = a.kind; $('tc-ah-' + k).value = a.how; $('tc-av-' + k).value = a.value; } render(); }
  function init() {
    $('tc-period').innerHTML = Object.keys(T5.PERIODS).map(function (k) { return '<option value="' + k + '">' + T5.PERIODS[k].label + '</option>'; }).join('');
    $('tc-cur').innerHTML = Object.keys(CUR).map(function (k) { return '<option value="' + k + '">' + CUR[k][2] + '</option>'; }).join('');
    var h = '', k; for (k = 0; k < NADJ; k++) h += '<div class="tc-ar"><div><label class="sr-only" for="tc-al-' + k + '">Item ' + (k + 1) + ' name</label><input class="ns-in tc-t" id="tc-al-' + k + '" type="text" maxlength="40" autocomplete="off" placeholder="Item ' + (k + 1) + ' name (optional)"></div>' +
      '<div><label class="sr-only" for="tc-ak-' + k + '">Item ' + (k + 1) + ' type</label><select class="ns-sel" id="tc-ak-' + k + '"><option value="ded">Deduction</option><option value="add">Addition</option></select></div>' +
      '<div><label class="sr-only" for="tc-ah-' + k + '">Item ' + (k + 1) + ' basis</label><select class="ns-sel" id="tc-ah-' + k + '"><option value="amt">Fixed amount</option><option value="pct">% of gross</option></select></div>' +
      '<div><label class="sr-only" for="tc-av-' + k + '">Item ' + (k + 1) + ' value</label><input class="ns-in tc-t" id="tc-av-' + k + '" type="text" inputmode="decimal" autocomplete="off" placeholder="Value"></div></div>';
    $('tc-adj').innerHTML = h;
    var t = new Date(), td = DT.toDays(t.getFullYear(), t.getMonth() + 1, t.getDate()); var y = DT.fromDays(td - ((DT.weekday(td) + 6) % 7)); $('tc-start').value = y.y + '-' + p2(y.m) + '-' + p2(y.d);
    set({ rate: '500', reg: '40', ot: '4', mult: '1.5', dtmult: '2', period: 'weekly', daysw: '5' });
    ['tc-rate', 'tc-reg', 'tc-ot', 'tc-dt', 'tc-mult', 'tc-dtmult', 'tc-daysw', 'tc-name', 'tc-eid', 'tc-company', 'tc-notes', 'tc-start'].forEach(function (id) { $(id).addEventListener('input', render); });
    ['tc-period', 'tc-cur', 'tc-datefmt'].forEach(function (id) { $(id).addEventListener('change', function () { render(); salary(); }); });
    $('tc-adj').addEventListener('input', render); $('tc-adj').addEventListener('change', render);
    ['tc-sal-amt', 'tc-sal-hpw', 'tc-sal-wpy'].forEach(function (id) { $(id).addEventListener('input', salary); }); $('tc-sal-per').addEventListener('change', salary);
    $('ns').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return; var a = b.getAttribute('data-act');
      if (a === 'example') set({ rate: '500', reg: '40', ot: '4', mult: '1.5', dtmult: '2', period: 'weekly', daysw: '5' });
      else if (a === 'example2') set({ rate: '250', reg: '176', ot: '12', dt: '4', mult: '1.5', dtmult: '2', period: 'monthly', daysw: '22', adj: [{ label: 'Advance recovery', kind: 'ded', how: 'amt', value: '5000' }, { label: 'Example 5% item', kind: 'ded', how: 'pct', value: '5' }] });
      else if (a === 'reset') { set({ mult: '1.5', dtmult: '2', period: 'weekly' }); $('tc-sal-amt').value = ''; $('tc-sal-hpw').value = ''; salary(); }
      else if (a === 'userate') { $('tc-rate').value = b.getAttribute('data-rate'); render(); }
      else if (a === 'copy') copy(report()); else if (a === 'print') window.print();
    });
  }
  init();
})();
