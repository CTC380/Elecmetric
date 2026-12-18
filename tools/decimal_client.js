/* Hours Calculator, Mode 04 page script: decimal hours <-> hours, minutes and seconds, with billing increments and a list converter. Engine: HOURS.solveDecimal, HOURS.solveDecimalList. */
(function () {
  'use strict';
  var $ = HC.$, H = HOURS, hist = HC.hist('decimal'), drawHist = HC.histUI(hist, $('ns-hist')), last = null, lastKey = null, lastList = null;
  var F = { dir: $('ns-dir'), h: $('ns-h'), m: $('ns-m'), s: $('ns-s'), dec: $('ns-dec'), places: $('ns-places'), inc: $('ns-inc'), rmode: $('ns-rmode'), list: $('ns-list') };
  var ALL = ['ns-h', 'ns-m', 'ns-s', 'ns-dec'], DEF = { dir: 'hms2dec', h: '8', m: '30', s: '', dec: '8.75', places: '2', inc: '0', rmode: 'nearest' };
  function read() { return { dir: F.dir.value, h: F.h.value, m: F.m.value, s: F.s.value, dec: F.dec.value, places: F.places.value, inc: F.inc.value, rmode: F.rmode.value }; }
  function write(o) { Object.keys(DEF).forEach(function (k) { if (o[k] !== undefined) F[k].value = o[k]; }); layout(); }
  function layout() { var d = F.dir.value === 'dec2hms'; $('ns-hms-f').hidden = d; $('ns-dec-f').hidden = !d; $('ns-rmode-f').hidden = F.inc.value === '0'; }
  function summaryText(r) { var t = [r.sentence, 'Decimal hours: ' + r.decimal + (r.decimalIsExact ? '' : ' (exact value repeats: ' + r.decimalExact + '…)'), 'Hours and minutes: ' + r.words + ' (' + r.hms + ')', 'Decimal minutes: ' + r.minutes, 'Total seconds: ' + r.seconds]; if (r.billed) t.push('Rounded ' + r.billed.mode + ' to ' + r.billed.inc + ' minutes: ' + r.billed.words + ' = ' + r.billed.decimal + ' decimal hours'); r.notes.forEach(function (n) { t.push('Note: ' + n); }); t.push('Calculated with the Elecmetric Hours Calculator'); return t.join('\n'); }
  function render(r) {
    var out = $('ns-out'), err = $('ns-err'); HC.mark(ALL, false);
    if (!r.ok) {
      last = null; out.innerHTML = ''; HC.steps($('ns-steps'), null); HC.verify($('ns-verify'), null); err.textContent = r.empty ? '' : r.error;
      if (r.field && !r.empty) HC.mark(['ns-' + r.field], true); $('ns-note').textContent = r.empty ? '' : r.error; $('ns-q').textContent = 'Decimal hours'; return;
    }
    last = r; err.textContent = ''; $('ns-q').textContent = r.dir === 'hms2dec' ? 'Hours and minutes to decimal hours' : 'Decimal hours to hours and minutes';
    var st = [['Decimal hours', r.decimal, r.places + ' decimal place' + (r.places === 1 ? '' : 's') + (r.decimalIsExact ? ' · exact: ' + r.decimalExact : ' · repeating')], ['Hours and minutes', r.words], ['H:MM:SS', r.hmsFull], ['Decimal minutes', r.minutes], ['Total seconds', H.group(r.seconds.replace(/,/g, ''))]];
    if (r.billed) st.push(['Billing: ' + (r.billed.mode === 'nearest' ? 'nearest' : r.billed.mode) + ' ' + r.billed.inc + ' min', r.billed.hms + ' = ' + r.billed.decimal + ' h', r.billed.words]);
    var big = r.dir === 'hms2dec' ? r.decimal + ' hours' : r.words, sub = r.dir === 'hms2dec' ? r.input + ' = ' + r.words + ' (' + r.hms + ')' : r.decimalExact + ' decimal hours = ' + r.hms + (r.exactWholeSec ? '' : ' (nearest second)');
    out.innerHTML = '<div class="res"><div class="big">' + HC.esc(big) + '</div><div class="sub">' + HC.esc(sub) + '</div>' + HC.stats(st) + HC.notes(r.notes) + '<div class="ns-act"><button type="button" class="btn2" data-act="copy">Copy summary</button><button type="button" class="btn2" data-act="dl">Download working (.txt)</button></div></div>';
    HC.steps($('ns-steps'), r.steps); HC.verify($('ns-verify'), r.verify); $('ns-note').textContent = r.sentence;
  }
  function renderList() {
    var el = $('ns-list-out'); if (!F.list.value.trim()) { el.innerHTML = ''; lastList = null; return; }
    var r = H.solveDecimalList(F.list.value, F.places.value); lastList = r.rows.length ? r : null;
    el.innerHTML = (r.errors.length ? '<p class="note ns-msg">' + r.errors.map(HC.esc).join('<br>') + '</p>' : '') + (r.rows.length ? '<div class="tw"><table class="ns-t"><thead><tr><th>Line</th><th>Entered</th><th>H:MM</th><th>Decimal hours</th></tr></thead><tbody>' + r.rows.map(function (x) { return '<tr><td>' + x.line + '</td><td>' + HC.esc(x.input) + '</td><td class="r">' + HC.esc(x.hms) + '</td><td class="r">' + HC.esc(x.decimal) + '</td></tr>'; }).join('') + '<tr class="me"><td></td><td><b>Total</b></td><td class="r">' + HC.esc(r.total.hms) + '</td><td class="r">' + HC.esc(r.total.decimal) + '</td></tr></tbody></table></div><div class="ns-act"><button type="button" class="btn2" data-act="copylist">Copy list (CSV)</button></div>' : '');
  }
  var save = HC.debounce(function () { if (last) { hist.add(last.sentence); drawHist(); } }, 1200);
  function run(force) { layout(); var k = JSON.stringify(read()); if (!force && k === lastKey) { return; } lastKey = k; render(H.solveDecimal(read())); renderList(); save(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-ex]') : null; if (!t) return;
    if (t.dataset.ex) { write(JSON.parse(t.dataset.ex)); run(); return; }
    var a = t.dataset.act;
    if (a === 'reset') { write(DEF); F.list.value = ''; run(true); }
    else if (a === 'clearall') { F.h.value = ''; F.m.value = ''; F.s.value = ''; F.dec.value = ''; F.list.value = ''; run(true); (F.dir.value === 'dec2hms' ? F.dec : F.h).focus(); }
    else if (a === 'copy' && last) HC.copy(summaryText(last), $('ns-note'));
    else if (a === 'dl' && last) HC.download('decimal-hours.txt', summaryText(last) + '\n\nWorking:\n' + last.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nChecks:\n' + last.verify.map(function (v) { return (v[1] ? 'OK  ' : 'FAIL ') + v[0]; }).join('\n') + '\n');
    else if (a === 'copylist' && lastList) HC.copy('Entered,H:MM,Decimal hours\n' + lastList.rows.map(function (x) { return '"' + x.input.replace(/"/g, '""') + '",' + x.hms + ',' + x.decimal; }).join('\n') + '\nTotal,' + lastList.total.hms + ',' + lastList.total.decimal, $('ns-note'));
  });
  [F.h, F.m, F.s, F.dec].forEach(function (el) { el.addEventListener('input', function () { run(); }); });
  F.list.addEventListener('input', function () { renderList(); });
  [F.dir, F.places, F.inc, F.rmode].forEach(function (el) { el.addEventListener('change', function () { run(); }); });
  write(DEF); run(true);
})();
