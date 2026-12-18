/* Tests for the countdown engine (tools/date_engine.js countdown) against tests/date_countdown_vectors.json (independent: Python datetime and dateutil),
   the CEO note's required outputs, and the built Mode 04 page. */
const E = require('../tools/date_engine.js'), V = require('./date_countdown_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const P = (s) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
const Z = (s) => { const p = P(s); return E.toDays(p.y, p.m, p.d); };
for (const c of V.cases) {
  const r = E.countdown({ ref: P(c.ref), target: P(c.target), weekend: c.weekend, holidays: c.hols.map(Z) }), m = c.ref + ' -> ' + c.target + ' wk=' + c.weekend;
  if (!r.ok) { bad('failed ' + m + ' ' + r.error); continue; }
  eq(r.status, c.status, 'status ' + m); eq(r.days, c.days, 'days ' + m); eq(r.weeks, c.weeks, 'weeks ' + m); eq(r.weekRest, c.rest, 'week days ' + m);
  eq(r.business, c.biz, 'working days ' + m); eq(r.weekendDays, c.we, 'weekend days ' + m); eq(r.holidaysOnWorkdays, c.hw, 'holidays ' + m);
  if (c.y !== undefined) { eq(r.ymd.y, c.y, 'years ' + m); eq(r.ymd.m, c.m, 'months ' + m); eq(r.ymd.d, c.d, 'month days ' + m); }
  ok(r.checksOk, 'built-in checks ' + m);
}
const cd = (a, b, wk, h) => E.countdown({ ref: P(a), target: P(b), weekend: wk || [0, 6], holidays: (h || []).map(Z) });
eq(cd('2026-12-02', '2026-12-02').status, 'today', 'same date is due today'); eq(cd('2026-12-02', '2026-12-02').business, 0, 'zero working days today');
eq(cd('2026-12-02', '2026-12-03').days, 1, 'tomorrow is 1 day'); eq(cd('2026-12-02', '2026-12-01').status, 'past', 'yesterday is past due');
eq(cd('2026-12-02', '2026-12-18').days, 16, '16 days'); eq(cd('2026-12-02', '2026-12-18').business, 12, '12 working days'); eq(cd('2026-12-02', '2026-12-18', [0, 6], ['2026-12-07']).business, 11, 'a holiday takes one off');
eq(cd('2026-12-02', '2027-12-02').ymd.y, 1, 'one year'); eq(cd('2026-12-02', '2027-12-02').days, 365, '365 days'); eq(cd('2027-01-31', '2027-02-28').ymd.m + '/' + cd('2027-01-31', '2027-02-28').ymd.d, '1/0', 'month-end clamp: 31 Jan + 1 month is 28 Feb');
ok(!cd('2026-02-31', '2026-12-02').ok, 'invalid reference rejected'); ok(!cd('2026-12-02', '2026-13-02').ok, 'invalid target rejected');
const pg = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'date-countdown-calculator', 'index.html'), 'utf8');
const t = (pg.match(/<title>([^<]*)<\/title>/) || [])[1] || '', d = (pg.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
ok(/^Date Countdown Calculator/.test(t) && t.length <= 70 && d.length >= 70 && d.length <= 160, 'title and description ' + t.length + '/' + d.length);
ok((pg.match(/<h1>/g) || []).length === 1, 'one h1'); ok((pg.match(/<h3>[^<]*\?<\/h3>/g) || []).length >= 10, 'ten FAQ questions');
ok(/Mode 04 · Countdown<\/a>/.test(pg) && /href="..\/business-days-calculator\/"/.test(pg), 'mode navigation');
ok(!/XMLHttpRequest|fetch\(|sendBeacon/.test(pg.replace(/gtag[^]*?<\/script>/, '')), 'no network calls');
console.log('date countdown tests: ' + n + ' checks' + (fail ? ', ' + fail + ' FAILED' : ', all passed')); process.exit(fail ? 1 : 0);
