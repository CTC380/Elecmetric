/* Tests for tools/hours_engine.js solveTimes / parseClock (Hours Calculator, Mode 01) against tests/times_vectors.json
   (independent: tools/gen_times_vectors.py, Python datetime / fractions / decimal), the CEO note's fixed cases and the built page. Run: node tests/times_test.js */
const H = require('../tools/hours_engine.js'), V = require('./times_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 90) + ', expected ' + String(b).slice(0, 90)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (o) => H.solveTimes(o);
V.cases.forEach((c, i) => {
  const tag = '[' + i + ' ' + c.start + (c.sAp || '') + '>' + c.end + (c.eAp || '') + ' d' + c.days + ' ' + c.fmt + ']';
  const r = S({ start: c.start, end: c.end, fmt: c.fmt, sAp: c.sAp, eAp: c.eAp, days: String(c.days), breakMin: c.brk, places: c.places });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.sec, c.sec, 'seconds ' + tag); eq(r.words, c.words, 'words ' + tag); eq(r.hms, c.hms, 'h:mm ' + tag); eq(r.decimal, c.dec, 'decimal ' + tag); eq(r.decimalExact, c.decExact, 'exact decimal ' + tag); eq(r.totalMinutes, c.minutes, 'total minutes ' + tag); eq(r.totalSeconds, c.totalSeconds, 'total seconds ' + tag);
  eq(r.verifyOk, true, 'self-checks ' + tag); ok(r.steps.length >= 5 && r.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.sentence, r.summary, r.notes])), 'no undefined or NaN text ' + tag);
  if (c.net !== null) { eq(r.net.sec, c.net, 'net seconds ' + tag); eq(r.net.words, c.netWords, 'net words ' + tag); eq(r.net.decimal, c.netDec, 'net decimal ' + tag); } else eq(r.net, null, 'no net without break ' + tag);
});
V.parse.forEach(([fmt, txt, ap, sec]) => { const r = H.parseClock(txt, fmt, ap, 'T'); if (!r.ok) bad('parse rejected ' + fmt + ' ' + txt + ' ' + ap + ': ' + r.error); else eq(r.sec, sec, 'parse ' + fmt + ' ' + txt + ' ' + ap); n++; });
V.bad.forEach(([fmt, txt]) => { const r = H.parseClock(txt, fmt, 'am', 'T'); eq(r.ok, false, 'must reject ' + fmt + ' "' + txt + '"'); ok(typeof r.error === 'string' && r.error.length > 10, 'message for "' + txt + '"'); });
// CEO note: verification table (section 11)
const T = (s, e, d, f) => S({ start: s, end: e, fmt: f || '24', days: String(d || 0), places: 2 });
eq(T('09:00', '17:00').words, '8 hours', 'basic duration'); eq(T('09:30', '10:15').words, '45 minutes', 'minutes'); eq(T('22:00', '06:00', 1).words, '8 hours', 'overnight'); eq(T('08:00', '16:00', 1).words, '32 hours', 'extended duration');
eq(T('10:00', '10:00').words, '0 hours', 'same time'); eq(T('10:00', '10:00', 1).words, '24 hours', 'full day'); eq(T('23:00', '01:00', 1).words, '2 hours', 'date crossover'); eq(T('25:00', '06:00').ok, false, 'invalid time 25:00');
eq(S({ start: '9:30', sAp: 'am', end: '6:15', eAp: 'pm', fmt: '12', days: '0' }).decimal, '8.75', 'spec example decimal'); eq(S({ start: '9:30', sAp: 'am', end: '6:15', eAp: 'pm', fmt: '12', days: '0' }).totalSeconds, '31,500', 'spec example seconds'); eq(S({ start: '9:30', sAp: 'am', end: '6:15', eAp: 'pm', fmt: '12', days: '0' }).totalMinutes, '525', 'spec example minutes');
eq(T('08:00', '16:00', 1).hms, '32:00', '30+ hours not wrapped'); eq(T('06:00', '12:00', 1).hms, '30:00', '30 hours displays 30:00 (not 06:00)');
// next-day handling is never silent
{ const r = T('22:00', '06:00', 0); eq(r.ok, false, 'end before start on same day refused'); eq(r.needNextDay, true, 'offers next day'); eq(r.suggest.totalSec, 28800, 'suggested total'); ok(/Next day/.test(r.error), 'message mentions next day'); }
// break, validation
eq(S({ start: '08:00', end: '16:30', fmt: '24', days: '0', breakMin: '30' }).net.words, '8 hours', '30 min break'); eq(S({ start: '08:00', end: '09:00', fmt: '24', days: '0', breakMin: '61' }).ok, false, 'break longer than interval'); eq(S({ start: '08:00', end: '09:00', fmt: '24', days: '0', breakMin: '-5' }).ok, false, 'negative break'); eq(S({ start: '08:00', end: '09:00', fmt: '24', days: '0', breakMin: 'abc' }).ok, false, 'non-numeric break'); eq(S({ start: '08:00', end: '09:00', fmt: '24', days: '0', breakMin: '0.01' }).ok, false, 'break not a whole number of seconds'); eq(S({ start: '08:00', end: '09:00', fmt: '24', days: '0', breakMin: '7.5' }).net.sec, 3150, '7.5 min break = 450 s');
['x', '-1', '1.5', '36501', ' '].forEach((d) => { if (d.trim()) eq(S({ start: '08:00', end: '09:00', fmt: '24', days: d }).ok, false, 'bad days ' + d); }); eq(S({ start: '08:00', end: '09:00', fmt: '24', days: '36500' }).ok, true, 'max days accepted'); eq(S({ start: '08:00', end: '09:00', fmt: '24', days: '' }).ok, true, 'empty days = 0');
eq(S({ start: '', end: '09:00', fmt: '24' }).empty, true, 'empty start flagged'); eq(S({ start: '08:00', end: '', fmt: '24' }).field, 'end', 'empty end field');
eq(T('12:00', '12:00', 0, '12').ok, true, '12h parse ok'); eq(S({ start: '12:00', sAp: 'am', end: '12:00', eAp: 'pm', fmt: '12', days: '0' }).words, '12 hours', '12 AM to 12 PM'); eq(S({ start: '12:00', sAp: 'pm', end: '12:00', eAp: 'am', fmt: '12', days: '1' }).words, '12 hours', '12 PM to 12 AM next day');
eq(S({ start: '9:30 PM', end: '11:00 pm', fmt: '24', days: '0' }).words, '1 hour 30 minutes', 'inline suffix overrides 24-hour setting'); eq(S({ start: '930', end: '1015', fmt: '24', days: '0' }).words, '45 minutes', 'compact HHMM'); eq(S({ start: '9', end: '17', fmt: '24', days: '0' }).words, '8 hours', 'hour only');
eq(S({ start: '07:15:30', end: '11:45:10', fmt: '24', days: '0' }).totalSeconds, '16,180', 'seconds precision'); eq(S({ start: '07:15:30', end: '11:45:10', fmt: '24', days: '0' }).words, '4 hours 29 minutes 40 seconds', 'seconds words');
eq(S({ start: '10:00', end: '10:00', fmt: '24', days: '0' }).notes.length >= 1, true, 'zero-hour note'); eq(S({ start: '8:00', end: '9:00', fmt: '24', days: '0', places: '9' }).decimal, '1.000000000', 'places up to 10'); eq(S({ start: '8:00', end: '9:00', fmt: '24', days: '0', places: '99' }).decimal, '1.0000000000', 'places clamped to 10'); eq(S({ start: '8:00', end: '9:20', fmt: '24', days: '0', places: '2' }).decimal, '1.33', 'rounding 1.3333'); eq(S({ start: '8:00', end: '9:40', fmt: '24', days: '0', places: '2' }).decimal, '1.67', 'rounding 1.6667'); eq(S({ start: '8:00', end: '8:00', fmt: '24', days: '36500', places: '0' }).decimal, '876000', 'very large duration (100 years)'); eq(S({ start: '8:00', end: '8:00', fmt: '24', days: '36500' }).hms, '876000:00', '100 years as hours');
eq(H.fmtClock(0, '12'), '12:00 AM', 'fmtClock midnight'); eq(H.fmtClock(43200, '12'), '12:00 PM', 'fmtClock noon'); eq(H.fmtClock(86399, '24'), '23:59:59', 'fmtClock last second'); eq(H.group('1234567.891'), '1,234,567.891', 'group decimals');
// built page
const pg = path.join(__dirname, '../calculators/hours-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8'), vis = h.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>Hours Calculator \| Calculate Hours Between Two Times<\/title>/.test(h), 'page title'); ok(/Free hours calculator to calculate hours and minutes between two times\./.test(h), 'meta description'); ok(['ns-start', 'ns-end', 'ns-fmt', 'ns-eday', 'ns-break', 'ns-places'].every((id) => h.indexOf('id="' + id + '"') > 0), 'inputs present'); ok(h.indexOf('solveTimes') > 0 && h.indexOf('var HC') > 0, 'engine and helpers inlined');
  ok(h.indexOf('= 1,095 − 570 = 525 min') > 0 && vis.indexOf('8 hours 45 minutes') > 0, 'worked example calculated by the engine'); ok(!/undefined|NaN|\[object Object\]/.test(vis), 'no undefined or NaN in page text'); ok((h.match(/<h1/g) || []).length === 1, 'one h1'); ok(!/application\/ld\+json/.test(h) || /"@type"/.test(h), 'structured data (added by the production build only)'); ok(!/<script[^>]*src="(?!https:\/\/www\.googletagmanager|\.\.\/\.\.\/(?:nav-data|nav|share|i18n)\.js)/.test(h), 'no external scripts beyond the shell');
  ok(/class="chip on"[^>]*aria-current="page"[^>]*>Mode 01/.test(h), 'mode strip marks Mode 01'); require('../tools/hours_modes.js').LIST.forEach((m) => ok((h.indexOf('<a class="chip' + (m[0] === 'times' ? ' on' : '') + '" href="../' + m[1] + '/"') > 0) === m[4], 'mode strip link for Mode ' + m[2] + ' matches its built flag'));
} else bad('built page missing: run node tools/times_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
