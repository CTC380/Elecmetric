/* Tests for the Time Card Calculator, Mode 06 (Timesheet Report & Export): independent vectors for the whole timesheet (gen_timecard6_vectors.py), the report tables, CSV rules
   (quotes, CRLF, formula-injection guard), file names, the hand-written ZIP/XLSX writer (also read back by openpyxl in tests/timecard6_xlsx_check.py), and the built page. */
const TC = require('../tools/timecard_engine.js'), T6 = require('../tools/timecard6_engine.js'), X = require('../tools/timecard6_export.js'), DT = require('../tools/date_engine.js'), V = require('./timecard6_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
const S = (a, b) => ({ in: a, out: b }), B = (type, min, e) => Object.assign({ type, min: String(min) }, e || {}), off = { shifts: [S('', '')], breaks: [] };
const mon = DT.toDays(2026, 12, 7);
/* the week used in the earlier modes: 5 x (09:00-18:00, 30 unpaid lunch, two 15 paid rests) + Saturday split shift */
const wk = [0, 1, 2, 3, 4].map(() => ({ shifts: [S('09:00', '18:00')], breaks: [B('ul', 30), B('pr', 15), B('pr', 15)] })).concat([{ shifts: [S('08:00', '12:00'), S('14:00', '18:00')], breaks: [] }, off]);
{ const m = T6.computeTimesheet({ start: mon, days: wk, wkStart: 1, method: 'weekly', weeklyOT: '40', rate: '500', mult: '1.5', dtMult: '2' }), t = m.totals;
  ok(m.errors.length === 0 && t.net === 3030 && t.elapsed === 3180 && t.brkDeducted === 150 && t.brkPaid === 150 && t.reg === 2400 && t.ot === 630 && t.dt === 0, 'the Mode 03 week: 50:30 net, 40:00 regular, 10:30 overtime: ' + JSON.stringify(t));
  ok(m.pay.regCents === 2000000n && m.pay.otCents === 787500n && m.pay.totalCents === 2787500n && m.pay.perWeek.length === 1, 'pay 20,000 + 7,875 = 27,875'); ok(m.groups.length === 1 && m.groups[0].totals.net === 3030, 'one workweek');
  /* tables */
  const ctx = { start: mon, n: 7, rate: '500', mult: '1.5', dtMult: '2' }, tb = X.buildTables(m, { company: 'Acme, Inc.', name: 'A. Kumar', id: 'E7', remarks: 'ok', currency: 'INR', timeStyle: '24' }, ctx);
  eq(Object.keys(tb), ['summary', 'daily', 'weeks', 'overtime', 'pay'], 'five tables'); ok(tb.daily.rows.length === 8 && tb.daily.header.length === tb.daily.rows[0].length && tb.daily.rows.every((r) => r.length === tb.daily.header.length), 'daily: 7 days + total, rows as wide as the header');
  ok(tb.weeks.rows.every((r) => r.length === tb.weeks.header.length) && tb.overtime.rows.every((r) => r.length === tb.overtime.header.length) && tb.pay.rows.every((r) => r.length === tb.pay.header.length) && tb.summary.rows.every((r) => r.length === 2), 'every row as wide as its header');
  eq(tb.daily.rows[0].slice(0, 5), ['2026-12-07', 'Monday', { n: '1' }, '09:00-18:00', '9:00'], 'first daily row'); eq(tb.daily.rows[5].slice(0, 4), ['2026-12-12', 'Saturday', { n: '1' }, '08:00-12:00; 14:00-18:00'], 'split shift in one cell'); eq(tb.daily.rows[6][14], 'No entry', 'empty day');
  eq(tb.daily.rows[7].slice(0, 1).concat(tb.daily.rows[7][8], tb.daily.rows[7][10]), ['Total', '50:30', { n: '3030' }], 'daily total row'); eq(tb.pay.rows.map((r) => r[0]).slice(0, 3), ['Regular pay', 'Overtime pay', 'Double-time pay'], 'pay rows'); eq(tb.pay.rows[3].slice(1), [{ n: '50.50' }, { n: '500' }, null, { n: '27875.00' }], 'gross row');
  eq(tb.overtime.rows[7].slice(3), [{ n: '3030' }, { n: '2400' }, { n: '0' }, { n: '630' }, { n: '0' }, { n: '0' }, { n: '630' }, { n: '0' }], 'overtime total row (the weekly rule made all of it)');
  /* CSV */
  const csv = X.toCSV(tb.pay); ok(csv.endsWith('\r\n') && csv.split('\r\n').length === 6 && csv.startsWith('Item,Hours (decimal),Hourly rate,Multiplier,Amount\r\nRegular pay,40.00,500,1,20000.00\r\n'), 'pay CSV: CRLF, plain numbers: ' + JSON.stringify(csv.slice(0, 120)));
  ok(X.toCSV(tb.summary).indexOf('Company,"Acme, Inc."\r\n') > 0, 'a comma is quoted'); ok(!X.toCSV(tb.daily).startsWith('\uFEFF'), 'no byte-order mark in the CSV'); }
ok(X.csvCell('say "hi"') === '"say ""hi"""' && X.csvCell('a\nb') === '"a\nb"' && X.csvCell(null) === '' && X.csvCell({ n: '8.50' }) === '8.50' && X.csvCell('plain') === 'plain', 'CSV quoting');
ok(X.csvCell('=1+1') === "'=1+1" && X.csvCell('+SUM(A1)') === "'+SUM(A1)" && X.csvCell('-2+3') === "'-2+3" && X.csvCell('@x') === "'@x" && X.csvCell('\tx') === "'\tx" && X.csvCell('\rx') === '"\'\rx"' && X.csvCell('a=b') === 'a=b', 'formula-injection guard on text');
ok(X.csvCell({ n: '-5.00' }) === '-5.00', 'a negative number is a number, not text');
eq([X.safeName(['Acme Co.', 'A/B', '2026-12-07']), X.safeName(['', null]), X.safeName(['../../etc/passwd']), X.safeName(['\u0928\u092e\u0938\u094d\u0924\u0947']), X.safeName(['x'.repeat(200)]).length], ['Acme-Co._A-B_2026-12-07', 'timesheet', 'etc-passwd', 'timesheet', 80], 'file names are safe');
eq([X.money(0n), X.money(5n), X.money(2787500n), X.money(-250n), X.money(123456789n)], ['0.00', '0.05', '27875.00', '-2.50', '1234567.89'], 'money as plain decimal text');
eq([X.colName(0), X.colName(25), X.colName(26), X.colName(701), X.colName(702)], ['A', 'Z', 'AA', 'ZZ', 'AAA'], 'spreadsheet column names');
ok(X.crc32(new Uint8Array(Buffer.from('123456789'))) === 0xCBF43926 && X.crc32(new Uint8Array(0)) === 0, 'CRC-32 of "123456789" is CBF43926');
/* xlsx file structure */
{ const m = T6.computeTimesheet({ start: mon, days: wk, wkStart: 1, method: 'weekly', weeklyOT: '40', rate: '500' }), tb = X.buildTables(m, { company: '<&"x">', name: 'N\u0001\u0002', id: '', remarks: '', currency: '' }, { start: mon, n: 7, rate: '500', mult: '1.5', dtMult: '2' });
  const z = X.toXLSX([tb.summary, tb.daily, tb.weeks, tb.overtime, tb.pay]); ok(z[0] === 0x50 && z[1] === 0x4b && z.length > 3000, 'a zip'); const txt = Buffer.from(z).toString('latin1'); ok(txt.indexOf('[Content_Types].xml') >= 0 && txt.indexOf('xl/worksheets/sheet5.xml') >= 0 && txt.indexOf('xl/workbook.xml') >= 0, 'expected parts');
  ok(txt.indexOf('&lt;&amp;&quot;x&quot;&gt;') >= 0, 'XML special characters escaped (control characters are checked by the python reader)'); fs.mkdirSync(path.join(__dirname, '_out'), { recursive: true }); fs.writeFileSync(path.join(__dirname, '_out', 'escape.xlsx'), z); }
/* messages and settings */
{ const E = (o) => T6.computeTimesheet(Object.assign({ start: mon, days: wk, wkStart: 1, method: 'weekly', weeklyOT: '40' }, o)).errors.length;
  ok(E({ method: 'weekly', weeklyOT: '' }) === 1 && E({ method: 'combined', dailyOT: '10', dailyDT: '8' }) === 1 && E({ method: 'none' }) === 0 && E({ method: 'none', weeklyOT: '' }) === 0 && E({ rate: 'x' }) === 1 && E({ rate: '500', mult: '0.5' }) === 1 && E({ rate: '500', mult: '2', dtMult: '1.5' }) === 1 && E({ rate: '' }) === 0, 'settings errors; no rate is fine; no overtime needs no threshold'); ok(T6.computeTimesheet({ start: mon, days: wk, wkStart: 1, method: 'none' }).totals.ot === 0 && T6.computeTimesheet({ start: mon, days: wk, wkStart: 1, method: 'none' }).totals.reg === 3030, 'method none: all regular'); ok(T6.computeTimesheet({ start: mon, days: wk, wkStart: 1, method: 'none' }).pay === null, 'no rate, no pay'); }
/* random timesheets vs the independent oracle, and the exported tables */
let written = 0;
for (const [i, c] of V.cases.entries()) {
  const inp = { start: c.start, days: c.days.map((d) => ({ shifts: d.shifts.map((s) => S(s[0], s[1])), breaks: d.breaks })), wkStart: c.wk, roundStep: c.step, roundMode: c.mode, method: c.method, dailyOT: c.dO, dailyDT: c.dD, weeklyOT: c.wO, weeklyDT: c.wD, rate: c.rate, mult: c.m1, dtMult: c.m2 }, m = T6.computeTimesheet(inp), e = c.expect;
  ok(m.errors.length === 0, 'case ' + i + ' errors ' + JSON.stringify(m.errors)); eq(m.days.map((d) => d.status === 'ok' || d.status === 'partial' ? d.net : 0), e.nets, 'case ' + i + ' net'); eq(m.days.map((d) => ({ reg: d.reg, ot: d.ot, dt: d.dt, dailyOT: d.dailyOT, dailyDT: d.dailyDT, weeklyOT: d.weeklyOT, weeklyDT: d.weeklyDT })), e.perDay, 'case ' + i + ' tiers');
  eq(m.groups.map((g) => ({ from: g.from, count: g.count, net: g.totals.net, reg: g.totals.reg, ot: g.totals.ot, dt: g.totals.dt })), e.weeks, 'case ' + i + ' workweeks'); eq(['reg', 'ot', 'dt', 'dailyOT', 'dailyDT', 'weeklyOT', 'weeklyDT'].map((f) => m.totals[f]), ['reg', 'ot', 'dt', 'dailyOT', 'dailyDT', 'weeklyOT', 'weeklyDT'].map((f) => e.tot[f]), 'case ' + i + ' totals');
  ok(m.totals.reg + m.totals.ot + m.totals.dt === m.totals.net, 'case ' + i + ' regular + overtime + double-time = net'); const bt = {}; m.byType.forEach((b) => { if (b.min) bt[b.key] = b.min; }); eq(Object.keys(bt).sort().map((k) => [k, bt[k]]), Object.keys(e.byType).sort().map((k) => [k, e.byType[k]]), 'case ' + i + ' breaks by type');
  if (e.pay === null) ok(m.pay === null, 'case ' + i + ' no rate, no pay'); else { ok(Number(m.pay.regCents) === e.pay.reg && Number(m.pay.otCents) === e.pay.ot && Number(m.pay.dtCents) === e.pay.dt && Number(m.pay.totalCents) === e.pay.total, 'case ' + i + ' pay'); eq(m.pay.perWeek.map((w) => [Number(w.regCents), Number(w.otCents), Number(w.dtCents)]), e.pay.weeks, 'case ' + i + ' pay per workweek'); }
  const tb = X.buildTables(m, { company: 'C' + i, name: 'N', id: String(i), remarks: '', currency: 'INR', timeStyle: i % 2 ? '12' : '24' }, { start: c.start, n: c.days.length, rate: c.rate, mult: c.m1, dtMult: c.m2 });
  ok(tb.daily.rows.length === c.days.length + 1 && tb.weeks.rows.length === m.groups.length + 1 && tb.overtime.rows.length === c.days.length + 1, 'case ' + i + ' table sizes'); ok(tb.daily.rows.every((r) => r.length === tb.daily.header.length) && tb.weeks.rows.every((r) => r.length === tb.weeks.header.length), 'case ' + i + ' row widths');
  if (i < 60) { fs.writeFileSync(path.join(__dirname, '_out', 'case_' + i + '.xlsx'), X.toXLSX([tb.summary, tb.daily, tb.weeks, tb.overtime, tb.pay])); fs.writeFileSync(path.join(__dirname, '_out', 'case_' + i + '_daily.csv'), X.toCSV(tb.daily)); fs.writeFileSync(path.join(__dirname, '_out', 'case_' + i + '_weeks.csv'), X.toCSV(tb.weeks)); written++; }
}
ok(written === 60, 'wrote 60 sample workbooks for the python reader');
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'timesheet-report-export', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const dsc = /name="description" content="([^"]*)"/.exec(html); ok(dsc && dsc[1].length >= 50 && dsc[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['tc-company', 'tc-name', 'tc-eid', 'tc-notes', 'tc-ptype', 'tc-start', 'tc-end', 'tc-wkstart', 'tc-datefmt', 'tc-timefmt', 'tc-nshifts', 'tc-nbreaks', 'tc-round', 'tc-rmode', 'tc-days', 'tc-method', 'tc-dot', 'tc-ddt', 'tc-wot', 'tc-wdt', 'tc-mult', 'tc-dtmult', 'tc-rate', 'tc-cur', 'tc-msg', 'tc-head', 'tc-out', 'tc-daily', 'tc-weeks', 'tc-payout', 'tc-steps', 'tc-note2', 'tc-sv-name', 'tc-sv-list', 'tc-sv-msg'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ['csv-daily', 'csv-weeks', 'csv-overtime', 'csv-pay', 'xlsx', 'print', 'save', 'open', 'delete', 'clearsaved'].forEach((a) => ok(html.indexOf('data-act="' + a + '"') >= 0, 'button ' + a));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 06 · Report &amp; Export/.test(html) && !/chip soon/.test(html) && /href="\.\.\/pay-calculator-by-hours\/">Mode 05/.test(html), 'mode strip: all six are links, none is "coming"');
  ok(/localStorage/.test(html) && /elecmetric\.timesheets\.v1/.test(html), 'saving uses localStorage under a versioned key'); ok(!/sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|fetch\(|sendBeacon/.test(txt + (html.match(/<script>[\s\S]*?<\/script>/g) || []).filter((s) => /TC6/.test(s)).join('')), 'no network or other storage in the page code');
  ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq'); ok(/not a payroll or tax calculator/i.test(txt), 'says it is not payroll or tax');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('time card Mode 06: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
