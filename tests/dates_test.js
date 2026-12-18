/* Tests for tools/hours_engine.js solveDates (Hours Calculator, Mode 02) against tests/dates_vectors.json
   (independent: tools/gen_dates_vectors.py, Python datetime + zoneinfo), the CEO note's fixed cases and the built page. Run: node tests/dates_test.js */
const H = require('../tools/hours_engine.js'), V = require('./dates_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 100) + ', expected ' + String(b).slice(0, 100)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (o) => H.solveDates(Object.assign({ fmt: '24', tz: '', tz2: 'same', fold: 'first', places: 2 }, o));
V.forEach((c, i) => {
  const tag = '[' + i + ' ' + c.sDate + ' ' + c.sTime + ' > ' + c.eDate + ' ' + c.eTime + ' ' + (c.tz || 'none') + (c.tz2 !== 'same' ? '>' + c.tz2 : '') + ' ' + c.fold + ']';
  const r = S({ sDate: c.sDate, sTime: c.sTime, eDate: c.eDate, eTime: c.eTime, tz: c.tz, tz2: c.tz2, fold: c.fold }), x = c.expect;
  if (x.err) {
    eq(r.ok, false, 'must refuse ' + tag + ' (' + x.err + ')'); ok(typeof r.error === 'string' && r.error.length > 20, 'message ' + tag);
    if (x.err === 'start') eq(r.field, 'sTime', 'field ' + tag); if (x.err === 'end') eq(r.field, 'eTime', 'field ' + tag); if (x.err === 'negative') { eq(r.swap, true, 'offers swap ' + tag); ok(r.error.indexOf(H.words(x.gapSec)) > 0, 'gap size in message ' + tag); }
    return;
  }
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.sec, x.sec, 'seconds ' + tag); eq(r.words, x.words, 'words ' + tag); eq(r.hms, x.hms, 'h:mm ' + tag); eq(r.decimalDays, x.decDays, 'decimal days ' + tag); eq(r.wholeDays, x.days, 'whole days ' + tag); eq(r.naiveSec, x.naive, 'clock difference ' + tag); eq(r.calendarDays, x.calDays, 'calendar days ' + tag);
  eq(r.startOffset, x.offS, 'start offset ' + tag); eq(r.endOffset, x.offE, 'end offset ' + tag); eq(r.ambiguous, x.ambS || x.ambE, 'ambiguity flag ' + tag);
  eq(r.verifyOk, true, 'self-checks ' + tag); ok(r.steps.length >= 5 && !/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.sentence, r.notes])), 'working text ' + tag);
});
// CEO note
eq(S({ sDate: '2026-11-17', sTime: '10:00', eDate: '2026-11-18', eTime: '18:00' }).words, '32 hours', '17 Nov 10:00 to 18 Nov 18:00 = 32 hours');
{ const r = S({ sDate: '2026-11-17', sTime: '10:00', sAp: 'am', eDate: '2026-11-18', eTime: '6:00', eAp: 'pm', fmt: '12' }); eq(r.words, '32 hours', '12-hour entry'); eq(r.decimalDays, '1.33', 'decimal days'); eq(r.decimal, '32.00', 'decimal hours'); eq(r.totalMinutes, '1,920', 'minutes'); eq(r.totalSeconds, '115,200', 'seconds'); }
eq(S({ sDate: '2026-12-31', sTime: '23:00', eDate: '2027-01-01', eTime: '01:00' }).words, '2 hours', 'date crossover');
eq(S({ sDate: '2026-03-07', sTime: '12:00', eDate: '2026-03-09', eTime: '12:00', tz: 'America/New_York' }).words, '47 hours', 'NY spring forward');
eq(S({ sDate: '2026-10-31', sTime: '12:00', eDate: '2026-11-02', eTime: '12:00', tz: 'America/New_York' }).words, '49 hours', 'NY fall back');
eq(S({ sDate: '2026-03-07', sTime: '12:00', eDate: '2026-03-09', eTime: '12:00' }).words, '48 hours', 'no timezone: 48 hours');
eq(S({ sDate: '2026-12-02', sTime: '02:30', eDate: '2026-12-02', eTime: '07:15', tz: 'Asia/Kolkata', tz2: 'Europe/London' }).words, '10 hours 15 minutes', 'Delhi to London');
eq(S({ sDate: '2026-03-08', sTime: '02:30', eDate: '2026-03-09', eTime: '02:30', tz: 'America/New_York' }).ok, false, 'gap rejected'); ok(/does not exist/.test(S({ sDate: '2026-03-08', sTime: '02:30', eDate: '2026-03-09', eTime: '02:30', tz: 'America/New_York' }).error), 'gap message');
eq(S({ sDate: '2026-11-01', sTime: '01:30', eDate: '2026-11-01', eTime: '03:00', tz: 'America/New_York' }).words, '2 hours 30 minutes', 'ambiguous start, first occurrence'); eq(S({ sDate: '2026-11-01', sTime: '01:30', eDate: '2026-11-01', eTime: '03:00', tz: 'America/New_York', fold: 'second' }).words, '1 hour 30 minutes', 'ambiguous start, second occurrence');
eq(S({ sDate: '2028-01-01', sTime: '00:00', eDate: '2029-01-01', eTime: '00:00' }).words, '8,784 hours', 'leap year'); eq(S({ sDate: '2027-01-01', sTime: '00:00', eDate: '2028-01-01', eTime: '00:00' }).words, '8,760 hours', 'common year');
eq(S({ sDate: '0001-01-01', sTime: '00:00', eDate: '9999-12-31', eTime: '23:59:59' }).sec, 315537897599, 'full range 1 to 9999');
// validation
['2026-02-30', '2026-13-01', '2026-00-10', '2026-1-1x', '17/11/2026', '0000-01-01', '2026-04-31', '2027-02-29'].forEach((d) => eq(S({ sDate: d, sTime: '10:00', eDate: '2026-12-01', eTime: '10:00' }).ok, false, 'bad date ' + d)); eq(S({ sDate: '2028-02-29', sTime: '10:00', eDate: '2028-03-01', eTime: '10:00' }).words, '24 hours', 'leap day valid'); eq(S({ sDate: '2026-1-5', sTime: '10:00', eDate: '2026-01-06', eTime: '10:00' }).words, '24 hours', 'single-digit month/day accepted');
eq(S({ sDate: '', sTime: '10:00', eDate: '2026-12-01', eTime: '10:00' }).empty, true, 'empty start date'); eq(S({ sDate: '2026-12-01', sTime: '25:00', eDate: '2026-12-01', eTime: '10:00' }).ok, false, 'invalid time'); eq(S({ sDate: '2026-12-01', sTime: '10:00', eDate: '2026-12-01', eTime: '' }).field, 'eTime', 'empty end time');
eq(S({ sDate: '2026-12-02', sTime: '10:00', eDate: '2026-12-01', eTime: '10:00' }).swap, true, 'end before start refused with swap');
eq(S({ sDate: '2026-12-01', sTime: '10:00', eDate: '2026-12-02', eTime: '10:00', tz: 'Mars/Base' }).ok, false, 'unknown timezone'); eq(S({ sDate: '2026-12-01', sTime: '10:00', eDate: '2026-12-02', eTime: '10:00', tz: '', tz2: 'UTC' }).ok, false, 'end timezone without start timezone'); eq(S({ sDate: '1969-12-31', sTime: '10:00', eDate: '2026-12-02', eTime: '10:00', tz: 'UTC' }).ok, false, 'timezone year range'); eq(S({ sDate: '2026-12-01', sTime: '10:00', eDate: '2100-01-01', eTime: '10:00', tz: 'UTC' }).ok, false, 'timezone year range (end)'); eq(S({ sDate: '2026-12-01', sTime: '10:00', eDate: '2099-12-31', eTime: '10:00', tz: 'UTC' }).ok, true, '2099 ok');
{ const r = S({ sDate: '2026-12-01', sTime: '10:00', eDate: '2026-12-01', eTime: '10:00' }); eq(r.words, '0 hours', 'same instant'); }
{ const r = S({ sDate: '2026-12-01', sTime: '10:00', eDate: '2026-12-09', eTime: '10:00' }); eq(r.weeks, 1, 'weeks'); eq(r.wholeDays, 8, 'days'); }
{ const r = S({ sDate: '2026-11-17', sTime: '10:00', eDate: '2026-11-18', eTime: '18:00', places: 4 }); eq(r.decimalDays, '1.3333', 'places 4'); eq(r.decimalDaysExact, '1.33333333', 'exact decimal days'); }
ok(H.TZ_LIST.filter((z) => z[0]).every((z) => H.validTz(z[0])), 'every listed timezone is valid in this runtime');
eq(H.civilFromDays(H.daysFromCivil(2026, 12, 2)).d, 2, 'civil round trip'); eq(H.weekdayName(H.daysFromCivil(2026, 12, 2)), 'Wednesday', 'weekday 2 Dec 2026'); eq(H.weekdayName(0), 'Thursday', '1970-01-01 was a Thursday'); eq(H.fmtDate(H.daysFromCivil(2000, 2, 29)), '2000-02-29', 'fmtDate');
const pg = path.join(__dirname, '../calculators/hours-between-dates-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8'), vis = h.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>Hours Between Two Dates Calculator/.test(h), 'page title'); ok(['ns-sdate', 'ns-edate', 'ns-start', 'ns-end', 'ns-tz', 'ns-tz2', 'ns-fold', 'ns-fmt', 'ns-places'].every((id) => h.indexOf('id="' + id + '"') > 0), 'inputs present'); ok(h.indexOf('solveDates') > 0, 'engine inlined');
  ok(vis.indexOf('24 + 8 = 32.00 hours') > 0 && vis.indexOf('47 hours') > 0 && vis.indexOf('49 hours') > 0 && vis.indexOf('10 hours 15 minutes') > 0, 'examples calculated by the engine'); ok(!/undefined|NaN|\[object Object\]/.test(vis), 'no undefined or NaN in page text'); ok((h.match(/<h1/g) || []).length === 1, 'one h1');
  require('../tools/hours_modes.js').LIST.forEach((m) => ok((h.indexOf('<a class="chip' + (m[0] === 'dates' ? ' on' : '') + '" href="../' + m[1] + '/"') > 0) === m[4], 'mode strip link for Mode ' + m[2] + ' matches its built flag'));
} else bad('built page missing: run node tools/dates_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
