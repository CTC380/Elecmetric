/* Hours Calculator, Mode 03 page script: overnight hours (explicit next-day handling, midnight split, optional night window). Engine: HOURS.solveOvernight. */
(function () {
  'use strict';
  var $ = HC.$, H = HOURS, hist = HC.hist('night'), drawHist = HC.histUI(hist, $('ns-hist')), last = null, lastKey = null;
  var F = { start: $('ns-start'), sAp: $('ns-start-ap'), end: $('ns-end'), eAp: $('ns-end-ap'), fmt: $('ns-fmt'), mode: $('ns-endmode'), sDate: $('ns-sdate'), eDate: $('ns-edate'), brk: $('ns-break'), win: $('ns-win'), wFrom: $('ns-wfrom'), wTo: $('ns-wto'), places: $('ns-places') };
  var FIELD = { start: ['ns-start'], end: ['ns-end'], break: ['ns-break'], sDate: ['ns-sdate'], eDate: ['ns-edate'], wFrom: ['ns-wfrom'], wTo: ['ns-wto'], endMode: ['ns-endmode'] }, ALL = ['ns-start', 'ns-end', 'ns-break', 'ns-sdate', 'ns-edate', 'ns-wfrom', 'ns-wto', 'ns-endmode'];
  var DEF = { fmt: '24', start: '22:00', sAp: 'pm', end: '06:00', eAp: 'am', mode: 'next', sDate: '', eDate: '', brk: '', win: false, wFrom: '22:00', wTo: '06:00', places: '2' };
  function read() { return { start: F.start.value, end: F.end.value, sAp: F.sAp.value, eAp: F.eAp.value, fmt: F.fmt.value, endMode: F.mode.value, sDate: F.sDate.value, eDate: F.eDate.value, breakMin: F.brk.value, window: { on: F.win.checked, from: F.wFrom.value, to: F.wTo.value }, places: F.places.value }; }
  function write(o) { F.fmt.value = o.fmt; F.start.value = o.start; F.sAp.value = o.sAp || 'am'; F.end.value = o.end; F.eAp.value = o.eAp || 'am'; F.mode.value = o.mode || 'next'; F.sDate.value = o.sDate || ''; F.eDate.value = o.eDate || ''; F.brk.value = o.brk || ''; F.win.checked = !!o.win; F.wFrom.value = o.wFrom || '22:00'; F.wTo.value = o.wTo || '06:00'; F.places.value = o.places || '2'; F.fmt.dataset.prev = o.fmt; layout(); }
  function layout() { HC.toggleAp(F.fmt.value, [F.sAp, F.eAp]); $('ns-edate-f').hidden = F.mode.value !== 'date'; $('ns-win-f').hidden = !F.win.checked; }
  function summaryText(r) { var t = [r.sentence, 'Overnight: ' + (r.crosses ? 'yes, passes midnight' : 'no, ends before midnight'), 'Total: ' + r.words + ' (' + r.hms + '), ' + r.decimal + ' decimal hours']; r.segments.forEach(function (s, i) { t.push((s.long || 'Day ' + (i + 1)) + ': ' + s.words + ' (' + s.decimal + ' h)'); }); if (r.win) t.push('Inside the night window ' + H.fmtClock(r.win.from, '24') + ' to ' + H.fmtClock(r.win.to, '24') + ': ' + H.words(r.win.sec)); if (r.net) t.push('After ' + H.words(r.breakSec) + ' break: ' + r.net.words + ' (' + r.net.decimal + ' decimal hours)'); r.notes.forEach(function (n) { t.push('Note: ' + n); }); t.push('Calculated with the Elecmetric Hours Calculator'); return t.join('\n'); }
  function render(r) {
    var out = $('ns-out'), err = $('ns-err'); HC.mark(ALL, false);
    if (!r.ok) {
      last = null; out.innerHTML = ''; HC.steps($('ns-steps'), null); HC.verify($('ns-verify'), null);
      err.innerHTML = r.empty ? '' : HC.esc(r.error) + (r.needNextDay ? ' <button type="button" class="btn2" data-act="usenext">Use next day (' + HC.esc(H.words(r.suggest.totalSec)) + ')</button>' : '');
      if (r.field && FIELD[r.field] && !r.empty) HC.mark(FIELD[r.field], true); $('ns-note').textContent = r.empty ? '' : r.error; $('ns-q').textContent = 'Overnight hours'; return;
    }
    last = r; err.textContent = ''; $('ns-q').textContent = 'Overnight: ' + r.startText + ' to ' + r.endText + (r.days === 0 ? ' (same day)' : r.days === 1 ? ' (next day)' : ' (' + r.days + ' days later)');
    var st = [['Total hours', r.words, r.hms], ['Decimal hours', r.decimal, r.places + ' decimal place' + (r.places === 1 ? '' : 's')], ['Passes midnight?', r.crosses ? 'Yes' : 'No', r.crosses ? (r.segments.length - 1) + ' midnight' + (r.segments.length > 2 ? 's' : '') : 'all on start day'], ['Total minutes', r.totalMinutes], ['Total seconds', r.totalSeconds]];
    if (r.startDateLong) { st.push(['Starts', r.startDateLong]); st.push(['Ends', r.endDateLong]); }
    if (r.win) st.push(['Inside night window ' + H.fmtClock(r.win.from, '24') + '–' + H.fmtClock(r.win.to, '24'), H.hms(r.win.sec), H.decHours(r.win.sec, r.places) + ' decimal hours']);
    if (r.net) st.push(['After break (' + H.words(r.breakSec) + ')', r.net.hms, r.net.decimal + ' decimal hours']);
    var seg = '<h3 class="rh">Hours on each calendar day</h3><div class="tw"><table class="ns-t"><thead><tr><th>Day</th><th>Hours</th><th>Decimal hours</th></tr></thead><tbody>' + r.segments.map(function (s, i) { return '<tr><td>' + HC.esc(s.long || (i === 0 ? 'Start day' : 'Day ' + (i + 1))) + '</td><td class="r">' + HC.esc(s.words) + '</td><td class="r">' + HC.esc(s.decimal) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    out.innerHTML = '<div class="res"><div class="big">' + HC.esc(r.words) + '</div><div class="sub">' + HC.esc(r.hms) + ' · ' + HC.esc(r.decimal) + ' decimal hours · ' + HC.esc(r.totalMinutes) + ' minutes</div>' + HC.stats(st) + seg + HC.notes(r.notes) + '<div class="ns-act"><button type="button" class="btn2" data-act="copy">Copy summary</button><button type="button" class="btn2" data-act="dl">Download working (.txt)</button></div></div>';
    HC.steps($('ns-steps'), r.steps); HC.verify($('ns-verify'), r.verify); $('ns-note').textContent = r.sentence;
  }
  var save = HC.debounce(function () { if (last) { hist.add(last.sentence); drawHist(); } }, 1200);
  function run(force) { layout(); var k = JSON.stringify(read()); if (!force && k === lastKey) return; lastKey = k; render(H.solveOvernight(read())); save(); }
  function fmtChange() { var from = F.fmt.dataset.prev || '24', to = F.fmt.value; if (from !== to) { HC.reformat(F.start, F.sAp, from, to); HC.reformat(F.end, F.eAp, from, to); } F.fmt.dataset.prev = to; run(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-ex]') : null; if (!t) return;
    if (t.dataset.ex) { write(JSON.parse(t.dataset.ex)); run(); return; }
    var a = t.dataset.act;
    if (a === 'usenext') { F.mode.value = 'next'; run(); }
    else if (a === 'reset') { write(DEF); run(); }
    else if (a === 'clearall') { F.start.value = ''; F.end.value = ''; F.brk.value = ''; F.sDate.value = ''; F.eDate.value = ''; F.mode.value = 'next'; run(); F.start.focus(); }
    else if (a === 'copy' && last) HC.copy(summaryText(last), $('ns-note'));
    else if (a === 'dl' && last) HC.download('overnight-hours.txt', summaryText(last) + '\n\nWorking:\n' + last.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nChecks:\n' + last.verify.map(function (v) { return (v[1] ? 'OK  ' : 'FAIL ') + v[0]; }).join('\n') + '\n');
  });
  [F.start, F.end, F.brk, F.sDate, F.eDate, F.wFrom, F.wTo].forEach(function (el) { el.addEventListener('input', function () { run(); }); });
  [F.sAp, F.eAp, F.mode, F.sDate, F.eDate, F.win, F.places].forEach(function (el) { el.addEventListener('change', function () { run(); }); });
  F.fmt.addEventListener('change', fmtChange);
  write(DEF); run(true);
})();
