/* Tests for the Time Card Calculator, Mode 04 (Overtime): independent vectors (gen_timecard4_vectors.py: every minute simulated in order), the spec example, the allocation rule,
   agreement with the Mode 01 engine when there is no double-time, validation, and the built page. */
const TC = require('../tools/timecard_engine.js'), T2 = require('../tools/timecard2_engine.js'), T4 = require('../tools/timecard4_engine.js'), DT = require('../tools/date_engine.js'), V = require('./timecard4_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
const mon = DT.toDays(2026, 12, 7);
const run = (hours, o) => T4.computeOvertime(Object.assign({ start: mon, hours, wkStart: 1, method: 'combined' }, o));
const H = (r) => [r.totals.reg / 60, r.totals.ot / 60, r.totals.dt / 60];
/* spec example: 44 hours, 40 regular, 1.5, rate 500 -> 20,000 + 3,000 = 23,000 */
{ const r = run(['8', '8', '8', '8', '8', '4', ''], { method: 'weekly', weeklyOT: '40', rate: '500', mult: '1.5' }); eq(H(r), [40, 4, 0], 'spec example 44 h'); ok(r.pay.regCents === 2000000n && r.pay.otCents === 300000n && r.pay.dtCents === 0n && r.pay.totalCents === 2300000n, 'spec pay 23,000'); ok(r.errors.length === 0, 'no errors'); }
/* the rule, case by case */
const al = (hrs, o) => run(hrs.map(String), o).days.map((d) => [d.reg / 60, d.ot / 60, d.dt / 60]);
eq(al([10, 10, 10, 10, 10, 0, 0], { dailyOT: '8', weeklyOT: '40' }), [[8, 2, 0], [8, 2, 0], [8, 2, 0], [8, 2, 0], [8, 2, 0], [0, 0, 0], [0, 0, 0]], 'combined: 5 x 10h is 10h overtime, not 18 and not 20');
eq(al([8, 8, 8, 8, 8, 8, 0], { dailyOT: '8', weeklyOT: '40' }), [[8, 0, 0], [8, 0, 0], [8, 0, 0], [8, 0, 0], [8, 0, 0], [0, 8, 0], [0, 0, 0]], 'combined: weekly overtime on the sixth day');
eq(al([10, 10, 10, 10, 10, 10, 0], { dailyOT: '8', weeklyOT: '40' }), [[8, 2, 0], [8, 2, 0], [8, 2, 0], [8, 2, 0], [8, 2, 0], [0, 10, 0], [0, 0, 0]], 'combined: sixth day all overtime');
eq(al([14, 0, 0, 0, 0, 0, 0], { dailyOT: '8', dailyDT: '12' }), [[8, 4, 2], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], 'daily tiers: 8 regular, 4 overtime, 2 double-time');
eq(al([9, 9, 9, 9, 9, 9, 9], { method: 'weekly', weeklyOT: '40', weeklyDT: '55' }), [[9, 0, 0], [9, 0, 0], [9, 0, 0], [9, 0, 0], [4, 5, 0], [0, 9, 0], [0, 1, 8]], 'weekly tiers: 40 regular, 15 overtime, 8 double-time (the 55th hour is the last overtime hour)');
eq(al([12, 12, 12, 12, 0, 0, 0], { dailyOT: '8', dailyDT: '10', weeklyOT: '30', weeklyDT: '32' }), [[8, 2, 2], [8, 2, 2], [8, 2, 2], [6, 4, 2], [0, 0, 0], [0, 0, 0], [0, 0, 0]], 'combined: daily premium hours are not counted again towards the weekly threshold (straight time reaches 30 on day 4: 2 more overtime hours)');
eq(al([8, 8, 8, 8, 8, 8, 8], { method: 'daily', dailyOT: '8', weeklyOT: '40' }), [[8, 0, 0], [8, 0, 0], [8, 0, 0], [8, 0, 0], [8, 0, 0], [8, 0, 0], [8, 0, 0]], 'daily method ignores the weekly threshold');
eq(al([12, 12, 12, 12, 12, 0, 0], { method: 'weekly', dailyOT: '8', weeklyOT: '40' }), [[12, 0, 0], [12, 0, 0], [12, 0, 0], [4, 8, 0], [0, 12, 0], [0, 0, 0], [0, 0, 0]], 'weekly method ignores the daily threshold');
eq(al([7.5, 0, 0, 0, 0, 0, 0], { method: 'weekly', weeklyOT: '7' }), [[7, 0.5, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], 'threshold inside a day splits it');
eq(al([0, 0, 0, 0, 0, 0, 0], { dailyOT: '8' }).flat(), new Array(21).fill(0), 'no hours');
eq(al([3, 3], { dailyOT: '8', weeklyOT: '40' }).slice(0, 2), [[3, 0, 0], [3, 0, 0]], 'under every threshold');
/* a double-time-only configuration (no overtime tier) */
eq(al([13, 0, 0, 0, 0, 0, 0], { method: 'daily', dailyDT: '12' }).slice(0, 1), [[12, 0, 1]], 'double-time threshold with no overtime threshold');
/* workweeks restart the counter */
{ const hrs = new Array(14).fill('8'), r = run(hrs, { method: 'weekly', weeklyOT: '40' }); ok(r.groups.length === 2 && r.groups[0].totals.ot === 960 && r.groups[1].totals.ot === 960 && r.totals.ot === 1920, '14 x 8h in two workweeks: 16h overtime in each (7 days x 8 = 56)'); }
{ const hrs = new Array(14).fill('8'), a = run(hrs, { method: 'weekly', weeklyOT: '40', wkStart: 0 }); ok(a.groups.length === 3, 'a Sunday workweek splits 14 days from a Monday into 3'); }
/* the same total in two different workweeks of one period: the counter must not carry over */
{ const r = run(['0', '0', '0', '0', '0', '0', '20', '24', '0', '0', '0', '0', '0', '0'], { method: 'weekly', weeklyOT: '40' }); eq(r.groups.map((g) => g.totals.ot / 60), [0, 0], '20h on a Sunday and 24h on the next Monday are different workweeks: no overtime'); const r2 = run(['0', '0', '0', '0', '0', '0', '20', '24', '0', '0', '0', '0', '0', '0'], { method: 'weekly', weeklyOT: '40', wkStart: 0 }); ok(r2.totals.ot === 240, 'the same days in one Sunday-start workweek: 44h, 4h overtime'); }
/* agreement with the Mode 01 engine when there is no double-time */
for (let k = 0; k < 300; k++) { const mins = []; for (let i = 0; i < 7; i++) mins.push([0, 60, 240, 480, 540, 600, 720, 900][(k * 7 + i * 13 + (k >> 2)) % 8]); const method = ['daily', 'weekly', 'combined'][k % 3], d = [null, 420, 480][k % 3 === 1 ? 0 : (k >> 1) % 3], w = [null, 2400, 1800][k % 3 === 0 ? 0 : (k >> 3) % 3 || 1];
  const dd = method === 'weekly' ? null : (d === null && method !== 'combined' ? 480 : d), ww = method === 'daily' ? null : (w === null && method === 'weekly' ? 2400 : w); const old = TC.allocate(mins, method, dd, ww), nu = T4.allocateWeek(mins, T4.restrict(method, { dailyOT: dd, dailyDT: null, weeklyOT: ww, weeklyDT: null }));
  ok(old.every((x, i) => x.reg === nu[i].reg && x.ot === nu[i].ot && nu[i].dt === 0), 'agrees with Mode 01 allocate: ' + method + ' ' + dd + ' ' + ww + ' ' + mins); }
/* invariants on random inputs */
for (let k = 0; k < 400; k++) { const mins = []; for (let i = 0; i < 7; i++) mins.push(((k + 3) * (i + 5) * 37) % 1441); const cfg = { dailyOT: (k % 5) * 60 + 240, dailyDT: k % 3 ? (k % 5) * 60 + 540 : null, weeklyOT: 1800 + (k % 4) * 300, weeklyDT: k % 2 ? 3300 + (k % 4) * 100 : null }; const o = T4.allocateWeek(mins, cfg);
  ok(o.every((x, i) => x.reg + x.ot + x.dt === mins[i] && x.reg >= 0 && x.ot >= 0 && x.dt >= 0), 'regular + overtime + double-time = worked, none negative'); ok(o.every((x) => x.dailyOT + x.weeklyOT === x.ot && x.dailyDT + x.weeklyDT === x.dt), 'rule breakdown adds up'); }
/* validation */
const E = (o, hrs) => run(hrs || ['8', '8', '8', '8', '8', '8', '8'], o).errors;
ok(E({ method: 'daily' }).length === 1 && E({ method: 'weekly' }).length === 1 && E({ method: 'combined' }).length === 1, 'a method with no threshold is reported');
ok(E({ method: 'combined', dailyOT: '10', dailyDT: '8' }).length === 1 && E({ method: 'weekly', weeklyOT: '40', weeklyDT: '30' }).length === 1, 'double-time threshold below the overtime threshold is reported');
ok(E({ method: 'weekly', weeklyOT: 'x' }).length === 1 && E({ method: 'weekly', weeklyOT: '40', rate: 'x' }).length === 1 && E({ method: 'weekly', weeklyOT: '40', rate: '500', mult: '0.9' }).length === 1 && E({ method: 'weekly', weeklyOT: '40', rate: '500', mult: '2', dtMult: '1.5' }).length === 1, 'bad threshold, rate and multipliers are reported');
ok(E({ method: 'weekly', weeklyOT: '40', rate: '500' }).length === 0 && run(['8'], { method: 'weekly', weeklyOT: '40', rate: '500' }).pay.totalCents === 400000n, 'default multipliers are 1.5 and 2');
{ const r = run(['8', 'abc', '25', '7:30', '', '-1', '8'], { method: 'weekly', weeklyOT: '40' }); eq(r.days.map((d) => d.ok), [true, false, false, true, true, false, true], 'bad hours are flagged per day'); ok(r.totals.errorDays === 3 && r.totals.total === 23.5 * 60, 'bad days are left out and counted'); ok(/24 hours/.test(r.days[2].error), '25 hours refused'); }
ok(T4.parseDayHours('7:30').min === 450 && T4.parseDayHours('7.5').min === 450 && T4.parseDayHours('24').min === 1440 && T4.parseDayHours('24:01').ok === false && T4.parseDayHours('').empty === true, 'day hours reader');
/* pay: three components, each rounded once from exact minutes */
{ const r = run(['10', '10', '14', '0', '0', '0', '0'], { dailyOT: '8', dailyDT: '12', rate: '12.3333', mult: '1.5', dtMult: '2.5' }); const R = TC.parseDec('12.3333'); ok(r.pay.regCents === TC.payCents(r.totals.reg, R, null) && r.pay.otCents === TC.payCents(r.totals.ot, R, TC.parseDec('1.5')) && r.pay.dtCents === TC.payCents(r.totals.dt, R, TC.parseDec('2.5')) && r.pay.totalCents === r.pay.regCents + r.pay.otCents + r.pay.dtCents, 'pay components'); }
/* random periods vs the independent oracle */
for (const [i, c] of V.cases.entries()) {
  const r = T4.computeOvertime({ start: c.start, hours: c.hours, wkStart: c.wk, method: c.method, dailyOT: c.dO, dailyDT: c.dD, weeklyOT: c.wO, weeklyDT: c.wD, rate: c.rate, mult: c.m1, dtMult: c.m2 });
  ok(r.errors.length === 0, 'case ' + i + ' errors ' + JSON.stringify(r.errors));
  eq(r.days.map((d) => ({ reg: d.reg, ot: d.ot, dt: d.dt, dailyOT: d.dailyOT, dailyDT: d.dailyDT, weeklyOT: d.weeklyOT, weeklyDT: d.weeklyDT })), c.expect.perDay, 'case ' + i + ' per day');
  eq(r.groups.map((g) => ({ from: g.from, count: g.count, reg: g.totals.reg, ot: g.totals.ot, dt: g.totals.dt })), c.expect.weeks, 'case ' + i + ' workweeks');
  eq([r.totals.reg, r.totals.ot, r.totals.dt, r.totals.dailyOT, r.totals.dailyDT, r.totals.weeklyOT, r.totals.weeklyDT], ['reg', 'ot', 'dt', 'dailyOT', 'dailyDT', 'weeklyOT', 'weeklyDT'].map((f) => c.expect.tot[f]), 'case ' + i + ' totals');
  ok(r.totals.reg + r.totals.ot + r.totals.dt === r.totals.total && r.totals.total === c.mins.reduce((a, b) => a + b, 0), 'case ' + i + ' regular + overtime + double-time = worked');
  eq([Number(r.pay.regCents), Number(r.pay.otCents), Number(r.pay.dtCents)], c.expect.pay, 'case ' + i + ' pay'); eq(r.pay.perWeek.map((w) => [Number(w.regCents), Number(w.otCents), Number(w.dtCents)]), c.expect.weekPay, 'case ' + i + ' pay per workweek');
}
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'overtime-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const dsc = /name="description" content="([^"]*)"/.exec(html); ok(dsc && dsc[1].length >= 50 && dsc[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['tc-ptype', 'tc-start', 'tc-end', 'tc-wkstart', 'tc-datefmt', 'tc-days', 'tc-method', 'tc-dot', 'tc-ddt', 'tc-wot', 'tc-wdt', 'tc-mult', 'tc-dtmult', 'tc-rate', 'tc-cur', 'tc-msg', 'tc-out', 'tc-rules', 'tc-weeks', 'tc-table', 'tc-steps', 'tc-note2'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 04 · Overtime/.test(html) && /href="\.\.\/time-card-calculator-with-breaks\/">Mode 03/.test(html), 'mode strip');
  ok(html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('localStorage') < 0 && html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq'); ok(/23,000\.00/.test(txt), 'spec example on the page');
  ok(!/FLSA|Fair Labor|California|\b40 hours (is|are) the (legal|federal)/i.test(txt), 'no US overtime defaults or legal claims on the page');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('time card Mode 04: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
