/* Build-time verification for Day Counter Mode 04 (holiday calendar). Run: node tests/day_counter_holiday_test.js */
var D = require('../tools/date_engine.js'), C = require('../tools/day_counter_engine.js');
var pass = 0, fail = 0;
function eq(n, g, w) { if (JSON.stringify(g) === JSON.stringify(w)) pass++; else { fail++; console.log('FAIL ' + n + ': got ' + JSON.stringify(g) + ' want ' + JSON.stringify(w)); } }
function ent(o) { var r = C.normalizeEntry(o); if (!r.ok) throw new Error(r.error); return r.entry; }
/* validation */
eq('blank name', C.normalizeEntry({ y: 2026, m: 1, d: 1, name: '  ' }).ok, false);
eq('31 Feb', C.normalizeEntry({ y: 2026, m: 2, d: 31, name: 'x' }).ok, false);
eq('bad type', C.normalizeEntry({ y: 2026, m: 1, d: 1, name: 'x', type: 'bank' }).ok, false);
eq('closure cannot recur', C.normalizeEntry({ y: 2026, m: 1, d: 1, name: 'x', type: 'closure', recurring: true }).ok, false);
eq('from after to', C.normalizeEntry({ y: 2026, m: 1, d: 1, name: 'x', recurring: true, fromYear: 2030, toYear: 2020 }).ok, false);
eq('recurring 29 Feb allowed', C.normalizeEntry({ m: 2, d: 29, name: 'Leap day', recurring: true }).ok, true);
eq('one-time 29 Feb 2025 rejected', C.normalizeEntry({ y: 2025, m: 2, d: 29, name: 'x' }).ok, false);
/* expansion */
var rep = ent({ y: 2026, m: 1, d: 26, name: 'Republic Day', recurring: true });
eq('recurring every year', [2026, 2027, 2040].map(function (y) { return C.expandForYear([rep], y).length; }), [1, 1, 1]);
eq('recurring date value', C.expandForYear([rep], 2031)[0].days, D.toDays(2031, 1, 26));
var lim = ent({ m: 3, d: 1, name: 'Window', recurring: true, fromYear: 2025, toYear: 2027 });
eq('effective years', [2024, 2025, 2027, 2028].map(function (y) { return C.expandForYear([lim], y).length; }), [0, 1, 1, 0]);
var leap = ent({ m: 2, d: 29, name: 'Leap day', recurring: true });
eq('29 Feb only in leap years', [2023, 2024, 2025, 2028, 2100].map(function (y) { return C.expandForYear([leap], y).length; }), [0, 1, 0, 1, 0]);
var one = ent({ y: 2026, m: 8, d: 15, name: 'Independence Day' });
eq('one-time only its year', [2025, 2026, 2027].map(function (y) { return C.expandForYear([one], y).length; }), [0, 1, 0]);
/* optional holidays are listed but not counted unless asked */
var opt = ent({ y: 2026, m: 3, d: 3, name: 'Restricted', type: 'optional' });
eq('optional not counted by default', C.holidayDays([opt], 2026, 2026, false).length, 0); eq('optional counted when included', C.holidayDays([opt], 2026, 2026, true).length, 1);
eq('optional still listed', C.expandForYear([opt], 2026, false)[0].counts, false);
/* multi-year, sorted, and feeding the day counter */
var all = [rep, one, opt, ent({ y: 2027, m: 1, d: 1, name: 'NY', type: 'company' })];
var hd = C.holidayDays(all, 2026, 2027, false); eq('multi-year count', hd.length, 4);
var r = C.dayCount({ start: { y: 2026, m: 1, d: 1 }, end: { y: 2027, m: 1, d: 1 }, holidays: hd });
/* 26 Jan 2026 Mon, 15 Aug 2026 Sat; 26 Jan 2027 and 1 Jan 2027 are after the exclusive window; so 1 on a working day */
eq('Republic Day deducted, Saturday holiday not', [r.exclusive.holidaysInPeriod, r.exclusive.holidaysOnWorkdays, r.exclusive.holidaysOnWeekend], [2, 1, 1]);
/* CSV round trip and parsing */
var csv = C.toCsv([rep, one, ent({ y: 2026, m: 5, d: 1, name: 'Say "hello", world', type: 'company', calendar: 'company', source: 'HR policy, 2026', description: 'line one' })], 'dmy');
var back = C.parseCsv(csv, 'dmy'); eq('round trip count', back.entries.length, 3); eq('round trip errors', back.errors, []);
eq('round trip quote/comma name', back.entries[2].name, 'Say "hello", world'); eq('round trip source comma', back.entries[2].source, 'HR policy, 2026'); eq('round trip recurring', back.entries[0].recurring, true);
eq('round trip other formats', C.parseCsv(C.toCsv([one], 'mdy'), 'mdy').entries[0].d, 15);
var p = C.parseCsv('date,name\n15/08/2026,Independence Day\n02/10/2026,Gandhi Jayanti\n', 'dmy'); eq('minimal csv', [p.entries.length, p.entries[0].type, p.entries[0].calendar], [2, 'public', 'custom']);
p = C.parseCsv('15/08/2026,Independence Day,public,yes,central\n', 'dmy'); eq('headerless csv', [p.entries[0].recurring, p.entries[0].calendar], [true, 'central']);
p = C.parseCsv('Date,Name,Type\n31/02/2026,Bad,public\n05/03/2026,Good,restricted\n05/03/2026,Odd,bank\n', 'dmy'); eq('bad rows reported', [p.entries.length, p.errors.length], [1, 2]); eq('restricted maps to optional', p.entries[0].type, 'optional');
p = C.parseCsv('# comment\n\n15/08/2026;x', 'dmy'); eq('semicolon line is not silently accepted', p.entries.length, 0);
eq('BOM and CRLF', C.parseCsv('\uFEFFdate,name\r\n15/08/2026,A\r\n', 'dmy').entries.length, 1);
eq('lines for modes 01-03', C.toLines([{ days: D.toDays(2026, 8, 15), name: 'Independence Day' }], 'dmy'), '15/08/2026 Independence Day');


console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
