/* Tests for the business-day engine (tools/date_engine.js addBusiness, workingIn, difference) against tests/date_business_vectors.json
   (independent: Python datetime, one day at a time), the CEO note's rules and examples, validation, and the built Mode 03 page. */
const E = require('../tools/date_engine.js'), V = require('./date_business_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const P = (s) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
const Z = (s) => { const p = P(s); return E.toDays(p.y, p.m, p.d); };
const iso = (c) => E.format(c, 'ymd');
for (const c of V.cases) {
  const hol = c.hols.map(Z), wk = c.weekend;
  if (c.kind === 'shift') {
    const r = E.addBusiness({ date: P(c.start), count: c.n, sign: c.sign, weekend: wk, holidays: hol });
    if (!r.ok) { bad('shift failed ' + JSON.stringify(c) + ' ' + r.error); continue; }
    eq(iso(r.date), c.result, 'result ' + c.start + ' ' + (c.sign > 0 ? '+' : '-') + c.n + ' wk=' + wk);
    eq(r.calendarDays, c.cal, 'calendar days ' + c.start); eq(r.weekendDays, c.we, 'weekend days ' + c.start); eq(r.holidaysOnWorkdays, c.hw, 'holidays on working days ' + c.start);
    ok(r.checksOk, 'built-in checks pass ' + c.start);
  } else {
    const a = P(c.start), b = P(c.end), o = { start: a, end: b, weekend: wk, holidays: hol };
    eq(E.difference(Object.assign({ inclusive: false }, o)).business, c.elapsed, 'count elapsed ' + c.start + ' to ' + c.end);
    eq(E.difference(Object.assign({ inclusive: true }, o)).business, c.inclusive, 'count inclusive ' + c.start + ' to ' + c.end);
  }
}
/* CEO note rules and examples */
const add = (s, k, sg, wk, h) => E.addBusiness({ date: P(s), count: k, sign: sg, weekend: wk, holidays: (h || []).map(Z) });
eq(iso(add('2026-08-07', 5, 1).date), '2026-08-14', 'Friday + 5 business days is the following Friday');
eq(iso(add('2026-08-14', 5, -1).date), '2026-08-07', 'Friday - 5 business days');
eq(iso(add('2026-08-08', 1, 1).date), '2026-08-10', 'Saturday + 1 is Monday');
eq(iso(add('2026-08-08', 0, 1).date), '2026-08-08', 'zero count returns the original date, even on a weekend');
eq(iso(add('2026-08-07', 5, 1, [0, 6], ['2026-08-12']).date), '2026-08-17', 'one holiday in the way');
eq(iso(add('2026-08-07', 5, 1, [0, 6], ['2026-08-08', '2026-08-09']).date), '2026-08-14', 'holidays on a weekend change nothing');
eq(iso(add('2026-08-07', 5, 1, [0, 6], ['2026-08-12', '2026-08-12']).date), '2026-08-17', 'a duplicated holiday counts once');
eq(iso(add('2026-08-06', 5, 1, [5, 6]).date), '2026-08-13', 'Friday + Saturday weekend');
eq(iso(add('2026-08-07', 1, 1, [0]).date), '2026-08-08', 'Sunday-only weekend, Saturday is a working day');
eq(E.difference({ start: P('2026-01-01'), end: P('2026-12-31'), weekend: [0, 6] }).business, 260, 'working days in 2026 after 1 January');
eq(iso(add('2026-01-01', 260, 1).date), '2026-12-31', '260 business days from 1 Jan 2026');
/* validation */
const err = (r, re, m) => ok(!r.ok && re.test(r.error), m + ' -> ' + (r.error || 'accepted'));
err(add('2026-02-31', 1, 1), /does not exist/, 'invalid date'); err(add('2026-08-07', -1, 1), /0 or more/, 'negative count'); err(add('2026-08-07', 1.5, 1), /whole number/, 'fractional count');
err(add('2026-08-07', 100001, 1), /100,000/, 'huge count'); err(add('2026-08-07', 1, 1, [0, 1, 2, 3, 4, 5, 6]), /working day/, 'no working day');
err(E.addBusiness({ date: P('9999-12-30'), count: 5, sign: 1 }), /supported range/, 'past 9999'); err(E.addBusiness({ date: P('0001-01-03'), count: 5, sign: -1 }), /supported range/, 'before year 1');
/* the built page */
const pg = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'business-days-calculator', 'index.html'), 'utf8');
ok(/<title>Business Days Calculator[^<]{0,90}<\/title>/.test(pg), 'page title'); const t = (pg.match(/<title>([^<]*)<\/title>/) || [])[1] || '', d = (pg.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
ok(t.length <= 80 && d.length >= 70 && d.length <= 200, 'title and description lengths ' + t.length + '/' + d.length);
ok((pg.match(/<h1>/g) || []).length === 1, 'one h1'); ok((pg.match(/<h3>[^<]*\?<\/h3>/g) || []).length >= 10, 'ten FAQ questions');
ok(/Mode 03 · Business Days<\/a>/.test(pg) && /href="..\/date-calculator\/"/.test(pg) && /href="..\/add-subtract-date-calculator\/"/.test(pg), 'mode navigation');
ok(!/XMLHttpRequest|fetch\(|sendBeacon/.test(pg.replace(/gtag[^]*?<\/script>/, '')), 'no network calls in the page script');
console.log('date business tests: ' + n + ' checks' + (fail ? ', ' + fail + ' FAILED' : ', all passed')); process.exit(fail ? 1 : 0);
