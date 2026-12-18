/* Elecmetric Time Card Calculator, Mode 04: Overtime Calculator. Page script, inlined by tools/timecard4_page.js after date_engine.js, timecard_engine.js, timecard2_engine.js and timecard4_engine.js.
   Calculates as you type. Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, TC = window.TC, T2 = window.TC2, T4 = window.TC4, DT = window.ElecDate, last = null, range = null, store = {};
  var CUR = { inr: ['\u20b9', true, 'INR \u20b9'], usd: ['$', false, 'USD $'], eur: ['\u20ac', false, 'EUR \u20ac'], gbp: ['\u00a3', false, 'GBP \u00a3'], none: ['', false, 'No symbol'] };
  var PT = ['weekly', 'biweekly', 'semimonthly', 'monthly', 'custom'];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function parseISO(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null; if (DT.validate(+m[1], +m[2], +m[3])) return null; return DT.toDays(+m[1], +m[2], +m[3]); }
  function p2(n, w) { var s = String(n); while (s.length < (w || 2)) s = '0' + s; return s; }
  function iso(days) { var c = DT.fromDays(days); return p2(c.y, 4) + '-' + p2(c.m) + '-' + p2(c.d); }
  function dateStr(days) { var c = DT.fromDays(days), f = $('tc-datefmt').value; return f === 'iso' ? c.y + '-' + p2(c.m) + '-' + p2(c.d) : f === 'mdy' ? p2(c.m) + '/' + p2(c.d) + '/' + c.y : p2(c.d) + '/' + p2(c.m) + '/' + c.y; }
  function wdn(days) { return DT.WN[DT.weekday(days)]; }
  function hm(min) { return TC.fmtHM(min); }
  function money(c) { var cu = CUR[$('tc-cur').value]; return TC.fmtMoney(c, cu[0], cu[1]); }
  function copy(t) { var done = function () { $('tc-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function getRange() { var s = parseISO($('tc-start').value), e = parseISO($('tc-end').value); $('tc-endbox').hidden = $('tc-ptype').value !== 'custom'; return T2.periodRange($('tc-ptype').value, s === null ? NaN : s, e === null ? NaN : e); }
  function mondayOf(d) { return d - ((DT.weekday(d) + 6) % 7); }

  function buildDays() {
    var h = '', k; range = getRange();
    if (!range.ok) { $('tc-days').innerHTML = ''; return; }
    var gr = T2.workweeks(range.start, range.n, parseInt($('tc-wkstart').value, 10)), gi = 0;
    for (k = 0; k < range.n; k++) {
      var dn = range.start + k;
      if (gi < gr.length && gr[gi].from === k) { var g = gr[gi]; h += '<h3 class="tc-wkh">Workweek ' + (gi + 1) + ': ' + esc(dateStr(range.start + g.from)) + ' to ' + esc(dateStr(range.start + g.from + g.count - 1)) + (g.partial ? ' <span class="tc-w">(' + g.count + ' day' + (g.count > 1 ? 's' : '') + ' in this period)</span>' : '') + '</h3>'; gi++; }
      h += '<div class="tc-day tc4" data-i="' + k + '"><div class="tc-dl"><b>' + esc(wdn(dn)) + '</b><span class="tc-dd">' + esc(dateStr(dn)) + '</span></div>' +
        '<div class="tc-bk"><label class="ns-l" for="tc-hr-' + k + '">Hours worked</label><input class="ns-in tc-t" id="tc-hr-' + k + '" data-k="' + k + '" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(store[dn] || '') + '"></div>' +
        '<div class="tc-nt"><span class="ns-l">Regular / OT / DT</span><b class="tc-nv tc4v" id="tc-nv-' + k + '">0:00</b></div><div class="tc-dm" id="tc-dm-' + k + '" role="status"></div></div>';
    }
    $('tc-days').innerHTML = h;
  }
  function input() {
    var hours = [], k; for (k = 0; k < range.n; k++) hours.push(store[range.start + k] || '');
    return { start: range.start, hours: hours, wkStart: parseInt($('tc-wkstart').value, 10), method: $('tc-method').value, dailyOT: $('tc-dot').value, dailyDT: $('tc-ddt').value, weeklyOT: $('tc-wot').value, weeklyDT: $('tc-wdt').value, mult: $('tc-mult').value, dtMult: $('tc-dtmult').value, rate: $('tc-rate').value };
  }
  function why(d) {
    var p = [];
    if (d.dailyDT) p.push(hm(d.dailyDT) + ' double-time (past the daily double-time threshold)'); if (d.dailyOT) p.push(hm(d.dailyOT) + ' overtime (past the daily threshold)');
    if (d.weeklyDT) p.push(hm(d.weeklyDT) + ' double-time (past the weekly double-time threshold)'); if (d.weeklyOT) p.push(hm(d.weeklyOT) + ' overtime (past the weekly threshold)');
    return p.join('; ');
  }
  function rulesText(R, inp) {
    var m = inp.method, c = R.cfg, w = [], wk = DT.WN[inp.wkStart], D = m === 'daily' || m === 'combined', Wk = m === 'weekly' || m === 'combined';
    w.push('Method: ' + (m === 'daily' ? 'Daily. Only the daily thresholds are used; the weekly boxes are ignored.' : m === 'weekly' ? 'Weekly. Only the weekly thresholds are used; the daily boxes are ignored.' : 'Combined. Daily thresholds are applied first, then the weekly ones.'));
    if (D && c.dailyOT !== null) w.push('Hours beyond ' + hm(c.dailyOT) + ' in a day are overtime' + (inp.rate.trim() ? ' (\u00d7' + esc(inp.mult || '1.5') + ')' : '') + '.');
    if (D && c.dailyDT !== null) w.push('Hours beyond ' + hm(c.dailyDT) + ' in a day are double-time' + (inp.rate.trim() ? ' (\u00d7' + esc(inp.dtMult || '2') + ')' : '') + '.');
    if (Wk && c.weeklyOT !== null) w.push('In each workweek (7 days starting on ' + wk + '), hours beyond ' + hm(c.weeklyOT) + ' are overtime.');
    if (Wk && c.weeklyDT !== null) w.push('In each workweek, hours beyond ' + hm(c.weeklyDT) + ' are double-time.');
    if (m === 'combined' && (c.dailyOT !== null || c.dailyDT !== null) && (c.weeklyOT !== null || c.weeklyDT !== null)) w.push('A weekly threshold counts only the hours that were not already overtime or double-time by a daily rule, so no hour is counted twice.');
    w.push('Every hour is exactly one of regular, overtime or double-time, so the three always add up to the hours worked.');
    return '<h3>How your rules are applied</h3><ul>' + w.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
  }
  function render() {
    var k;
    ['tc-dot', 'tc-ddt'].forEach(function (id) { $(id).disabled = $('tc-method').value === 'weekly'; }); ['tc-wot', 'tc-wdt'].forEach(function (id) { $(id).disabled = $('tc-method').value === 'daily'; });
    if (!range || !range.ok) { $('tc-msg').textContent = range ? range.error : ''; ['tc-head', 'tc-out', 'tc-rules', 'tc-weeks', 'tc-table', 'tc-steps'].forEach(function (id) { $(id).innerHTML = ''; }); last = null; return; }
    var inp = input(), R = T4.computeOvertime(inp), T = R.totals, cu = CUR[$('tc-cur').value], rows = [], steps = [];
    $('tc-msg').textContent = R.errors.join(' ');
    for (k = 0; k < range.n; k++) {
      var d = R.days[k], dn = range.start + k, el = $('tc-dm-' + k), row = $('tc-days').querySelectorAll('.tc-day')[k];
      $('tc-nv-' + k).textContent = !d.ok ? 'Error' : (d.total ? hm(d.reg) + ' / ' + hm(d.ot) + ' / ' + hm(d.dt) : '0:00');
      el.innerHTML = !d.ok ? '<span class="tc-e">' + esc(d.error) + '</span>' : (d.ot || d.dt ? '<span class="tc-w">' + esc(why(d)) + '</span>' : '');
      if (row) row.classList.toggle('bad', !d.ok);
      var lab = wdn(dn) + ' ' + dateStr(dn); rows.push([lab, d.ok ? hm(d.total) : 'Error', d.ok ? hm(d.reg) : '\u2014', d.ok ? hm(d.ot) : '\u2014', d.ok ? hm(d.dt) : '\u2014', d.ok ? why(d) : d.error]);
    }
    var big = [];
    big.push('<div class="sa-tile main"><div class="sa-v">' + hm(T.total) + ' h</div><div class="sa-k">Total hours worked, ' + TC.decHours(T.total) + ' in decimal hours</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.reg) + '</div><div class="sa-k">Regular hours (' + TC.decHours(T.reg) + ')</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.ot) + '</div><div class="sa-k">Overtime hours (' + TC.decHours(T.ot) + ')</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.dt) + '</div><div class="sa-k">Double-time hours (' + TC.decHours(T.dt) + ')</div></div>');
    if (R.pay) big.push('<div class="sa-tile main"><div class="sa-v">' + esc(money(R.pay.totalCents)) + '</div><div class="sa-k">Estimated gross pay: regular ' + esc(money(R.pay.regCents)) + ' + overtime ' + esc(money(R.pay.otCents)) + ' + double-time ' + esc(money(R.pay.dtCents)) + '</div></div>');
    $('tc-head').innerHTML = '<div class="tc-rh"><b>Overtime calculation</b> \u00b7 ' + esc(dateStr(range.start)) + ' to ' + esc(dateStr(range.end)) + ' (' + range.n + ' day' + (range.n > 1 ? 's' : '') + ')' + ($('tc-company').value.trim() ? '<br>' + esc($('tc-company').value.trim()) : '') +
      ($('tc-name').value.trim() || $('tc-eid').value.trim() ? '<br>Employee: ' + esc($('tc-name').value.trim()) + ($('tc-eid').value.trim() ? ' (ID ' + esc($('tc-eid').value.trim()) + ')' : '') : '') + ($('tc-notes').value.trim() ? '<br>Remarks: ' + esc($('tc-notes').value.trim()) : '') + '</div>';
    $('tc-out').innerHTML = '<div class="sa-tiles">' + big.join('') + '</div>' + (T.errorDays ? '<p class="en-warn"><b>' + T.errorDays + ' day' + (T.errorDays > 1 ? 's have' : ' has') + ' hours that could not be read.</b> They are left out of the totals until you fix them.</p>' : '');
    $('tc-rules').innerHTML = rulesText(R, inp);
    var wrows = R.groups.map(function (g, gi) { var t = g.totals; return ['Workweek ' + (gi + 1) + (g.partial ? ' (' + g.count + ' days)' : ''), dateStr(range.start + g.from) + ' \u2013 ' + dateStr(range.start + g.from + g.count - 1), hm(t.total), hm(t.reg), hm(t.ot), hm(t.dt), R.pay ? money(R.pay.perWeek[gi].totalCents) : '\u2014']; });
    var cell = function (r, from) { return '<tr>' + r.map(function (c, ix) { return '<td' + (ix >= from && ix < 5 ? ' class="n"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; };
    $('tc-weeks').innerHTML = '<h3>Workweek by workweek</h3><p class="note">Weekly thresholds are applied inside each workweek (7 days starting on ' + esc(DT.WN[inp.wkStart]) + '), not across the whole period.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: workweek summary"><table><thead><tr><th>Workweek</th><th>Dates</th><th>Hours</th><th>Regular</th><th>Overtime</th><th>Double-time</th><th>Pay</th></tr></thead><tbody>' +
      wrows.map(function (r) { return '<tr>' + r.map(function (c, ix) { return '<td' + (ix > 1 ? ' class="n"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '<tr class="cu"><td><b>Total</b></td><td></td><td class="n"><b>' + hm(T.total) + '</b></td><td class="n"><b>' + hm(T.reg) + '</b></td><td class="n"><b>' + hm(T.ot) + '</b></td><td class="n"><b>' + hm(T.dt) + '</b></td><td class="n"><b>' + (R.pay ? esc(money(R.pay.totalCents)) : '\u2014') + '</b></td></tr></tbody></table></div>';
    $('tc-table').innerHTML = '<h3>Day by day</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: day by day"><table><thead><tr><th>Day</th><th>Hours</th><th>Regular</th><th>Overtime</th><th>Double-time</th><th>Why</th></tr></thead><tbody>' + rows.map(function (r) { return cell(r, 1); }).join('') + '</tbody></table></div>';
    R.groups.forEach(function (g, gi) { var t = g.totals; steps.push('Workweek ' + (gi + 1) + ' (' + dateStr(range.start + g.from) + ' to ' + dateStr(range.start + g.from + g.count - 1) + '): ' + hm(t.total) + ' worked = ' + hm(t.reg) + ' regular + ' + hm(t.ot) + ' overtime (' + hm(t.dailyOT + 0) + ' by the daily rule, ' + hm(t.weeklyOT) + ' by the weekly rule) + ' + hm(t.dt) + ' double-time (' + hm(t.dailyDT) + ' daily, ' + hm(t.weeklyDT) + ' weekly)'); });
    steps.push('Period total: ' + hm(T.total) + ' = ' + hm(T.reg) + ' + ' + hm(T.ot) + ' + ' + hm(T.dt) + (T.reg + T.ot + T.dt === T.total ? ' (every hour counted once)' : ''));
    var pw = R.groups.filter(function (g) { return g.partial; }).length; if (pw && R.method !== 'daily') steps.push('Note: ' + pw + ' workweek' + (pw > 1 ? 's are' : ' is') + ' only partly inside this period, so its weekly thresholds count only the days shown.');
    if (R.pay) { var r = inp.rate.trim(), m1 = (inp.mult || '').trim() || '1.5', m2 = (inp.dtMult || '').trim() || '2'; steps.push('Regular pay = ' + hm(T.reg) + ' h \u00d7 ' + cu[0] + r + ' = ' + money(R.pay.regCents)); steps.push('Overtime pay = ' + hm(T.ot) + ' h \u00d7 ' + cu[0] + r + ' \u00d7 ' + m1 + ' = ' + money(R.pay.otCents)); steps.push('Double-time pay = ' + hm(T.dt) + ' h \u00d7 ' + cu[0] + r + ' \u00d7 ' + m2 + ' = ' + money(R.pay.dtCents)); steps.push('Estimated gross pay = ' + money(R.pay.totalCents) + ' (before tax and deductions)'); }
    $('tc-steps').innerHTML = '<ol class="steps">' + steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    last = { R: R, rows: rows, wrows: wrows, inp: inp }; $('tc-note2').textContent = 'Regular ' + hm(T.reg) + ', overtime ' + hm(T.ot) + ', double-time ' + hm(T.dt);
  }
  function report(weeksOnly) {
    if (!last) return ''; var T = last.R.totals, R = last.R, L = [];
    if (weeksOnly) { L.push(['Workweek', 'Dates', 'Hours', 'Regular', 'Overtime', 'Double-time', 'Pay'].join('\t')); last.wrows.forEach(function (r) { L.push(r.join('\t')); }); L.push(['Total', '', hm(T.total), hm(T.reg), hm(T.ot), hm(T.dt), R.pay ? money(R.pay.totalCents) : ''].join('\t')); return L.join('\n'); }
    L.push('Elecmetric Overtime Calculation: ' + dateStr(range.start) + ' to ' + dateStr(range.end) + ' (' + range.n + ' days)');
    if ($('tc-company').value.trim()) L.push($('tc-company').value.trim()); if ($('tc-name').value.trim() || $('tc-eid').value.trim()) L.push('Employee: ' + $('tc-name').value.trim() + ($('tc-eid').value.trim() ? ' (ID ' + $('tc-eid').value.trim() + ')' : ''));
    L.push('', 'Rules: ' + $('tc-method').selectedOptions[0].text + '; workweek starts on ' + DT.WN[last.inp.wkStart]);
    [['Regular hours per day', 'tc-dot', 'daily'], ['Daily double-time after', 'tc-ddt', 'daily'], ['Regular hours per week', 'tc-wot', 'weekly'], ['Weekly double-time after', 'tc-wdt', 'weekly']].forEach(function (x) { var m = $('tc-method').value; if ($(x[1]).value.trim() && (m === 'combined' || m === x[2])) L.push('  ' + x[0] + ': ' + $(x[1]).value.trim()); });
    L.push(''); last.rows.forEach(function (r) { L.push(r[0] + '  hours ' + r[1] + ' | regular ' + r[2] + ' | overtime ' + r[3] + ' | double-time ' + r[4]); });
    L.push('', 'By workweek:'); last.wrows.forEach(function (r) { L.push('  ' + r[0] + ' ' + r[1] + ': ' + r[2] + ' = ' + r[3] + ' regular + ' + r[4] + ' overtime + ' + r[5] + ' double-time' + (r[6] !== '\u2014' ? ', pay ' + r[6] : '')); });
    L.push('', 'Total: ' + hm(T.total) + ' = ' + hm(T.reg) + ' regular + ' + hm(T.ot) + ' overtime + ' + hm(T.dt) + ' double-time'); if (R.pay) L.push('Estimated gross pay: ' + money(R.pay.totalCents) + ' (regular ' + money(R.pay.regCents) + ', overtime ' + money(R.pay.otCents) + ', double-time ' + money(R.pay.dtCents) + ')');
    if ($('tc-notes').value.trim()) L.push('Remarks: ' + $('tc-notes').value.trim()); L.push('', 'An estimate from the hours and rules entered, before tax and deductions. Calculated at elecmetric.com'); return L.join('\n');
  }
  function setRules(o) { ['method', 'dot', 'ddt', 'wot', 'wdt', 'mult', 'dtmult', 'rate'].forEach(function (k) { $('tc-' + k).value = o[k] === undefined ? '' : o[k]; }); $('tc-cur').value = 'inr'; }
  function load(hours, rules) {
    store = {}; var s = mondayOf(parseISO($('tc-start').value) === null ? (function () { var t = new Date(); return DT.toDays(t.getFullYear(), t.getMonth() + 1, t.getDate()); })() : parseISO($('tc-start').value)), i;
    $('tc-start').value = iso(s); $('tc-ptype').value = 'weekly'; $('tc-wkstart').value = '1'; for (i = 0; i < hours.length; i++) store[s + i] = String(hours[i]); setRules(rules); refresh();
  }
  function refresh() { buildDays(); render(); }
  function init() {
    var t = new Date(), td = DT.toDays(t.getFullYear(), t.getMonth() + 1, t.getDate());
    $('tc-start').value = iso(mondayOf(td)); $('tc-end').value = iso(mondayOf(td) + 20);
    $('tc-ptype').innerHTML = PT.map(function (k) { return '<option value="' + k + '">' + T2.TYPES[k] + '</option>'; }).join('');
    $('tc-wkstart').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<option value="' + d + '">' + DT.WN[d] + '</option>'; }).join('');
    $('tc-cur').innerHTML = Object.keys(CUR).map(function (k) { return '<option value="' + k + '">' + CUR[k][2] + '</option>'; }).join('');
    load([8, 8, 8, 8, 8, 4], { method: 'weekly', wot: '40', mult: '1.5', dtmult: '2', rate: '500' });
    $('tc-days').addEventListener('input', function (e) { var x = e.target, k = +x.getAttribute('data-k'); if (isNaN(k) || !range || !range.ok) return; store[range.start + k] = x.value; render(); });
    ['tc-ptype', 'tc-start', 'tc-end', 'tc-wkstart', 'tc-datefmt'].forEach(function (id) { $(id).addEventListener(id === 'tc-start' || id === 'tc-end' ? 'input' : 'change', refresh); });
    ['tc-method', 'tc-cur'].forEach(function (id) { $(id).addEventListener('change', render); });
    ['tc-dot', 'tc-ddt', 'tc-wot', 'tc-wdt', 'tc-mult', 'tc-dtmult', 'tc-rate', 'tc-name', 'tc-eid', 'tc-company', 'tc-notes'].forEach(function (id) { $(id).addEventListener('input', render); });
    $('ns').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return; var a = b.getAttribute('data-act'), i;
      if (a === 'example') load([8, 8, 8, 8, 8, 4], { method: 'weekly', wot: '40', mult: '1.5', dtmult: '2', rate: '500' });
      else if (a === 'example2') load([9, 10, 13, 8, 10, 5], { method: 'combined', dot: '8', ddt: '12', wot: '40', mult: '1.5', dtmult: '2', rate: '500' });
      else if (a === 'reset') { store = {}; setRules({ method: 'weekly', wot: '40', mult: '1.5', dtmult: '2' }); refresh(); }
      else if (a === 'down' && range && range.ok) { for (i = 1; i < range.n; i++) store[range.start + i] = store[range.start] || ''; refresh(); }
      else if (a === 'repeat' && range && range.ok) { for (i = 7; i < range.n; i++) store[range.start + i] = store[range.start + i - 7] || ''; refresh(); }
      else if (a === 'copy') copy(report(false)); else if (a === 'copyweeks') copy(report(true)); else if (a === 'print') window.print();
    });
  }
  init();
})();
