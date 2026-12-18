/* Hours Calculator, Mode 06 page script: multiple durations (add rows, individual and combined durations, export). Engine: HOURS.solveMulti. */
(function () {
  'use strict';
  var $ = HC.$, H = HOURS, hist = HC.hist('multi'), drawHist = HC.histUI(hist, $('ns-hist')), last = null, rows = [], uid = 0;
  var F = { fmt: $('ns-fmt'), places: $('ns-places') }, body = $('ns-rows');
  function newRow(o) { o = o || {}; return { id: ++uid, label: o.label || '', type: o.type || 'dur', dur: o.dur || '', start: o.start || '', end: o.end || '', next: !!o.next }; }
  var EXAMPLE = [{ label: 'Activity 1', dur: '02:30' }, { label: 'Activity 2', dur: '03:45' }, { label: 'Activity 3', dur: '01:15' }, { label: 'Activity 4', dur: '02:00' }];
  function rowHtml(r, i) {
    var d = r.type === 'dur';
    return '<tr data-id="' + r.id + '"><td class="hn">' + (i + 1) + '</td><td><label class="sr-only" for="lb' + r.id + '">Label for row ' + (i + 1) + '</label><input id="lb' + r.id + '" class="ns-in c-label" data-f="label" type="text" value="' + HC.esc(r.label) + '" placeholder="Activity ' + (i + 1) + '" autocomplete="off"></td>' +
      '<td><label class="sr-only" for="ty' + r.id + '">Row type</label><select id="ty' + r.id + '" class="ns-sel c-type" data-f="type"><option value="dur"' + (d ? ' selected' : '') + '>Duration</option><option value="span"' + (d ? '' : ' selected') + '>Start – end</option></select></td>' +
      '<td>' + (d ? '<label class="sr-only" for="du' + r.id + '">Duration for row ' + (i + 1) + '</label><input id="du' + r.id + '" class="ns-in" data-f="dur" type="text" value="' + HC.esc(r.dur) + '" placeholder="2:30 or 2h 30m" autocomplete="off" spellcheck="false">' :
        '<div class="span"><label class="sr-only" for="st' + r.id + '">Start time, row ' + (i + 1) + '</label><input id="st' + r.id + '" class="ns-in" data-f="start" type="text" value="' + HC.esc(r.start) + '" placeholder="start" autocomplete="off" spellcheck="false"><label class="sr-only" for="en' + r.id + '">End time, row ' + (i + 1) + '</label><input id="en' + r.id + '" class="ns-in" data-f="end" type="text" value="' + HC.esc(r.end) + '" placeholder="end" autocomplete="off" spellcheck="false"><label class="nx"><input type="checkbox" data-f="next"' + (r.next ? ' checked' : '') + '> ends next day</label></div>') + '</td>' +
      '<td class="r hres" aria-live="polite"></td><td><button type="button" class="btn2" data-act="rm" aria-label="Remove row ' + (i + 1) + '">Remove</button></td></tr>';
  }
  function drawRows() { body.innerHTML = rows.map(rowHtml).join(''); run(); }
  function readRows() { return rows.map(function (r) { return { label: r.label, type: r.type, dur: r.dur, start: r.start, end: r.end, next: r.next, sAp: 'am', eAp: 'am' }; }); }
  function summaryText(r) { var t = [r.sentence, '']; r.rows.forEach(function (x) { if (x.sec) t.push((x.label) + ': ' + x.hms + ' (' + x.decimal + ' h)' + (x.detail ? ' [' + x.detail + ']' : '')); }); t.push('', 'Total: ' + r.total.words + ' (' + r.total.hms + ')', 'Decimal hours: ' + r.total.decimal, 'Total minutes: ' + r.total.minutes, 'Total seconds: ' + r.total.seconds); if (r.average) t.push('Average per row: ' + r.average.hms + ' (' + r.average.decimal + ' h)'); t.push('Calculated with the Elecmetric Hours Calculator'); return t.join('\n'); }
  function csv(r) { var q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; }; return 'Row,Label,Entered,H:MM:SS,Decimal hours\n' + r.rows.filter(function (x) { return x.sec; }).map(function (x) { return [x.i + 1, q(x.label), q(x.detail), x.hms, x.decimal].join(','); }).join('\n') + '\n,Total,,' + r.total.hmsFull + ',' + r.total.decimal + '\n'; }
  function render(r) {
    var cells = body.querySelectorAll('tr'), out = $('ns-out'), err = $('ns-err'); HC.mark([], false);
    [].forEach.call(cells, function (tr, i) { var c = tr.querySelector('.hres'), x = r.rows && r.rows[i]; tr.classList.remove('bad'); if (!x || x.blank) c.textContent = ''; else if (x.error) { c.textContent = 'Check entry'; tr.classList.add('bad'); } else c.textContent = x.hms + '  (' + x.decimal + ' h)'; });
    if (r.empty) { last = null; out.innerHTML = ''; err.textContent = ''; HC.steps($('ns-steps'), null); HC.verify($('ns-verify'), null); $('ns-q').textContent = 'Combine several durations'; return; }
    err.innerHTML = r.errors && r.errors.length ? r.errors.map(HC.esc).join('<br>') : '';
    if (!r.rows || !r.count) { last = null; out.innerHTML = ''; HC.steps($('ns-steps'), null); HC.verify($('ns-verify'), null); return; }
    last = r; $('ns-q').textContent = 'Total of ' + r.count + ' duration' + (r.count === 1 ? '' : 's');
    var st = [['Total (H:MM:SS)', r.total.hmsFull], ['Decimal hours', r.total.decimal, r.total.places + ' decimal places'], ['Total minutes', r.total.minutes], ['Total seconds', r.total.seconds], ['Rows combined', String(r.count)]];
    if (r.average) st.push(['Average per row', r.average.hms, r.average.decimal + ' decimal hours']); if (r.longest) { st.push(['Longest', r.longest.hms, r.longest.label]); st.push(['Shortest', r.shortest.hms, r.shortest.label]); }
    out.innerHTML = '<div class="res"><div class="big">' + HC.esc(r.total.words) + '</div><div class="sub">' + HC.esc(r.total.hms) + ' · ' + HC.esc(r.total.decimal) + ' decimal hours' + (r.partial ? ' · some rows have errors and are not counted' : '') + '</div>' + HC.stats(st) + '<div class="ns-act"><button type="button" class="btn2" data-act="copy">Copy summary</button><button type="button" class="btn2" data-act="csv">Download CSV</button><button type="button" class="btn2" data-act="dl">Download working (.txt)</button></div></div>';
    HC.steps($('ns-steps'), ['Each row is converted to seconds: ' + r.rows.filter(function (x) { return x.sec; }).map(function (x) { return x.label + ' = ' + H.group(x.secNum) + ' s'; }).join('; ') + '.', 'Total seconds = ' + r.rows.filter(function (x) { return x.sec; }).map(function (x) { return H.group(x.secNum); }).join(' + ') + ' = ' + r.total.seconds + ' s.', 'Total = ' + r.total.words + ' = ' + r.total.hms + '.', 'Decimal hours = ' + r.total.seconds + ' ÷ 3,600 = ' + r.total.decimal + '.']);
    HC.verify($('ns-verify'), r.verify); $('ns-note').textContent = r.sentence;
  }
  var save = HC.debounce(function () { if (last && last.ok) { hist.add(last.sentence); drawHist(); } }, 1500);
  function run() { var r = H.solveMulti({ rows: readRows(), fmt: F.fmt.value, places: F.places.value }); render(r); save(); }
  body.addEventListener('input', function (e) { var t = e.target, tr = t.closest('tr'); if (!tr || !t.dataset.f) return; var r = rows.filter(function (x) { return String(x.id) === tr.dataset.id; })[0]; if (!r) return; r[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.f === 'type') { drawRows(); return; } run(); });
  body.addEventListener('change', function (e) { if (e.target.dataset.f === 'type') { var tr = e.target.closest('tr'), r = rows.filter(function (x) { return String(x.id) === tr.dataset.id; })[0]; r.type = e.target.value; drawRows(); } });
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-ex]') : null; if (!t) return;
    var a = t.dataset.act;
    if (t.dataset.ex) { var d = JSON.parse(t.dataset.ex); F.fmt.value = d.fmt || '24'; rows = d.rows.map(newRow); drawRows(); return; }
    if (a === 'add') { rows.push(newRow()); drawRows(); var inputs = body.querySelectorAll('tr:last-child input.ns-in'); if (inputs[1]) inputs[1].focus(); }
    else if (a === 'rm') { var id = t.closest('tr').dataset.id; rows = rows.filter(function (x) { return String(x.id) !== id; }); drawRows(); }
    else if (a === 'clearall') { rows = [newRow(), newRow()]; drawRows(); }
    else if (a === 'reset') { F.fmt.value = '24'; rows = EXAMPLE.map(newRow); drawRows(); }
    else if (a === 'copy' && last) HC.copy(summaryText(last), $('ns-note'));
    else if (a === 'csv' && last) HC.download('multiple-durations.csv', csv(last), 'text/csv;charset=utf-8');
    else if (a === 'dl' && last) HC.download('multiple-durations.txt', summaryText(last) + '\n\nChecks:\n' + last.verify.map(function (v) { return (v[1] ? 'OK  ' : 'FAIL ') + v[0]; }).join('\n') + '\n');
  });
  [F.fmt, F.places].forEach(function (el) { el.addEventListener('change', run); });
  rows = EXAMPLE.map(newRow); drawRows();
})();
