/* Loads all six engines together (no global clash) and checks the CEO-note verification cases.
   Run:  node tests/td_engine_smoke_test.js   */
const path = require('path');
const E = require(path.join(__dirname, '..', 'tools', 'td-engine-all.js'));
let pass = 0, fail = 0;
function eq(name, got, want){ if(String(got) === String(want)){ pass++; } else { fail++; console.log('FAIL', name, '\n  got ', got, '\n  want', want); } }

/* Mode 01: times of day */
const T = E.TD_Times, c = (h, m, s) => T.clockToSec(h, m, s, 24).sec;
eq('01 normal 13:57-09:22', T.words(T.split(T.duration(c(9,22,0), c(13,57,0), 'ask').seconds)), '4h 35m 0s');
eq('01 minute borrowing', T.words(T.split(T.duration(c(9,58,0), c(13,57,0), 'ask').seconds)), '3h 59m 0s');
eq('01 reverse asks', T.duration(c(10,0,50), c(10,0,15), 'ask').status, 'ask');
eq('01 overnight 22:00-06:00', T.duration(c(22,0,0), c(6,0,0), 'next').seconds, 28800);
eq('01 full day', T.duration(c(10,0,0), c(10,0,0), 'ask', true).seconds, 86400);
eq('01 invalid 25:75', T.clockToSec(25, 75, 0, 24).ok, false);

/* Mode 02: dates and times */
const D = E.TD_Dates, st = (d, h, m, s) => D.stampToSec(d, D.clockToSec(h, m, s, 24).sec).sec;
eq('02 leap day', D.duration(st('2024-02-28',23,0,0), st('2024-02-29',1,0,0), 'neg').seconds, 7200);
eq('02 leap vs non-leap', [D.duration(st('2024-02-28',0,0,0), st('2024-03-01',0,0,0),'neg').seconds, D.duration(st('2023-02-28',0,0,0), st('2023-03-01',0,0,0),'neg').seconds].join(), '172800,86400');
eq('02 year crossover', D.duration(st('2026-12-31',23,0,0), st('2027-01-01',1,0,0), 'neg').seconds, 7200);
eq('02 invalid date', D.stampToSec('2026-02-30', 0).ok, false);

/* Mode 03: multiple durations */
const M = E.TD_Multi, sum = rows => M.running(rows.map(x => M.rowSeconds(x[0], x[1], x[2], x[3] || '+').sec));
eq('03 2h30+3h45', M.clock(sum([[2,30,0],[3,45,0]]).total), '06:15:00');
eq('03 example total', M.clock(sum([[1,30,0],[2,45,30],[0,45,15],[3,0,0]]).total), '08:00:45');
eq('03 subtract', M.clock(sum([[5,0,0],[1,30,0,'-']]).total), '03:30:00');
eq('03 csv guard', M.csvCell('=1+1'), "'=1+1");

/* Mode 04: breakdown and conversion */
const U = E.TD_Units, h50 = U.parseMs('50', U.U.h).ms;
eq('04 50h breakdown', U.words(U.breakdown(h50, 'd')), '2 days 2 hours');
eq('04 50h minutes', U.dec(h50, U.U.min, 6, true), '3,000');
eq('04 50h seconds', U.dec(h50, U.U.s, 6, true), '180,000');
eq('04 exact 0.1 h', U.parseMs('0.1', U.U.h).ms, 360000n);
eq('04 reject negative', U.parseMs('-1', 1n).ok, false);

/* Mode 05: decimal duration */
const X = E.TD_Decimal, hm = (h, m) => BigInt(h)*X.U.h + BigInt(m)*X.U.min;
eq('05 8h30m decimal', X.dec(hm(8,30), X.U.h, 2, false), '8.50');
eq('05 2h45m decimal', X.dec(hm(2,45), X.U.h, 2, false), '2.75');
eq('05 8.3 h to clock', X.clock(X.parseMs('8.3', X.U.h).ms, true), '08:18:00');
eq('05 billing 8h08m nearest 0.25', X.dec(X.roundTo(hm(8,8), 900000n, 'nearest'), X.U.h, 2, false), '8.25');
eq('05 percent of day', X.pct(hm(6,0), X.U.d, 2), '25.00%');

/* Mode 06: report and export */
const R = E.TD_Report, p = s => R.parseStamp(s).sec;
eq('06 overnight', R.clock(R.interval(p('2026-03-03T22:00'), p('2026-03-04T06:00')).sec), '08:00:00');
eq('06 reverse rejected', R.interval(p('2026-03-03T10:00'), p('2026-03-03T09:00')).ok, false);
eq('06 invalid time', R.parseStamp('2026-03-03T25:75').ok, false);
eq('06 crc32', R.crc32(R.utf8('123456789')).toString(16), 'cbf43926');
const z = R.xlsxBuild([{name:'A', rows:[['x', 1]]}]);
eq('06 xlsx is a zip', String.fromCharCode(z[0], z[1]), 'PK');

console.log(`engine smoke test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
