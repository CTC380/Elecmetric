/* Hours Calculator, Mode 01 page script: hours and minutes between two clock times. Engine: HOURS.solveTimes. */
(function () {
  'use strict';
  var $ = HC.$, H = HOURS, hist = HC.hist('times'), drawHist = HC.histUI(hist, $('ns-hist')), last = null;
  var F = { start: $('ns-start'), sAp: $('ns-start-ap'), end: $('ns-end'), eAp: $('ns-end-ap'), fmt: $('ns-fmt'), eday: $('ns-eday'), days: $('ns-days'), brk: $('ns-break'), places: $('ns-places') };
  var FIELD = { start: ['ns-start'], end: ['ns-end'], days: ['ns-days'], break: ['ns-break'] }, DEF = { start: '9:30', sAp: 'am', end: '6:15', eAp: 'pm', fmt: '12', days: '0', brk: '', places: '2' };
  function read() { return { start: F.start.value, end: F.end.value, sAp: F.sAp.value, eAp: F.eAp.value, fmt: F.fmt.value, days: F.eday.value === 'c' ? F.days.value : F.eday.value, breakMin: F.brk.value, places: F.places.value }; }
  function write(o) {
    F.fmt.value = o.fmt; F.start.value = o.start; F.end.value = o.end; F.sAp.value = o.sAp || 'am'; F.eAp.value = o.eAp || 'am'; F.brk.value = o.brk || '';
    var d = String(o.days); if (['0', '1', '2', '3'].indexOf(d) >= 0) { F.eday.value = d; } else { F.eday.value = 'c'; F.days.value = d; }
    layout();
  }
  function layout() { HC.toggleAp(F.fmt.value, [F.sAp, F.eAp]); $('ns-days-f').hidden = F.eday.value !== 'c'; }
  function summaryText(r) { var t = [r.sentence, 'Hours and minutes: ' + r.words + ' (' + r.hms + ')', 'Decimal hours: ' + r.decimal, 'Total minutes: ' + r.totalMinutes, 'Total seconds: ' + r.totalSeconds]; if (r.net) t.push('After ' + H.words(r.breakSec) + ' break: ' + r.net.words + ' (' + r.net.decimal + ' decimal hours)'); r.notes.forEach(function (n) { t.push('Note: ' + n); }); t.push('Calculated with the Elecmetric Hours Calculator'); return t.join('\n'); }
  function render(r) {
    var out = $('ns-out'), err = $('ns-err'); HC.mark(['ns-start', 'ns-end', 'ns-days', 'ns-break'], false);
    if (!r.ok) {
      last = null; out.innerHTML = ''; HC.steps($('ns-steps'), null); HC.verify($('ns-verify'), null);
      err.innerHTML = r.empty ? '' : HC.esc(r.error) + (r.needNextDay ? ' <button type="button" class="btn2" data-act="usenext">Use next day (' + HC.esc(H.words(r.suggest.totalSec)) + ')</button>' : '');
      if (r.field && FIELD[r.field] && !r.empty) HC.mark(FIELD[r.field], true); $('ns-note').textContent = r.empty ? '' : r.error; $('ns-q').textContent = 'Hours between two times'; return;
    }
    last = r; err.textContent = ''; $('ns-q').textContent = 'Hours between ' + r.startText + ' and ' + r.endText + (r.days === 0 ? '' : r.days === 1 ? ' (next day)' : ' (' + r.days + ' days later)');
    var st = [['Total hours', r.totalHours, 'whole hours'], ['Remaining minutes', String(r.remMinutes) + (r.s ? ' min ' + r.s + ' s' : ''), 'after whole hours'], ['Total minutes', r.totalMinutes], ['Total seconds', r.totalSeconds], ['Decimal hours', r.decimal, r.places + ' decimal place' + (r.places === 1 ? '' : 's')], ['Start → end', r.summary]];
    if (r.net) st.push(['After break (' + H.words(r.breakSec) + ')', r.net.hms, r.net.decimal + ' decimal hours']);
    out.innerHTML = '<div class="res"><div class="big">' + HC.esc(r.words) + '</div><div class="sub">' + HC.esc(r.hms) + ' · ' + HC.esc(r.decimal) + ' decimal hours · ' + HC.esc(r.totalMinutes) + ' minutes · ' + HC.esc(r.totalSeconds) + ' seconds</div>' + HC.stats(st) + HC.notes(r.notes) + '<div class="ns-act"><button type="button" class="btn2" data-act="copy">Copy summary</button><button type="button" class="btn2" data-act="dl">Download working (.txt)</button></div></div>';
    HC.steps($('ns-steps'), r.steps); HC.verify($('ns-verify'), r.verify); $('ns-note').textContent = r.sentence;
  }
  var save = HC.debounce(function () { if (last) { hist.add(last.sentence); drawHist(); } }, 1200);
  var lastKey = null;
  function run(force) { layout(); var k = JSON.stringify(read()); if (!force && k === lastKey) return; lastKey = k; render(H.solveTimes(read())); save(); }
  function fmtChange() { var from = F.fmt.dataset.prev || '12', to = F.fmt.value; if (from !== to) { HC.reformat(F.start, F.sAp, from, to); HC.reformat(F.end, F.eAp, from, to); } F.fmt.dataset.prev = to; run(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-ex]') : null; if (!t) return;
    if (t.dataset.ex) { write(JSON.parse(t.dataset.ex)); F.fmt.dataset.prev = F.fmt.value; run(); return; }
    var a = t.dataset.act;
    if (a === 'now-start') { var n = HC.nowClock(F.fmt.value); F.start.value = n.text; F.sAp.value = n.ap; run(); }
    else if (a === 'now-end') { var n2 = HC.nowClock(F.fmt.value); F.end.value = n2.text; F.eAp.value = n2.ap; run(); }
    else if (a === 'swap') { var x = F.start.value, y = F.sAp.value; F.start.value = F.end.value; F.sAp.value = F.eAp.value; F.end.value = x; F.eAp.value = y; run(); }
    else if (a === 'usenext') { F.eday.value = '1'; run(); }
    else if (a === 'reset') { write(DEF); F.fmt.dataset.prev = '12'; run(); }
    else if (a === 'clearall') { F.start.value = ''; F.end.value = ''; F.brk.value = ''; F.eday.value = '0'; layout(); run(); F.start.focus(); }
    else if (a === 'copy' && last) HC.copy(summaryText(last), $('ns-note'));
    else if (a === 'dl' && last) HC.download('hours-between-times.txt', summaryText(last) + '\n\nWorking:\n' + last.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nChecks:\n' + last.verify.map(function (v) { return (v[1] ? 'OK  ' : 'FAIL ') + v[0]; }).join('\n') + '\n');
  });
  [F.start, F.end, F.days, F.brk].forEach(function (el) { el.addEventListener('input', function () { run(); }); });
  [F.sAp, F.eAp, F.eday, F.places].forEach(function (el) { el.addEventListener('change', function () { run(); }); });
  F.fmt.addEventListener('change', fmtChange); F.fmt.dataset.prev = F.fmt.value;
  write(DEF); run(true);
})();
