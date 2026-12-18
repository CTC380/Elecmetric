/* Hours Calculator, Mode 02 page script: hours between two dates (optionally timezone-aware). Engine: HOURS.solveDates. */
(function () {
  'use strict';
  var $ = HC.$, H = HOURS, hist = HC.hist('dates'), drawHist = HC.histUI(hist, $('ns-hist')), last = null, lastKey = null;
  var F = { sDate: $('ns-sdate'), sTime: $('ns-start'), sAp: $('ns-start-ap'), eDate: $('ns-edate'), eTime: $('ns-end'), eAp: $('ns-end-ap'), fmt: $('ns-fmt'), tz: $('ns-tz'), tz2: $('ns-tz2'), fold: $('ns-fold'), places: $('ns-places') };
  var FIELD = { sDate: ['ns-sdate'], eDate: ['ns-edate'], sTime: ['ns-start'], eTime: ['ns-end'], tz: ['ns-tz'], tz2: ['ns-tz2'] }, ALL = ['ns-sdate', 'ns-edate', 'ns-start', 'ns-end', 'ns-tz', 'ns-tz2'];
  var DEF = { sDate: '2026-11-17', sTime: '10:00', sAp: 'am', eDate: '2026-11-18', eTime: '6:00', eAp: 'pm', fmt: '12', tz: '', tz2: 'same', fold: 'first', places: '2' };
  function read() { return { sDate: F.sDate.value, sTime: F.sTime.value, sAp: F.sAp.value, eDate: F.eDate.value, eTime: F.eTime.value, eAp: F.eAp.value, fmt: F.fmt.value, tz: F.tz.value, tz2: F.tz2.value, fold: F.fold.value, places: F.places.value }; }
  function write(o) { F.fmt.value = o.fmt; F.sDate.value = o.sDate; F.sTime.value = o.sTime; F.sAp.value = o.sAp || 'am'; F.eDate.value = o.eDate; F.eTime.value = o.eTime; F.eAp.value = o.eAp || 'am'; F.tz.value = o.tz || ''; F.tz2.value = o.tz2 || 'same'; F.fold.value = o.fold || 'first'; F.places.value = o.places || '2'; F.fmt.dataset.prev = o.fmt; layout(); }
  function layout() { HC.toggleAp(F.fmt.value, [F.sAp, F.eAp]); var z = F.tz.value !== ''; $('ns-tz2-f').hidden = !z; $('ns-fold-f').hidden = !z; }
  function summaryText(r) { var t = [r.sentence, 'Elapsed: ' + r.words + (r.wholeDays ? ' (' + r.wholeDays + ' day' + (r.wholeDays === 1 ? '' : 's') + (r.remAfterDays !== '0 hours' ? ' ' + r.remAfterDays : '') + ')' : ''), 'Total hours: ' + r.decimal, 'Total minutes: ' + r.totalMinutes, 'Total seconds: ' + r.totalSeconds, 'Decimal days: ' + r.decimalDays]; if (r.tz) t.push('Timezone: ' + r.tz + (r.tz2 !== r.tz ? ' → ' + r.tz2 : '') + ' (' + H.offStr(r.startOffset) + ' → ' + H.offStr(r.endOffset) + ')'); r.notes.forEach(function (n) { t.push('Note: ' + n); }); t.push('Calculated with the Elecmetric Hours Calculator'); return t.join('\n'); }
  function render(r) {
    var out = $('ns-out'), err = $('ns-err'); HC.mark(ALL, false);
    if (!r.ok) {
      last = null; out.innerHTML = ''; HC.steps($('ns-steps'), null); HC.verify($('ns-verify'), null);
      err.innerHTML = r.empty ? '' : HC.esc(r.error) + (r.swap ? ' <button type="button" class="btn2" data-act="swap">Swap start and end</button>' : '');
      if (r.field && FIELD[r.field] && !r.empty) HC.mark(FIELD[r.field], true); $('ns-note').textContent = r.empty ? '' : r.error; $('ns-q').textContent = 'Hours between two dates'; return;
    }
    last = r; err.textContent = ''; $('ns-q').textContent = 'Hours from ' + r.startLong.replace(/^[A-Za-z]+, /, '') + ' to ' + r.endLong.replace(/^[A-Za-z]+, /, '');
    var st = [['Total hours', r.decimal, 'decimal hours'], ['Hours and minutes', H.group(Math.floor(r.sec / 3600)) + ' h ' + r.m + ' min' + (r.s ? ' ' + r.s + ' s' : ''), 'whole hours and minutes'], ['Elapsed days', r.wholeDays + ' day' + (r.wholeDays === 1 ? '' : 's') + (r.remAfterDays !== '0 hours' ? ' ' + r.remAfterDays : ''), 'whole days and remainder'], ['Decimal days', r.decimalDays, 'total ÷ 24 hours'], ['Total minutes', r.totalMinutes], ['Total seconds', r.totalSeconds], ['Calendar days between dates', String(r.calendarDays)]];
    if (r.wholeDays >= 7) st.push(['Weeks', r.weeks + ' week' + (r.weeks === 1 ? '' : 's') + ' ' + (r.wholeDays % 7) + ' day' + (r.wholeDays % 7 === 1 ? '' : 's')]);
    if (r.tz) { st.push(['Start offset', H.offStr(r.startOffset), r.tz]); st.push(['End offset', H.offStr(r.endOffset), r.tz2]); if (r.naiveSec !== r.sec) st.push(['Clock difference', H.hms(Math.abs(r.naiveSec)), 'differs from elapsed time']); }
    out.innerHTML = '<div class="res"><div class="big">' + HC.esc(r.words) + '</div><div class="sub">' + HC.esc(r.hms) + ' · ' + HC.esc(r.decimal) + ' decimal hours · ' + HC.esc(r.decimalDays) + ' decimal days · ' + HC.esc(r.totalSeconds) + ' seconds</div>' + HC.stats(st) + HC.notes(r.notes) + '<div class="ns-act"><button type="button" class="btn2" data-act="copy">Copy summary</button><button type="button" class="btn2" data-act="dl">Download working (.txt)</button></div></div>';
    HC.steps($('ns-steps'), r.steps); HC.verify($('ns-verify'), r.verify); $('ns-note').textContent = r.sentence;
  }
  var save = HC.debounce(function () { if (last) { hist.add(last.sentence); drawHist(); } }, 1200);
  function run(force) { layout(); var k = JSON.stringify(read()); if (!force && k === lastKey) return; lastKey = k; render(H.solveDates(read())); save(); }
  function fmtChange() { var from = F.fmt.dataset.prev || '12', to = F.fmt.value; if (from !== to) { HC.reformat(F.sTime, F.sAp, from, to); HC.reformat(F.eTime, F.eAp, from, to); } F.fmt.dataset.prev = to; run(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-ex]') : null; if (!t) return;
    if (t.dataset.ex) { write(JSON.parse(t.dataset.ex)); run(); return; }
    var a = t.dataset.act;
    if (a === 'now-start') { var n = HC.nowClock(F.fmt.value); F.sDate.value = HC.nowDate(); F.sTime.value = n.text; F.sAp.value = n.ap; run(); }
    else if (a === 'now-end') { var n2 = HC.nowClock(F.fmt.value); F.eDate.value = HC.nowDate(); F.eTime.value = n2.text; F.eAp.value = n2.ap; run(); }
    else if (a === 'swap') { var s = [F.sDate.value, F.sTime.value, F.sAp.value]; F.sDate.value = F.eDate.value; F.sTime.value = F.eTime.value; F.sAp.value = F.eAp.value; F.eDate.value = s[0]; F.eTime.value = s[1]; F.eAp.value = s[2]; if (F.tz2.value !== 'same') { var z = F.tz.value; F.tz.value = F.tz2.value; F.tz2.value = z; } run(); }
    else if (a === 'reset') { write(DEF); run(); }
    else if (a === 'clearall') { F.sDate.value = ''; F.eDate.value = ''; F.sTime.value = ''; F.eTime.value = ''; run(); F.sDate.focus(); }
    else if (a === 'copy' && last) HC.copy(summaryText(last), $('ns-note'));
    else if (a === 'dl' && last) HC.download('hours-between-dates.txt', summaryText(last) + '\n\nWorking:\n' + last.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') + '\n\nChecks:\n' + last.verify.map(function (v) { return (v[1] ? 'OK  ' : 'FAIL ') + v[0]; }).join('\n') + '\n');
  });
  [F.sDate, F.eDate, F.sTime, F.eTime].forEach(function (el) { el.addEventListener('input', function () { run(); }); });
  [F.sDate, F.eDate, F.sAp, F.eAp, F.tz, F.tz2, F.fold, F.places].forEach(function (el) { el.addEventListener('change', function () { run(); }); });
  F.fmt.addEventListener('change', fmtChange);
  write(DEF); run(true);
})();
