/* Hours Calculator, Mode 05 page script: hours, minutes and seconds converter. Engine: HOURS.solveConvert. */
(function () {
  'use strict';
  var $ = HC.$, H = HOURS, hist = HC.hist('convert'), drawHist = HC.histUI(hist, $('ns-hist')), last = null, lastKey = null;
  var F = { value: $('ns-value'), unit: $('ns-unit'), places: $('ns-places') }, DEF = { value: '2.5', unit: 'h', places: '2' };
  function read() { return { value: F.value.value, unit: F.unit.value, places: F.places.value }; }
  function write(o) { F.value.value = o.value; F.unit.value = o.unit; if (o.places) F.places.value = o.places; }
  function summaryText(r) { var t = [r.sentence]; r.rows.forEach(function (x) { t.push(x.name + ': ' + x.value + (x.isExact ? '' : ' (rounded; exact value does not terminate)')); }); t.push('Clock form: ' + r.hmsFull + ' (' + r.words + ')'); t.push('Calculated with the Elecmetric Hours Calculator'); return t.join('\n'); }
  function render(r) {
    var out = $('ns-out'), err = $('ns-err'); HC.mark(['ns-value'], false);
    if (!r.ok) { last = null; out.innerHTML = ''; HC.steps($('ns-steps'), null); HC.verify($('ns-verify'), null); err.textContent = r.empty ? '' : r.error; if (!r.empty) HC.mark(['ns-value'], true); $('ns-note').textContent = r.empty ? '' : r.error; $('ns-q').textContent = 'Hours, minutes and seconds converter'; return; }
    last = r; err.textContent = ''; $('ns-q').textContent = 'Convert ' + F.value.value.trim() + ' ' + r.srcName;
    var q = [['Decimal hours → hours and minutes', r.decimalExact + ' h = ' + r.hms], ['Hours and minutes → decimal hours', r.hms + ' = ' + r.decimal + ' h'], ['Minutes → decimal hours', r.minutes + ' min = ' + r.decimalExact + ' h'], ['Seconds → decimal hours', r.seconds + ' s = ' + r.decimalExact + ' h']];
    out.innerHTML = '<div class="res"><div class="big">' + HC.esc(r.hmsFull) + '</div><div class="sub">' + HC.esc(r.words) + ' · ' + HC.esc(r.decimalExact) + (r.decimalIsExact ? '' : ' (rounded)') + ' decimal hours</div>' +
      '<h3 class="rh">All units</h3><div class="tw"><table class="ns-t"><thead><tr><th>Unit</th><th>Value (' + r.places + ' place' + (r.places === 1 ? '' : 's') + ')</th><th>Exact value</th></tr></thead><tbody>' + r.rows.map(function (x) { return '<tr' + (x.key === F.unit.value ? ' class="me"' : '') + '><td>' + HC.esc(x.name) + '</td><td class="r">' + HC.esc(H.group(x.value)) + '</td><td class="r">' + HC.esc(H.group(x.exact)) + (x.isExact ? '' : ' (rounded)') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h3 class="rh">Quick conversions</h3>' + HC.stats(q.map(function (x) { return [x[0], x[1]]; })) + '<div class="ns-act"><button type="button" class="btn2" data-act="copy">Copy results</button><button type="button" class="btn2" data-act="dl">Download working (.txt)</button></div></div>';
    HC.steps($('ns-steps'), r.steps); HC.verify($('ns-verify'), r.verify); $('ns-note').textContent = r.sentence;
  }
  var save = HC.debounce(function () { if (last) { hist.add(last.sentence); drawHist(); } }, 1200);
  function run(force) { var k = JSON.stringify(read()); if (!force && k === lastKey) return; lastKey = k; render(H.solveConvert(read())); save(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-ex]') : null; if (!t) return;
    if (t.dataset.ex) { write(JSON.parse(t.dataset.ex)); run(); return; }
    var a = t.dataset.act;
    if (a === 'reset') { write(DEF); run(true); } else if (a === 'clearall') { F.value.value = ''; run(true); F.value.focus(); }
    else if (a === 'copy' && last) HC.copy(summaryText(last), $('ns-note'));
    else if (a === 'dl' && last) HC.download('hours-converter.txt', summaryText(last) + '\n\nWorking:\n' + last.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nChecks:\n' + last.verify.map(function (v) { return (v[1] ? 'OK  ' : 'FAIL ') + v[0]; }).join('\n') + '\n');
  });
  F.value.addEventListener('input', function () { run(); });
  [F.unit, F.places].forEach(function (el) { el.addEventListener('change', function () { run(); }); });
  write(DEF); run(true);
})();
