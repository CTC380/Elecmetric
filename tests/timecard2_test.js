/* Tests for the Time Card Calculator, Mode 02 (Biweekly & Custom Period): independent vectors (gen_timecard2_vectors.py: dates from Python's calendar, every worked minute classified one at a time),
   period ranges, workweek boundaries inside a pay period, weekly overtime per workweek, pay, and the built page. */
const TC = require('../tools/timecard_engine.js'), T2 = require('../tools/timecard2_engine.js'), DT = require('../tools/date_engine.js'), V = require('./timecard2_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
for (const [d, w] of V.weekdays) ok(T2.weekday(d) === w && DT.weekday(d) === w, 'weekday of day ' + d);
for (const r of V.ranges) { const g = T2.periodRange(r.type, r.start, r.end); if (r.expect === null) ok(g.ok === false && !!g.error, r.type + ' ' + r.start + '..' + r.end + ' should be refused'); else ok(g.ok && g.start === r.expect.start && g.n === r.expect.n, r.type + ' from ' + r.start + ': got ' + JSON.stringify(g) + ' expected ' + JSON.stringify(r.expect)); }
ok(T2.periodRange('weekly', NaN).ok === false && T2.periodRange('custom', 0, NaN).ok === false && T2.periodRange('bogus', 0).ok === false, 'bad period inputs refused');
const D = (s, b) => ({ shifts: s.map((x) => ({ in: x[0], out: x[1] })), brk: b === undefined ? '' : String(b) }), off = D([['', '']]), std = D([['09:00', '17:00']]);
/* workweek grouping */
{ const mon = DT.toDays(2026, 12, 7); /* a Monday */
  eq(T2.workweeks(mon, 14, 1).map((g) => [g.from, g.count, g.partial, g.startsMid]), [[0, 7, false, false], [7, 7, false, false]], 'Monday period, Monday workweek');
  eq(T2.workweeks(mon, 14, 0).map((g) => [g.from, g.count, g.partial, g.startsMid]), [[0, 6, true, true], [6, 7, false, false], [13, 1, true, false]], 'Monday period, Sunday workweek');
  eq(T2.workweeks(mon, 3, 1).map((g) => [g.from, g.count, g.partial]), [[0, 3, true]], 'a 3-day period is one partial workweek');
  eq(T2.workweeks(mon, 1, 5).map((g) => g.count), [1], 'one day'); }
/* the difference between a pay period and a workweek: 14 days of 6 x 8h, weekly threshold 40 */
{ const mon = DT.toDays(2026, 12, 7), pat = [std, std, std, std, std, std, off], days = pat.concat(pat);
  const a = T2.computePeriod({ start: mon, days, wkStart: 1, method: 'weekly', weekly: '40' }); ok(a.totals.net === 5760 && a.totals.ot === 960 && a.groups.length === 2 && a.groups[0].totals.ot === 480 && a.groups[1].totals.ot === 480, 'two workweeks of 48h: 8h overtime each, 16h in all (not 96h-80h)');
  const whole = TC.computeWeek({ days, method: 'weekly', weekly: '40' }); ok(whole.totals.ot === 5760 - 2400, 'treating 14 days as ONE week would give 56h overtime: ' + whole.totals.ot); ok(a.totals.ot !== whole.totals.ot, 'workweek and pay period differ');
  const b = T2.computePeriod({ start: mon, days, wkStart: 0, method: 'weekly', weekly: '40' }); ok(b.groups.length === 3, 'Sunday workweek splits the same 14 days into 3 groups'); }
/* a workweek that straddles two periods is only partly counted; flagged */
{ const sat = DT.toDays(2026, 12, 5), r = T2.computePeriod({ start: sat, days: [std, std, std, std, std, std, std, std, std, std, std, std, std, std], wkStart: 1, method: 'weekly', weekly: '40' }); ok(r.groups[0].count === 2 && r.groups[0].partial && r.groups[0].startsMid && r.groups[2].count === 5 && r.groups[2].partial, 'partial workweeks at both ends'); ok(r.groups[0].totals.ot === 0 && r.groups[1].totals.net === 3360 && r.groups[1].totals.ot === 960 && r.groups[2].totals.ot === 0, 'overtime counts only the days present in a partial workweek (2 x 8h, 7 x 8h, 5 x 8h)'); }
/* repeat pattern */
{ const a = D([['08:00', '16:00']]), bb = D([['10:00', '14:00']]), l = [a, bb, std, std, std, std, std, off, off, off, off, off, off, off, off, off], o = T2.repeatPattern(l); ok(o[7] === a && o[8] === bb && o[14] === a && o[15] === bb && o.length === 16 && l[7] === off, 'repeat the first 7 days; the original list is untouched'); }
/* settings errors */
ok(T2.computePeriod({ start: 0, days: [std], wkStart: 1, method: 'weekly', weekly: '' }).errors.length === 1, 'missing weekly threshold reported once for the period');
ok(T2.computePeriod({ start: 0, days: [std, std, std, std, std, std, std, std], wkStart: 1, method: 'weekly', weekly: '' }).errors.length === 1, 'settings error is not repeated for every workweek');
ok(T2.computePeriod({ start: 0, days: [std], wkStart: 1, method: 'none', rate: 'x' }).errors.length === 1 && T2.computePeriod({ start: 0, days: [std], wkStart: 1, method: 'none', rate: '500', mult: '0.5' }).errors.length === 1, 'bad rate and bad multiplier reported');
/* incomplete and error days across workweeks */
{ const r = T2.computePeriod({ start: DT.toDays(2026, 12, 7), days: [std, D([['09:00', '']]), D([['09:00', '09:30']], 45), std, off, off, off, std], wkStart: 1, method: 'none' }); ok(r.totals.net === 1440 && r.totals.errorDays === 1 && r.totals.incompleteDays === 1, 'error and incomplete days are counted and left out across the period'); }
/* random periods vs the independent oracle */
for (const [i, p] of V.periods.entries()) {
  const r = T2.computePeriod({ start: p.start, days: p.days.map((d) => ({ shifts: d.shifts.map((s) => ({ in: s[0], out: s[1] })), brk: d.brk })), wkStart: p.wk, breaksPaid: p.paid, roundStep: p.step, roundMode: p.mode, method: p.method, daily: p.daily, weekly: p.weekly, rate: p.rate, mult: p.mult });
  ok(r.errors.length === 0, 'period ' + i + ' errors ' + JSON.stringify(r.errors));
  eq(r.days.map((d) => d.net), p.expect.nets, 'period ' + i + ' daily net'); eq(r.days.map((d) => [d.reg, d.ot]), p.expect.perDay, 'period ' + i + ' regular/overtime per day');
  eq(r.groups.map((g) => ({ from: g.from, count: g.count, reg: g.totals.reg, ot: g.totals.ot })), p.expect.weeks, 'period ' + i + ' workweeks');
  ok(r.totals.reg === p.expect.reg && r.totals.ot === p.expect.ot && r.totals.reg + r.totals.ot === r.totals.net, 'period ' + i + ' totals');
  ok(Number(r.pay.regCents) === p.expect.regCents && Number(r.pay.otCents) === p.expect.otCents, 'period ' + i + ' pay');
  eq(r.pay.perWeek.map((w) => [Number(w.regCents), Number(w.otCents)]), p.expect.weekPay, 'period ' + i + ' pay per workweek');
  ok(r.days.every((d, k) => d.dayNum === p.start + k), 'period ' + i + ' day numbers run on without a gap');
}
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'biweekly-timesheet-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const dsc = /name="description" content="([^"]*)"/.exec(html); ok(dsc && dsc[1].length >= 50 && dsc[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['tc-ptype', 'tc-start', 'tc-end', 'tc-wkstart', 'tc-datefmt', 'tc-timefmt', 'tc-nshifts', 'tc-breaktype', 'tc-round', 'tc-rmode', 'tc-days', 'tc-rate', 'tc-cur', 'tc-method', 'tc-daily', 'tc-weekly', 'tc-mult', 'tc-msg', 'tc-out', 'tc-weeks', 'tc-table', 'tc-steps', 'tc-note2'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 02 · Biweekly &amp; Custom Period/.test(html) && /href="\.\.\/time-card-calculator\/">Mode 01/.test(html), 'mode strip');
  ok(html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('localStorage') < 0 && html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('time card Mode 02: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
