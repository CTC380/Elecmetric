/* Tests for tools/hours_engine.js solveOvernight (Hours Calculator, Mode 03) against tests/night_vectors.json
   (independent: tools/gen_night_vectors.py, Python datetime; night-window hours by brute-force counting), the CEO note's fixed cases and the built page. Run: node tests/night_test.js */
const H = require('../tools/hours_engine.js'), V = require('./night_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 110) + ', expected ' + String(b).slice(0, 110)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (o) => H.solveOvernight(Object.assign({ fmt: '24', endMode: 'next', places: 2 }, o));
V.forEach((c, i) => {
  const tag = '[' + i + ' ' + c.start + '>' + c.end + ' ' + c.mode + ' ' + c.sDate + '/' + c.eDate + ']', e = c.expect;
  const r = S({ start: c.start, end: c.end, endMode: c.mode, sDate: c.sDate, eDate: c.eDate, breakMin: c.brk, window: c.win ? { on: true, from: c.win.from_, to: c.win.to } : { on: false } });
  if (e.err) { eq(r.ok, false, 'must refuse ' + tag); eq(r.needNextDay, true, 'offers next day ' + tag); eq(r.suggest.totalSec, e.totalSec, 'suggested total ' + tag); return; }
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.sec, e.sec, 'seconds ' + tag); eq(r.words, e.words, 'words ' + tag); eq(r.hms, e.hms, 'hms ' + tag); eq(r.decimal, e.dec, 'decimal ' + tag); eq(r.crosses, e.crosses, 'crosses midnight ' + tag);
  eq(r.segments.map((s) => s.sec).join(','), e.segs.join(','), 'day split ' + tag); if (e.segDates) eq(r.segments.map((s) => s.long).join('|'), e.segDates.join('|'), 'weekday dates ' + tag); else eq(r.segments[0].long, null, 'no dates without a start date ' + tag);
  if (e.startLong) { eq(r.startDateLong, e.startLong, 'start date long ' + tag); eq(r.endDateLong, e.endLong, 'end date long ' + tag); }
  if (e.net !== null) eq(r.net.sec, e.net, 'net ' + tag); else eq(r.net, null, 'no net ' + tag);
  if (e.win !== undefined) eq(r.win.sec, e.win, 'night window seconds ' + tag); else eq(r.win, null, 'no window ' + tag);
  eq(r.verifyOk, true, 'self-checks ' + tag); ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.sentence, r.notes])), 'no undefined or NaN text ' + tag);
});
const W = { on: true, from: '22:00', to: '06:00' };
eq(S({ start: '22:00', end: '06:00' }).words, '8 hours', 'CEO example 22:00 to 06:00'); eq(S({ start: '22:00', end: '06:00' }).segments.map((s) => s.words).join('+'), '2 hours+6 hours', 'split 2+6');
eq(S({ start: '22:00', end: '06:00', endMode: 'same' }).ok, false, 'same-day end before start refused'); eq(S({ start: '22:00', end: '06:00', endMode: 'same' }).suggest.endMode, 'next', 'suggests next');
eq(S({ start: '22:00', end: '23:00' }).words, '25 hours', 'next day with later end = 25 h'); ok(/more than 24 hours/.test(S({ start: '22:00', end: '23:00' }).notes.join(' ')), 'warns about >24 h');
eq(S({ start: '06:00', end: '06:00' }).words, '24 hours', 'next day same time'); eq(S({ start: '06:00', end: '06:00', endMode: 'same' }).words, '0 hours', 'same day same time');
eq(S({ start: '22:00', end: '06:00', window: W }).win.sec, 28800, 'whole shift in window'); eq(S({ start: '18:00', end: '02:00', window: W }).win.sec, 4 * 3600, '18-02 has 4 h in window'); eq(S({ start: '20:00', end: '08:00', window: W }).win.sec, 8 * 3600, '20-08 has 8 h in window'); eq(S({ start: '06:00', end: '06:00', window: W }).win.sec, 8 * 3600, 'full day has 8 h of a daily window');
eq(S({ start: '22:00', end: '06:00', window: { on: true, from: '22:00', to: '22:00' } }).ok, false, 'equal window times refused'); eq(S({ start: '22:00', end: '06:00', window: { on: true, from: '25:00', to: '06:00' } }).field, 'wFrom', 'bad window field');
eq(S({ start: '22:00', end: '06:00', endMode: 'date', sDate: '2026-12-31', eDate: '2026-12-30' }).ok, false, 'end date before start date'); eq(S({ start: '22:00', end: '06:00', endMode: 'date', eDate: '2026-12-31' }).field, 'sDate', 'date mode needs start date'); eq(S({ start: '22:00', end: '06:00', endMode: 'date', sDate: '2026-12-31', eDate: '2027-01-01' }).words, '8 hours', 'dated overnight');
eq(S({ start: '22:00', end: '06:00', endMode: 'date', sDate: '2026-12-04', eDate: '2026-12-06' }).words, '32 hours', 'Friday to Sunday'); eq(S({ start: '22:00', end: '06:00', endMode: 'date', sDate: '2026-12-04', eDate: '2026-12-06' }).segments.length, 3, 'three calendar days');
eq(S({ start: '10:00', sAp: 'pm', end: '6:00', eAp: 'am', fmt: '12' }).words, '8 hours', '12-hour overnight'); eq(S({ start: '25:00', end: '06:00' }).ok, false, 'invalid start'); eq(S({ start: '22:00', end: '06:00', breakMin: '600' }).ok, false, 'break too long'); eq(S({ start: '23:30', end: '07:30', breakMin: '30' }).net.words, '7 hours 30 minutes', 'net after break');
eq(H.windowOverlap(0, 86400, 22 * 3600, 6 * 3600), 8 * 3600, 'windowOverlap wrap'); eq(H.splitDays(79200, 28800).join(','), '7200,21600', 'splitDays');
const pg = path.join(__dirname, '../calculators/overnight-hours-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8'), vis = h.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>Overnight Hours Calculator/.test(h), 'page title'); ok(['ns-start', 'ns-end', 'ns-endmode', 'ns-sdate', 'ns-edate', 'ns-win', 'ns-wfrom', 'ns-wto'].every((id) => h.indexOf('id="' + id + '"') > 0), 'inputs present'); ok(h.indexOf('solveOvernight') > 0, 'engine inlined');
  ok(vis.indexOf('T = 30:00 − 22:00 = 8:00') > 0, 'worked example calculated by the engine'); ok(vis.indexOf('Friday 4 December 22:00 to Sunday 6 December 06:00 is 32 hours') > 0, 'weekend example'); ok(!/undefined|NaN|\[object Object\]/.test(vis), 'no undefined or NaN in page text'); ok((h.match(/<h1/g) || []).length === 1, 'one h1');
  require('../tools/hours_modes.js').LIST.forEach((m) => ok((h.indexOf('<a class="chip' + (m[0] === 'night' ? ' on' : '') + '" href="../' + m[1] + '/"') > 0) === m[4], 'mode strip link for Mode ' + m[2] + ' matches its built flag'));
} else bad('built page missing: run node tools/night_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
