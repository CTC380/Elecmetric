/* Batch checker, CSV and ICS export tests. Weekday reference: JavaScript Date (UTC), independent of the engine. */
const B = require('../tools/batch_core.js'), N = require('../tools/names_core.js');
let n = 0, bad = 0;
function chk(c, msg) { n++; if (!c) { bad++; console.log('FAIL', msg); } }
const EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function ref(y, m, d) { const t = new Date(Date.UTC(2000, m - 1, d)); t.setUTCFullYear(y); return t; }
/* CEO register (CEO document section 10 and 12) */
const reg = [['15/08/1947', 'Friday', 227], ['26/01/1950', 'Thursday', 26], ['01/01/2000', 'Saturday', 1], ['15/08/2026', 'Saturday', 227], ['29/02/2000', 'Tuesday', 60], ['01/03/2000', 'Wednesday', 61], ['01/01/2024', 'Monday', 1], ['29/02/2024', 'Thursday', 60], ['11/11/2026', 'Wednesday', 315], ['31/12/2026', 'Thursday', 365]];
let res = B.compute(B.parseText(reg.map(r => r[0]).join('\n'), 'dmy', false).rows, 'g');
reg.forEach((r, i) => { chk(!res[i].error && EN[res[i].weekday] === r[1] && res[i].doy === r[2], 'register ' + r[0]); });
/* parsing */
const P = (s, f) => B.parseCell(s, f || 'dmy'), eq = (a, y, m, d) => a && a.y === y && a.m === m && a.d === d;
chk(eq(P('15/08/1947'), 1947, 8, 15) && eq(P('15-8-1947'), 1947, 8, 15) && eq(P('15.08.1947'), 1947, 8, 15), 'dmy separators');
chk(eq(P('08/15/1947', 'mdy'), 1947, 8, 15), 'mdy');
chk(eq(P('1947-08-15'), 1947, 8, 15) && eq(P('1947/8/5', 'mdy'), 1947, 8, 5), 'iso year-first');
chk(eq(P('15 Aug 1947'), 1947, 8, 15) && eq(P('15 August 1947'), 1947, 8, 15) && eq(P('August 15, 1947'), 1947, 8, 15) && eq(P('Aug 15 1947'), 1947, 8, 15) && eq(P('15th Sept 1947'), 1947, 9, 15), 'month names');
chk(P('15/08/47') === null && P('hello') === null && P('') === null && P('15 Foo 1947') === null && P('Augustus 15 1947') === null, 'rejects');
chk(eq(P('03/04/2020'), 2020, 4, 3) && eq(P('03/04/2020', 'mdy'), 2020, 3, 4), 'dmy vs mdy ambiguity follows the chosen format');
/* text splitting */
let t = B.parseText('Date,Note\n15/08/1947,Independence\n"x",26/01/1950\n\nbad line', 'dmy', true);
chk(t.rows.length === 3 && t.rows[0].d === 15 && t.rows[1].y === 1950 && t.rows[2].error, 'header + csv cells + blank lines');
t = B.parseText('15/08/1947, 26/01/1950; 01/01/2000', 'dmy', false); chk(t.rows.length === 3 && t.rows[2].y === 2000, 'single line list');
t = B.parseText('15/08/1947\r\n26/01/1950\r\n', 'dmy', false); chk(t.rows.length === 2, 'CRLF');
let big = []; for (let i = 0; i < B.MAXROWS + 10; i++) big.push('01/01/2000'); t = B.parseText(big.join('\n'), 'dmy', false); chk(t.rows.length === B.MAXROWS && t.truncated && t.total === B.MAXROWS + 10, 'row cap');
/* invalid dates keep their message and never throw */
res = B.compute(B.parseText('31/02/2026\n29/02/1900\n29/02/2000\n00/01/2000\n01/13/2000\n01/01/0000', 'dmy', false).rows, 'g');
chk(res[0].error && res[1].error && !res[2].error && res[3].error && res[4].error && res[5].error, 'invalid dates');
/* every day of selected years against the Date reference */
let cnt = 0;
for (const y of [1, 1582, 1600, 1752, 1900, 1999, 2000, 2024, 2026, 2100, 2400, 9999]) {
  const lines = []; for (let m = 1; m <= 12; m++) for (let d = 1; d <= 31; d++) { const t0 = ref(y, m, d); if (t0.getUTCMonth() === m - 1) lines.push(('0' + d).slice(-2) + '/' + ('0' + m).slice(-2) + '/' + ('000' + y).slice(-4)); }
  const out = B.compute(B.parseText(lines.join('\n'), 'dmy', false).rows, 'g');
  out.forEach((r, i) => { const p = lines[i].split('/').map(Number), t0 = ref(p[2], p[1], p[0]); cnt++; chk(!r.error && r.weekday === t0.getUTCDay() && r.doy === Math.round((t0 - ref(p[2], 1, 1)) / 864e5) + 1, 'day ' + lines[i]); });
}
/* sorting */
res = B.compute(B.parseText('15/08/2026\nnope\n01/01/2000\n15/08/1947', 'dmy', false).rows, 'g');
chk(B.sortRows(res, 'asc').map(r => r.n).join() === '4,3,1,2', 'sort asc, errors last');
chk(B.sortRows(res, 'desc').map(r => r.n).join() === '1,3,4,2', 'sort desc');
chk(B.sortRows(res, 'input').map(r => r.n).join() === '1,3,4,2' || B.sortRows(res, 'input')[B.sortRows(res, 'input').length - 1].error, 'input order keeps errors last');
/* Julian */
res = B.compute(B.parseText('04/10/1582\n15/10/1582', 'dmy', false).rows, 'j'); chk(EN[res[0].weekday] === 'Thursday' && res[0].isoWeek === null && res[1].usWeek === null, 'julian: Thursday, no ISO/US week');
/* CSV */
let csv = B.toCsv(B.compute(B.parseText('15/08/1947\nx', 'dmy', false).rows, 'g'), 'en');
chk(csv.charCodeAt(0) === 0xfeff && csv.indexOf('\r\n') > 0 && /1947-08-15,Friday,5,227,138,33,1947,33,No,Q3,3rd Friday,OK/.test(csv), 'csv row');
chk(B.csvCell('=1+1') === "'=1+1" && B.csvCell('+cmd') === "'+cmd" && B.csvCell('-1') === "'-1" && B.csvCell('@x') === "'@x" && B.csvCell('a,b') === '"a,b"' && B.csvCell('say "hi"') === '"say ""hi"""', 'csv escaping and formula safety');
csv = B.toCsv(B.compute(B.parseText('=HYPERLINK("x")', 'dmy', false).rows, 'g'), 'en'); chk(csv.indexOf("\"'=HYPERLINK") > 0, 'formula in input is neutralised');
csv = B.toCsv(B.compute(B.parseText('15/08/1947', 'dmy', false).rows, 'g'), 'hi'); chk(csv.indexOf('शुक्रवार') > 0, 'csv localised weekday');
/* monthly exports */
const mr = B.monthRows(2026, 2, 'en'); chk(mr.length === 28 && mr[0].weekday === 0 && mr[0].isoWeek === 5 && mr[27].d === 28, 'month rows Feb 2026');
chk(B.monthRows(2024, 2, 'en').length === 29, 'Feb 2024 has 29');
const mc = B.monthCsv(2026, 12, 'en').split('\r\n'); chk(mc.length === 33 && /2026-12-31,Thursday,4,53,2026,/.test(mc[31]), 'month csv Dec 2026');
const now = new Date(Date.UTC(2026, 11, 14, 4, 0, 0));
['all', 'weekends', 'weeks'].forEach(sc => ['en', 'hi', 'ar', 'ja', 'ru'].forEach(lg => {
  [[2026, 2], [2024, 2], [2026, 12], [2025, 12], [1, 1], [9999, 12]].forEach(([y, m]) => {
    const s = B.monthIcs(y, m, sc, lg, now), L = s.split('\r\n');
    chk(s.endsWith('\r\n') && L[0] === 'BEGIN:VCALENDAR' && L[L.length - 2] === 'END:VCALENDAR', 'ics frame');
    chk(L.every(l => Buffer.byteLength(l, 'utf8') <= 75), 'ics line length ' + sc + lg + y + m);
    const unf = s.replace(/\r\n /g, ''), ev = (unf.match(/BEGIN:VEVENT/g) || []).length, dim = B.monthRows(y, m).length, we = B.monthRows(y, m).filter(r => r.weekend).length, wk = B.monthRows(y, m).filter(r => r.isoWeekday === 1 || r.d === 1).length;
    chk(ev === (sc === 'all' ? dim : sc === 'weekends' ? we : wk) && ev === (unf.match(/END:VEVENT/g) || []).length, 'ics event count ' + sc + y + m + ' ' + ev);
    chk((unf.match(/UID:/g) || []).length === ev && new Set(unf.match(/UID:[^\r]+/g)).size === ev, 'ics unique uids');
    chk(/DTSTAMP:20261214T040000Z/.test(unf), 'ics dtstamp');
    /* every DTEND is the day after its DTSTART */
    const ds = unf.match(/DTSTART;VALUE=DATE:\d+/g) || [], de = unf.match(/DTEND;VALUE=DATE:\d+/g) || [];
    ds.forEach((x, i) => { const a = x.slice(-8), b = de[i].slice(-8), ta = Date.UTC(+a.slice(0, 4), +a.slice(4, 6) - 1, +a.slice(6)), tb = Date.UTC(+b.slice(0, 4), +b.slice(4, 6) - 1, +b.slice(6)); const aa = new Date(ta), bb = new Date(tb); if (+a.slice(0, 4) >= 100 && +b.slice(0, 4) >= 100 && +b.slice(0, 4) <= 9999) chk(tb - ta === 864e5, 'dtend ' + a + ' ' + b); });
  });
}));
const ics = B.monthIcs(2026, 8, 'all', 'en', now).replace(/\r\n /g, ''); chk(/DTSTART;VALUE=DATE:20260815\r\nDTEND;VALUE=DATE:20260816\r\nSUMMARY:Saturday · ISO week 33\r\n/.test(ics), '15 Aug 2026 event');
chk(B.fold('A'.repeat(200)).split('\r\n').every((l, i) => Buffer.byteLength(l) <= 75) && B.fold('A'.repeat(200)).replace(/\r\n /g, '') === 'A'.repeat(200), 'fold ascii');
const mb = 'शुक्रवार'.repeat(20); chk(B.fold(mb).split('\r\n').every(l => Buffer.byteLength(l) <= 75) && B.fold(mb).replace(/\r\n /g, '') === mb, 'fold multibyte never splits a character');
console.log(n + ' checks (' + cnt + ' dates against Date); ' + (bad ? bad + ' FAILED' : 'ALL PASS'));
process.exit(bad ? 1 : 0);
