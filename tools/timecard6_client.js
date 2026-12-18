/* Elecmetric Time Card Calculator, Mode 06: Timesheet Report & Export. Page script, inlined by tools/timecard6_page.js after the other engines and timecard6_export.js.
   Calculates as you type. Reports are built and downloaded in your browser; nothing is uploaded. Saved timesheets stay in this browser's localStorage only, until you delete them. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, TC = window.TC, T2 = window.TC2, T3 = window.TC3, T6 = window.TC6, X = window.TC6X, DT = window.ElecDate, MAXSH = 4, MAXBR = 3, last = null, range = null, store = {};
  var KEY = 'elecmetric.timesheets.v1', MAXSAVED = 50;
  var CUR = { inr: ['\u20b9', true, 'INR \u20b9', 'INR'], usd: ['$', false, 'USD $', 'USD'], eur: ['\u20ac', false, 'EUR \u20ac', 'EUR'], gbp: ['\u00a3', false, 'GBP \u00a3', 'GBP'], none: ['', false, 'No symbol', ''] };
  var PT = ['weekly', 'biweekly', 'semimonthly', 'monthly', 'custom'];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function blankDay() { var d = { shifts: [], breaks: [] }, k; for (k = 0; k < MAXSH; k++) d.shifts.push({ in: '', out: '' }); for (k = 0; k < MAXBR; k++) d.breaks.push({ type: 'ul', min: '', label: '', paid: false }); return d; }
  function get(dn) { if (!store[dn]) store[dn] = blankDay(); return store[dn]; }
  function parseISO(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null; if (DT.validate(+m[1], +m[2], +m[3])) return null; return DT.toDays(+m[1], +m[2], +m[3]); }
  function p2(n, w) { var s = String(n); while (s.length < (w || 2)) s = '0' + s; return s; }
  function iso(days) { var c = DT.fromDays(days); return p2(c.y, 4) + '-' + p2(c.m) + '-' + p2(c.d); }
  function dateStr(days) { var c = DT.fromDays(days), f = $('tc-datefmt').value; return f === 'iso' ? c.y + '-' + p2(c.m) + '-' + p2(c.d) : f === 'mdy' ? p2(c.m) + '/' + p2(c.d) + '/' + c.y : p2(c.d) + '/' + p2(c.m) + '/' + c.y; }
  function wdn(d) { return DT.WN[DT.weekday(d)]; }
  function clock(m) { return TC.fmtClock(m, $('tc-timefmt').value); }
  function hm(min) { return TC.fmtHM(min); }
  function money(c) { var cu = CUR[$('tc-cur').value]; return TC.fmtMoney(c, cu[0], cu[1]); }
  function nsh() { return parseInt($('tc-nshifts').value, 10) || 1; }
  function nbr() { return parseInt($('tc-nbreaks').value, 10) || 1; }
  function ph() { return $('tc-timefmt').value === '12' ? ['9:00 AM', '5:30 PM'] : ['09:00', '17:30']; }
  function getRange() { var s = parseISO($('tc-start').value), e = parseISO($('tc-end').value); $('tc-endbox').hidden = $('tc-ptype').value !== 'custom'; return T2.periodRange($('tc-ptype').value, s === null ? NaN : s, e === null ? NaN : e); }
  function mondayOf(d) { return d - ((DT.weekday(d) + 6) % 7); }
  function table(label, head, body) { return '<h3>' + esc(label) + '</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(label) + '"><table><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>'; }
  function tr(cells, from, bold) { return '<tr' + (bold ? ' class="cu"' : '') + '>' + cells.map(function (c, i) { var t = esc(c); return '<td' + (i >= from ? ' class="n"' : '') + '>' + (bold ? '<b>' + t + '</b>' : t) + '</td>'; }).join('') + '</tr>'; }

  function buildDays() {
    var h = '', n = nsh(), nb = nbr(), p = ph(), k, s, b; range = getRange();
    if (!range.ok) { $('tc-days').innerHTML = ''; return; }
    var gr = T2.workweeks(range.start, range.n, parseInt($('tc-wkstart').value, 10)), gi = 0;
    for (k = 0; k < range.n; k++) {
      var dn = range.start + k, d = get(dn), nm = wdn(dn) + ' ' + dateStr(dn);
      if (gi < gr.length && gr[gi].from === k) { var g = gr[gi]; h += '<h3 class="tc-wkh">Workweek ' + (gi + 1) + ': ' + esc(dateStr(range.start + g.from)) + ' to ' + esc(dateStr(range.start + g.from + g.count - 1)) + (g.partial ? ' <span class="tc-w">(' + g.count + ' day' + (g.count > 1 ? 's' : '') + ' in this period)</span>' : '') + '</h3>'; gi++; }
      h += '<div class="tc-day tc3" data-i="' + k + '"><div class="tc-dl"><b>' + esc(wdn(dn)) + '</b><span class="tc-dd">' + esc(dateStr(dn)) + '</span></div><div class="tc-shs">';
      for (s = 0; s < n; s++) h += '<div class="tc-sh"><span class="tc-shl">' + (n > 1 ? 'Shift ' + (s + 1) : 'Clock') + '</span><label class="sr-only" for="tc-in-' + k + '-' + s + '">' + esc(nm) + ' shift ' + (s + 1) + ' clock-in</label><input class="ns-in tc-t" id="tc-in-' + k + '-' + s + '" data-k="' + k + '" data-s="' + s + '" data-f="in" type="text" autocomplete="off" spellcheck="false" placeholder="' + p[0] + '" value="' + esc(d.shifts[s].in) + '"><span class="tc-to">to</span><label class="sr-only" for="tc-out-' + k + '-' + s + '">' + esc(nm) + ' shift ' + (s + 1) + ' clock-out</label><input class="ns-in tc-t" id="tc-out-' + k + '-' + s + '" data-k="' + k + '" data-s="' + s + '" data-f="out" type="text" autocomplete="off" spellcheck="false" placeholder="' + p[1] + '" value="' + esc(d.shifts[s].out) + '"></div>';
      h += '</div><div class="tc-nt"><span class="ns-l">Net hours</span><b class="tc-nv" id="tc-nv-' + k + '">0:00</b></div><div class="tc-brs">';
      for (b = 0; b < nb; b++) {
        var br = d.breaks[b], opts = T3.ORDER.map(function (id) { return '<option value="' + id + '"' + (br.type === id ? ' selected' : '') + '>' + esc(T3.TYPES[id].label) + '</option>'; }).join('');
        h += '<div class="tc-br"><span class="tc-shl">Break ' + (b + 1) + '</span><label class="sr-only" for="tc-bt-' + k + '-' + b + '">' + esc(nm) + ' break ' + (b + 1) + ' type</label><select class="ns-sel tc-bt" id="tc-bt-' + k + '-' + b + '" data-k="' + k + '" data-b="' + b + '" data-f="type">' + opts + '</select><label class="sr-only" for="tc-bm-' + k + '-' + b + '">' + esc(nm) + ' break ' + (b + 1) + ' minutes</label><input class="ns-in tc-t tc-bm" id="tc-bm-' + k + '-' + b + '" data-k="' + k + '" data-b="' + b + '" data-f="min" type="text" inputmode="numeric" autocomplete="off" placeholder="min" value="' + esc(br.min) + '">' +
          '<span class="tc-cu" id="tc-cu-' + k + '-' + b + '"' + (br.type === 'cu' ? '' : ' hidden') + '><label class="sr-only" for="tc-bl-' + k + '-' + b + '">Custom break label</label><input class="ns-in tc-t tc-bl" id="tc-bl-' + k + '-' + b + '" data-k="' + k + '" data-b="' + b + '" data-f="label" type="text" maxlength="30" autocomplete="off" placeholder="Label" value="' + esc(br.label) + '"><label class="sr-only" for="tc-bp-' + k + '-' + b + '">Custom break treatment</label><select class="ns-sel tc-bp" id="tc-bp-' + k + '-' + b + '" data-k="' + k + '" data-b="' + b + '" data-f="paid"><option value="u"' + (br.paid ? '' : ' selected') + '>Unpaid</option><option value="p"' + (br.paid ? ' selected' : '') + '>Paid</option></select></span></div>';
      }
      h += '</div><div class="tc-dm" id="tc-dm-' + k + '" role="status"></div></div>';
    }
    $('tc-days').innerHTML = h;
  }
  function input() {
    var n = nsh(), nb = nbr(), days = [], k, s, b;
    for (k = 0; k < range.n; k++) { var d = get(range.start + k), x = { shifts: [], breaks: [] }; for (s = 0; s < n; s++) x.shifts.push({ in: d.shifts[s].in, out: d.shifts[s].out }); for (b = 0; b < nb; b++) x.breaks.push(d.breaks[b]); days.push(x); }
    return { start: range.start, days: days, wkStart: parseInt($('tc-wkstart').value, 10), roundStep: parseInt($('tc-round').value, 10) || 0, roundMode: $('tc-rmode').value, method: $('tc-method').value, dailyOT: $('tc-dot').value, dailyDT: $('tc-ddt').value, weeklyOT: $('tc-wot').value, weeklyDT: $('tc-wdt').value, mult: $('tc-mult').value, dtMult: $('tc-dtmult').value, rate: $('tc-rate').value };
  }
  function meta() { return { company: $('tc-company').value.trim(), name: $('tc-name').value.trim(), id: $('tc-eid').value.trim(), remarks: $('tc-notes').value.trim(), currency: CUR[$('tc-cur').value][3], timeStyle: $('tc-timefmt').value }; }
  function ctx(inp) { return { start: range.start, n: range.n, rate: inp.rate.trim(), mult: (inp.mult || '').trim() || '1.5', dtMult: (inp.dtMult || '').trim() || '2' }; }
  function shiftText(d) { return d.shifts.map(function (s) { return clock(s.rin) + '\u2013' + clock(s.rout) + (s.nextDay ? ' (+1)' : ''); }).join(', '); }
  function render() {
    var m = $('tc-method').value; ['tc-dot', 'tc-ddt'].forEach(function (id) { $(id).disabled = m === 'weekly' || m === 'none'; }); ['tc-wot', 'tc-wdt'].forEach(function (id) { $(id).disabled = m === 'daily' || m === 'none'; });
    ['tc-head', 'tc-out', 'tc-daily', 'tc-weeks', 'tc-payout', 'tc-steps'].forEach(function (id) { $(id).innerHTML = ''; }); last = null;
    if (!range || !range.ok) { $('tc-msg').textContent = range ? range.error : ''; return; }
    var inp = input(), M = T6.computeTimesheet(inp), T = M.totals, k, cu = CUR[$('tc-cur').value][0], me = meta();
    $('tc-msg').textContent = M.errors.join(' ');
    for (k = 0; k < range.n; k++) {
      var d = M.days[k], el = $('tc-dm-' + k), parts = [], row = $('tc-days').querySelectorAll('.tc-day')[k];
      $('tc-nv-' + k).textContent = d.status === 'ok' || d.status === 'partial' ? hm(d.net) : (d.status === 'error' ? 'Error' : (d.status === 'incomplete' ? 'Incomplete' : '0:00'));
      d.errors.forEach(function (e) { parts.push('<span class="tc-e">' + esc(e) + '</span>'); }); d.warnings.forEach(function (e) { parts.push('<span class="tc-w">' + esc(e) + '</span>'); }); el.innerHTML = parts.join(' ');
      if (row) { row.classList.toggle('bad', d.status === 'error'); row.classList.toggle('inc', d.status === 'incomplete' || d.status === 'partial'); }
    }
    var big = [];
    big.push('<div class="sa-tile main"><div class="sa-v">' + hm(T.net) + ' h</div><div class="sa-k">Net paid hours, ' + TC.decHours(T.net) + ' in decimal hours</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.reg) + '</div><div class="sa-k">Regular hours</div></div><div class="sa-tile"><div class="sa-v">' + hm(T.ot) + '</div><div class="sa-k">Overtime hours</div></div><div class="sa-tile"><div class="sa-v">' + hm(T.dt) + '</div><div class="sa-k">Double-time hours</div></div>');
    big.push('<div class="sa-tile"><div class="sa-v">' + hm(T.brkDeducted) + '</div><div class="sa-k">Unpaid breaks deducted (paid breaks ' + hm(T.brkPaid) + ')</div></div>');
    if (M.pay) big.push('<div class="sa-tile main"><div class="sa-v">' + esc(money(M.pay.totalCents)) + '</div><div class="sa-k">Estimated gross pay</div></div>');
    $('tc-head').innerHTML = '<div class="tc-rh"><b>Timesheet report</b> \u00b7 ' + esc(dateStr(range.start)) + ' to ' + esc(dateStr(range.end)) + ' (' + range.n + ' day' + (range.n > 1 ? 's' : '') + ')' + (me.company ? '<br>' + esc(me.company) : '') + (me.name || me.id ? '<br>Employee: ' + esc(me.name) + (me.id ? ' (ID ' + esc(me.id) + ')' : '') : '') + '</div>';
    var issues = T.errorDays + T.incompleteDays;
    $('tc-out').innerHTML = '<div class="sa-tiles">' + big.join('') + '</div>' + (issues ? '<p class="en-warn"><b>' + issues + ' day' + (issues > 1 ? 's' : '') + ' need' + (issues > 1 ? '' : 's') + ' attention.</b> A day with an error or a missing time is not guessed: it is left out of the totals until you fix it.</p>' : '');
    var rows = M.days.map(function (d) {
      var ok = d.status === 'ok' || d.status === 'partial', lab = wdn(d.dayNum).slice(0, 3) + ' ' + dateStr(d.dayNum);
      return ok ? tr([lab, shiftText(d), hm(d.elapsed), hm(d.brkDeducted), hm(d.brkPaid), hm(d.net), hm(d.reg), hm(d.ot), hm(d.dt)], 2) : tr([lab, d.status === 'error' ? 'Error, not counted' : d.status === 'incomplete' ? 'Incomplete, not counted' : '\u2014', '', '', '', '', '', '', ''], 2);
    }).join('') + tr(['Total', '', hm(T.elapsed), hm(T.brkDeducted), hm(T.brkPaid), hm(T.net), hm(T.reg), hm(T.ot), hm(T.dt)], 2, true);
    $('tc-daily').innerHTML = table('Daily entries', ['Day', 'Shifts', 'On clock', 'Unpaid breaks', 'Paid breaks', 'Net', 'Regular', 'Overtime', 'Double-time'], rows);
    $('tc-weeks').innerHTML = table('Workweek summary', ['Workweek', 'Dates', 'Net', 'Regular', 'Overtime', 'Double-time', 'Pay'], M.groups.map(function (g, gi) { var t = g.totals; return tr(['Workweek ' + (gi + 1) + (g.partial ? ' (' + g.count + ' days)' : ''), dateStr(range.start + g.from) + ' \u2013 ' + dateStr(range.start + g.from + g.count - 1), hm(t.net), hm(t.reg), hm(t.ot), hm(t.dt), M.pay ? money(M.pay.perWeek[gi].totalCents) : '\u2014'], 2); }).join('') + tr(['Period total', '', hm(T.net), hm(T.reg), hm(T.ot), hm(T.dt), M.pay ? money(M.pay.totalCents) : '\u2014'], 2, true));
    var bt = M.byType.filter(function (b) { return b.min > 0; }).map(function (b) { return tr([b.label, b.paid ? 'Paid, kept in paid time' : 'Unpaid, deducted', hm(b.min)], 2); }).join('');
    var pay = M.pay ? table('Estimated earnings', ['Part', 'Hours', 'Amount'], tr(['Regular', hm(T.reg), money(M.pay.regCents)], 1) + tr(['Overtime (\xd7' + esc(ctx(inp).mult) + ')', hm(T.ot), money(M.pay.otCents)], 1) + tr(['Double-time (\xd7' + esc(ctx(inp).dtMult) + ')', hm(T.dt), money(M.pay.dtCents)], 1) + tr(['Estimated gross pay', hm(T.net), money(M.pay.totalCents)], 1, true)) + '<p class="note">An estimate before tax and deductions. Not payroll.</p>' : '<p class="note">No hourly rate entered, so no earnings are shown.</p>';
    $('tc-payout').innerHTML = pay + (bt ? table('Breaks by type', ['Break', 'Treatment', 'Total'], bt) : '') + (me.remarks ? '<p><b>Remarks:</b> ' + esc(me.remarks) + '</p>' : '');
    var S = [], th = M.th; M.groups.forEach(function (g, gi) { var t = g.totals; S.push('Workweek ' + (gi + 1) + ' (' + dateStr(range.start + g.from) + ' to ' + dateStr(range.start + g.from + g.count - 1) + '): ' + hm(t.elapsed) + ' on the clock \u2212 ' + hm(t.brkDeducted) + ' unpaid breaks = ' + hm(t.net) + ' net = ' + hm(t.reg) + ' regular + ' + hm(t.ot) + ' overtime (' + hm(t.dailyOT) + ' daily rule, ' + hm(t.weeklyOT) + ' weekly rule) + ' + hm(t.dt) + ' double-time'); });
    S.push(M.method === 'none' ? 'No overtime rule: all hours are regular.' : 'Overtime rule: ' + $('tc-method').selectedOptions[0].text + '. Hours already paid at a daily premium are not counted again towards a weekly threshold, so no hour is counted twice.');
    var pw = M.groups.filter(function (g) { return g.partial; }).length; if (pw && M.method !== 'daily' && M.method !== 'none') S.push('Note: ' + pw + ' workweek' + (pw > 1 ? 's are' : ' is') + ' only partly inside this period, so its weekly thresholds count only the days shown.');
    if (M.pay) { var r = inp.rate.trim(), c = ctx(inp); S.push('Regular pay = ' + hm(T.reg) + ' h \u00d7 ' + cu + r + ' = ' + money(M.pay.regCents)); S.push('Overtime pay = ' + hm(T.ot) + ' h \u00d7 ' + cu + r + ' \u00d7 ' + c.mult + ' = ' + money(M.pay.otCents)); S.push('Double-time pay = ' + hm(T.dt) + ' h \u00d7 ' + cu + r + ' \u00d7 ' + c.dtMult + ' = ' + money(M.pay.dtCents)); S.push('Estimated gross pay = ' + money(M.pay.totalCents)); }
    $('tc-steps').innerHTML = '<ol class="steps">' + S.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    last = { M: M, inp: inp }; $('tc-note2').textContent = 'Net paid hours ' + hm(T.net);
  }

  /* ---------- downloads ---------- */
  function exportTables() {
    if (!last) { $('tc-ex-msg').textContent = 'There is nothing to export yet. Choose a valid period first.'; return null; }
    if (last.M.errors.length) { $('tc-ex-msg').textContent = 'Fix the settings shown above before exporting: ' + last.M.errors.join(' '); return null; }
    $('tc-ex-msg').textContent = ''; return X.buildTables(last.M, meta(), ctx(last.inp));
  }
  function fileBase() { var me = meta(); return X.safeName(['timesheet', me.name || me.id || me.company, iso(range.start), 'to', iso(range.end)]); }
  function download(name, type, data) {
    var blob = new Blob([data], { type: type }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500); $('tc-ex-msg').textContent = 'Downloaded ' + name;
  }
  function doExport(kind) {
    var t = exportTables(); if (!t) return; var base = fileBase();
    if (kind === 'xlsx') download(base + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', X.toXLSX([t.summary, t.daily, t.weeks, t.overtime, t.pay]));
    else { var tb = { 'csv-daily': t.daily, 'csv-weeks': t.weeks, 'csv-overtime': t.overtime, 'csv-pay': t.pay }[kind]; download(base + '_' + tb.file + '.csv', 'text/csv;charset=utf-8', X.toCSV(tb)); }
  }

  /* ---------- saved timesheets (this browser only) ---------- */
  var FIELDS = ['company', 'name', 'eid', 'notes', 'ptype', 'start', 'end', 'wkstart', 'datefmt', 'timefmt', 'nshifts', 'nbreaks', 'round', 'rmode', 'method', 'dot', 'ddt', 'wot', 'wdt', 'mult', 'dtmult', 'rate', 'cur'];
  function readStore() { /* null = storage is blocked; unreadable or malformed saved data counts as an empty store (and can be cleared or overwritten) */
    var raw; try { raw = window.localStorage.getItem(KEY); } catch (e) { return null; } if (!raw) return { v: 1, items: [] };
    try { var o = JSON.parse(raw); if (o && o.v === 1 && Array.isArray(o.items)) { o.items = o.items.filter(function (it) { return it && typeof it.id === 'string' && typeof it.name === 'string' && typeof it.saved === 'string' && it.data && typeof it.data === 'object'; }); return o; } } catch (e2) {}
    return { v: 1, items: [], corrupt: true };
  }
  function writeStore(o) { try { window.localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }
  function snapshot() {
    var o = { fields: {}, days: {} }, k; FIELDS.forEach(function (f) { o.fields[f] = $('tc-' + f).value; });
    Object.keys(store).forEach(function (dn) { var d = store[dn], has = d.shifts.some(function (s) { return s.in || s.out; }) || d.breaks.some(function (b) { return b.min; }); if (has) o.days[dn] = d; }); return o;
  }
  function str(v, max) { return typeof v === 'string' && v.length <= max ? v : null; }
  function restore(o) { /* saved data is untrusted text: every value is checked, then only assigned to .value */
    if (!o || typeof o !== 'object' || !o.fields || typeof o.fields !== 'object') return false;
    store = {}; var days = o.days && typeof o.days === 'object' ? o.days : {};
    Object.keys(days).slice(0, 200).forEach(function (key) {
      var dn = +key, d = days[key]; if (!isFinite(dn) || Math.floor(dn) !== dn || Math.abs(dn) > 3000000 || !d || !Array.isArray(d.shifts) || !Array.isArray(d.breaks)) return;
      var x = blankDay(), i; for (i = 0; i < MAXSH; i++) if (d.shifts[i] && str(d.shifts[i].in, 20) !== null && str(d.shifts[i].out, 20) !== null) x.shifts[i] = { in: d.shifts[i].in, out: d.shifts[i].out };
      for (i = 0; i < MAXBR; i++) { var b = d.breaks[i]; if (b && T3.TYPES[b.type] && str(b.min, 10) !== null && str(b.label, 30) !== null) x.breaks[i] = { type: b.type, min: b.min, label: b.label, paid: b.paid === true }; } store[dn] = x;
    });
    FIELDS.forEach(function (f) { var v = str(o.fields[f], 300), el = $('tc-' + f); if (v === null) return; if (el.tagName === 'SELECT') { var ok = false, i; for (i = 0; i < el.options.length; i++) if (el.options[i].value === v) ok = true; if (ok) el.value = v; } else el.value = v; });
    return true;
  }
  function savedList(selId) {
    var s = readStore(), sel = $('tc-sv-list'), keep = selId || sel.value; if (s === null) { sel.innerHTML = ''; $('tc-sv-msg').textContent = 'Saving is not available in this browser (storage is blocked or full). Downloads and printing still work.'; return; }
    sel.innerHTML = s.items.length ? s.items.map(function (it) { return '<option value="' + esc(it.id) + '">' + esc(it.name) + ' (saved ' + esc(it.saved) + ')</option>'; }).join('') : '<option value="">No saved timesheets</option>'; if (keep) sel.value = keep;
  }
  function save() {
    var s = readStore(); if (s === null) { $('tc-sv-msg').textContent = 'Saving is not available in this browser (storage is blocked or full).'; return; }
    var me = meta(), nm = $('tc-sv-name').value.trim() || ((me.name || me.company || 'Timesheet') + (range && range.ok ? ' ' + iso(range.start) : '')), now = new Date(), stamp = now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate()) + ' ' + p2(now.getHours()) + ':' + p2(now.getMinutes()), id = null, i;
    nm = nm.slice(0, 60); for (i = 0; i < s.items.length; i++) if (s.items[i].name === nm) id = s.items[i].id;
    if (id === null && s.items.length >= MAXSAVED) { $('tc-sv-msg').textContent = 'You have ' + MAXSAVED + ' saved timesheets. Delete one first.'; return; }
    if (id === null) { id = 't' + now.getTime().toString(36) + Math.floor(Math.random() * 1296).toString(36); s.items.push({ id: id, name: nm, saved: stamp, data: snapshot() }); } else for (i = 0; i < s.items.length; i++) if (s.items[i].id === id) { s.items[i].saved = stamp; s.items[i].data = snapshot(); }
    if (!writeStore(s)) { $('tc-sv-msg').textContent = 'The timesheet could not be saved (browser storage is full or blocked).'; return; }
    savedList(id); $('tc-sv-msg').textContent = 'Saved \u201c' + nm + '\u201d in this browser.';
  }
  function openSaved() {
    var s = readStore(), id = $('tc-sv-list').value; if (!s || !id) { $('tc-sv-msg').textContent = 'Choose a saved timesheet first.'; return; }
    var it = s.items.filter(function (x) { return x.id === id; })[0]; if (!it || !restore(it.data)) { $('tc-sv-msg').textContent = 'That saved timesheet could not be read.'; return; }
    buildDays(); render(); $('tc-sv-name').value = it.name; $('tc-sv-msg').textContent = 'Opened \u201c' + it.name + '\u201d.';
  }
  function delSaved() {
    var s = readStore(), id = $('tc-sv-list').value; if (!s || !id) { $('tc-sv-msg').textContent = 'Choose a saved timesheet first.'; return; }
    var it = s.items.filter(function (x) { return x.id === id; })[0]; if (!it || !window.confirm('Delete the saved timesheet \u201c' + it.name + '\u201d from this browser?')) return;
    s.items = s.items.filter(function (x) { return x.id !== id; }); writeStore(s); savedList(''); $('tc-sv-msg').textContent = 'Deleted.';
  }
  function clearSaved() {
    var s = readStore(); if (s === null) { $('tc-sv-msg').textContent = 'Saving is not available in this browser.'; return; }
    if (!s.items.length && !s.corrupt) { $('tc-sv-msg').textContent = 'There are no saved timesheets.'; return; } if (!window.confirm(s.corrupt ? 'The saved data in this browser cannot be read. Delete it?' : 'Delete all ' + s.items.length + ' saved timesheets from this browser? This cannot be undone.')) return;
    try { window.localStorage.removeItem(KEY); } catch (e) {} savedList(''); $('tc-sv-msg').textContent = 'All saved timesheets were deleted from this browser.';
  }

  /* Employee profiles and team summary. Profiles live under their own localStorage key; saved timesheets are only read. */
  var PKEY = 'elecmetric.profiles.v1', PFIELDS = ['company', 'name', 'eid', 'rate', 'cur', 'method', 'dot', 'ddt', 'wot', 'wdt', 'mult', 'dtmult'], MAXPF = 50;
  function pfRead() { try { var r = window.localStorage.getItem(PKEY); if (r === null) return { items: [] }; var o = JSON.parse(r); return o && Array.isArray(o.items) ? { items: o.items.filter(function (x) { return x && typeof x.id === 'string' && typeof x.name === 'string' && x.data && typeof x.data === 'object'; }).slice(0, MAXPF) } : { items: [] }; } catch (e) { return null; } }
  function pfWrite(o) { try { window.localStorage.setItem(PKEY, JSON.stringify({ v: 1, items: o.items })); return true; } catch (e) { return false; } }
  function pfList(keep) { var s = pfRead(), sel = $('tc-pf-list'), k = keep || sel.value; if (s === null) { sel.innerHTML = ''; $('tc-pf-msg').textContent = 'Profiles are not available in this browser (storage is blocked).'; return; } sel.innerHTML = s.items.length ? s.items.map(function (it) { return '<option value="' + esc(it.id) + '">' + esc(it.name) + '</option>'; }).join('') : '<option value="">No saved profiles</option>'; if (k) sel.value = k; }
  function pfSave() {
    var s = pfRead(), nm = $('tc-name').value.trim().slice(0, 60), eid = $('tc-eid').value.trim().slice(0, 40), i, id, data = {};
    if (s === null) { $('tc-pf-msg').textContent = 'Profiles are not available in this browser (storage is blocked).'; return; }
    if (!nm) { $('tc-pf-msg').textContent = 'Enter the employee name first; the profile is saved under that name.'; return; }
    PFIELDS.forEach(function (f) { data[f] = $('tc-' + f).value; }); id = (nm + '|' + eid).toLowerCase(); var label = nm + (eid ? ' (' + eid + ')' : ''), found = false;
    for (i = 0; i < s.items.length; i++) if (s.items[i].id === id) { s.items[i].name = label; s.items[i].data = data; found = true; }
    if (!found) { if (s.items.length >= MAXPF) { $('tc-pf-msg').textContent = 'You have ' + MAXPF + ' profiles. Delete one first.'; return; } s.items.push({ id: id, name: label, data: data }); }
    if (!pfWrite(s)) { $('tc-pf-msg').textContent = 'The profile could not be saved (browser storage is full or blocked).'; return; }
    pfList(id); $('tc-pf-msg').textContent = (found ? 'Updated' : 'Saved') + ' the profile \u201c' + label + '\u201d. Pay rate and overtime rules are included.';
  }
  function pfApply() {
    var s = pfRead(), id = $('tc-pf-list').value, it = s && s.items.filter(function (x) { return x.id === id; })[0]; if (!it) { $('tc-pf-msg').textContent = 'Choose a saved profile first.'; return; }
    PFIELDS.forEach(function (f) { var v = str(it.data[f], 300), el = $('tc-' + f); if (v === null) return; if (el.tagName === 'SELECT') { var ok = false, i; for (i = 0; i < el.options.length; i++) if (el.options[i].value === v) ok = true; if (ok) el.value = v; } else el.value = v; });
    render(); $('tc-pf-msg').textContent = 'Applied \u201c' + it.name + '\u201d. Your times and dates were not changed.';
  }
  function pfDelete() {
    var s = pfRead(), id = $('tc-pf-list').value, it = s && s.items.filter(function (x) { return x.id === id; })[0]; if (!it || !window.confirm('Delete the profile \u201c' + it.name + '\u201d from this browser?')) return;
    s.items = s.items.filter(function (x) { return x.id !== id; }); pfWrite(s); pfList(''); $('tc-pf-msg').textContent = 'Deleted.';
  }
  function team() {
    var s = readStore(), snap = snapshot(), G = {}, order = [], bad = 0, withErr = 0, out = $('tc-team'); out.innerHTML = '';
    if (s === null || !s.items.length) { $('tc-pf-msg').textContent = 'There are no saved timesheets to add up. Save timesheets above first.'; return; }
    s.items.forEach(function (it) {
      if (!restore(it.data)) { bad++; return; } buildDays(); if (!range || !range.ok) { bad++; return; }
      var M = T6.computeTimesheet(input()), nm = $('tc-name').value.trim() || '(no name)', eid = $('tc-eid').value.trim(), cur = $('tc-cur').value, key = (nm + '|' + eid + '|' + cur).toLowerCase(), g = G[key];
      if (!g) { g = G[key] = { nm: nm, eid: eid, cur: cur, n: 0, net: 0, reg: 0, ot: 0, dt: 0, cents: BigInt(0), pay: false }; order.push(key); }
      g.n++; g.net += M.totals.net; g.reg += M.totals.reg; g.ot += M.totals.ot; g.dt += M.totals.dt; if (M.errors.length) withErr++; if (M.pay) { g.cents += BigInt(M.pay.totalCents); g.pay = true; }
    });
    restore(snap); buildDays(); render();
    if (!order.length) { $('tc-pf-msg').textContent = 'None of the saved timesheets could be read.'; return; }
    var T = { n: 0, net: 0, reg: 0, ot: 0, dt: 0 };
    var rows = order.map(function (k) { var g = G[k], cu = CUR[g.cur]; T.n += g.n; T.net += g.net; T.reg += g.reg; T.ot += g.ot; T.dt += g.dt; return '<tr><td>' + esc(g.nm) + '</td><td>' + esc(g.eid || '\u2014') + '</td><td class="n">' + g.n + '</td><td class="n">' + hm(g.net) + '</td><td class="n">' + hm(g.reg) + '</td><td class="n">' + hm(g.ot) + '</td><td class="n">' + hm(g.dt) + '</td><td class="n">' + (g.pay ? esc(TC.fmtMoney(g.cents, cu[0], cu[1])) : '\u2014') + '</td></tr>'; }).join('');
    out.innerHTML = '<h3>Team summary</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: team summary"><table><thead><tr><th>Employee</th><th>ID</th><th>Timesheets</th><th>Net</th><th>Regular</th><th>Overtime</th><th>Double-time</th><th>Est. pay</th></tr></thead><tbody>' + rows + '<tr class="cu"><td><b>All employees</b></td><td></td><td class="n"><b>' + T.n + '</b></td><td class="n"><b>' + hm(T.net) + '</b></td><td class="n"><b>' + hm(T.reg) + '</b></td><td class="n"><b>' + hm(T.ot) + '</b></td><td class="n"><b>' + hm(T.dt) + '</b></td><td class="n">\u2014</td></tr></tbody></table></div><p class="note">Each saved timesheet is calculated with its own saved rules. Pay is added up per employee in that employee\u2019s own currency and is not totalled across currencies. If the same employee was saved under different periods, the hours are added together; overlapping periods would be counted twice.' + (withErr ? ' ' + withErr + ' saved timesheet' + (withErr > 1 ? 's have' : ' has') + ' input errors, so its hours may be incomplete.' : '') + (bad ? ' ' + bad + ' saved timesheet' + (bad > 1 ? 's' : '') + ' could not be read.' : '') + ' An estimate, not payroll.</p>';
    $('tc-pf-msg').textContent = 'Added up ' + T.n + ' saved timesheet' + (T.n === 1 ? '' : 's') + ' for ' + order.length + ' employee entr' + (order.length === 1 ? 'y' : 'ies') + '.';
  }

  function refresh() { buildDays(); render(); }
  function example() {
    store = {}; var t = new Date(), td = DT.toDays(t.getFullYear(), t.getMonth() + 1, t.getDate()), s = mondayOf(td), i, d; $('tc-start').value = iso(s); $('tc-ptype').value = 'biweekly'; $('tc-wkstart').value = '1'; $('tc-nshifts').value = '2'; $('tc-nbreaks').value = '3'; $('tc-round').value = '0';
    for (i = 0; i < 5; i++) { d = get(s + i); d.shifts[0] = { in: '09:00', out: '18:00' }; d.breaks[0] = { type: 'ul', min: '30', label: '', paid: false }; d.breaks[1] = { type: 'pr', min: '15', label: '', paid: false }; d.breaks[2] = { type: 'pr', min: '15', label: '', paid: false }; }
    d = get(s + 5); d.shifts[0] = { in: '08:00', out: '12:00' }; d.shifts[1] = { in: '14:00', out: '18:00' };
    for (i = 7; i < 12; i++) { d = get(s + i); d.shifts[0] = { in: '09:00', out: '17:30' }; d.breaks[0] = { type: 'ul', min: '30', label: '', paid: false }; }
    $('tc-method').value = 'weekly'; $('tc-dot').value = ''; $('tc-ddt').value = ''; $('tc-wot').value = '40'; $('tc-wdt').value = ''; $('tc-mult').value = '1.5'; $('tc-dtmult').value = '2'; $('tc-rate').value = '500'; $('tc-cur').value = 'inr'; refresh();
  }
  function init() {
    var t = new Date(), td = DT.toDays(t.getFullYear(), t.getMonth() + 1, t.getDate()); $('tc-start').value = iso(mondayOf(td)); $('tc-end').value = iso(mondayOf(td) + 20);
    $('tc-ptype').innerHTML = PT.map(function (k) { return '<option value="' + k + '">' + T2.TYPES[k] + '</option>'; }).join('');
    $('tc-wkstart').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<option value="' + d + '">' + DT.WN[d] + '</option>'; }).join('');
    $('tc-nshifts').innerHTML = [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '">' + n + (n === 1 ? ' shift per day' : ' shifts per day') + '</option>'; }).join('');
    $('tc-nbreaks').innerHTML = [1, 2, 3].map(function (n) { return '<option value="' + n + '">' + n + (n === 1 ? ' break per day' : ' breaks per day') + '</option>'; }).join('');
    $('tc-cur').innerHTML = Object.keys(CUR).map(function (k) { return '<option value="' + k + '">' + CUR[k][2] + '</option>'; }).join('');
    example(); savedList(''); pfList('');
    $('tc-days').addEventListener('input', function (e) {
      var x = e.target, k = +x.getAttribute('data-k'); if (isNaN(k) || !range || !range.ok) return; var f = x.getAttribute('data-f'), bi = x.getAttribute('data-b'), d = get(range.start + k);
      if (bi !== null) { var br = d.breaks[+bi]; if (f === 'paid') br.paid = x.value === 'p'; else br[f] = x.value; if (f === 'type') { var c = $('tc-cu-' + k + '-' + bi); if (c) c.hidden = x.value !== 'cu'; } } else d.shifts[+x.getAttribute('data-s')][f] = x.value; render();
    });
    ['tc-ptype', 'tc-start', 'tc-end', 'tc-wkstart', 'tc-datefmt', 'tc-timefmt', 'tc-nshifts', 'tc-nbreaks'].forEach(function (id) { $(id).addEventListener(id === 'tc-start' || id === 'tc-end' ? 'input' : 'change', refresh); });
    ['tc-round', 'tc-rmode', 'tc-method', 'tc-cur'].forEach(function (id) { $(id).addEventListener('change', render); });
    ['tc-rate', 'tc-dot', 'tc-ddt', 'tc-wot', 'tc-wdt', 'tc-mult', 'tc-dtmult', 'tc-name', 'tc-eid', 'tc-company', 'tc-notes'].forEach(function (id) { $(id).addEventListener('input', render); });
    $('ns').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return; var a = b.getAttribute('data-act'), i, j;
      if (a === 'example') example();
      else if (a === 'reset') { store = {}; $('tc-rate').value = ''; refresh(); }
      else if (a === 'down' && range && range.ok) { var f = get(range.start); for (i = 1; i < range.n; i++) { var d = get(range.start + i); for (j = 0; j < MAXSH; j++) d.shifts[j] = { in: f.shifts[j].in, out: f.shifts[j].out }; for (j = 0; j < MAXBR; j++) d.breaks[j] = { type: f.breaks[j].type, min: f.breaks[j].min, label: f.breaks[j].label, paid: f.breaks[j].paid }; } refresh(); }
      else if (a === 'repeat' && range && range.ok) { for (i = 7; i < range.n; i++) { var src = get(range.start + i - 7), dst = get(range.start + i); for (j = 0; j < MAXSH; j++) dst.shifts[j] = { in: src.shifts[j].in, out: src.shifts[j].out }; for (j = 0; j < MAXBR; j++) dst.breaks[j] = { type: src.breaks[j].type, min: src.breaks[j].min, label: src.breaks[j].label, paid: src.breaks[j].paid }; } refresh(); }
      else if (a === 'print') window.print(); else if (a === 'xlsx' || a.indexOf('csv-') === 0) doExport(a);
      else if (a === 'save') save(); else if (a === 'open') openSaved(); else if (a === 'delete') delSaved(); else if (a === 'clearsaved') clearSaved(); else if (a === 'pfsave') pfSave(); else if (a === 'pfapply') pfApply(); else if (a === 'pfdelete') pfDelete(); else if (a === 'team') team();
    });
  }
  init();
})();
