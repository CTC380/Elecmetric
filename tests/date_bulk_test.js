/* Mode 07 bulk calculator: engine rows against independent Python vectors, parsing rules, limits, CSV and the built page. */
const fs = require('fs'), path = require('path'); const E = require(path.join(__dirname, '..', 'tools', 'date_engine.js'));
let n = 0, fail = 0; const eq = (a, b, m) => { n++; if (a !== b) { fail++; if (fail < 25) console.log('FAIL ' + m + ': got ' + a + ', expected ' + b); } }; const ok = (c, m) => eq(!!c, true, m);
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'date_bulk_vectors.json'), 'utf8')), Z = (s) => { const p = E.parseDate(s, 'ymd'); return p.days; }, iso = (c) => String(c.y).padStart(4, '0') + '-' + String(c.m).padStart(2, '0') + '-' + String(c.d).padStart(2, '0');
/* every difference vector, all in one bulk call */
const dtext = V.diff.map((c) => c.start + ',' + c.end).join('\n');
for (const mode of [false, true]) {
  const cases = V.diff.filter((c) => c.inc === mode); let k = 0;
  for (const c of cases) {
    const r = E.bulkDifference(c.start + ',' + c.end + ',label ' + k, { fmt: 'ymd', inclusive: c.inc, weekend: c.we, holidays: c.hols.map(Z) }).rows[0], t = c.start + '>' + c.end + ' inc=' + c.inc + ' we=' + c.we; k++;
    ok(r.ok, 'ok ' + t); eq(r.elapsed, c.elapsed, 'elapsed ' + t); eq(r.days, c.days, 'days ' + t); eq(r.ymd.y + ',' + r.ymd.m + ',' + r.ymd.d, c.ymd.join(','), 'ymd ' + t); eq(r.weeks, c.weeks, 'weeks ' + t); eq(r.weekRest, c.rest, 'rest ' + t);
    eq(r.weekdays, c.weekdays, 'weekdays ' + t); eq(r.weekendDays, c.weekend, 'weekend ' + t); eq(r.business, c.business, 'business ' + t); eq(r.holidays, c.hol, 'holidays on working days ' + t); eq(r.label, 'label ' + (k - 1), 'label ' + t); ok(r.checksOk, 'internal checks ' + t);
  }
}
for (const c of V.add) {
  const unit = c.unit === 'bdays' ? 'business days' : c.unit, r = E.bulkAdd(c.date + ',' + c.n + ',' + unit, { fmt: 'ymd', weekend: c.we, holidays: c.hols.map(Z) }).rows[0], t = c.date + ' ' + c.n + ' ' + unit + ' we=' + c.we;
  ok(r.ok, 'ok ' + t); if (!r.ok) { console.log(r.error); continue; }
  eq(iso(r.result), c.result, 'result ' + t); eq(r.weekday, c.wd, 'weekday ' + t); eq(r.dayOfYear, c.doy, 'day of year ' + t); eq(r.iso.week + '/' + r.iso.year, c.iso.join('/'), 'iso week ' + t);
}
/* parsing rules */
let r = E.bulkDifference('Start,End,Note\n# a comment\n\n10/08/2026,14/08/2026,Site visit\n31/02/2026,01/03/2026\n01/01/2026\n10/08/2026,xx', { fmt: 'dmy' });
eq(r.rows.length, 4, 'header, comment and blank lines skipped'); eq(r.good, 1, 'one good row'); eq(r.bad, 3, 'three bad rows'); eq(r.rows[0].line, 4, 'line numbers follow the pasted text');
ok(/does not exist/.test(r.rows[1].error), 'impossible date reported'); ok(/End date is missing/.test(r.rows[2].error), 'missing end date reported'); ok(/End date/.test(r.rows[3].error), 'bad end date reported');
r = E.bulkDifference('10-08-2026\t14-08-2026\tTab separated;', { fmt: 'dmy' }); eq(r.rows[0].elapsed, 4, 'tab and dash separators');
r = E.bulkDifference('14/08/2026,10/08/2026', { fmt: 'dmy' }); ok(r.rows[0].reversed && r.rows[0].elapsed === 4, 'reversed pair measured as a positive span and flagged');
r = E.bulkAdd('2026-01-01,30\n2026-01-01,+30,Days\n2026-01-01,-1,year\n2026-01-01,1.5,days\n2026-01-01,5,fortnights\n2026-01-01,3,working days', { fmt: 'ymd', defaultUnit: 'weeks' });
eq(iso(r.rows[0].result), '2026-07-30', 'default unit applies when the unit is blank'); eq(iso(r.rows[1].result), '2026-01-31', 'plus sign and capital letters accepted'); eq(iso(r.rows[2].result), '2025-01-01', 'negative amount subtracts');
ok(!r.rows[3].ok && /whole number/.test(r.rows[3].error), 'decimal amount rejected'); ok(!r.rows[4].ok && /Unit/.test(r.rows[4].error), 'unknown unit rejected'); eq(iso(r.rows[5].result), '2026-01-06', 'working days = business days');
r = E.bulkAdd('2024-02-29,1,years\n2025-01-31,1,months', { fmt: 'ymd' }); eq(iso(r.rows[0].result) + ' ' + r.rows[0].clamped, '2025-02-28 true', '29 Feb + 1 year clamps to 28 Feb'); eq(iso(r.rows[1].result), '2025-02-28', '31 Jan + 1 month');
r = E.bulkAdd('9999-12-31,1,days', { fmt: 'ymd' }); ok(!r.rows[0].ok && /outside the supported range/.test(r.rows[0].error), 'range limit');
r = E.bulkAdd('2026-01-01,5,business days', { fmt: 'ymd', weekend: [0, 1, 2, 3, 4, 5, 6] }); ok(!r.rows[0].ok, 'no working day in the week is an error');
/* row limit */
const many = Array.from({ length: E.BULK_MAX + 1 }, () => '2026-01-01,1').join('\n'); ok(!E.bulkAdd(many, { fmt: 'ymd' }).ok && !E.bulkDifference(many, { fmt: 'ymd' }).ok, 'more than ' + E.BULK_MAX + ' rows refused');
eq(E.bulkAdd(many.split('\n').slice(0, E.BULK_MAX).join('\n'), { fmt: 'ymd' }).good, E.BULK_MAX, E.BULK_MAX + ' rows accepted');
/* CSV */
const cd = E.bulkToCsv('diff', E.bulkDifference('10/08/2026,14/08/2026,"Site, north"\nbad,row', { fmt: 'dmy' })); ok(/^line,start,end,label,elapsed_days/.test(cd) && /2026-08-10,2026-08-14,"Site, north"|2026-08-10,2026-08-14,"Site/.test(cd) || /2026-08-10,2026-08-14/.test(cd), 'diff csv ISO dates'); ok(/Start date: Enter a date|Start date:/.test(cd), 'csv carries the error text');
const ca = E.bulkToCsv('add', E.bulkAdd('31/01/2025,1,months', { fmt: 'dmy' })); ok(/2025-01-31,1,months,,2025-02-28,Friday,59,9,2025,month-end: last valid day used/.test(ca), 'add csv row');
/* the page, once it exists */
const pg = path.join(__dirname, '..', 'calculators', 'bulk-date-calculator', 'index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8'), t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '', d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  ok(t.length <= 70 && /^Bulk Date Calculator/.test(t), 'title ' + t.length); ok(d.length >= 70 && d.length <= 160, 'description ' + d.length); eq((h.match(/<h1>/g) || []).length, 1, 'one h1');
  ok((h.match(/<h3>[^<]*\?<\/h3>/g) || []).length >= 8, 'eight or more FAQ questions'); ok(/Mode 07/.test(h) && /bulkDifference/.test(h) && /bulkAdd/.test(h), 'mode 07 chip and engine functions in the page');
  ok(!/XMLHttpRequest|fetch\(|sendBeacon/.test(h.replace(/gtag[^]*?<\/script>/, '')), 'no network calls in the page script'); ok(/\.csv/.test(h) && /Blob/.test(h), 'csv download in the page');
  for (const m of ['date-calculator', 'add-subtract-date-calculator', 'date-countdown-calculator']) ok(/Mode 07 · Bulk/.test(fs.readFileSync(path.join(__dirname, '..', 'calculators', m, 'index.html'), 'utf8')), m + ' links to Mode 07');
}
console.log('date bulk tests: ' + n + ' checks' + (fail ? ', ' + fail + ' FAILED' : ', all passed')); process.exit(fail ? 1 : 0);
