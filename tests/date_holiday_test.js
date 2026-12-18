/* Tests for Mode 05 (holiday calendars): presets, yearSummary against tests/date_holiday_vectors.json (independent: Python datetime/calendar),
   CSV export and re-import, and the built page. */
const E = require('../tools/date_engine.js'), V = require('./date_holiday_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const Z = (s) => { const [y, m, d] = s.split('-').map(Number); return E.toDays(y, m, d); };
for (const c of V.cases) {
  const s = E.yearSummary(c.year, c.weekend, c.hols.map(Z));
  s.months.forEach((m, i) => { const w = c.months[i], tag = c.year + '-' + (i + 1) + ' wk=' + c.weekend;
    eq(m.days, w[0], 'days ' + tag); eq(m.weekend, w[1], 'weekend days ' + tag); eq(m.holidays, w[2], 'holidays on working days ' + tag); eq(m.holidaysOnWeekend, w[3], 'holidays on weekend ' + tag); eq(m.working, w[4], 'working ' + tag); });
  eq(s.total.working, c.months.reduce((q, m) => q + m[4], 0), 'year working ' + c.year);
  const a = Z(c.year + '-01-01'), b = Z(c.year + '-12-31'), hs = E.holSet(c.hols.map(Z));
  eq(E.workingIn(a, b, s.weekend, hs), s.total.working, 'arithmetic vs summary ' + c.year); eq(E.workingLoop(a, b, s.weekend, hs), s.total.working, 'loop vs summary ' + c.year);
}
/* presets: transcription checks */
const P = E.PRESETS;
for (const k of Object.keys(P)) {
  const p = P[k]; eq(p.items.length, /outside/.test(k) ? 14 : 17, k + (/outside/.test(k) ? ' has the 14 compulsory holidays' : ' has 17 gazetted holidays')); ok(p.source && p.jurisdiction && p.year && p.label, k + ' names source, jurisdiction and year');
  let dates = {}; p.items.forEach(([d, name, wd]) => { eq(E.WN[E.weekday(Z(d))], wd, k + ' weekday printed in the memorandum for ' + d + ' ' + name); ok(d.slice(0, 4) === String(p.year), k + ' date in its year ' + d); dates[d] = 1; });
  ok(p.items.every((it, i, a) => i === 0 || a[i - 1][0] <= it[0]), k + ' in date order');
}
eq(E.yearSummary(2027, [0, 6], P['in-central-2027'].items.map((i) => Z(i[0]))).total.working, 250, '2027 working days with the Delhi list');
eq(E.yearSummary(2027, [0, 6], P['in-central-2027'].items.map((i) => Z(i[0]))).total.holidays, 11, '2027 holidays on working days');
eq(E.yearSummary(2026, [0, 6], P['in-central-2026'].items.map((i) => Z(i[0]))).total.working, 247, '2026 working days with the Delhi list (261 weekdays minus 14)');
eq(P['in-central-2027'].items.filter((i) => i[0] === '2027-08-15').length, 2, 'two holidays share 15 August 2027');
/* DoPT O.M. dated 22 May 2026 moved Id-ul-Zuha from 27 May to 28 May 2026 (Delhi / New Delhi) */
eq(P['in-central-2026'].items.filter((i) => i[1].indexOf('Bakrid') >= 0).map((i) => i[0]).join(), '2026-05-28', 'Id-ul-Zuha 2026 is 28 May (amended by the O.M. of 22 May 2026)');
/* the outside-Delhi lists are the 17 minus Holi, Ram Navami and Janmashtami (the three optional occasions that Annexure-I also dates) */
for (const y of [2026, 2027]) { const d = P['in-central-' + y].items.filter((i) => !/Holi|Ram Navami|Janmashtami/.test(i[1])), o = P['in-central-outside-' + y].items; eq(JSON.stringify(o), JSON.stringify(d), 'outside-Delhi ' + y + ' = Delhi list without the three optional festivals'); }
/* fixed national holidays */
for (const y of [1, 1999, 2026, 2100, 9999]) { const it = E.nationalIndia(y).items; eq(it.length, 3, 'national ' + y); eq(it.map((x) => x[0].slice(4)).join(','), '-01-26,-08-15,-10-02', 'national dates ' + y); ok(!!E.parseDate(it[0][0], 'ymd').ok, 'national date parses ' + y); }
/* CSV export then import round trip */
const items = [{ d: '2027-08-15', n: 'Independence Day', on: true }, { d: '2027-12-25', n: 'Christmas, Day', on: false }, { d: '2027-01-26', n: '', on: true }];
const csv = E.holidaysToCsv(items); ok(/^date,name,included\r\n/.test(csv), 'csv header');
const hp = E.parseHolidays(csv, 'dmy'); eq(hp.holidays.length, 3, 'csv re-import count'); eq(hp.errors.length, 0, 'csv re-import errors');
eq(hp.holidays.map((h) => h.days).sort().join(','), items.map((x) => Z(x.d)).sort().join(','), 'csv re-import dates');
/* the old address is now a redirect stub to the Holiday Calendar Manager (consolidated in v1.99.167) */
const pg = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'holiday-calendar-calculator', 'index.html'), 'utf8');
ok(/data-redirect="holiday-calendar"/.test(pg) && /name="robots" content="noindex"/.test(pg) && /rel="canonical" href="..\/holiday-calendar\/"/.test(pg), 'holiday-calendar-calculator is a noindex redirect stub to holiday-calendar');
ok(fs.existsSync(path.join(__dirname, '..', 'calculators', 'holiday-calendar', 'index.html')), 'redirect target exists');
for (const m of ['date-countdown-calculator']) { const q = fs.readFileSync(path.join(__dirname, '..', 'calculators', m, 'index.html'), 'utf8'); ok(/id="d-calsel"/.test(q) && /elecmetric\.holidayCalendars\.v1/.test(q), m + ' can load saved calendars'); }
console.log('date holiday tests: ' + n + ' checks' + (fail ? ', ' + fail + ' FAILED' : ', all passed')); process.exit(fail ? 1 : 0);
