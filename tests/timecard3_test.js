/* Tests for the Time Card Calculator, Mode 03 (Break & Shift): independent vectors (gen_timecard3_vectors.py), the examples of the Time Card CEO decision (section 6),
   the break types, the rule that paid breaks are never deducted, break validation, and the built page. */
const TC = require('../tools/timecard_engine.js'), T3 = require('../tools/timecard3_engine.js'), V = require('./timecard3_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
const S = (a, b) => ({ in: a, out: b }), B = (type, min, extra) => Object.assign({ type, min: String(min) }, extra || {}), D = (shifts, breaks, o) => T3.computeDay3({ shifts: shifts.map((x) => S(x[0], x[1])), breaks: breaks || [] }, o || {});
/* CEO decision examples */
{ const r = D([['08:00', '12:00'], ['14:00', '18:00']]); ok(r.net === 480 && r.shifts[0].elapsed === 240 && r.shifts[1].elapsed === 240, 'morning 4h + evening 4h = 8h'); }
ok(D([['22:00', '06:00']]).net === 480 && D([['22:00', '06:00']]).shifts[0].nextDay, 'overnight 10 PM to 6 AM = 8h');
/* break types */
eq(T3.ORDER, ['ul', 'pl', 'ur', 'pr', 'cu'], 'five break types');
{ const sh = [['09:00', '18:00']], x = (t, m, e) => D(sh, [B(t, m, e)]);
  let r = x('ul', 60); ok(r.net === 480 && r.brkDeducted === 60 && r.brkPaid === 0, 'unpaid lunch is deducted');
  r = x('pl', 60); ok(r.net === 540 && r.brkDeducted === 0 && r.brkPaid === 60, 'paid lunch is included in paid time');
  r = x('ur', 15); ok(r.net === 525 && r.brkDeducted === 15, 'unpaid rest break is deducted');
  r = x('pr', 15); ok(r.net === 540 && r.brkPaid === 15, 'paid rest break is included');
  r = x('cu', 20, { paid: false, label: 'Smoke' }); ok(r.net === 520 && r.breaks[0].label === 'Smoke' && r.breaks[0].paid === false, 'custom unpaid');
  r = x('cu', 20, { paid: true, label: 'Tea' }); ok(r.net === 540 && r.brkPaid === 20 && r.breaks[0].paid === true, 'custom paid');
  r = x('cu', 20, {}); ok(r.breaks[0].label === 'Custom break' && r.net === 520, 'custom with no label and no choice: unpaid, default label'); }
{ const r = D([['09:00', '18:00']], [B('ul', 30), B('pr', 15), B('pr', 15), B('ur', 10)]); ok(r.net === 500 && r.brkDeducted === 40 && r.brkPaid === 30 && r.brk === 70, 'several breaks: H_net = 540 - 40 = 500'); }
ok(D([['09:00', '18:00']], [B('ul', '0:30'), B('pr', '')]).net === 510, 'break as h:mm and a blank row is skipped');
ok(D([['09:00', '18:00']], [B('ul', 0)]).net === 540, 'a zero break changes nothing');
/* validation */
{ let r = D([['09:00', '10:00']], [B('ul', 45), B('pr', 30)]); ok(r.status === 'error' && /add up to 1:15, more than the time on the clock \(1:00\)/.test(r.errors[0]) && r.net === 0, 'breaks longer than the shift are an error: ' + JSON.stringify(r.errors));
  ok(D([['09:00', '10:00']], [B('pr', 60)]).status === 'ok', 'breaks equal to the time on the clock are allowed');
  ok(D([['09:00', '10:00']], [B('pl', 90)]).status === 'error', 'a paid break longer than the shift is also an error');
  r = D([['09:00', '17:00']], [B('ul', 'abc')]); ok(r.status === 'error' && /Break 1/.test(r.errors[0]), 'bad break text');
  r = D([['09:00', '17:00']], [B('zz', 20)]); ok(r.status === 'error' && /break type/.test(r.errors[0]), 'unknown break type');
  r = D([['', '']], [B('ul', 30)]); ok(r.status === 'empty' && r.warnings.length === 1 && r.net === 0, 'breaks with no shift are ignored with a note');
  r = D([['09:00', '']], [B('ul', 30)]); ok(r.status === 'incomplete' && r.warnings.length === 2, 'incomplete shift: breaks ignored, both reported: ' + JSON.stringify(r.warnings));
  r = D([['09:00', '17:00'], ['09:00', '17:00']], [B('ul', 30)]); ok(r.net === 450 && r.warnings.length === 1, 'duplicate shift counted once');
  r = D([['08:00', '12:00'], ['11:00', '15:00']], [B('ul', 30)]); ok(r.status === 'error' && r.errors.length === 1, 'overlapping shifts are an error'); }
/* many shifts: the structure is not limited to four */
{ const sh = [['00:00', '02:00'], ['03:00', '05:00'], ['06:00', '08:00'], ['09:00', '11:00'], ['12:00', '14:00'], ['15:00', '17:00'], ['18:00', '20:00']]; ok(D(sh).net === 840 && D(sh).shifts.length === 7, 'seven shifts in a day'); }
/* rounding and breaks together */
ok(D([['08:53', '17:08']], [B('ul', 30)], { roundStep: 15, roundMode: 'nearest' }).net === 465, 'rounded punches (09:00 to 17:15 = 8:15) less a 30 minute unpaid break = 7:45');
/* week: totals, break summary by type, overtime, pay */
{ const wk = [0, 1, 2, 3, 4].map(() => ({ shifts: [S('09:00', '18:00')], breaks: [B('ul', 30), B('pr', 15), B('pr', 15)] })).concat([{ shifts: [S('08:00', '12:00'), S('14:00', '18:00')], breaks: [] }, { shifts: [S('', '')], breaks: [] }]);
  const W = T3.computeWeek3({ days: wk, method: 'weekly', weekly: '40', rate: '500', mult: '1.5' }), t = W.totals;
  ok(t.net === 3030 && t.elapsed === 3180 && t.brkDeducted === 150 && t.brkPaid === 150 && t.reg === 2400 && t.ot === 630, 'week 42:30 + 8:00 = 50:30, 10:30 overtime: ' + JSON.stringify(t));
  eq(W.byType.map((b) => [b.key, b.min]), [['ul', 150], ['pl', 0], ['ur', 0], ['pr', 150]], 'break summary by type');
  ok(Number(W.pay.regCents) === 2000000 && Number(W.pay.otCents) === 787500, 'pay 40h at 500 + 10.5h at 750'); ok(t.reg + t.ot === t.net, 'regular + overtime = net'); }
{ const wk = [{ shifts: [S('09:00', '17:00')], breaks: [B('cu', 10, { label: 'Tea', paid: true }), B('cu', 10, { label: 'tea', paid: true }), B('cu', 10, { label: 'Tea', paid: false })] }];
  const W = T3.computeWeek3({ days: wk.concat([0, 1, 2, 3, 4, 5].map(() => ({ shifts: [S('', '')], breaks: [] }))), method: 'none' }); eq(W.byType.filter((b) => b.min).map((b) => [b.label, b.paid, b.min]), [['Tea', true, 20], ['Tea', false, 10]], 'custom breaks grouped by label (case-insensitive) and treatment'); }
ok(T3.computeWeek3({ days: [{ shifts: [S('09:00', '17:00')], breaks: [] }], method: 'weekly', weekly: '' }).errors.length === 1 && T3.computeWeek3({ days: [{ shifts: [S('09:00', '17:00')], breaks: [] }], method: 'none', rate: 'x' }).errors.length === 1, 'setting errors reported');
{ const W = T3.computeWeek3({ days: [{ shifts: [S('09:00', '10:00')], breaks: [B('ul', 90)] }, { shifts: [S('09:00', '')], breaks: [] }, { shifts: [S('09:00', '17:00')], breaks: [] }], method: 'none' }); ok(W.totals.net === 480 && W.totals.errorDays === 1 && W.totals.incompleteDays === 1, 'error and incomplete days left out of totals'); }
/* random weeks against the independent oracle */
for (const [i, w] of V.weeks.entries()) {
  const r = T3.computeWeek3({ days: w.days.map((d) => ({ shifts: d.shifts.map((s) => S(s[0], s[1])), breaks: d.breaks })), roundStep: w.step, roundMode: w.mode, method: w.method, daily: w.daily, weekly: w.weekly, rate: w.rate, mult: w.mult });
  ok(r.errors.length === 0, 'week ' + i + ' errors ' + JSON.stringify(r.errors)); eq(r.days.map((d) => d.net), w.expect.nets, 'week ' + i + ' net'); eq(r.days.map((d) => [d.reg, d.ot]), w.expect.perDay, 'week ' + i + ' reg/ot');
  ok(r.totals.reg === w.expect.reg && r.totals.ot === w.expect.ot && r.totals.reg + r.totals.ot === r.totals.net, 'week ' + i + ' totals'); ok(Number(r.pay.regCents) === w.expect.regCents && Number(r.pay.otCents) === w.expect.otCents, 'week ' + i + ' pay');
  const got = {}; r.byType.forEach((b) => { if (b.min) got[b.key] = b.min; }); eq(Object.keys(got).sort().map((k) => [k, got[k]]), Object.keys(w.expect.byType).sort().map((k) => [k, w.expect.byType[k]]), 'week ' + i + ' break totals by type');
}
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'time-card-calculator-with-breaks', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const dsc = /name="description" content="([^"]*)"/.exec(html); ok(dsc && dsc[1].length >= 50 && dsc[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['tc-start', 'tc-datefmt', 'tc-timefmt', 'tc-nshifts', 'tc-nbreaks', 'tc-round', 'tc-rmode', 'tc-days', 'tc-rate', 'tc-cur', 'tc-method', 'tc-daily', 'tc-weekly', 'tc-mult', 'tc-msg', 'tc-out', 'tc-bytype', 'tc-shifts', 'tc-table', 'tc-steps', 'tc-note2'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 03 · Break &amp; Shift/.test(html) && /href="\.\.\/biweekly-timesheet-calculator\/">Mode 02/.test(html), 'mode strip');
  ok(html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('localStorage') < 0 && html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('time card Mode 03: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
