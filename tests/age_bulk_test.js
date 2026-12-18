/* Tests for the Mode 06 helpers of tools/age_engine.js (parseBulk, bulkAge, toCsv, csvCell).
   Ages are compared with tests/age_vectors.json and eligibility with tests/age_eligibility_vectors.json (both from independent Python implementations). */
const A = require('../tools/age_engine.js'), V = require('./age_vectors.json'), E = require('./age_eligibility_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b)); };
const P = (s) => A.parseDate(s, 'ymd'), run = (txt, o) => A.bulkAge(A.parseBulk(txt, (o && o.fmt) || 'ymd').rows, Object.assign({ fmt: 'ymd', asOf: P('2026-12-02'), feb29: 'feb28', elig: null }, o || {}));

/* 1. every independent age vector, fed through pasted rows with a per-row age-as-on column */
['feb28', 'mar1'].forEach((p) => {
  const cs = V.cases.filter((c) => c.p === p), txt = 'Name,DOB,Age as on\n' + cs.map((c, i) => 'P' + i + ',' + c.dob + ',' + c.asof).join('\n');
  const r = A.bulkAge(A.parseBulk(txt, 'ymd').rows, { fmt: 'ymd', asOf: null, feb29: p });
  eq(r.rows.length, cs.length, 'row count ' + p);
  r.rows.forEach((x, i) => { const c = cs[i], t = '[' + p + ' ' + c.dob + ' -> ' + c.asof + ']';
    eq(x.ok, true, 'ok ' + t); eq([x.years, x.months, x.days, x.totalMonths, x.totalDays].join(' '), [c.y, c.m, c.d, c.tm, c.td].join(' '), 'age ' + t);
    if (c.nb) { eq(x.nextBirthday, c.nb, 'next birthday ' + t); eq(x.daysToNext, c.dn, 'days to next ' + t); eq(x.turning, c.turn, 'turning ' + t); } eq(x.checksOk, true, 'checks ' + t); eq(x.name, 'P' + i, 'name kept ' + t); });
  eq(r.summary.ok, cs.length, 'summary ok ' + p);
});
/* 2. eligibility column equals the independent eligibility vectors */
E.cases.forEach((c, i) => { const r = A.bulkAge([{ row: 1, name: '', dobText: c.dob, asofText: c.cut }], { fmt: 'ymd', asOf: null, feb29: c.p, elig: { min: c.min, max: c.max, rule: c.rule, relax: c.relax } }).rows[0];
  if (c.dob > c.cut) { eq(r.ok, false, 'born after the cut-off is an error row ' + i); eq(/after the age-as-on date/.test(r.error), true, 'message for a date of birth after the cut-off ' + i); eq(c.elig, false, 'and the independent vector says not eligible ' + i); return; }
  eq(r.eligible, c.elig, 'eligibility ' + i + ' ' + c.dob + ' ' + c.cut); });

/* 3. parsing: headers, delimiters, quoting, line endings, columns without a header */
let p = A.parseBulk('Name;Date of birth\nAnil;15/06/2000\nBeena;01/02/1999', 'dmy'); eq(p.cols.dob + ' ' + p.cols.name + ' ' + p.rows.length, '1 0 2', 'semicolon and header names');
p = A.parseBulk('﻿ID\tDOB\tAs on\r\n1\t2000-06-15\t2026-01-01\r\n2\t1999-12-31\t2026-01-01\r\n', 'dmy'); eq(p.rows.length + ' ' + p.cols.asof + ' ' + p.rows[1].dobText, '2 2 1999-12-31', 'tabs, BOM and CRLF');
p = A.parseBulk('"Rao, K ""Kay""",15/06/2000\n"Line\nbreak",16/06/2000', 'dmy'); eq(p.rows.length + '|' + p.rows[0].name + '|' + p.rows[1].name.replace('\n', '\\n'), '2|Rao, K "Kay"|Line\\nbreak', 'quoted commas, quotes and line breaks');
p = A.parseBulk('15/06/2000\n16/06/2000\n', 'dmy'); eq(p.header + ' ' + p.cols.dob + ' ' + p.rows.length, 'false 0 2', 'one column of dates, no header');
p = A.parseBulk('Anil,15/06/2000\nBeena,16/06/2000', 'dmy'); eq(p.header + ' ' + p.cols.name + ' ' + p.cols.dob, 'false 0 1', 'name and date, no header');
p = A.parseBulk('15/06/2000,01/01/2026', 'dmy'); eq(p.cols.dob + ' ' + p.cols.asof, '0 1', 'date and age-as-on, no header');
p = A.parseBulk('15/06/2000,Anil', 'dmy'); eq(p.cols.dob + ' ' + p.cols.name + ' ' + p.cols.asof, '0 1 -1', 'date then name, no header');
p = A.parseBulk('Anil,15/06/2000,01/01/2026', 'dmy'); eq(p.cols.name + ' ' + p.cols.dob + ' ' + p.cols.asof, '0 1 2', 'three columns, no header');
p = A.parseBulk('Employee,Joined,Born\nA,2020-01-01,2000-06-15', 'ymd'); eq(p.cols.dob, 2, 'date of birth found by name, not by position');
p = A.parseBulk('Who,When\nA,2000-06-15\nB,1999-01-01', 'ymd'); eq(p.cols.dob, 1, 'date column found by its values when no header says birth');
eq(A.parseBulk('', 'dmy').errors.length, 1, 'empty input reported'); eq(A.parseBulk('Name,Place\nA,B', 'dmy').errors.length, 1, 'no date column reported');
eq(A.parseBulk('15/06/2000\n\n  \n16/06/2000', 'dmy').rows.length, 2, 'blank lines skipped');
eq(A.detectDelim('a;b;c,d'), ';', 'delimiter with most occurrences'); eq(A.detectDelim('abc'), ',', 'default delimiter');

/* 4. row-level problems do not stop the other rows */
let r = run('Name,DOB\nA,2000-06-15\nB,2000-02-31\nC,not a date\nD,\nE,2030-01-01\nF,2000-06-15 extra'); eq(r.summary.ok + ' ' + r.summary.errors, '1 5', 'one good row, five reported');
eq(r.rows.map((x) => x.ok ? 'ok' : x.error.slice(0, 18)).join('|'), 'ok|Date of birth: 31 |Date of birth: Ent|Date of birth: mis|Date of birth is a|Date of birth: rem', 'error messages per row');
r = run('A,2000-06-15,bad'); eq(r.rows[0].error.indexOf('Age as on'), 0, 'bad age-as-on date reported'); r = run('15/06/2000', { fmt: 'dmy', asOf: null }); eq(r.rows[0].error, 'Age as on: no date given.', 'no age-as-on date at all');
eq(run('2000-06-15,2030-01-01').rows[0].asOf, '2030-01-01', 'per-row age-as-on date wins over the default'); eq(run('2000-06-15').rows[0].asOf, '2026-12-02', 'default age-as-on date used when the row has none');
/* the 20,000-row limit */
const big = Array.from({ length: 20005 }, (_, i) => '2000-01-01').join('\n'); p = A.parseBulk(big, 'ymd'); eq(p.rows.length + ' ' + p.errors.length, '20000 1', 'row limit');

/* 5. CSV output: formula guard, quoting, round trip */
eq(A.csvCell('=1+1'), "'=1+1", 'formula guarded'); eq(A.csvCell('+91 98'), "'+91 98", 'plus guarded'); eq(A.csvCell('-x'), "'-x", 'minus guarded'); eq(A.csvCell('@sum'), "'@sum", 'at guarded'); eq(A.csvCell('\tx'), "'\tx", 'tab guarded');
eq(A.csvCell(-5), '-5', 'a negative number is not text'); eq(A.csvCell('a,b'), '"a,b"', 'comma quoted'); eq(A.csvCell('say "hi"'), '"say ""hi"""', 'quote doubled'); eq(A.csvCell(null), '', 'null empty'); eq(A.csvCell('plain'), 'plain', 'plain text unchanged');
r = run('Name,DOB\n"=HYPERLINK(""http://x"")",2000-06-15\n"Rao, K",2000-06-15\nBad,2000-13-01', { elig: { min: 18, max: 27, rule: 'under', relax: 0 } });
const csv = A.toCsv(r, true), back = A.splitCsv(csv, ','); eq(back.length, 4, 'header + 3 rows'); eq(back[1][1], "'=HYPERLINK(\"http://x\")", 'guarded name survives the round trip'); eq(back[2][1], 'Rao, K', 'comma name survives'); eq(back[0].length, back[1].length, 'every row has the header’s column count'); eq(back[3][back[3].length - 1].indexOf('Date of birth'), 0, 'error text in the note column');
eq(back[1][13], 'Eligible', 'eligibility result column'); eq(A.toCsv(r, false).split('\r\n')[0], 'Row,Name,Date of birth,Age as on,Years,Months,Days,Total months,Total days,Next birthday,Days to next birthday,Turning,Note', 'header without eligibility');
console.log('age_bulk_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
