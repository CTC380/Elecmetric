/* Tests for the Time Card Calculator, Mode 01 (Weekly Time Card): independent vectors (gen_timecard_vectors.py: every minute classified one at a time, money with Fractions),
   the twelve test cases of the Time Card CEO decision (section 12B), the no-double-counting rule, money precision, and the built page. */
const TC = require('../tools/timecard_engine.js'), V = require('./timecard_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));

/* time reader */
for (const [t, m] of V.parse) { const r = TC.parseTime(t); ok(r.ok && !r.empty && r.min === m, 'parseTime("' + t + '") -> ' + JSON.stringify(r) + ', expected ' + m); }
for (const t of V.parseBad) { const r = TC.parseTime(t); ok(r.ok === false && !!r.error, 'parseTime("' + t + '") should be refused: ' + JSON.stringify(r)); }
for (const t of V.parseEmpty) { const r = TC.parseTime(t); ok(r.ok && r.empty === true, 'parseTime("' + t + '") is empty'); }

/* day cases (independent oracle) */
for (const c of V.dayCases) {
  const r = TC.computeDay({ shifts: c.shifts.map((s) => ({ in: s[0], out: s[1] })), brk: c.brk }, { breaksPaid: c.paid, roundStep: c.step, roundMode: c.mode });
  if (c.net === null) ok(r.status === 'error', c.name + ': should be an error'); else { ok(r.elapsed === c.elapsed, c.name + ' elapsed ' + r.elapsed + ' vs ' + c.elapsed); ok(r.net === c.net, c.name + ' net ' + r.net + ' vs ' + c.net); ok(r.status === 'ok', c.name + ' status ' + r.status); }
}

/* the twelve tests of section 12B */
const D = (shifts, brk, o) => TC.computeDay({ shifts: shifts.map((s) => ({ in: s[0], out: s[1] })), brk: brk === undefined ? '' : String(brk) }, o || {});
ok(D([['09:00', '18:00']]).elapsed === 540, '1 normal shift: 9h elapsed');
ok(D([['09:00', '18:00']], 60).net === 480, '2 break deduction: 8h net');
{ const r = D([['22:00', '06:00']]); ok(r.net === 480 && r.shifts[0].nextDay === true, '3 overnight 22:00-06:00 = 8h, ends next day'); }
ok(D([['08:00', '12:00'], ['14:00', '18:00']]).net === 480, '4 multiple shifts = 8h');
{ const W = TC.computeWeek({ days: [0, 1, 2, 3, 4].map(() => ({ shifts: [{ in: '09:00', out: '17:00' }], brk: '' })).concat([{ shifts: [{ in: '', out: '' }], brk: '' }, { shifts: [{ in: '', out: '' }], brk: '' }]), method: 'weekly', weekly: '40' }); ok(W.totals.net === 2400 && W.totals.ot === 0, '5 weekly hours 5 x 8h = 40h, no overtime'); }
{ const days = [0, 1, 2, 3, 4].map(() => ({ shifts: [{ in: '09:00', out: '18:00' }], brk: '60' })).concat([{ shifts: [{ in: '09:00', out: '13:00' }], brk: '' }, { shifts: [{ in: '', out: '' }], brk: '' }]);
  const W = TC.computeWeek({ days, method: 'weekly', weekly: '40' }); ok(W.totals.net === 2640 && W.totals.reg === 2400 && W.totals.ot === 240, '6 weekly overtime: 44h with 40h threshold = 4h OT'); eq(W.pay, null, '6 no rate, no pay'); }
ok(TC.decHours(510) === '8.50' && TC.decHours(500) === '8.33' && TC.decHours(0) === '0.00' && TC.decHours(1) === '0.02' && TC.decHours(2) === '0.03' && TC.decHours(3) === '0.05', '7 decimal hours 8h30 = 8.50, rounding half up');
{ const r = D([['09:00', '09:30']], 45); ok(r.status === 'error' && /longer than the time worked/.test(r.errors[0]), '8 invalid break: error, ' + JSON.stringify(r.errors)); ok(D([['09:00', '09:30']], 45, { breaksPaid: true }).status === 'ok', '8b a paid break longer than the shift is not an error'); }
{ const r = D([['09:00', '']]); ok(r.status === 'incomplete' && r.net === 0 && /clock-out is missing/i.test(r.warnings[0]), '9 missing clock-out: incomplete record'); const q = D([['', '17:00']]); ok(q.status === 'incomplete' && /clock-in is missing/i.test(q.warnings[0]), '9b missing clock-in'); }
{ const r = D([['09:00', '17:00'], ['09:00', '17:00']]); ok(r.status === 'ok' && r.net === 480 && r.warnings.length === 1 && /twice/.test(r.warnings[0]), '10 duplicate shift: warned and counted once, ' + JSON.stringify(r.warnings)); }
{ const r = D([['09:00', '09:00']]); ok(r.status === 'ok' && r.net === 0 && r.warnings.length === 1 && /0:00/.test(r.warnings[0]), '11 zero-duration shift: explicit 0:00 and a warning (not 24 hours)'); }
{ const wk = []; const mk = (a, b) => ({ shifts: [{ in: a, out: b }], brk: '' }); for (let i = 0; i < 14; i++) wk.push(mk('09:00', '17:00'));
  const w1 = TC.computeWeek({ days: wk.slice(0, 7), method: 'weekly', weekly: '40' }), w2 = TC.computeWeek({ days: wk.slice(7), method: 'weekly', weekly: '40' }); ok(w1.totals.net === 3360 && w1.totals.ot === 960 && w2.totals.ot === 960, '12 two separate workweeks calculate separately (7 x 8h = 56h each, 16h OT each)'); }

/* shift edge cases */
ok(D([['18:00', '00:00']]).net === 360 && D([['18:00', '00:00']]).shifts[0].nextDay, 'a shift ending at midnight is 6h and ends the next day');
ok(D([['00:00', '08:00']]).shifts[0].nextDay === false, 'a shift 00:00-08:00 stays on its own date');
ok(D([['08:00', '12:00'], ['11:00', '15:00']]).status === 'error', 'overlapping shifts are an error');
ok(D([['08:00', '12:00'], ['12:00', '15:00']]).net === 420, 'shifts that touch do not overlap');
ok(D([['22:00', '06:00'], ['05:00', '07:00']]).status === 'ok', 'an overnight shift ends on the next date, so it does not clash with a 05:00 shift on its own date');
ok(D([['20:00', '04:00'], ['23:00', '02:00']]).status === 'error', 'two shifts that overlap before midnight are an error');
ok(D([['09:00', '17:00']], '0:45').net === 435, 'break as h:mm');
ok(D([['09:00', '17:00']], 'abc').status === 'error', 'a bad break is an error');
ok(D([['', '']], 30).status === 'empty' && D([['', '']], 30).warnings.length === 1, 'break on a day with no shift is ignored with a note');
ok(D([['08:00', '23:00']]).warnings.length === 0 && D([['07:00', '23:30']]).warnings.length === 1, 'a shift longer than 16 hours is flagged');
ok(D([['25:00', '17:00']]).status === 'error', 'a bad time is an error');
{ const r = D([['08:53', '17:08']], 0, { roundStep: 15, roundMode: 'nearest' }); ok(r.net === 495 && r.shifts[0].in === 533 && r.shifts[0].rin === 540, 'raw punches are kept next to the rounded ones'); }
ok(D([['08:00', '08:07']], 0, { roundStep: 15, roundMode: 'nearest' }).warnings.length === 1 && D([['08:00', '08:07']], 0, { roundStep: 15 }).net === 0, 'rounding to the same minute gives 0:00 with a warning');
ok(D([['23:55', '08:00']], 0, { roundStep: 15, roundMode: 'up' }).net === 480, 'rounding up past midnight wraps correctly (24:00 -> 00:00)');
ok(TC.fmtClock(0, '12') === '12:00 AM' && TC.fmtClock(720, '12') === '12:00 PM' && TC.fmtClock(1065, '12') === '5:45 PM' && TC.fmtClock(65, '24') === '01:05', 'clock display');
ok(TC.fmtHM(0) === '0:00' && TC.fmtHM(2640) === '44:00' && TC.fmtHM(65) === '1:05', 'h:mm display');

/* overtime allocation: a minute is never counted twice */
const al = (nets, m, d, w) => TC.allocate(nets.map((h) => h * 60), m, d === null ? null : d * 60, w === null ? null : w * 60).map((x) => [x.reg / 60, x.ot / 60]);
eq(al([10, 10, 10, 10, 10, 0, 0], 'combined', 8, 40), [[8, 2], [8, 2], [8, 2], [8, 2], [8, 2], [0, 0], [0, 0]], 'combined: 5 x 10h with 8h daily and 40h weekly = 10h OT, not 20h');
eq(al([8, 8, 8, 8, 8, 8, 0], 'combined', 8, 40), [[8, 0], [8, 0], [8, 0], [8, 0], [8, 0], [0, 8], [0, 0]], 'combined: weekly overtime falls on the sixth day');
eq(al([10, 10, 10, 10, 10, 10, 0], 'combined', 8, 40), [[8, 2], [8, 2], [8, 2], [8, 2], [8, 2], [0, 10], [0, 0]], 'combined: the sixth day is all overtime, the daily excess is not repeated');
eq(al([10, 10, 10, 10, 10, 0, 0], 'weekly', null, 40), [[10, 0], [10, 0], [10, 0], [10, 0], [0, 10], [0, 0], [0, 0]], 'weekly only: overtime from the 41st hour');
eq(al([10, 6, 12, 0, 0, 0, 0], 'daily', 8, null), [[8, 2], [6, 0], [8, 4], [0, 0], [0, 0], [0, 0], [0, 0]], 'daily only');
eq(al([9, 9, 0, 0, 0, 0, 0], 'none', null, null), [[9, 0], [9, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], 'no overtime rule');
eq(al([9, 9, 0, 0, 0, 0, 0], 'combined', null, null), [[9, 0], [9, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], 'combined with no thresholds');
eq(al([7.5, 0, 0, 0, 0, 0, 0], 'weekly', null, 7), [[7, 0.5], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], 'a threshold in the middle of a day splits that day');

/* money */
{ const rate = TC.parseDec('500'), m = TC.parseDec('1.5'); ok(TC.payCents(2400, rate, null) === 2000000n && TC.payCents(240, rate, m) === 300000n, 'CEO example: 40h at 500 = 20,000.00 and 4h OT at 1.5x = 3,000.00'); ok(TC.fmtMoney(2300000n, '\u20b9', true) === '\u20b923,000.00', 'rupee format'); }
ok(TC.payCents(1, TC.parseDec('0.5'), null) === 1n && TC.payCents(1, TC.parseDec('0.49'), null) === 1n && TC.payCents(1, TC.parseDec('0.3'), null) === 1n, 'one minute at small rates rounds half up to whole hundredths');
ok(TC.payCents(29, TC.parseDec('0.01'), null) === 0n && TC.payCents(30, TC.parseDec('0.01'), null) === 1n && TC.payCents(90, TC.parseDec('1'), null) === 150n, 'payCents small values (0.5 hundredth rounds up)');
ok(TC.fmtMoney(123456789n, '\u20b9', true) === '\u20b912,34,567.89' && TC.fmtMoney(123456789n, '$', false) === '$1,234,567.89' && TC.fmtMoney(5n, '', false) === '0.05' && TC.fmtMoney(-250n, '$', false) === '-$2.50' && TC.fmtMoney(100000n, '\u20b9', true) === '\u20b91,000.00' && TC.fmtMoney(10000000n, '\u20b9', true) === '\u20b91,00,000.00', 'money grouping, Indian and western');
ok(TC.parseDec('1,250.50').n === 125050n && TC.parseDec('abc') === null && TC.parseDec('-5') === null && TC.parseDec('1.23456') === null && TC.parseDec('.5').n === 5n, 'rate reader');
ok(TC.parseHoursToMin('0.025').min === 2 && TC.parseHoursToMin('0.0083').min === 0 && TC.parseHoursToMin('0.0084').min === 1 && TC.parseHoursToMin('7.3333').min === 440 && TC.parseHoursToMin('.5').min === 30 && TC.parseHoursToMin('999.9999').min === 60000 && TC.parseHoursToMin('1.0125').min === 61 && TC.parseHoursToMin('0.0125').min === 1 && TC.parseHoursToMin('1234').ok === false, 'hours reader is exact (half a minute rounds up)');
ok(TC.parseHoursToMin('7.5').min === 450 && TC.parseHoursToMin('7:30').min === 450 && TC.parseHoursToMin('40').min === 2400 && TC.parseHoursToMin('').empty === true && TC.parseHoursToMin('x').ok === false && TC.parseHoursToMin('7:75').ok === false, 'hours reader');

/* settings errors are reported and never silently ignored */
{ const day = { shifts: [{ in: '09:00', out: '18:00' }], brk: '' }, mk = (o) => TC.computeWeek(Object.assign({ days: [day, day, day, day, day, day, day], method: 'combined' }, o));
  ok(mk({ method: 'daily', daily: '' }).errors.length === 1, 'daily rule without a threshold is reported'); ok(mk({ method: 'weekly', weekly: '' }).errors.length === 1, 'weekly rule without a threshold is reported');
  ok(mk({ method: 'combined', daily: '', weekly: '' }).errors.length === 1, 'combined rule without any threshold is reported'); ok(mk({ method: 'weekly', weekly: 'x' }).errors.length === 1, 'bad threshold reported');
  ok(mk({ method: 'weekly', weekly: '40', rate: 'abc' }).errors.length === 1 && mk({ method: 'weekly', weekly: '40', rate: 'abc' }).pay === null, 'bad rate reported');
  ok(mk({ method: 'weekly', weekly: '40', rate: '500', mult: '0.5' }).errors.length === 1, 'multiplier under 1 reported'); ok(mk({ method: 'weekly', weekly: '40', rate: '500', mult: '' }).pay !== null, 'empty multiplier defaults to 1.5');
  const p = mk({ method: 'weekly', weekly: '40', rate: '500', mult: '1.5' }); ok(p.totals.net === 3780 && p.totals.reg === 2400 && p.totals.ot === 1380, 'seven 9h days = 63h, 40h regular, 23h OT'); ok(p.pay.totalCents === 2000000n + 1725000n, 'pay for 40h + 23h x 1.5 at 500 (20,000.00 + 17,250.00)'); }

/* random weeks against the independent oracle */
for (const [i, w] of V.weeks.entries()) {
  const r = TC.computeWeek({ days: w.days.map((d) => ({ shifts: d.shifts.map((s) => ({ in: s[0], out: s[1] })), brk: d.brk })), breaksPaid: w.paid, roundStep: w.step, roundMode: w.mode, method: w.method, daily: w.daily, weekly: w.weekly, rate: w.rate, mult: w.mult });
  ok(r.errors.length === 0, 'week ' + i + ' unexpected errors ' + JSON.stringify(r.errors));
  eq(r.days.map((d) => d.net), w.expect.nets, 'week ' + i + ' daily net');
  eq(r.days.map((d) => [d.reg, d.ot]), w.expect.perDay, 'week ' + i + ' regular/overtime per day');
  ok(r.totals.reg === w.expect.reg && r.totals.ot === w.expect.ot, 'week ' + i + ' totals');
  ok(r.totals.reg + r.totals.ot === r.totals.net, 'week ' + i + ' regular + overtime = net (no minute counted twice, none lost)');
  ok(Number(r.pay.regCents) === w.expect.regCents && Number(r.pay.otCents) === w.expect.otCents, 'week ' + i + ' pay ' + r.pay.regCents + '/' + r.pay.otCents + ' vs ' + w.expect.regCents + '/' + w.expect.otCents);
}

/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'time-card-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const dsc = /name="description" content="([^"]*)"/.exec(html); ok(dsc && dsc[1].length >= 50 && dsc[1].length <= 175, 'description length');
  ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['tc-name', 'tc-eid', 'tc-start', 'tc-datefmt', 'tc-timefmt', 'tc-nshifts', 'tc-breaktype', 'tc-round', 'tc-rmode', 'tc-days', 'tc-rate', 'tc-cur', 'tc-method', 'tc-daily', 'tc-weekly', 'tc-mult', 'tc-msg', 'tc-out', 'tc-table', 'tc-steps', 'tc-note2'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text');
  ok(/aria-current="page">Mode 01 · Weekly Time Card/.test(html), 'mode strip');
  ok(html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('localStorage') < 0 && html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq');
  ok(/23,000\.00/.test(txt) && /44:00/.test(txt) && /8\.33/.test(txt), 'worked examples are on the page');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('time card Mode 01: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
